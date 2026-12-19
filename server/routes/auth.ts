import { db } from '../db.js';
import { route, HttpError, str, int } from '../http.js';
import { adminUsername, clearSessionCookie, hashPassword, issueSession, verifyPassword } from '../auth.js';
import { logActivity, rateLimit } from '../util.js';

let _dummy: Promise<string> | null = null;
const dummyHash = () => (_dummy ??= hashPassword('khong-ton-tai'));
const USERNAME_RE = /^[a-zA-Z0-9_.]{3,32}$/;

export function normalizeClassName(v: unknown): string {
  const name = String(v ?? '').normalize('NFC').replace(/\s+/g, '').toUpperCase();
  if (!name) throw new HttpError(400, 'Vui lòng nhập lớp.');
  if (name.length > 20 || !/^[\p{L}\p{N}._-]+$/u.test(name)) throw new HttpError(400, 'Tên lớp chỉ gồm chữ và số, ví dụ 11A1 (tối đa 20 ký tự).');
  return name;
}

route('GET', '/public/classes', 'none', async () => {
  return db()`select id, name from classes order by name`;
});

route('POST', '/auth/register', 'none', async (ctx) => {
  const b = ctx.body || {};
  const username = str(b.username, 'Tên đăng nhập', { min: 3, max: 32 }).toLowerCase();
  if (!USERNAME_RE.test(username)) throw new HttpError(400, 'Tên đăng nhập chỉ gồm chữ cái không dấu, chữ số, dấu chấm hoặc gạch dưới (3–32 ký tự).');
  if (username === adminUsername()) throw new HttpError(400, 'Tên đăng nhập này không được phép sử dụng.');
  const password = String(b.password ?? '');
  if (password.length < 8) throw new HttpError(400, 'Mật khẩu phải có tối thiểu 8 ký tự.');
  if (password.length > 128) throw new HttpError(400, 'Mật khẩu quá dài.');
  const fullName = str(b.fullName, 'Họ và tên', { min: 2, max: 100 });
  const seqNo = int(b.seqNo, 'Số thứ tự trong lớp', { min: 1, max: 999 });
  // Học sinh tự nhập tên lớp (ví dụ "11a1" → "11A1"); lớp chưa có sẽ được tạo mới.
  const className = b.className !== undefined ? normalizeClassName(b.className) : null;
  const legacyClassId = className === null ? int(b.classId, 'Lớp', { min: 1 }) : 0;
  // Cả phòng máy thường dùng chung một địa chỉ IP, nên giới hạn theo IP phải đủ rộng cho một khối lớp.
  await rateLimit(`register:${ctx.ip}`, 300, 3600, 'Bạn đã đăng ký quá nhiều lần. Vui lòng thử lại sau.');
  let classId = legacyClassId;
  if (className !== null) {
    await db()`insert into classes(name) values (${className}) on conflict (name) do nothing`;
    [{ id: classId }] = await db()`select id from classes where name = ${className}`;
  } else {
    const [cls] = await db()`select id from classes where id = ${classId}`;
    if (!cls) throw new HttpError(400, 'Lớp không tồn tại.');
  }
  const [dup] = await db()`select 1 from users where lower(username) = ${username}`;
  if (dup) throw new HttpError(409, 'Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác.');
  const seqTaken = async () => {
    const [c] = await db()`select name from classes where id = ${classId}`;
    return new HttpError(409, `STT ${seqNo} của lớp ${c?.name ?? ''} đã có bạn đăng ký. Mỗi bạn trong lớp chỉ có một STT, hãy kiểm tra lại STT của mình hoặc báo giáo viên.`);
  };
  const [taken] = await db()`select 1 from student_profiles where class_id = ${classId} and seq_no = ${seqNo} and holds_seq`;
  if (taken) throw await seqTaken();
  const hash = await hashPassword(password);
  let user;
  try {
    user = await db().begin(async (tx) => {
      const [u] = await tx`insert into users(username, password_hash, role, status) values (${username}, ${hash}, 'student', 'pending') returning id`;
      await tx`insert into student_profiles(user_id, full_name, class_id, seq_no) values (${u.id}, ${fullName}, ${classId}, ${seqNo})`;
      return u;
    });
  } catch (e: any) {
    // Hai bạn bấm đăng ký cùng lúc: chỉ mục duy nhất trong CSDL chặn bạn thứ hai.
    if (e?.code === '23505' && String(e?.constraint_name || e?.message).includes('class_seq')) throw await seqTaken();
    throw e;
  }
  await logActivity(ctx, 'student.register', username, { fullName, classId, seqNo }, user.id);
  return { ok: true, message: 'Đăng ký thành công. Tài khoản đang chờ giáo viên phê duyệt.' };
});

