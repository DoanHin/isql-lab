import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Radio, RotateCw, EyeOff } from 'lucide-react';
import { get, fmtDate, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, PageHeader, PageLoading, Stat } from '../ui/kit';
import CameraPanel from './CameraPanel';
import AttemptDetail from './AttemptDetail';

const ST: Record<string, [string, any]> = { in_progress: ['Đang làm', 'emerald'], submitted: ['Đã nộp', 'brand'], locked: ['Bị khóa', 'rose'] };

export default function Monitor() {
  const [sp, setSp] = useSearchParams();
  const exams = useApi<any[]>('/admin/exams');
  const examId = sp.get('exam') || '';
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const released = (exams.data || []).filter((e) => e.status === 'released');

  const load = async () => { if (!examId) return; try { setData(await get(`/admin/exams/${examId}/monitor`)); setErr(null); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { setData(null); load(); }, [examId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!auto || !examId) return; const t = setInterval(load, 10_000); return () => clearInterval(t); }, [auto, examId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!examId && released.length) setSp({ exam: (released.find((e) => e.phase === 'ongoing') || released[0]).id }, { replace: true }); }, [released.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = data ? new Date(data.server_now).getTime() : Date.now();
  const att = data?.attempts || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Giám sát phòng thi" desc="Cập nhật mỗi 10 giây. Giám sát rời trang chỉ là công cụ hỗ trợ – hãy xem xét trước khi xử lý."
        actions={<>
          <select className="input w-80" value={examId} onChange={(e) => setSp({ exam: e.target.value })}><option value="">— Chọn bài kiểm tra —</option>{released.map((e) => <option key={e.id} value={e.id}>{e.title} ({e.phase_label})</option>)}</select>
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Tự làm mới</label>
          <button className="btn-outline" onClick={load}><RotateCw className="h-4 w-4" /></button>
        </>} />
      {!examId ? <Empty text="Chưa có bài kiểm tra nào được phát hành." icon={<Radio className="h-8 w-8" />} /> : err ? <ErrorBox error={err} onRetry={load} /> : !data ? <PageLoading /> : <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Đang làm" tone="emerald" value={att.filter((a: any) => a.status === 'in_progress').length} />
          <Stat label="Đang rời trang" tone="rose" value={att.filter((a: any) => a.status === 'in_progress' && a.away).length} />
          <Stat label="Đã nộp" tone="brand" value={att.filter((a: any) => a.status === 'submitted').length} />
          <Stat label="Bị khóa" tone="rose" value={att.filter((a: any) => a.status === 'locked').length} />
          <Stat label="Chưa vào thi" tone="slate" value={data.notStarted.length} />
        </div>
        <CameraPanel examId={examId} />
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Mã đề</th><th>Trạng thái</th><th>Tiến độ</th><th>Còn lại</th><th>Vi phạm</th><th>Hoạt động cuối</th><th>Điểm</th></tr></thead>
          <tbody>{att.map((a: any) => {
            const left = a.status === 'in_progress' ? Math.max(0, new Date(a.deadline_at).getTime() - now) : 0;
            const stale = a.status === 'in_progress' && a.last_seen_at && now - new Date(a.last_seen_at).getTime() > 60_000;
            return (
              <tr key={a.id} className={clsx('cursor-pointer', a.away && a.status === 'in_progress' && 'bg-rose-50')} onClick={() => setDetail(a.id)}>
                <td>{a.class_name}</td><td>{a.seq_no}</td><td className="font-medium">{a.full_name || a.username}{a.attempt_no > 1 && <span className="text-xs text-slate-400"> (lượt {a.attempt_no})</span>}</td><td>{a.variant_code}</td>
                <td><Badge tone={ST[a.status][1]}>{ST[a.status][0]}</Badge>{a.away && a.status === 'in_progress' && <span className="ml-1 inline-flex items-center gap-1 text-xs text-rose-600"><EyeOff className="h-3 w-3" /> rời trang</span>}</td>
                <td>{a.answered_q}/{a.total_q}</td><td className="font-mono">{a.status === 'in_progress' ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` : '—'}</td>
                <td><span className={clsx('font-semibold', a.violation_count >= 3 ? 'text-rose-600' : a.violation_count ? 'text-amber-600' : '')}>{a.violation_count}</span> {Number(a.penalty_rate) > 0 && <span className="text-xs">(−{fmtNum(Number(a.penalty_rate) * 100, 0)}%)</span>}</td>
                <td className={clsx('text-xs', stale && 'text-amber-600')}>{fmtDate(a.last_seen_at)}{stale && ' (mất tín hiệu?)'}</td>
                <td>{a.final_score != null ? fmtNum(a.final_score) : '—'}</td>
              </tr>
            );
          })}</tbody></table>{!att.length && <Empty text="Chưa có học sinh vào thi." />}</div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-4"><div className="mb-2 font-semibold">Nhật ký rời trang gần nhất</div>
            {!data.violations.length ? <div className="text-sm text-slate-400">Chưa có.</div> : <ul className="max-h-80 divide-y overflow-y-auto text-sm">{data.violations.map((v: any) => <li key={v.id} className={clsx('py-1.5', v.voided && 'line-through opacity-50')}>{fmtDate(v.left_at)} · <b>{v.full_name}</b> ({v.class_name}) · lần {v.violation_no} · {v.returned_at ? `quay lại sau ${Math.round((v.duration_ms || 0) / 1000)} giây` : <span className="text-rose-600">chưa quay lại</span>}</li>)}</ul>}</div>
          <div className="card p-4"><div className="mb-2 font-semibold">Học sinh chưa vào thi ({data.notStarted.length})</div>
            <div className="flex max-h-80 flex-wrap gap-1 overflow-y-auto">{data.notStarted.map((s: any) => <span key={s.id} className="rounded bg-slate-100 px-2 py-0.5 text-xs">{s.class_name} · {s.seq_no}. {s.full_name}</span>)}</div></div>
        </div>
      </>}
      <AttemptDetail id={detail} onClose={() => setDetail(null)} onChanged={load} />
    </div>
  );
}
