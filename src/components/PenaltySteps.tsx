import { MAX_STEPS, pct, resizeSteps, setStep } from '../lib/penalty';

const RATES = [0, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1];
/** Chọn số lần rời trang thì khóa bài và mức trừ ở từng lần. */
export default function PenaltySteps({ steps, locked, onChange }: { steps: number[]; locked: boolean; onChange: (s: number[]) => void }) {
  return (
    <div className="ml-6 space-y-1.5 rounded-lg border bg-slate-50 p-3">
      <label className="flex items-center justify-between gap-2">Khóa bài khi rời trang đến lần thứ
        <select className="input w-20 py-1" disabled={locked} value={steps.length} onChange={(e) => onChange(resizeSteps(steps, Number(e.target.value)))}>{Array.from({ length: MAX_STEPS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
      {steps.map((r, i) => (
        <label key={i} className="flex items-center justify-between gap-2 text-slate-600">Lần {i + 1}{i === steps.length - 1 ? ' (tự nộp và khóa bài)' : ''}
          <select className="input w-36 py-1" disabled={locked} value={r} onChange={(e) => onChange(setStep(steps, i, Number(e.target.value)))}>
            {[...new Set([...RATES, r])].sort((x, y) => x - y).map((v) => <option key={v} value={v}>{v === 0 ? (i === steps.length - 1 ? 'Không trừ' : 'Chỉ cảnh báo') : `Trừ ${pct(v)}`}</option>)}</select></label>))}
      <div className="text-xs text-slate-500">{locked ? 'Đã có học sinh vào làm nên không đổi được mức xử lí của đề này.' : 'Mức trừ không cộng dồn. Đổi được cho đến khi có học sinh đầu tiên vào làm.'}</div>
    </div>
  );
}
