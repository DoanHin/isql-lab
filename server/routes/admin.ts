import { normalizeClassName } from './auth.js';
import { db } from '../db.js';
import { route, HttpError, int, str, uuid, isUuid } from '../http.js';
import { hashPassword } from '../auth.js';
import { xlsxResponse } from '../excel.js';
import { getSetting, logActivity, setSetting, PRACTICE_DEFAULT } from '../util.js';
import { sweepExpired } from '../exam/engine.js';

const STATUS_LABEL: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Bị từ chối', locked: 'Đã khóa' };

// ---------- Tổng quan ----------
/** Cho các học sinh (không bị từ chối) giữ lại STT trong lớp; báo rõ nếu STT đã thuộc về bạn khác. */
async function seqClaim(tx: any, ids: string[]) {
  const clash = await tx`select p.full_name, p.seq_no, c.name as class_name, o.full_name as other
    from student_profiles p join classes c on c.id = p.class_id
    join student_profiles o on o.class_id = p.class_id and o.seq_no = p.seq_no and o.holds_seq and o.user_id <> p.user_id
    where p.user_id = any(${ids}) and not p.holds_seq`;
  const inBatch = await tx`select c.name as class_name, p.seq_no, string_agg(p.full_name, ', ') as names from student_profiles p join classes c on c.id = p.class_id
    where p.user_id = any(${ids}) and not p.holds_seq group by c.name, p.seq_no having count(*) > 1`;
  if (clash.length || inBatch.length) {
    const msg = [...clash.map((x: any) => `STT ${x.seq_no} lớp ${x.class_name} của ${x.full_name} đã thuộc về ${x.other}`),
      ...inBatch.map((x: any) => `STT ${x.seq_no} lớp ${x.class_name} bị trùng giữa: ${x.names}`)];
    throw new HttpError(409, `Không thể thực hiện vì STT bị trùng. ${msg.slice(0, 5).join('; ')}${msg.length > 5 ? '…' : ''}. Hãy sửa STT trước.`);
  }
  await tx`update student_profiles set holds_seq = true where user_id = any(${ids}) and not holds_seq`;
}

route('GET', '/admin/dashboard', 'admin', async () => {
  await sweepExpired();
  const [c] = await db()`select
    (select count(*)::int from users where role = 'student') as students,
    (select count(*)::int from users where role = 'student' and status = 'pending') as pending,
    (select count(*)::int from users where role = 'student' and status = 'approved') as approved,
    (select count(*)::int from users where role = 'student' and status = 'locked') as locked,
    (select count(*)::int from questions q where to_jsonb(q)->>'variant_of' is null and type = 'mcq') as mcq,
    (select count(*)::int from questions q where to_jsonb(q)->>'variant_of' is null and type = 'mcq' and status = 'active') as mcq_active,
    (select count(*)::int from questions q where to_jsonb(q)->>'variant_of' is null and type = 'tf') as tf,
    (select count(*)::int from questions q where to_jsonb(q)->>'variant_of' is null and type = 'tf' and status = 'active') as tf_active,
    (select count(*)::int from sql_tasks) as sql,
    (select count(*)::int from sql_tasks where status = 'active' and verified) as sql_active,
    (select count(*)::int from database_sets) as sets,
    (select count(*)::int from exams) as exams,
    (select count(*)::int from practice_sessions) + (select count(*)::int from practice_answers where sql_task_id is not null) as practice,
    (select count(*)::int from exam_attempts where status = 'in_progress') as in_exam`;
  const dist = await db()`select width_bucket(final_score / nullif(e.total_points, 0) * 10, 0, 10.0001, 10) as b, count(*)::int as n
    from exam_attempts a join exams e on e.id = a.exam_id where a.status <> 'in_progress' and a.final_score is not null group by b order by b`;
  const buckets = Array.from({ length: 10 }, (_, i) => ({ range: `${i}–${i + 1}`, count: dist.find((d) => d.b === i + 1)?.n || 0 }));
  const recent = await db()`select l.created_at, l.action, l.target, l.actor_role, coalesce(p.full_name, u.username) as who
    from activity_logs l left join users u on u.id = l.user_id left join student_profiles p on p.user_id = l.user_id order by l.created_at desc limit 12`;
  const byTopic = await db()`select t.name, count(q.id) filter (where q.type = 'mcq')::int as mcq, count(q.id) filter (where q.type = 'tf')::int as tf
    from topics t left join questions q on q.topic_id = t.id and to_jsonb(q)->>'variant_of' is null group by t.id order by t.sort_order`;
  return { counts: c, distribution: buckets, recent, byTopic };
});

