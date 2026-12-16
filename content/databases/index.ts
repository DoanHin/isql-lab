import * as p1 from './part1.js';
import * as p2 from './part2.js';
import * as p3 from './part3.js';
import * as p4 from './part4.js';
import type { DbDef } from '../lib/dbdef.js';

const mods: Record<string, unknown>[] = [p1, p2, p3, p4];
export const ALL_DATABASES: DbDef[] = mods.flatMap((m) => Object.values(m) as DbDef[]);
