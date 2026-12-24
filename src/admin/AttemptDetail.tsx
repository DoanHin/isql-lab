import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { RefreshCw, SlidersHorizontal, Percent, Unlock, RotateCcw, Ban } from 'lucide-react';
import { get, post, fmtDate, fmtNum } from '../api';
import { Badge, ErrorBox, Field, Modal, PageLoading, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';

const SEC: Record<string, string> = { mcq: 'Trắc nghiệm', tf: 'Đúng/Sai', sql: 'SQL' };
const ACT: Record<string, string> = { warning: 'Cảnh báo', penalty_20: 'Trừ 20%', penalty_50: 'Trừ 50%', auto_submit: 'Khóa bài' };
const SIG: Record<string, string> = { visibility: 'Ẩn trang/chuyển tab', blur: 'Mất tiêu điểm ≥3 giây' };
const ADJ: Record<string, string> = { regrade: 'Chấm lại', score: 'Điều chỉnh điểm', penalty: 'Điều chỉnh mức trừ', void_violation: 'Hủy vi phạm', unlock: 'Mở lại bài', retake: 'Cho làm lại' };

export default function AttemptDetail({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged?: () => void }) {
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState<null | { kind: string; reason: string; value?: string }>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { if (!id) return; setErr(null); try { setD(await get(`/admin/attempts/${id}`)); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { setD(null); setForm(null); load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async () => {
    if (!form) return;
    setBusy(true);
    try {
      const a = d.attempt;
      if (form.kind === 'regrade') await post(`/admin/attempts/${id}/regrade`, { reason: form.reason });
      if (form.kind === 'adjust') await post(`/admin/attempts/${id}/adjust`, { reason: form.reason, manual_adjustment: Number(form.value) });
      if (form.kind === 'penalty') await post(`/admin/attempts/${id}/penalty`, { reason: form.reason, penalty_rate: Number(form.value) / 100 });
      if (form.kind === 'penalty_reset') await post(`/admin/attempts/${id}/penalty`, { reason: form.reason, reset: true });
      if (form.kind === 'reopen') await post(`/admin/attempts/${id}/reopen`, { reason: form.reason, minutes: Number(form.value) });
      if (form.kind === 'force') await post(`/admin/attempts/${id}/force-submit`, { reason: form.reason });
      if (form.kind === 'retake') await post(`/admin/exams/${a.exam_id}/retake`, { reason: form.reason, userId: a.user_id });
      if (form.kind.startsWith('void:')) await post(`/admin/violations/${form.kind.slice(5)}/void`, { reason: form.reason, voided: true });
      if (form.kind.startsWith('unvoid:')) await post(`/admin/violations/${form.kind.slice(7)}/void`, { reason: form.reason, voided: false });
      toast('Đã cập nhật.', 'success'); setForm(null); await load(); onChanged?.();
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const a = d?.attempt;
  const FORM_TITLE: Record<string, string> = { regrade: 'Chấm lại bài', adjust: 'Cộng/trừ điểm thủ công (thay thế giá trị cũ)', penalty: 'Đặt tỷ lệ trừ điểm do vi phạm (%)', penalty_reset: 'Khôi phục tỷ lệ trừ theo quy tắc tự động', reopen: 'Mở lại bài cho học sinh làm tiếp (số phút)', force: 'Thu bài ngay', retake: 'Cho phép làm lại thêm 1 lượt' };
  return (
    <Modal open={!!id} onClose={onClose} width="max-w-5xl" title={a ? `${a.full_name || a.username} · ${a.class_name || ''} · STT ${a.seq_no ?? '—'} · Mã đề ${a.variant_code}` : 'Chi tiết bài làm'}>
      {err ? <ErrorBox error={err} onRetry={load} /> : !d ? <PageLoading /> : (
        <div className="space-y-4 text-sm">
          <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {[['Trắc nghiệm', a.mcq_score], ['Đúng/Sai', a.tf_score], ['SQL', a.sql_score], ['Điểm bài làm', a.raw_score], ['Vi phạm', a.violation_count], ['Tỷ lệ trừ', `${fmtNum(Number(a.penalty_rate) * 100, 0)}%${a.penalty_override ? ' (GV)' : ''}`], ['Điều chỉnh', a.manual_adjustment], ['Điểm cuối', a.final_score]].map(([k, v]) => (
              <div key={String(k)} className="rounded-lg bg-slate-50 p-2"><div className="text-xs text-slate-500">{k}</div><div className="font-bold">{typeof v === 'number' || typeof v === 'string' && /^[\d.-]+$/.test(v) ? fmtNum(v) : v ?? '—'}</div></div>
            ))}
          </div>
          <div className="text-xs text-slate-500">Bắt đầu {fmtDate(a.started_at)} · Hạn {fmtDate(a.deadline_at)} · Nộp {fmtDate(a.submitted_at)} · Trạng thái: {a.status}{a.submit_type ? ` (${a.submit_type})` : ''}{d.database_name && ` · CSDL: ${d.database_name}`}</div>
          <div className="flex flex-wrap gap-2">
            {a.status !== 'in_progress' && <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'regrade', reason: 'Chấm lại' })}><RefreshCw className="h-4 w-4" /> Chấm lại</button>}
            <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'adjust', reason: '', value: String(a.manual_adjustment || 0) })}><SlidersHorizontal className="h-4 w-4" /> Điều chỉnh điểm</button>
            <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'penalty', reason: '', value: String(Math.round(Number(a.penalty_rate) * 100)) })}><Percent className="h-4 w-4" /> Đổi mức trừ</button>
            {a.penalty_override && <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'penalty_reset', reason: '' })}>Khôi phục mức trừ tự động</button>}
            {a.status === 'in_progress' ? <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'force', reason: '' })}><Ban className="h-4 w-4" /> Thu bài</button>
              : <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'reopen', reason: '', value: '10' })}><Unlock className="h-4 w-4" /> Mở lại bài</button>}
            <button className="btn-outline btn-sm" onClick={() => setForm({ kind: 'retake', reason: '' })}><RotateCcw className="h-4 w-4" /> Cho làm lại</button>
          </div>
          {form && <div className="rounded-lg border border-brand-200 bg-brand-50 p-3">
            <div className="mb-2 font-semibold">{form.kind.startsWith('void:') ? 'Hủy vi phạm (không tính lần này)' : form.kind.startsWith('unvoid:') ? 'Khôi phục vi phạm' : FORM_TITLE[form.kind]}</div>
            <div className="flex flex-wrap items-end gap-2">
              {form.value !== undefined && <Field label={form.kind === 'adjust' ? 'Số điểm cộng (âm để trừ)' : form.kind === 'penalty' ? 'Tỷ lệ trừ (%)' : 'Số phút'}><input className="input w-32" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>}
              <Field label="Lý do (bắt buộc, được lưu lịch sử)" className="flex-1"><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
              <button className="btn-outline" onClick={() => setForm(null)}>Hủy</button><button className="btn-primary" disabled={busy || form.reason.trim().length < 3} onClick={run}>{busy && <Spinner />} Xác nhận</button>
            </div>
          </div>}
          {d.violations.length > 0 && <div><div className="mb-1 font-semibold">Nhật ký rời trang</div>
            <table className="table-std"><thead><tr><th>Lần</th><th>Rời lúc</th><th>Quay lại</th><th>Thời lượng</th><th>Tín hiệu</th><th>Xử lý</th><th></th></tr></thead>
              <tbody>{d.violations.map((v: any) => <tr key={v.id} className={clsx(v.voided && 'opacity-50 line-through')}><td>{v.violation_no}</td><td>{fmtDate(v.left_at)}</td><td>{fmtDate(v.returned_at)}</td><td>{v.duration_ms != null ? `${Math.round(v.duration_ms / 1000)} giây` : '—'}</td><td>{SIG[v.signal] || v.signal}</td><td>{ACT[v.action] || v.action.replace(/^penalty_(\d+)$/, 'Trừ $1%')}</td>
                <td>{v.voided ? <button className="text-xs text-brand-600" onClick={() => setForm({ kind: 'unvoid:' + v.id, reason: '' })}>Khôi phục</button> : <button className="text-xs text-rose-600" onClick={() => setForm({ kind: 'void:' + v.id, reason: '' })}>Hủy vi phạm</button>}</td></tr>)}</tbody></table></div>}
          {d.adjustments.length > 0 && <div><div className="mb-1 font-semibold">Lịch sử điều chỉnh</div>
            <ul className="space-y-1 text-xs">{d.adjustments.map((x: any) => <li key={x.id}>{fmtDate(x.created_at)} · <b>{ADJ[x.kind] || x.kind}</b> · {x.reason} <span className="text-slate-400">{JSON.stringify(x.before)} → {JSON.stringify(x.after)}</span></li>)}</ul></div>}
          <div><div className="mb-1 font-semibold">Bài làm</div>
            <div className="space-y-2">{d.items.map((it: any) => (
              <div key={it.id} className="rounded-lg border p-3">
                <div className="mb-1 flex justify-between"><span className="font-medium text-brand-700">{SEC[it.section]} {it.position}</span><span className={clsx('font-semibold', it.is_correct ? 'text-emerald-600' : Number(it.score) > 0 ? 'text-amber-600' : 'text-rose-600')}>{it.score == null ? 'Chưa chấm' : `${fmtNum(it.score, 3)}/${fmtNum(it.points, 3)}`}</span></div>
                {it.section === 'mcq' && <><div>{it.snapshot.content}</div><div className="mt-1 text-xs">Chọn: <b>{it.answer?.choice || '—'}</b> · Đáp án: <b>{it.snapshot.options.find((o: any) => o.is_correct)?.label}</b> <span className="text-slate-400">(nhãn gốc trong ngân hàng)</span></div></>}
                {it.section === 'tf' && <><div>{it.snapshot.content}</div><div className="mt-1 grid gap-1 text-xs sm:grid-cols-2">{it.snapshot.statements.map((s: any) => { const m = it.answer?.statements?.[s.label]; return <div key={s.label} className={m === s.is_true ? 'text-emerald-700' : 'text-rose-700'}>{s.label}) {s.content} — đáp án {s.is_true ? 'Đ' : 'S'}, chọn {m === true ? 'Đ' : m === false ? 'S' : '—'}</div>; })}</div></>}
                {it.section === 'sql' && <><div className="font-medium">{it.snapshot.title}</div><div className="text-xs text-slate-600">{it.snapshot.prompt}</div>
                  <div className="mt-1 grid gap-2 md:grid-cols-2"><pre className="overflow-x-auto rounded bg-slate-900 p-2 font-mono text-xs text-slate-100">{it.sql || '(bỏ trống)'}</pre><pre className="overflow-x-auto rounded bg-slate-800 p-2 font-mono text-xs text-emerald-200">{it.snapshot.reference_sql}</pre></div>
                  <div className="mt-1 text-xs">Chạy thử {it.run_count || 0} lần · {it.detail?.error && <span className="text-rose-600">{it.detail.error} · </span>}{(it.detail?.tests || []).map((t: any, k: number) => <span key={k} className="mr-2">{t.ok ? '✅' : '❌'} {t.name}{!t.ok && t.message ? `: ${t.message}` : ''}</span>)}</div></>}
              </div>
            ))}</div></div>
          <div className="flex justify-end"><Badge>Mã lượt thi: {a.id}</Badge></div>
        </div>
      )}
    </Modal>
  );
}