// ---------- Học sinh ----------
route('GET', '/admin/students', 'admin', async (ctx) => {
  const q = (ctx.query.get('q') || '').trim().toLowerCase();
  const status = ctx.query.get('status') || '';
  const classId = Number(ctx.query.get('classId') || 0);
  return db()`select u.id, u.username, u.status, u.created_at, u.last_login_at, p.full_name, p.seq_no, p.class_id, c.name as class_name, p.approved_at, p.holds_seq
    from users u join student_profiles p on p.user_id = u.id join classes c on c.id = p.class_id
    where u.role = 'student'
      ${status ? db()`and u.status = ${status}` : db()``}
      ${classId ? db()`and p.class_id = ${classId}` : db()``}
      ${q ? db()`and (lower(p.full_name) like ${'%' + q + '%'} or lower(u.username) like ${'%' + q + '%'})` : db()``}
    order by c.name, p.seq_no, p.full_name limit 2000`;
});

route('POST', '/admin/students/approve', 'admin', async (ctx) => {
  const ids: string[] = (Array.isArray(ctx.body?.ids) ? ctx.body.ids : []).filter(isUuid);
  const action = ctx.body?.action;
  if (!ids.length) throw new HttpError(400, 'Chưa chọn tài khoản nào.');
  if (!['approve', 'reject', 'lock', 'unlock'].includes(action)) throw new HttpError(400, 'Thao tác không hợp lệ.');
  const status = action === 'approve' || action === 'unlock' ? 'approved' : action === 'reject' ? 'rejected' : 'locked';
  const r = await db().begin(async (tx) => {
    const rows = await tx`update users set status = ${status}, updated_at = now(), session_version = session_version + ${status === 'approved' ? 0 : 1}
      where id = any(${ids}) and role = 'student' returning id`;
    if (status === 'rejected') await tx`update student_profiles set holds_seq = false where user_id = any(${ids})`;
    else await seqClaim(tx, ids);
    return rows;
  });
  if (action === 'approve') await db()`update student_profiles set approved_at = now(), approved_by = ${ctx.user!.id} where user_id = any(${ids})`;
  await logActivity(ctx, `student.${action}`, `${r.length} tài khoản`, { ids });
  return { ok: true, updated: r.length };
});

route('PUT', '/admin/students/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const b = ctx.body || {};
  const fullName = str(b.full_name, 'Họ và tên', { min: 2, max: 100 });
  const seq = int(b.seq_no, 'STT', { min: 1, max: 999 });
  const classId = int(b.class_id, 'Lớp', { min: 1 });
  const username = str(b.username, 'Tên đăng nhập', { min: 3, max: 32 }).toLowerCase();
  if (!/^[a-z0-9_.]{3,32}$/.test(username)) throw new HttpError(400, 'Tên đăng nhập không hợp lệ.');
  await db().begin(async (tx) => {
    await tx`update users set username = ${username}, updated_at = now() where id = ${id} and role = 'student'`;
    await tx`update student_profiles set full_name = ${fullName}, seq_no = ${seq}, class_id = ${classId}, holds_seq = false where user_id = ${id}`;
    const [u] = await tx`select status from users where id = ${id}`;
    if (u && u.status !== 'rejected') await seqClaim(tx, [id]);
  });
  await logActivity(ctx, 'student.update', username, { fullName, seq, classId });
  return { ok: true };
});

route('POST', '/admin/students/:id/reset-password', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const pw = String(ctx.body?.password ?? '');
  if (pw.length < 8) throw new HttpError(400, 'Mật khẩu mới phải có tối thiểu 8 ký tự.');
  const [u] = await db()`update users set password_hash = ${await hashPassword(pw)}, session_version = session_version + 1, updated_at = now() where id = ${id} and role = 'student' returning username`;
  if (!u) throw new HttpError(404, 'Không tìm thấy học sinh.');
  await logActivity(ctx, 'student.reset_password', u.username);
  return { ok: true };
});

route('DELETE', '/admin/students/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [{ n }] = await db()`select count(*)::int as n from exam_attempts where user_id = ${id}`;
  if (n && ctx.query.get('force') !== '1') throw new HttpError(409, `Học sinh đã có ${n} lượt làm bài kiểm tra. Hãy khóa tài khoản thay vì xóa để giữ kết quả. (Nếu vẫn muốn xóa, chọn "Xóa cả kết quả".)`);
  const [u] = await db()`delete from users where id = ${id} and role = 'student' returning username`;
  if (!u) throw new HttpError(404, 'Không tìm thấy học sinh.');
  await logActivity(ctx, 'student.delete', u.username, { attempts: n });
  return { ok: true };
});

