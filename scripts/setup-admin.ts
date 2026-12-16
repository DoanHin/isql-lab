/**
 * Thiết lập / đặt lại tài khoản quản trị DUY NHẤT.
 *   ADMIN_USERNAME=giaovien ADMIN_INITIAL_PASSWORD='MatKhauManh@2025' npm run setup:admin
 * Mật khẩu được băm bằng bcrypt trước khi lưu; không lưu mật khẩu gốc ở bất kỳ đâu.
 */
import './env.js';
import bcrypt from 'bcryptjs';
import { db, closeDb } from '../server/db.js';

const username = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
const password = process.env.ADMIN_INITIAL_PASSWORD || process.argv[2] || '';
if (!/^[a-z0-9_.]{3,32}$/.test(username)) { console.error('ADMIN_USERNAME không hợp lệ (3–32 ký tự a-z, 0-9, _ .)'); process.exit(1); }
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error('Mật khẩu quản trị phải dài tối thiểu 10 ký tự, gồm cả chữ và số.'); process.exit(1);
}
const sql = db();
const hash = await bcrypt.hash(password, 12);
const [existing] = await sql`select id, username from users where role = 'admin'`;
if (existing) {
  await sql`update users set username = ${username}, password_hash = ${hash}, status = 'approved', session_version = session_version + 1, updated_at = now() where id = ${existing.id}`;
  console.log(`Đã đặt lại mật khẩu cho tài khoản quản trị "${username}". Mọi phiên đăng nhập cũ đã bị hủy.`);
} else {
  await sql`insert into users(username, password_hash, role, status) values (${username}, ${hash}, 'admin', 'approved')`;
  console.log(`Đã tạo tài khoản quản trị "${username}".`);
}
await sql`insert into activity_logs(action, target, detail) values ('admin.setup', ${username}, ${sql.json({ via: 'cli' })})`;
console.log('Lưu ý: xóa biến ADMIN_INITIAL_PASSWORD khỏi tệp .env sau khi thiết lập.');
await closeDb();
