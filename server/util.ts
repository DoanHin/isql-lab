import { db } from './db.js';
import { HttpError, type Ctx } from './http.js';

export async function logActivity(ctx: Ctx | null, action: string, target?: string | null, detail?: unknown, userId?: string | null) {
  try {
    await db()`insert into activity_logs(user_id, actor_role, action, target, detail, ip)
      values (${userId ?? ctx?.user?.id ?? null}, ${ctx?.user?.role ?? null}, ${action}, ${target ?? null}, ${detail === undefined ? null : db().json(detail as any)}, ${ctx?.ip ?? null})`;
  } catch (e) { console.error('log failed', e); }
}

/** Giới hạn tần suất dựa trên CSDL (đúng cả khi chạy nhiều instance serverless). */
export async function rateLimit(bucket: string, limit: number, windowSec: number, message = 'Bạn thao tác quá nhanh. Vui lòng chờ một chút rồi thử lại.') {
  const [r] = await db()`
    insert into rate_limits(bucket, window_start, hits) values (${bucket}, now(), 1)
    on conflict (bucket) do update set
      hits = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then 1 else rate_limits.hits + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSec}) then now() else rate_limits.window_start end
    returning hits`;
  // Thỉnh thoảng dọn các bộ đếm đã cũ để bảng không phình to theo thời gian.
  if (Math.random() < 0.005) db()`delete from rate_limits where window_start < now() - interval '1 day'`.catch(() => {});
  if (r.hits > limit) throw new HttpError(429, message);
}

export async function getSetting<T>(key: string, def: T): Promise<T> {
  const [r] = await db()`select value from app_settings where key = ${key}`;
  return (r?.value as T) ?? def;
}
export async function setSetting(key: string, value: unknown) {
  await db()`insert into app_settings(key, value, updated_at) values (${key}, ${db().json(value as any)}, now())
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function round(n: number, d = 2) { const f = 10 ** d; return Math.round((n + Number.EPSILON) * f) / f; }

export const LEVEL_LABEL: Record<string, string> = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng' };
export const SKILL_LABEL: Record<string, string> = {
  select: 'SELECT cơ bản', where: 'WHERE', where_combo: 'WHERE kết hợp (AND/OR)', order_by: 'ORDER BY',
  join: 'INNER JOIN', insert: 'INSERT INTO', update: 'UPDATE', delete: 'DELETE',
};

/** Cài đặt luyện tập lí thuyết: giáo viên mở/khóa và quy định số câu mỗi lượt. */
export const PRACTICE_DEFAULT = { mcq_open: true, tf_open: true, mcq_count: 20, tf_count: 5 };
export type PracticeSettings = typeof PRACTICE_DEFAULT;
