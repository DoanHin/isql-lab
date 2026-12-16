import type { IncomingMessage } from 'node:http';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { db } from './db.js';
import { HttpError, type SessionUser } from './http.js';

const COOKIE = 'isql_session';
const MAX_AGE = 60 * 60 * 12; // 12 giờ

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new HttpError(500, 'Máy chủ chưa cấu hình SESSION_SECRET (tối thiểu 32 ký tự).');
  return new TextEncoder().encode(s);
}

export function adminUsername() {
  return (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
}

export async function hashPassword(p: string) { return bcrypt.hash(p, 10); }
export async function verifyPassword(p: string, h: string) { return bcrypt.compare(p, h); }

export async function issueSession(userId: string, role: string, sv: number) {
  const token = await new SignJWT({ role, sv })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const secure = process.env.NODE_ENV === 'production' || !!process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax${secure}`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`;
}

function readCookie(req: IncomingMessage, name: string) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export async function resolveUser(req: IncomingMessage): Promise<SessionUser | null> {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  let payload: any;
  try { ({ payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })); } catch { return null; }
  const [u] = await db()`
    select u.id, u.username, u.role, u.status, u.session_version, p.full_name, p.class_id, c.name as class_name, p.seq_no
    from users u left join student_profiles p on p.user_id = u.id left join classes c on c.id = p.class_id
    where u.id = ${payload.sub}`;
  if (!u || u.session_version !== payload.sv) return null;
  if (u.role === 'student' && u.status !== 'approved') return null;
  if (u.role === 'admin' && u.username.toLowerCase() !== adminUsername()) return null;
  return { id: u.id, username: u.username, role: u.role, status: u.status, full_name: u.full_name, class_id: u.class_id, class_name: u.class_name, seq_no: u.seq_no };
}