route('GET', '/admin/students/export', 'admin', async (ctx) => {
  const classId = Number(ctx.query.get('classId') || 0);
  const rows = await db()`select p.seq_no, c.name as class_name, p.full_name, u.username, u.status, u.created_at, u.last_login_at
    from users u join student_profiles p on p.user_id = u.id join classes c on c.id = p.class_id where u.role = 'student' ${classId ? db()`and p.class_id = ${classId}` : db()``}
    order by c.name, p.seq_no`;
  await logActivity(ctx, 'student.export', `${rows.length} học sinh`);
  return xlsxResponse('danh-sach-hoc-sinh.xlsx', [{
    name: 'Học sinh',
    columns: [{ header: 'STT', key: 'seq_no', width: 6 }, { header: 'Lớp', key: 'class_name', width: 10 }, { header: 'Họ và tên', key: 'full_name', width: 28 }, { header: 'Tên đăng nhập', key: 'username', width: 20 }, { header: 'Trạng thái', key: 'status', width: 14 }, { header: 'Ngày đăng ký', key: 'created_at', width: 20 }, { header: 'Đăng nhập gần nhất', key: 'last_login_at', width: 20 }],
    rows: rows.map((r) => ({ ...r, status: STATUS_LABEL[r.status], created_at: fmt(r.created_at), last_login_at: fmt(r.last_login_at) })),
  }]);
});

export function fmt(d: Date | string | null) {
  if (!d) return '';
  return new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
}

// ---------- Lớp & chủ đề ----------
route('GET', '/admin/classes', 'admin', async () => db()`select c.id, c.name, (select count(*)::int from student_profiles p where p.class_id = c.id) as students from classes c order by c.name`);
route('POST', '/admin/classes', 'admin', async (ctx) => {
  const name = normalizeClassName(ctx.body?.name);
  const [c] = await db()`insert into classes(name) values (${name}) returning *`;
  await logActivity(ctx, 'class.create', name);
  return c;
});
route('PUT', '/admin/classes/:id', 'admin', async (ctx) => {
  const name = normalizeClassName(ctx.body?.name);
  await db()`update classes set name = ${name} where id = ${int(ctx.params.id, 'Mã lớp')}`;
  return { ok: true };
});
route('DELETE', '/admin/classes/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã lớp');
  const [{ n }] = await db()`select count(*)::int as n from student_profiles where class_id = ${id}`;
  if (n) throw new HttpError(409, `Lớp đang có ${n} học sinh, không thể xóa.`);
  await db()`delete from classes where id = ${id}`;
  await logActivity(ctx, 'class.delete', String(id));
  return { ok: true };
});

route('GET', '/admin/topics', 'admin', async () => db()`select t.*, (select count(*)::int from questions q where q.topic_id = t.id) as questions from topics t order by sort_order, id`);
route('POST', '/admin/topics', 'admin', async (ctx) => {
  const b = ctx.body || {};
  const code = str(b.code, 'Mã chủ đề', { min: 1, max: 20 }).toUpperCase();
  const [t] = await db()`insert into topics(code, name, description, sort_order, is_active) values (${code}, ${str(b.name, 'Tên chủ đề', { max: 200 })}, ${str(b.description, 'Mô tả', { optional: true, max: 1000 })}, ${int(b.sort_order, 'Thứ tự', { def: 100 })}, ${b.is_active !== false}) returning *`;
  await logActivity(ctx, 'topic.create', code);
  return t;
});
route('PUT', '/admin/topics/:id', 'admin', async (ctx) => {
  const b = ctx.body || {};
  await db()`update topics set name = ${str(b.name, 'Tên chủ đề', { max: 200 })}, description = ${str(b.description, 'Mô tả', { optional: true, max: 1000 })}, sort_order = ${int(b.sort_order, 'Thứ tự', { def: 100 })}, is_active = ${b.is_active !== false} where id = ${int(ctx.params.id, 'Mã')}`;
  await logActivity(ctx, 'topic.update', String(ctx.params.id));
  return { ok: true };
});