route('POST', '/auth/login', 'none', async (ctx) => {
  const b = ctx.body || {};
  const username = str(b.username, 'Tên đăng nhập', { max: 64 }).toLowerCase();
  const password = String(b.password ?? '');
  const mode = b.mode === 'admin' ? 'admin' : 'student';
  await rateLimit(`login:${ctx.ip}:${username}`, 8, 600, 'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.');
  const [u] = await db()`select id, username, password_hash, role, status, session_version from users where lower(username) = ${username}`;
  const bad = () => new HttpError(401, 'Tên đăng nhập hoặc mật khẩu không đúng.');
  if (!u) { await verifyPassword(password, await dummyHash()); throw bad(); }
  if (!(await verifyPassword(password, u.password_hash))) { await logActivity(ctx, 'login.failed', username, { mode }, u.id); throw bad(); }
  if (mode === 'admin') {
    if (u.role !== 'admin' || u.username.toLowerCase() !== adminUsername()) throw new HttpError(403, 'Tài khoản này không có quyền quản trị.');
  } else {
    if (u.role === 'admin') throw new HttpError(400, 'Đây là tài khoản quản trị. Vui lòng dùng nút "Quản trị" để đăng nhập.');
    if (u.status === 'pending') throw new HttpError(403, 'Tài khoản đang chờ giáo viên phê duyệt. Vui lòng quay lại sau.');
    if (u.status === 'rejected') throw new HttpError(403, 'Tài khoản đã bị từ chối. Vui lòng liên hệ giáo viên.');
    if (u.status === 'locked') throw new HttpError(403, 'Tài khoản đang bị khóa. Vui lòng liên hệ giáo viên.');
  }
  ctx.setCookie(await issueSession(u.id, u.role, u.session_version));
  await db()`update users set last_login_at = now() where id = ${u.id}`;
  await logActivity(ctx, mode === 'admin' ? 'admin.login' : 'student.login', u.username, null, u.id);
  return { ok: true, role: u.role };
});

route('POST', '/auth/logout', 'none', async (ctx) => {
  ctx.setCookie(clearSessionCookie());
  return { ok: true };
});

route('GET', '/auth/me', 'none', async (ctx) => {
  return { user: ctx.user };
});

route('POST', '/auth/change-password', 'user', async (ctx) => {
  const b = ctx.body || {};
  const current = String(b.currentPassword ?? '');
  const next = String(b.newPassword ?? '');
  const isAdmin = ctx.user!.role === 'admin';
  const min = isAdmin ? 10 : 8;
  if (next.length < min) throw new HttpError(400, `Mật khẩu mới phải có tối thiểu ${min} ký tự.`);
  if (isAdmin && (!/[A-Za-z]/.test(next) || !/\d/.test(next))) throw new HttpError(400, 'Mật khẩu quản trị phải gồm cả chữ và số.');
  await rateLimit(`chpw:${ctx.user!.id}`, 10, 600);
  const [u] = await db()`select password_hash from users where id = ${ctx.user!.id}`;
  if (!(await verifyPassword(current, u.password_hash))) throw new HttpError(400, 'Mật khẩu hiện tại không đúng.');
  const hash = await hashPassword(next);
  const [r] = await db()`update users set password_hash = ${hash}, session_version = session_version + 1, updated_at = now() where id = ${ctx.user!.id} returning role, session_version`;
  ctx.setCookie(await issueSession(ctx.user!.id, r.role, r.session_version));
  await logActivity(ctx, 'password.change', ctx.user!.username);
  return { ok: true, message: 'Đổi mật khẩu thành công.' };
});
