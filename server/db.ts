import postgres from 'postgres';
import { HttpError } from './http.js';

let _sql: postgres.Sql | null = null;

export function db(): postgres.Sql {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new HttpError(500, 'Máy chủ chưa được cấu hình DATABASE_URL (kết nối Supabase/PostgreSQL).');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
  _sql = postgres(url, {
    // Mỗi phiên bản hàm Vercel giữ ít kết nối; Supabase pooler (cổng 6543) gom kết nối giữa các phiên bản.
    max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 3 : 10),
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: local ? false : 'require',
    onnotice: () => {},
    types: {
      numeric: { to: 1700, from: [1700], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) },
      bigint: { to: 20, from: [20], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) },
    },
  });
  return _sql;
}

export type Sql = postgres.Sql;
export type Tx = postgres.TransactionSql;

export async function closeDb() {
  if (_sql) await _sql.end({ timeout: 5 });
  _sql = null;
}
