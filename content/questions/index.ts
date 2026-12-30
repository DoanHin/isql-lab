import { MCQ_1 } from './mcq1.js';
import { MCQ_2 } from './mcq2.js';
import { MCQ_3 } from './mcq3.js';
import { MCQ_4 } from './mcq4.js';
import { MCQ_5 } from './mcq5.js';
import { TF_1 } from './tf1.js';
import { TF_2 } from './tf2.js';
import { TF_3 } from './tf3.js';
import { TF_4 } from './tf4.js';
import { MCQ_VARIANTS } from './bien-the-mcq.js';
import { TF_VARIANTS } from './bien-the-tf.js';
import { spreadAnswers, type Mcq, type Tf } from './types.js';

// Thêm các đợt câu hỏi mới vào cuối danh sách để giữ nguyên mã câu hỏi cũ.
export const MCQ_BATCHES: Mcq[][] = [MCQ_1, MCQ_2, MCQ_3, MCQ_4, MCQ_5];
export const TF_BATCHES: Tf[][] = [TF_1, TF_2, TF_3, TF_4];

function withCodes<T extends [string, ...unknown[]]>(batches: T[][], prefix: string) {
  const counter: Record<string, number> = {};
  return batches.flat().map((q) => {
    const t = q[0];
    counter[t] = (counter[t] || 0) + 1;
    return { code: `${prefix}-${t}-${String(counter[t]).padStart(3, '0')}`, q };
  });
}
export const ALL_MCQ = () => withCodes(MCQ_BATCHES as any, 'TN') as { code: string; q: Mcq }[];
export const ALL_TF = () => withCodes(TF_BATCHES as any, 'DS') as { code: string; q: Tf }[];

/** Phiên bản khác của câu gốc, mã = mã câu gốc + "-V2", "-V3"… Chỉ dùng khi ra đề, không đưa vào luyện tập. */
export type Variant = { code: string; parent: string } & ({ type: 'mcq'; q: Mcq } | { type: 'tf'; q: Tf });
export function ALL_VARIANTS(): Variant[] {
  const mcq = new Map(ALL_MCQ().map((x) => [x.code, x.q])), tf = new Map(ALL_TF().map((x) => [x.code, x.q]));
  const count = new Map<string, number>();
  const nextCode = (parent: string) => { const n = (count.get(parent) ?? 1) + 1; count.set(parent, n); return `${parent}-V${n}`; };
  const root = <T>(m: Map<string, T>, code: string): T => { const q = m.get(code); if (!q) throw new Error(`Phiên bản trỏ tới câu gốc không tồn tại: ${code}`); return q; };
  const mcqs = spreadAnswers(MCQ_VARIANTS.map(([p, content, opts, expl]): Mcq => { const g = root(mcq, `TN-${p}`); return [g[0], g[1], content, opts, 0, expl]; }));
  return [
    ...MCQ_VARIANTS.map(([p], i): Variant => ({ code: nextCode(`TN-${p}`), parent: `TN-${p}`, type: 'mcq', q: mcqs[i] })),
    ...TF_VARIANTS.map(([p, ctx, sts]): Variant => { const g = root(tf, `DS-${p}`); return { code: nextCode(`DS-${p}`), parent: `DS-${p}`, type: 'tf', q: [g[0], g[1], ctx ?? g[2], sts] }; }),
  ];
}
