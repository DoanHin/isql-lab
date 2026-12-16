import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowLeft } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageHeader, PageLoading, Stat } from '../ui/kit';
import { fmtNum } from '../api';

const SEC = { mcq: 'Trắc nghiệm', tf: 'Đúng/Sai', sql: 'SQL' } as Record<string, string>;

export function ScoreBox({ s }: { s: any }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Stat label="Điểm cuối cùng" value={fmtNum(s.final_score)} tone="brand" />
      <Stat label="Điểm bài làm" value={fmtNum(s.raw_score)} tone="slate" />
      {s.mcq_score !== undefined && <Stat label="Trắc nghiệm" value={fmtNum(s.mcq_score)} tone="teal" />}
      {s.tf_score !== undefined && <Stat label="Đúng/Sai" value={fmtNum(s.tf_score)} tone="teal" />}
      {s.sql_score !== undefined && <Stat label="SQL" value={fmtNum(s.sql_score)} tone="teal" />}
      <Stat label="Vi phạm / trừ" value={`${s.violation_count ?? 0} / ${fmtNum(Number(s.penalty_rate) * 100, 0)}%`} tone={Number(s.penalty_rate) > 0 ? 'rose' : 'slate'} />
    </div>
  );
}

export default function ExamReview() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi<any>(`/attempts/${id}/review`);
  if (loading) return <PageLoading />;
  if (error) return <div className="space-y-3"><ErrorBox error={error} onRetry={reload} /><Link to="/app/exams" className="btn-outline">Quay lại</Link></div>;
  return (
    <div className="space-y-5">
      <PageHeader title={data.title || 'Kết quả bài kiểm tra'} desc={data.published ? 'Kết quả đã được giáo viên công bố.' : 'Điểm tạm thời – giáo viên chưa công bố kết quả chính thức.'} actions={<Link to="/app/exams" className="btn-outline"><ArrowLeft className="h-4 w-4" /> Quay lại</Link>} />
      <ScoreBox s={data.score} />
      {Number(data.score.manual_adjustment) ? <div className="text-sm text-slate-600">Điều chỉnh của giáo viên: {fmtNum(data.score.manual_adjustment)} điểm</div> : null}
      {data.items ? data.items.map((it: any, i: number) => (
        <div key={i} className="card p-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-brand-700">{SEC[it.section]} · Câu {it.position}</span>
            <span className={clsx('font-semibold', Number(it.score) >= Number(it.points) - 1e-6 ? 'text-emerald-600' : Number(it.score) > 0 ? 'text-amber-600' : 'text-rose-600')}>{fmtNum(it.score, 3)}/{fmtNum(it.points, 3)} điểm</span>
          </div>
          {it.section === 'mcq' && <>
            <div className="whitespace-pre-wrap font-medium">{it.display.content}</div>
            <ul className="mt-2 space-y-1 text-sm">{it.display.options.map((o: any, k: number) => (
              <li key={o.id} className={clsx('rounded px-3 py-1.5', o.id === it.correct ? 'bg-emerald-50 text-emerald-800' : it.answer?.choice === o.id ? 'bg-rose-50 text-rose-800' : '')}>
                <b>{'ABCD'[k]}.</b> {o.text} {o.id === it.correct && '✓'} {it.answer?.choice === o.id && '(bạn chọn)'}</li>))}</ul>
          </>}
          {it.section === 'tf' && <>
            <div className="whitespace-pre-wrap font-medium">{it.display.content}</div>
            <ul className="mt-2 space-y-1 text-sm">{it.display.statements.map((s: any) => {
              const c = it.correct.find((x: any) => x.id === s.id); const mine = it.answer?.statements?.[s.id];
              return <li key={s.id} className={clsx('rounded px-3 py-1.5', mine === c.is_true ? 'bg-emerald-50' : 'bg-rose-50')}><b>{s.id})</b> {s.text} — Đáp án: <b>{c.is_true ? 'Đúng' : 'Sai'}</b>, bạn chọn: {mine === true ? 'Đúng' : mine === false ? 'Sai' : 'bỏ trống'}{c.explanation && <div className="text-xs text-slate-500">{c.explanation}</div>}</li>;
            })}</ul>
          </>}
          {it.section === 'sql' && <>
            <div className="font-medium">{it.display.title}</div><div className="text-sm text-slate-600">{it.display.prompt}</div>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div><div className="text-xs text-slate-500">Câu lệnh của bạn</div><pre className="overflow-x-auto rounded bg-slate-900 p-3 font-mono text-xs text-slate-100">{it.sql || '(bỏ trống)'}</pre></div>
              <div><div className="text-xs text-slate-500">Lời giải tham khảo</div><pre className="overflow-x-auto rounded bg-slate-800 p-3 font-mono text-xs text-emerald-200">{it.reference_sql}</pre></div>
            </div>
            <ul className="mt-2 text-sm">{(it.tests || []).map((t: any, k: number) => <li key={k}>{t.ok ? '✅' : '❌'} {t.name}: {t.message}</li>)}</ul>
          </>}
          {it.explanation && <div className="mt-2 rounded bg-slate-50 p-2 text-sm text-slate-600">{it.explanation}</div>}
        </div>
      )) : data.published && <div className="card p-5 text-sm text-slate-500">Giáo viên không công bố đáp án chi tiết cho bài kiểm tra này.</div>}
    </div>
  );
}
