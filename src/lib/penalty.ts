/** Mức trừ (0–1) ở từng lần rời trang. Lần cuối cùng trong danh sách là lần tự nộp và khóa bài. */
export const MAX_STEPS = 6;
export const DEFAULT_STEPS = [0, 0.2, 0.5, 0.5];
export function stepsOf(cfg: any): number[] {
  if (Array.isArray(cfg?.penalty_steps) && cfg.penalty_steps.length) return cfg.penalty_steps.map(Number);
  return [0, 0.2, 0.5, Number(cfg?.lock_penalty ?? 0.5)];
}
export const pct = (r: number) => `${Math.round(r * 100)}%`;
/** Đổi mức trừ một lần; các lần sau không được thấp hơn lần trước. */
export const setStep = (steps: number[], i: number, v: number) => steps.map((s, k) => (k === i ? v : k < i ? Math.min(s, v) : Math.max(s, v)));
/** Đổi số lần tối đa, giữ mức trừ của lần khóa bài. */
export function resizeSteps(steps: number[], n: number): number[] {
  const last = steps[steps.length - 1];
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? last : i < steps.length - 1 ? steps[i] : steps[steps.length - 2] ?? 0));
}