// ---------- Cài đặt ----------
route('GET', '/admin/settings', 'admin', async () => ({
  solution_policy: await getSetting('solution_policy', { mode: 'after_attempts', attempts: 1 }),
  practice: await getSetting('practice', PRACTICE_DEFAULT),
  admin_username: process.env.ADMIN_USERNAME,
}));
route('PUT', '/admin/settings', 'admin', async (ctx) => {
  const p = ctx.body?.solution_policy;
  if (p) {
    if (!['always', 'after_attempts', 'after_correct', 'never'].includes(p.mode)) throw new HttpError(400, 'Chế độ xem lời giải không hợp lệ.');
    await setSetting('solution_policy', { mode: p.mode, attempts: Math.max(1, Math.min(20, Number(p.attempts) || 1)) });
  }
  const pr = ctx.body?.practice;
  if (pr) {
    await setSetting('practice', {
      mcq_open: pr.mcq_open !== false, tf_open: pr.tf_open !== false,
      mcq_count: Math.max(5, Math.min(50, Number(pr.mcq_count) || 20)), tf_count: Math.max(1, Math.min(20, Number(pr.tf_count) || 5)),
    });
  }
  await logActivity(ctx, 'settings.update', pr ? 'practice' : 'solution_policy', pr || p);
  return { ok: true };
});

// ---------- Nhật ký & thống kê luyện tập ----------
route('GET', '/admin/logs', 'admin', async (ctx) => {
  const role = ctx.query.get('role');
  const q = (ctx.query.get('q') || '').toLowerCase();
  return db()`select l.id, l.created_at, l.action, l.target, l.detail, l.ip, l.actor_role, u.username, p.full_name
    from activity_logs l left join users u on u.id = l.user_id left join student_profiles p on p.user_id = l.user_id
    where true ${role ? db()`and l.actor_role = ${role}` : db()``} ${q ? db()`and (lower(l.action) like ${'%' + q + '%'} or lower(coalesce(l.target, '')) like ${'%' + q + '%'} or lower(coalesce(u.username, '')) like ${'%' + q + '%'})` : db()``}
    order by l.created_at desc limit 500`;
});

route('GET', '/admin/practice-stats', 'admin', async (ctx) => {
  const classId = Number(ctx.query.get('classId') || 0);
  const cls = classId ? db()`and p.class_id = ${classId}` : db()``;
  // Gộp một lần theo học sinh (thay vì 6 truy vấn con cho mỗi học sinh) để chịu được ~700 học sinh.
  const students = await db()`with st as (
      select u.id, p.full_name, p.seq_no, c.id as class_id, c.name as class_name
        from users u join student_profiles p on p.user_id = u.id join classes c on c.id = p.class_id
       where u.role = 'student' and u.status = 'approved' ${cls}),
    ans as (
      select a.user_id,
             count(*) filter (where a.question_id is not null)::int as answered,
             count(*) filter (where a.question_id is not null and a.is_correct)::int as correct,
             count(distinct a.sql_task_id) filter (where a.is_correct and a.sql_task_id is not null)::int as sql_solved,
             count(*) filter (where a.sql_task_id is not null)::int as sql_checks,
             max(a.created_at) as last_active
        from practice_answers a where a.user_id in (select id from st) group by a.user_id),
    ses as (select user_id, count(*)::int as sessions from practice_sessions where completed and user_id in (select id from st) group by user_id)
    select st.*, coalesce(ses.sessions, 0) as sessions, coalesce(ans.answered, 0) as answered, coalesce(ans.correct, 0) as correct,
           coalesce(ans.sql_solved, 0) as sql_solved, coalesce(ans.sql_checks, 0) as sql_checks, ans.last_active
      from st left join ans on ans.user_id = st.id left join ses on ses.user_id = st.id
     order by st.class_name, st.seq_no`;
  const scope = db()`a.user_id in (select u.id from users u join student_profiles p on p.user_id = u.id where u.role = 'student' and u.status = 'approved' ${cls})`;
  const byTopic = await db()`select t.code, t.name, count(*)::int as answered, count(*) filter (where a.is_correct)::int as correct
    from practice_answers a join questions q on q.id = a.question_id join topics t on t.id = q.topic_id where ${scope} group by t.id order by t.sort_order`;
  const bySkill = await db()`select st.skill, count(*)::int as checks, count(*) filter (where a.is_correct)::int as correct
    from practice_answers a join sql_tasks st on st.id = a.sql_task_id where ${scope} group by st.skill order by st.skill`;
  const daily = await db()`with d as (select generate_series(date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') - interval '13 days', date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh'), interval '1 day') as day)
    select to_char(d.day, 'DD/MM') as day, count(a.id)::int as n, count(distinct a.user_id)::int as students
      from d left join practice_answers a on date_trunc('day', a.created_at at time zone 'Asia/Ho_Chi_Minh') = d.day and a.created_at > now() - interval '15 days' and ${scope}
     group by d.day order by d.day`;
  return { students, byTopic, bySkill, daily };
});
