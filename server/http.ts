import type { IncomingMessage, ServerResponse } from 'node:http';

export class HttpError extends Error {
  constructor(public status: number, message: string, public data?: unknown) {
    super(message);
  }
}

export type Role = 'student' | 'admin';
export interface SessionUser {
  id: string;
  username: string;
  role: Role;
  status: string;
  full_name: string | null;
  class_id: number | null;
  class_name: string | null;
  seq_no: number | null;
}

export interface Ctx {
  req: IncomingMessage;
  res: ServerResponse;
  method: string;
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
  body: any;
  ip: string;
  user: SessionUser | null;
  setCookie: (c: string) => void;
}

export type Auth = 'none' | 'user' | 'student' | 'admin';
type Handler = (ctx: Ctx) => Promise<unknown>;
interface Route { method: string; re: RegExp; keys: string[]; auth: Auth; handler: Handler }

const routes: Route[] = [];

export function route(method: string, path: string, auth: Auth, handler: Handler) {
  const keys: string[] = [];
  const re = new RegExp('^' + path.replace(/:([a-zA-Z_]+)/g, (_m, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, re, keys, auth, handler });
}

export class FileResponse {
  constructor(public filename: string, public contentType: string, public data: Buffer) {}
}

async function readBody(req: IncomingMessage): Promise<any> {
  const pre = (req as any).body;
  if (pre !== undefined && pre !== null) {
    if (typeof pre === 'string') return pre ? JSON.parse(pre) : {};
    if (Buffer.isBuffer(pre)) return pre.length ? JSON.parse(pre.toString('utf8')) : {};
    return pre;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > 6 * 1024 * 1024) throw new HttpError(413, 'Dữ liệu gửi lên quá lớn (tối đa 6MB).');
    chunks.push(c as Buffer);
  }
  const s = Buffer.concat(chunks).toString('utf8');
  if (!s) return {};
  try { return JSON.parse(s); } catch { throw new HttpError(400, 'Dữ liệu gửi lên không hợp lệ.'); }
}

function send(res: ServerResponse, status: number, payload: unknown) {
  if (res.headersSent) return;
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function getIp(req: IncomingMessage) {
  const f = req.headers['x-forwarded-for'];
  return (Array.isArray(f) ? f[0] : f)?.split(',')[0].trim() || req.socket.remoteAddress || '';
}

export async function dispatch(req: IncomingMessage, res: ServerResponse, resolveUser: (req: IncomingMessage) => Promise<SessionUser | null>) {
  const url = new URL(req.url || '/', 'http://local');
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = (req.method || 'GET').toUpperCase();
  const cookies: string[] = [];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  try {
    let matched: Route | undefined; let m: RegExpMatchArray | null = null;
    for (const r of routes) {
      if (r.method !== method) continue;
      m = path.match(r.re);
      if (m) { matched = r; break; }
    }
    if (!matched || !m) throw new HttpError(404, 'Không tìm thấy chức năng yêu cầu.');
    // Chống CSRF: mọi yêu cầu thay đổi dữ liệu phải có header tùy chỉnh (trình duyệt không gửi được từ trang khác)
    if (method !== 'GET' && req.headers['x-requested-with'] !== 'isql') throw new HttpError(403, 'Yêu cầu không hợp lệ.');
    const params: Record<string, string> = {};
    matched.keys.forEach((k, i) => { params[k] = decodeURIComponent(m![i + 1]); });
    const user = matched.auth === 'none' && path.startsWith('/auth/login') ? null : await resolveUser(req);
    if (matched.auth !== 'none') {
      if (!user) throw new HttpError(401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      if (matched.auth === 'admin' && user.role !== 'admin') throw new HttpError(403, 'Chức năng chỉ dành cho quản trị viên.');
      if (matched.auth === 'student' && user.role !== 'student' && user.role !== 'admin') throw new HttpError(403, 'Không có quyền truy cập.');
    }
    const body = method === 'GET' ? {} : await readBody(req);
    const ctx: Ctx = { req, res, method, path, params, query: url.searchParams, body, ip: getIp(req), user, setCookie: (c) => cookies.push(c) };
    const out = await matched.handler(ctx);
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    if (out instanceof FileResponse) {
      res.statusCode = 200;
      res.setHeader('Content-Type', out.contentType);
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(out.filename)}`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(out.data);
      return;
    }
    send(res, 200, out ?? { ok: true });
  } catch (e: any) {
    if (cookies.length && !res.headersSent) res.setHeader('Set-Cookie', cookies);
    if (e instanceof HttpError) return send(res, e.status, { error: e.message, data: e.data });
    if (e?.code === '23505') return send(res, 409, { error: 'Dữ liệu bị trùng với bản ghi đã có.' });
    if (e?.code === '23503') return send(res, 409, { error: 'Dữ liệu đang được sử dụng ở nơi khác hoặc tham chiếu không hợp lệ.' });
    if (e?.code === '22P02') return send(res, 400, { error: 'Mã định danh không hợp lệ.' });
    console.error('[api error]', method, path, e);
    send(res, 500, { error: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
  }
}

// ---------- tiện ích kiểm tra dữ liệu ----------
export function str(v: unknown, name: string, opts: { min?: number; max?: number; optional?: boolean } = {}): string {
  if (v === undefined || v === null || v === '') {
    if (opts.optional) return '';
    throw new HttpError(400, `Thiếu thông tin: ${name}.`);
  }
  if (typeof v !== 'string' && typeof v !== 'number') throw new HttpError(400, `${name} không hợp lệ.`);
  const s = String(v).trim();
  if (opts.min && s.length < opts.min) throw new HttpError(400, `${name} phải có ít nhất ${opts.min} ký tự.`);
  if (s.length > (opts.max ?? 10000)) throw new HttpError(400, `${name} quá dài (tối đa ${opts.max ?? 10000} ký tự).`);
  return s;
}
export function int(v: unknown, name: string, opts: { min?: number; max?: number; optional?: boolean; def?: number } = {}): number {
  if (v === undefined || v === null || v === '') {
    if (opts.def !== undefined) return opts.def;
    if (opts.optional) return NaN;
    throw new HttpError(400, `Thiếu thông tin: ${name}.`);
  }
  const n = Number(v);
  if (!Number.isFinite(n) || Math.floor(n) !== n) throw new HttpError(400, `${name} phải là số nguyên.`);
  if (opts.min !== undefined && n < opts.min) throw new HttpError(400, `${name} phải ≥ ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max) throw new HttpError(400, `${name} phải ≤ ${opts.max}.`);
  return n;
}
export function num(v: unknown, name: string, opts: { min?: number; max?: number; def?: number } = {}): number {
  if ((v === undefined || v === null || v === '') && opts.def !== undefined) return opts.def;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new HttpError(400, `${name} phải là số.`);
  if (opts.min !== undefined && n < opts.min) throw new HttpError(400, `${name} phải ≥ ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max) throw new HttpError(400, `${name} phải ≤ ${opts.max}.`);
  return n;
}
export const isUuid = (s: unknown) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export function uuid(v: unknown, name = 'Mã'): string {
  if (!isUuid(v)) throw new HttpError(400, `${name} không hợp lệ.`);
  return v as string;
}
