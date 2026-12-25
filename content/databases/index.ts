import * as p1 from './part1.js';
import * as p2 from './part2.js';
import * as p3 from './part3.js';
import * as p4 from './part4.js';
import { BO_SUNG_WHERE_JOIN } from './bo-sung-where-join.js';
import type { DbDef, TaskDef } from '../lib/dbdef.js';

const mods: Record<string, unknown>[] = [p1, p2, p3, p4];
/** Mã câu bổ sung (BS01, BS02…) tách khỏi dãy số thứ tự để không trùng mã câu do giáo viên tự thêm. */
const boSung = (d: DbDef): TaskDef[] =>
  (BO_SUNG_WHERE_JOIN[d.code] ?? []).map((t, i) => ({ ...t, code: `SQL-${d.code}-BS${String(i + 1).padStart(2, '0')}` }));
export const ALL_DATABASES: DbDef[] = mods
  .flatMap((m) => Object.values(m) as DbDef[])
  .map((d) => ({ ...d, tasks: [...d.tasks, ...boSung(d)] }));
