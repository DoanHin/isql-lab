import { MCQ_1 } from './mcq1.js';
import { MCQ_2 } from './mcq2.js';
import { MCQ_3 } from './mcq3.js';
import { MCQ_4 } from './mcq4.js';
import { MCQ_5 } from './mcq5.js';
import { TF_1 } from './tf1.js';
import { TF_2 } from './tf2.js';
import { TF_3 } from './tf3.js';
import { TF_4 } from './tf4.js';
import type { Mcq, Tf } from './types.js';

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
