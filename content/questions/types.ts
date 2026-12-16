export type Level = 'NB' | 'TH' | 'VD';
/** [chủ đề, mức độ, câu hỏi, [A, B, C, D], đáp án đúng 0–3, giải thích] */
export type Mcq = [string, Level, string, [string, string, string, string], 0 | 1 | 2 | 3, string];
/** [chủ đề, mức độ, ngữ cảnh, [[nhận định, đúng?, giải thích] × 4]] */
export type Tf = [string, Level, string, [[string, boolean, string], [string, boolean, string], [string, boolean, string], [string, boolean, string]]];

/**
 * Phân bố lại vị trí đáp án đúng một cách xác định (không ngẫu nhiên theo lần chạy)
 * để đáp án không tập trung ở một chữ cái. Chỉ dùng cho câu có các phương án độc lập thứ tự.
 */
export function spreadAnswers(batch: Mcq[], seed = 1): Mcq[] {
  return batch.map((q, i) => {
    const target = ((i * 7 + seed * 3 + Math.floor(i / 4)) % 4) as 0 | 1 | 2 | 3;
    const opts = [...q[3]] as [string, string, string, string];
    const correct = opts[q[4]];
    const others = opts.filter((_, k) => k !== q[4]);
    const out = [...others.slice(0, target), correct, ...others.slice(target)] as [string, string, string, string];
    return [q[0], q[1], q[2], out, target, q[5]];
  });
}
