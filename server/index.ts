import type { IncomingMessage, ServerResponse } from 'node:http';
import { dispatch, route } from './http.js';
import { resolveUser } from './auth.js';
import './routes/auth.js';
import './routes/practice.js';
import './routes/exam.js';
import './routes/admin.js';
import './routes/admin-bank.js';
import './routes/admin-exams.js';
import './routes/camera.js';

route('GET', '/health', 'none', async () => ({ ok: true, time: new Date().toISOString(), db: !!process.env.DATABASE_URL, secret: (process.env.SESSION_SECRET || '').length >= 32, admin: !!process.env.ADMIN_USERNAME }));

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return dispatch(req, res, resolveUser);
}
