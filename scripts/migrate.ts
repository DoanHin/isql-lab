import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { db, closeDb } from '../server/db.js';
import './env.js';

const dir = join(process.cwd(), 'supabase', 'migrations');
const sql = db();
await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
await sql`alter table schema_migrations enable row level security`;
const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(f)) { console.log('✓ đã áp dụng', f); continue; }
  console.log('→ áp dụng', f);
  await sql.begin(async (tx) => {
    await tx.unsafe(readFileSync(join(dir, f), 'utf8'));
    await tx`insert into schema_migrations(name) values (${f})`;
  });
}
console.log('Hoàn tất migration.');
await closeDb();
