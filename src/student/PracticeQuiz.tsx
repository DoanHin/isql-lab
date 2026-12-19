import { useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, XCircle, ChevronLeft, ChevronRight, Play, RotateCcw, Trophy } from 'lucide-react';
import { post, LEVEL_LABEL } from '../api';
import { useApi } from '../ui/useApi';
import { Link } from 'react-router-dom';
import { ArrowLeft, ListChecks, ToggleLeft, Lock } from 'lucide-react';
import { Badge, ErrorBox, PageHeader, PageLoading, Progress, Spinner } from '../ui/kit';
import { StudentHeader } from './StudentLayout';
import { useToast } from '../ui/toast';

interface Q { id: string; code: string; content: string; level: string; topic_name: string; options?: { id: string; text: string }[]; statements?: { id: string; text: string }[] }

export default function PracticeQuiz({ kind }: { kind: 'mcq' | 'tf' }) {
  const toast = useToast();
  const topics = useApi<any[]>('/practice/topics');
  const settings = useApi<any>('/practice/settings');
  const [sel, setSel] = useState<number[]>([]);
  const [level, setLevel] = useState('');
  const [count, setCount] = useState(kind === 'mcq' ? 10 : 5);
  const [session, setSession] = useState<{ sessionId: string; questions: Q[] } | null>(null);
  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState<Record<string, any>>({});
  const [feedback, setFeedback] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<any>(null);

  const start = async () => {
    setBusy(true);
    try {
      const r = await post('/practice/start', { kind, topicIds: sel });
      setSession(r); setIdx(0); setChoice({}); setFeedback({}); setSummary(null);
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const submit = async (q: Q) => {
    const c = choice[q.id];
    if (kind === 'mcq' && !c) return toast('Hãy chọn một đáp án.', 'error');
    if (kind === 'tf' && (!c || Object.keys(c).length < 4)) return toast('Hãy chọn Đúng/Sai cho cả 4 ý.', 'error');
    setBusy(true);
    try {
      const r = await post(`/practice/sessions/${session!.sessionId}/answer`, kind === 'mcq' ? { questionId: q.id, choice: c } : { questionId: q.id, statements: c });
      setFeedback((f) => ({ ...f, [q.id]: r }));
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const finish = async () => {
    try { setSummary(await post(`/practice/sessions/${session!.sessionId}/finish`)); } catch (e: any) { toast(e.message, 'error'); }
  };
  const title = kind === 'mcq' ? 'Luyện tập trắc nghiệm 4 lựa chọn' : 'Luyện tập trắc nghiệm đúng/sai';

  if (!session) {
    const st = settings.data;
    const n = st ? (kind === 'mcq' ? st.mcq_count : st.tf_count) : null;
    const open = st ? (kind === 'mcq' ? st.mcq_open : st.tf_open) : true;
    const chapters = Array.from(new Set((topics.data || []).map((t) => t.chapter).filter(Boolean))) as string[];
    const pick = (ch: string | null) => setSel(ch === null ? [] : (topics.data || []).filter((t) => t.chapter === ch).map((t) => t.id));
    const selChapter = sel.length ? (topics.data || []).find((t) => t.id === sel[0])?.chapter : null;
    const chip = (on: boolean) => clsx('rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition', on ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-100 bg-slate-50 text-slate-700 hover:border-brand-200');
    return (
      <div className="mx-auto max-w-3xl">
        <Link to="/app/practice" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Luyện tập</Link>
        <StudentHeader icon={kind === 'mcq' ? <ListChecks /> : <ToggleLeft />} tone={kind === 'mcq' ? 'brand' : 'violet'} title={title}
          desc={n ? `Mỗi lượt gồm ${n} câu lấy ngẫu nhiên, ưu tiên câu bạn chưa làm.` : 'Mỗi lượt gồm các câu lấy ngẫu nhiên.'} />
        {topics.loading || settings.loading ? <PageLoading /> : topics.error ? <ErrorBox error={topics.error} onRetry={topics.reload} /> : !open ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-800"><Lock className="mx-auto mb-2 h-8 w-8" />Giáo viên chưa mở phần luyện tập này.</div>
        ) : (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div>
              <div className="mb-2 font-semibold text-slate-800">Phạm vi (không bắt buộc)</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button className={chip(!sel.length)} onClick={() => pick(null)}>Tất cả các bài</button>
                {chapters.map((ch) => <button key={ch} className={chip(selChapter === ch)} onClick={() => pick(ch)}>{ch}</button>)}
              </div>
            </div>
            <button className="btn-primary w-full rounded-xl py-3.5 text-base" disabled={busy} onClick={start}>{busy ? <Spinner /> : <Play className="h-5 w-5" />} Bắt đầu {n ? `${n} câu ngẫu nhiên` : ''}</button>
          </div>
        )}
      </div>
    );
  }

  const qs = session.questions;
  if (summary) {
    const pct = summary.total ? summary.score / summary.total : 0;
    return (
      <div className="mx-auto max-w-lg">
        <div className="card p-8 text-center">
          <Trophy className="mx-auto h-12 w-12 text-amber-500" />
          <div className="mt-3 text-xl font-bold">Hoàn thành phiên luyện tập</div>
          <div className="mt-4 text-4xl font-bold text-brand-700">{summary.correct}/{summary.total}</div>
          <div className="text-sm text-slate-500">câu đúng hoàn toàn · đã trả lời {summary.answered}/{summary.total} câu{kind === 'tf' && ` · điểm quy đổi ${summary.score.toFixed(2)}`}</div>
          <div className="mt-4"><Progress value={pct} tone="emerald" /></div>
          <div className="mt-6 flex justify-center gap-2">
            <button className="btn-outline" onClick={() => setSession(null)}><RotateCcw className="h-4 w-4" /> Chọn lại phạm vi</button>
            <button className="btn-primary" onClick={start}>Luyện tiếp</button>
          </div>
        </div>
      </div>
    );
  }
  const q = qs[idx];
  const fb = feedback[q.id];
  const answeredCount = Object.keys(feedback).length;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={title} desc={`Câu ${idx + 1}/${qs.length} · đã trả lời ${answeredCount}`} actions={<button className="btn-outline btn-sm" onClick={finish}>Kết thúc phiên</button>} />
      <div className="mb-3"><Progress value={answeredCount / qs.length} /></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex flex-wrap gap-2"><Badge tone="brand">{q.topic_name}</Badge><Badge>{LEVEL_LABEL[q.level]}</Badge><Badge tone="slate">{q.code}</Badge></div>
        <div className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-slate-900">{q.content}</div>
        {kind === 'mcq' ? (
          <div className="mt-4 space-y-2">
            {q.options!.map((o) => {
              const picked = choice[q.id] === o.id;
              const isRight = fb && fb.correctChoice === o.id;
              const isWrong = fb && picked && !fb.correct;
              return (
                <button key={o.id} disabled={!!fb} onClick={() => setChoice((c) => ({ ...c, [q.id]: o.id }))}
                  className={clsx('flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition',
                    isRight ? 'border-emerald-400 bg-emerald-50' : isWrong ? 'border-rose-400 bg-rose-50' : picked ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300')}>
                  <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', picked ? 'bg-brand-600 text-white' : 'bg-slate-100')}>{o.id}</span>
                  <span className="flex-1 whitespace-pre-wrap">{o.text}</span>
                  {isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}{isWrong && <XCircle className="h-5 w-5 text-rose-600" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {q.statements!.map((s) => {
              const v = choice[q.id]?.[s.id];
              const r = fb?.statements?.find((x: any) => x.id === s.id);
              return (
                <div key={s.id} className={clsx('rounded-lg border px-4 py-3 text-sm', r ? (r.ok ? 'border-emerald-300 bg-emerald-50' : 'border-rose-300 bg-rose-50') : 'border-slate-200')}>
                  <div className="flex items-start gap-3">
                    <span className="font-bold">{s.id})</span><span className="flex-1 whitespace-pre-wrap">{s.text}</span>
                    <div className="flex shrink-0 gap-1">
                      {[true, false].map((b) => (
                        <button key={String(b)} disabled={!!fb} onClick={() => setChoice((c) => ({ ...c, [q.id]: { ...(c[q.id] || {}), [s.id]: b } }))}
                          className={clsx('rounded-md border px-3 py-1 text-xs font-semibold', v === b ? (b ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-rose-600 bg-rose-600 text-white') : 'border-slate-300 bg-white')}>{b ? 'Đúng' : 'Sai'}</button>
                      ))}
                    </div>
                  </div>
                  {r && <div className="mt-2 pl-6 text-xs text-slate-600"><b>Đáp án: {r.correct ? 'Đúng' : 'Sai'}.</b> {r.explanation}</div>}
                </div>
              );
            })}
          </div>
        )}
        {fb && (
          <div className={clsx('mt-4 rounded-lg p-3 text-sm', fb.correct ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900')}>
            <div className="font-semibold">{fb.correct ? 'Chính xác!' : kind === 'mcq' ? `Chưa đúng. Đáp án đúng là ${fb.correctChoice}.` : `Bạn trả lời đúng ${fb.correctCount}/4 ý.`}</div>
            {fb.explanation && <div className="mt-1 whitespace-pre-wrap">{fb.explanation}</div>}
          </div>
        )}
        <div className="mt-5 flex items-center justify-between">
          <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ChevronLeft className="h-4 w-4" /> Câu trước</button>
          {!fb ? <button className="btn-primary" disabled={busy} onClick={() => submit(q)}>{busy && <Spinner />} Kiểm tra đáp án</button>
            : idx < qs.length - 1 ? <button className="btn-primary" onClick={() => setIdx(idx + 1)}>Câu tiếp theo <ChevronRight className="h-4 w-4" /></button>
            : <button className="btn-teal" onClick={finish}>Xem tổng kết</button>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {qs.map((x, i) => (
          <button key={x.id} onClick={() => setIdx(i)} className={clsx('h-8 w-8 rounded-md text-xs font-semibold', i === idx && 'ring-2 ring-brand-500', feedback[x.id] ? (feedback[x.id].correct ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white') : 'bg-white border')}>{i + 1}</button>
        ))}
      </div>
    </div>
  );
}
