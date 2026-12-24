/**
 * Camera phòng thi. Máy chủ chỉ nhận trạng thái và sự kiện dạng chữ, không bao giờ nhận hình ảnh.
 * Tách hẳn khỏi luồng vào thi / lưu bài / nộp bài: phần này lỗi thì học sinh vẫn làm bài bình thường.
 * Sự kiện camera chỉ báo cho giáo viên xem xét, không tự trừ điểm và không tính vào số lần vi phạm.
 */
import { db } from '../db.js';
import { route, HttpError, uuid } from '../http.js';
import { logActivity } from '../util.js';

const STATES = ['idle', 'asking', 'loading', 'on', 'covered', 'nodetect', 'denied', 'missing', 'lost', 'mobile'];
const KINDS = ['phone', 'covered', 'off'];
const MAX_EVENTS = 300; // mỗi lượt thi

let ready = false; let checkedAt = 0;
/** CSDL chưa chạy migration 0008 → tính năng tự tắt thay vì báo lỗi. */
async function available() {
  if (ready || Date.now() - checkedAt < 60_000) return ready;
  const [r] = await db()`select to_regclass('public.exam_camera_events') is not null as ok`;
  ready = r.ok; checkedAt = Date.now();
  return ready;
}
const needTables = async () => { if (!(await available())) throw new HttpError(409, 'CSDL chưa có phần camera. Hãy chạy migration 0008_camera.sql trước.'); };

async function requiredFor(examId: string, userId: string): Promise<boolean> {
  const [r] = await db()`select coalesce(
    (select required from exam_camera_overrides where exam_id = ${examId} and user_id = ${userId}),
    (select required from exam_camera_settings where exam_id = ${examId}), false) as required`;
  return r.required;
}

// ---------- học sinh ----------
route('GET', '/exams/:id/camera', 'student', async (ctx) => {
  const id = uuid(ctx.params.id);
  if (!(await available())) return { available: false, required: false };
  return { available: true, required: await requiredFor(id, ctx.user!.id) };
});

/** Vừa báo trạng thái/sự kiện, vừa hỏi giáo viên có đang yêu cầu bật camera hay không. */
route('POST', '/attempts/:id/camera', 'student', async (ctx) => {
  const id = uuid(ctx.params.id);
  if (!(await available())) return { available: false, required: false };
  const [a] = await db()`select id, exam_id, user_id, status, started_at from exam_attempts where id = ${id}`;
  if (!a || a.user_id !== ctx.user!.id) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  if (a.status !== 'in_progress') return { available: true, required: false };
  const state = ctx.body?.state;
  if (STATES.includes(state)) {
    await db()`insert into exam_camera_status(attempt_id, state) values (${id}, ${state})
      on conflict (attempt_id) do update set state = excluded.state, updated_at = now()
      where exam_camera_status.state <> excluded.state or exam_camera_status.updated_at < now() - interval '45 seconds'`;
  }
  const events = Array.isArray(ctx.body?.events) ? ctx.body.events.slice(0, 20) : [];
  for (const ev of events) {
    const eid = typeof ev?.id === 'string' ? ev.id.slice(0, 64) : '';
    if (!eid || !KINDS.includes(ev.kind)) continue;
    const t = Number(ev.at);
    const at = new Date(Number.isFinite(t) ? Math.min(Date.now(), Math.max(+new Date(a.started_at), t)) : Date.now());
    if (ev.ended === true) {
      await db()`update exam_camera_events set ended_at = greatest(started_at, ${at}) where attempt_id = ${id} and client_event_id = ${eid} and ended_at is null`;
      continue;
    }
    const conf = Number(ev.confidence);
    await db()`insert into exam_camera_events(attempt_id, exam_id, user_id, client_event_id, kind, detail, confidence, started_at)
      select ${id}, ${a.exam_id}, ${a.user_id}, ${eid}, ${ev.kind}, ${typeof ev.detail === 'string' ? ev.detail.slice(0, 40) : null}, ${Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : null}, ${at}
      where (select count(*) from exam_camera_events where attempt_id = ${id}) < ${MAX_EVENTS}
      on conflict (attempt_id, client_event_id) do update set detail = excluded.detail, confidence = excluded.confidence, seen_at = null
      where exam_camera_events.kind = 'phone' and exam_camera_events.detail = 'suspect' and excluded.detail is null`; // từ "nghi" nâng lên "phát hiện"
  }
  return { available: true, required: await requiredFor(a.exam_id, a.user_id) };
});

// ---------- giáo viên ----------
route('GET', '/admin/exams/:id/camera', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  if (!(await available())) return { available: false, required: false, students: [], events: [] };
  const [s] = await db()`select required from exam_camera_settings where exam_id = ${id}`;
  const students = await db()`
    select u.id as user_id, coalesce(p.full_name, u.username) as full_name, p.seq_no, c.name as class_name, o.required as override, a.status as attempt_status, st.state, st.updated_at as state_at,
      (select count(*)::int from exam_camera_events e where e.exam_id = ${id} and e.user_id = u.id and e.kind = 'phone' and e.detail is distinct from 'suspect') as phone_count
    from users u left join student_profiles p on p.user_id = u.id left join classes c on c.id = p.class_id
      left join exam_camera_overrides o on o.exam_id = ${id} and o.user_id = u.id
      left join lateral (select id, status from exam_attempts where exam_id = ${id} and user_id = u.id order by attempt_no desc limit 1) a on true
      left join exam_camera_status st on st.attempt_id = a.id
    where a.id is not null or (u.role = 'student' and u.status = 'approved' and p.class_id in (select class_id from exam_classes where exam_id = ${id}))
    order by c.name, p.seq_no`;
  const events = await db()`select e.id, e.user_id, e.kind, e.detail, e.confidence, e.started_at, e.ended_at, e.seen_at, coalesce(p.full_name, u.username) as full_name, p.seq_no, c.name as class_name
    from exam_camera_events e join users u on u.id = e.user_id left join student_profiles p on p.user_id = u.id left join classes c on c.id = p.class_id
    where e.exam_id = ${id} order by e.id desc limit 200`;
  return { available: true, required: !!s?.required, students, events, server_now: new Date().toISOString() };
});

/** Bật/tắt cho cả đề. Những bạn đã được tắt riêng (máy không đảm bảo) vẫn giữ nguyên là tắt. */
route('PUT', '/admin/exams/:id/camera', 'admin', async (ctx) => {
  await needTables();
  const id = uuid(ctx.params.id);
  const required = ctx.body?.required === true;
  await db().begin(async (tx) => {
    await tx`insert into exam_camera_settings(exam_id, required) values (${id}, ${required}) on conflict (exam_id) do update set required = excluded.required, updated_at = now()`;
    await tx`delete from exam_camera_overrides where exam_id = ${id} and required`;
  });
  await logActivity(ctx, required ? 'camera.on' : 'camera.off', id);
  return { ok: true };
});

route('PUT', '/admin/exams/:id/camera/students/:userId', 'admin', async (ctx) => {
  await needTables();
  const id = uuid(ctx.params.id), userId = uuid(ctx.params.userId, 'Mã học sinh');
  if (typeof ctx.body?.required !== 'boolean') throw new HttpError(400, 'Thiếu trạng thái bật/tắt.');
  const required: boolean = ctx.body.required;
  await db()`insert into exam_camera_overrides(exam_id, user_id, required) values (${id}, ${userId}, ${required})
    on conflict (exam_id, user_id) do update set required = excluded.required, updated_at = now()`;
  await logActivity(ctx, required ? 'camera.on' : 'camera.off', id, { userId });
  return { ok: true };
});

/** Cảnh báo chưa xem của mọi bài đang thi; trang quản trị hỏi vài giây một lần. */
route('GET', '/admin/camera/alerts', 'admin', async () => {
  if (!(await available())) return { available: false, active: false, alerts: [] };
  const [{ active }] = await db()`select exists (select 1 from exam_attempts a
      left join exam_camera_settings s on s.exam_id = a.exam_id left join exam_camera_overrides o on o.exam_id = a.exam_id and o.user_id = a.user_id
    where a.status = 'in_progress' and coalesce(o.required, s.required, false)) as active`;
  const alerts = await db()`select e.id, e.exam_id, e.kind, e.detail, e.confidence, e.started_at, e.ended_at, coalesce(p.full_name, u.username) as full_name, p.seq_no, c.name as class_name, x.title
    from exam_camera_events e join users u on u.id = e.user_id join exams x on x.id = e.exam_id left join student_profiles p on p.user_id = u.id left join classes c on c.id = p.class_id
    where e.seen_at is null and e.created_at > now() - interval '3 hours' order by e.id desc limit 30`;
  return { available: true, active, alerts };
});

route('POST', '/admin/camera/alerts/seen', 'admin', async (ctx) => {
  await needTables();
  const ids = (Array.isArray(ctx.body?.ids) ? ctx.body.ids : []).map(Number).filter((n: number) => Number.isSafeInteger(n) && n > 0).slice(0, 500);
  if (ids.length) await db()`update exam_camera_events set seen_at = now() where id = any(${ids}) and seen_at is null`;
  return { ok: true };
});
