import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { Clock, Flag, Send, ChevronLeft, ChevronRight, Play, Wifi, WifiOff, ShieldAlert, Lock, CheckCircle2, Save, Network, Table2 } from 'lucide-react';
import { api, get, post, put, fmtNum, ApiError } from '../api';
import { ErrorBox, Logo, Modal, PageLoading, Spinner, Tabs } from '../ui/kit';
import { useToast } from '../ui/toast';
import SqlEditor from '../components/SqlEditor';
import ResultView, { type RunResult } from '../components/ResultView';
import SchemaDiagram from '../components/SchemaDiagram';
import DataTables from '../components/DataTables';
import { editorSchema, tableLabels } from '../lib/schema';
import { useExamCamera } from '../camera/useExamCamera';
import { camera } from '../camera/engine';
import { CameraGate, CameraPill } from '../camera/StudentCamera';
import { createLeaveWatcher } from '../lib/leaveWatch';
import { pct, stepsOf } from '../lib/penalty';
import { initAudio, notify, startAlarm, stopAlarm, uid } from '../lib/alarm';

type Ans = { choice?: string | null; statements?: Record<string, boolean | null>; sql?: string; flagged?: boolean };
interface AQ { id: string; section: 'mcq' | 'tf' | 'sql'; position: number; points: number; display: any; answer: any; flagged: boolean; sql: string | null }
const SECTION_LABEL = { mcq: 'Phần I. Trắc nghiệm', tf: 'Phần II. Đúng/Sai', sql: 'Phần III. SQL' } as const;
const SAVE_EVERY = 15_000;

function isAnswered(q: AQ, a: Ans) {
  if (q.section === 'mcq') return !!a.choice;
  if (q.section === 'tf') return !!a.statements && Object.values(a.statements).some((v) => typeof v === 'boolean');
  return !!a.sql && a.sql.trim().length > 0;
}

export default function ExamRoom() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, Ans>>({});
  const dirty = useRef<Set<string>>(new Set());
  const answersRef = useRef(answers); answersRef.current = answers;
  const [idx, setIdx] = useState(0);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'offline' | 'pending'>('saved');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runs, setRuns] = useState<Record<string, RunResult | null>>({});
  const [running, setRunning] = useState(false);
  const [side, setSide] = useState<'data' | 'diagram'>('data');
  const [warning, setWarning] = useState<{ count: number; rate: number; message: string } | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const submittedRef = useRef(false);
  const localKey = `isql:pending:${id}`;

  const load = useCallback(async () => {
    try {
      const r = await get(`/attempts/${id}`);
      setOffset(new Date(r.server_now).getTime() - Date.now());
      setData(r);
      if (!r.finished) {
        const init: Record<string, Ans> = {};
        for (const q of r.questions as AQ[]) {
          init[q.id] = { flagged: q.flagged, ...(q.section === 'mcq' ? { choice: q.answer?.choice ?? null } : q.section === 'tf' ? { statements: q.answer?.statements ?? {} } : { sql: q.sql ?? '' }) };
        }
        // Bộ đệm tạm thời: những thay đổi chưa kịp gửi lên máy chủ (ví dụ mất mạng) được gửi lại.
        try {
          const pending = JSON.parse(localStorage.getItem(localKey) || '{}');
          for (const [k, v] of Object.entries(pending)) if (init[k]) { init[k] = { ...init[k], ...(v as Ans) }; dirty.current.add(k); }
        } catch { /* bỏ qua */ }
        setAnswers(init);
      }
    } catch (e: any) { setErr(e.message); }
  }, [id, localKey]);
  useEffect(() => { load(); }, [load]);

  const persistLocal = () => {
    const p: Record<string, Ans> = {};
    for (const k of dirty.current) p[k] = answersRef.current[k];
    try { if (Object.keys(p).length) localStorage.setItem(localKey, JSON.stringify(p)); else localStorage.removeItem(localKey); } catch { /* bỏ qua */ }
  };

  const save = useCallback(async () => {
    if (!dirty.current.size || submittedRef.current) return true;
    const keys = [...dirty.current];
    const items = keys.map((k) => ({ id: k, ...answersRef.current[k] }));
    setSaveState('saving');
    try {
      const r = await put(`/attempts/${id}/answers`, { items });
      // chỉ xóa khỏi hàng chờ những câu không bị sửa thêm trong lúc đang lưu
      items.forEach(({ id: k, ...v }) => { if (JSON.stringify(answersRef.current[k]) === JSON.stringify(v)) dirty.current.delete(k); });
      persistLocal();
      setOffset(new Date(r.server_now).getTime() - Date.now());
      setSaveState(dirty.current.size ? 'pending' : 'saved'); setLastSaved(new Date());
      return true;
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409) { toast(e.message, 'error'); localStorage.removeItem(localKey); load(); return false; }
      setSaveState('offline'); persistLocal();
      return false;
    }
  }, [id, load, localKey, toast]);

  const update = (qid: string, patch: Partial<Ans>) => {
    setAnswers((a) => ({ ...a, [qid]: { ...a[qid], ...patch } }));
    dirty.current.add(qid);
    setSaveState('pending');
    setTimeout(persistLocal, 0);
  };

  // lưu định kỳ + khi đổi câu
  useEffect(() => { const t = setInterval(save, SAVE_EVERY); return () => clearInterval(t); }, [save]);
  useEffect(() => { save(); }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = () => { setOnline(true); save(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [save]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);

  const inProgress = data && !data.finished;
  const deadline = data?.attempt?.deadline_at ? new Date(data.attempt.deadline_at).getTime() : 0;
  const remaining = inProgress ? Math.max(0, deadline - (now + offset)) : 0;

  const doSubmit = useCallback(async (auto: boolean) => {
    if (submittedRef.current) return;
    submittedRef.current = true; setSubmitting(true);
    const items = Object.entries(answersRef.current).map(([k, v]) => ({ id: k, ...v }));
    try {
      await post(`/attempts/${id}/submit`, { items, auto });
      localStorage.removeItem(localKey);
      stopAlarm();
      toast(auto ? 'Đã hết giờ. Hệ thống đã tự động nộp bài.' : 'Nộp bài thành công.', 'success');
      setConfirmSubmit(false);
      await load();
    } catch (e: any) {
      submittedRef.current = false;
      toast(e.message + (auto ? ' Hệ thống sẽ thử nộp lại.' : ''), 'error');
      if (auto) setTimeout(() => doSubmit(true), 5000);
    } finally { setSubmitting(false); }
  }, [id, load, localKey, toast]);

  useEffect(() => { if (inProgress && deadline && remaining <= 0) doSubmit(true); }, [inProgress, deadline, remaining, doSubmit]);

  // ---------------- camera (chỉ báo giáo viên, không trừ điểm) ----------------
  const { cam, need: camNeed, gate: camGate, skip: camSkip } = useExamCamera(id, !!inProgress);
  useEffect(() => { if (data?.finished) camera.stop(); }, [data?.finished]);

  // ---------------- giám sát rời trang ----------------
  const proctor = !!(inProgress && data.exam.proctoring_enabled);
  const outboxKey = `isql:vio:${id}`;
  const pendingKey = `isql:hidden:${id}`;
  const reloading = useRef(false);

  const flushViolations = useCallback(async () => {
    let box: any[] = [];
    try { box = JSON.parse(localStorage.getItem(outboxKey) || '[]'); } catch { box = []; }
    if (!box.length) return null;
    try {
      const r = await api(`/attempts/${id}/violations`, { method: 'POST', body: { events: box }, keepalive: true });
      const left = JSON.parse(localStorage.getItem(outboxKey) || '[]').filter((e: any) => !box.some((b) => b.id === e.id && b.kind === e.kind));
      localStorage.setItem(outboxKey, JSON.stringify(left));
      return r;
    } catch { return null; }
  }, [id, outboxKey]);

  const pushEvent = (ev: any) => {
    let box: any[] = [];
    try { box = JSON.parse(localStorage.getItem(outboxKey) || '[]'); } catch { box = []; }
    box.push(ev);
    localStorage.setItem(outboxKey, JSON.stringify(box));
  };

  const applyServer = useCallback((r: any) => {
    if (!r || r.ignored) return;
    setData((d: any) => d && !d.finished ? { ...d, attempt: { ...d.attempt, violation_count: r.violation_count, penalty_rate: r.penalty_rate } } : d);
    if (r.status && r.status !== 'in_progress') { submittedRef.current = true; localStorage.removeItem(localKey); load(); }
    return r;
  }, [load, localKey]);

  useEffect(() => {
    if (!proctor) return;
    flushViolations().then(applyServer);
    const iso = (t: number) => new Date(t + offset).toISOString();
    const watcher = createLeaveWatcher({
      touch: window.matchMedia('(pointer: coarse)').matches,
      newId: uid,
      isFocused: () => document.hasFocus(),
      isPrompting: () => camera.state === 'asking', // hộp xin quyền camera (tối đa 30 giây) không phải là rời trang
      savePending: (p) => { try { if (p) localStorage.setItem(pendingKey, JSON.stringify(p)); else localStorage.removeItem(pendingKey); } catch { /* bỏ qua */ } },
      onLeave: (e) => {
        pushEvent({ id: e.id, kind: 'leave', signal: e.signal, at: iso(e.at) });
        startAlarm();
        notify('iSQL Lab – Cảnh báo phòng thi', 'Bạn đã rời khỏi trang thi! Hãy quay lại ngay. Lần rời trang này đã được ghi nhận.');
        flushViolations().then(applyServer);
      },
      onReturn: async (e, at) => {
        pushEvent({ id: e.id, kind: 'return', at: iso(at) });
        const r = applyServer(await flushViolations());
        const count = r?.violation_count ?? (data?.attempt?.violation_count || 0) + 1;
        if (r && r.status && r.status !== 'in_progress') { stopAlarm(); return; }
        setWarning({ count, rate: Number(r?.penalty_rate ?? 0), message: r?.message || 'Bạn đã rời khỏi trang thi. Lần rời trang đã được ghi nhận và sẽ đồng bộ lên máy chủ khi có mạng.' });
      },
    });
    try { watcher.restore(JSON.parse(localStorage.getItem(pendingKey) || 'null')); } catch { /* bỏ qua */ }
    const onVis = () => {
      if (document.visibilityState === 'visible') watcher.visible();
      else if (!reloading.current && !submittedRef.current) watcher.hidden();
    };
    const onBlur = () => { if (document.visibilityState === 'visible' && !reloading.current && !submittedRef.current) watcher.blurred(); };
    const onFocus = () => { if (document.visibilityState === 'visible') watcher.focused(); };
    const onTouch = (e: TouchEvent) => { if (e.touches.length > 1) watcher.pinch(); };
    const onBeforeUnload = () => { reloading.current = true; };
    const onPageHide = () => { flushViolations(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('touchstart', onTouch, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouch, { passive: true, capture: true });
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    const sync = setInterval(() => flushViolations().then(applyServer), 20_000);
    window.addEventListener('online', () => flushViolations().then(applyServer));
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      watcher.stop();
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('touchstart', onTouch, { capture: true });
      window.removeEventListener('touchmove', onTouch, { capture: true });
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      clearInterval(sync);
    };
  }, [proctor]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopAlarm(), []);
  useEffect(() => { const h = () => initAudio(); window.addEventListener('pointerdown', h); return () => window.removeEventListener('pointerdown', h); }, []);

  const qs: AQ[] = data?.questions || [];
  const q = qs[idx];
  const schema = useMemo(() => editorSchema(data?.database?.diagram), [data?.database]);
  const answeredCount = qs.filter((x) => answers[x.id] && isAnswered(x, answers[x.id])).length;

  const runSql = useCallback(async () => {
    if (!q || q.section !== 'sql') return;
    const sql = answersRef.current[q.id]?.sql || '';
    if (!sql.trim()) return toast('Hãy nhập câu lệnh SQL.', 'error');
    setRunning(true);
    try { const r = await post(`/attempts/${id}/run`, { id: q.id, sql }); setRuns((x) => ({ ...x, [q.id]: r })); if (answersRef.current[q.id]?.sql === sql) { dirty.current.delete(q.id); persistLocal(); if (!dirty.current.size) { setSaveState('saved'); setLastSaved(new Date()); } } }
    catch (e: any) { toast(e.message, 'error'); if (e instanceof ApiError && e.status === 409) load(); }
    finally { setRunning(false); }
  }, [q, id, toast, load]);

  if (err) return <div className="mx-auto max-w-xl p-8"><ErrorBox error={err} /><Link to="/app/exams" className="btn-outline mt-4">Quay lại danh sách bài kiểm tra</Link></div>;
  if (!data) return <PageLoading text="Đang mở phòng thi..." />;

  if (data.finished) {
    const locked = data.attempt.status === 'locked';
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="card w-full max-w-lg p-8 text-center">
          {locked ? <Lock className="mx-auto h-14 w-14 text-rose-500" /> : <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />}
          <div className="mt-3 text-xl font-bold">{locked ? 'Bài thi đã bị kết thúc do vi phạm quy chế' : 'Bạn đã nộp bài'}</div>
          <div className="mt-1 text-sm text-slate-500">{data.exam.title} · Mã đề {data.attempt.variant_code}</div>
          {locked && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Bạn đã rời khỏi trang thi lần thứ {data.attempt.violation_count}. Bài thi đã tự động nộp và bị khóa, bạn không thể tiếp tục làm bài. Phần bài đã làm vẫn được chấm và áp dụng mức khấu trừ theo quy định. Nếu có lý do chính đáng, hãy liên hệ giáo viên.</p>}
          {data.score ? (
            <div className="mt-5 rounded-xl bg-brand-50 p-4">
              <div className="text-sm text-slate-600">Điểm cuối cùng</div>
              <div className="text-4xl font-bold text-brand-700">{fmtNum(data.score.final_score)}<span className="text-lg text-slate-500">/{fmtNum(data.exam.total_points)}</span></div>
              {Number(data.score.penalty_rate) > 0 && <div className="mt-1 text-xs text-rose-600">Điểm bài làm {fmtNum(data.score.raw_score)} · trừ {fmtNum(Number(data.score.penalty_rate) * 100, 0)}% do vi phạm</div>}
            </div>
          ) : <p className="mt-4 text-sm text-slate-600">Bài làm đã được lưu và chấm tự động trên máy chủ. Điểm sẽ hiển thị khi giáo viên công bố kết quả.</p>}
          <div className="mt-6 flex justify-center gap-2">
            <Link to="/app/exams" className="btn-primary">Về danh sách bài kiểm tra</Link>
            {data.score && <Link to={`/app/exams/review/${data.attempt.id}`} className="btn-outline">Xem chi tiết</Link>}
          </div>
        </div>
      </div>
    );
  }

  const mm = Math.floor(remaining / 60000), ss = Math.floor((remaining % 60000) / 1000);
  const low = remaining < 5 * 60_000;
  const a = answers[q.id] || {};
  const sections = (['mcq', 'tf', 'sql'] as const).filter((s) => qs.some((x) => x.section === s));
  const vc = data.attempt.violation_count;
  const steps = stepsOf(data.exam);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b bg-white shadow-sm">
        <div className="flex items-center gap-2 px-3 py-2 sm:gap-4 sm:px-4">
          <div className="hidden sm:block"><Logo size={30} /></div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold sm:text-base">{data.exam.title}</div>
            <div className="truncate text-xs text-slate-500"><span className="hidden sm:inline">{data.student.full_name} · Lớp {data.student.class_name ?? '—'} · </span>STT {data.student.seq_no ?? '—'} · Mã đề <b>{data.attempt.variant_code}</b></div>
          </div>
          <div className="hidden items-center gap-1 text-xs text-slate-500 md:flex">{!online || saveState === 'offline' ? <><WifiOff className="h-4 w-4 text-rose-500" /> Mất kết nối – đang lưu tạm, sẽ gửi lại</> : saveState === 'saving' ? <><Spinner /> Đang lưu...</> : saveState === 'pending' ? <><Save className="h-4 w-4 text-amber-500" /> Chưa lưu</> : <><Wifi className="h-4 w-4 text-emerald-500" /> Đã lưu {lastSaved ? lastSaved.toLocaleTimeString('vi-VN') : ''}</>}</div>
          {data.exam.proctoring_enabled && <div className={clsx('hidden md:flex', clsx('items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', vc === 0 ? 'bg-slate-100 text-slate-600' : vc === 1 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'))}><ShieldAlert className="h-4 w-4" /> Vi phạm: {vc}/{steps.length}</div>}
          {camNeed && <CameraPill cam={cam} />}
          <div className={clsx('flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-base font-bold sm:px-3 sm:py-1.5 sm:text-lg', low ? 'animate-pulse bg-rose-100 text-rose-700' : 'bg-brand-50 text-brand-700')}><Clock className="h-4 w-4 sm:h-5 sm:w-5" />{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
          <button className="btn-primary shrink-0 px-3 sm:px-4" onClick={() => { save(); setConfirmSubmit(true); }}><Send className="h-4 w-4" /> Nộp<span className="hidden sm:inline"> bài</span></button>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-1 text-[11px] text-slate-500 md:hidden">
          <div className="flex min-w-0 items-center gap-1 truncate">{!online || saveState === 'offline' ? <><WifiOff className="h-4 w-4 text-rose-500" /> Mất kết nối – đang lưu tạm, sẽ gửi lại</> : saveState === 'saving' ? <><Spinner /> Đang lưu...</> : saveState === 'pending' ? <><Save className="h-4 w-4 text-amber-500" /> Chưa lưu</> : <><Wifi className="h-4 w-4 text-emerald-500" /> Đã lưu {lastSaved ? lastSaved.toLocaleTimeString('vi-VN') : ''}</>}</div>
          <span className="shrink-0">Đã làm {answeredCount}/{qs.length}</span>
          {data.exam.proctoring_enabled && <div className={clsx('shrink-0', clsx('flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', vc === 0 ? 'bg-slate-100 text-slate-600' : vc === 1 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'))}><ShieldAlert className="h-4 w-4" /> Vi phạm: {vc}/{steps.length}</div>}
        </div>
        <div className="h-1 bg-slate-100"><div className="h-full bg-teal-500 transition-all" style={{ width: `${(answeredCount / qs.length) * 100}%` }} /></div>
      </header>

      <div className="flex flex-1 gap-4 p-3 sm:p-4">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="card sticky top-24 p-4">
            <div className="mb-2 text-sm font-semibold">Đã làm {answeredCount}/{qs.length} câu</div>
            {sections.map((s) => (
              <div key={s} className="mb-3">
                <div className="mb-1 text-xs font-medium text-slate-500">{SECTION_LABEL[s]}</div>
                <div className="grid grid-cols-6 gap-1">
                  {qs.map((x, i) => x.section !== s ? null : (
                    <button key={x.id} onClick={() => setIdx(i)} className={clsx('relative h-8 rounded text-xs font-semibold',
                      i === idx && 'ring-2 ring-brand-500 ring-offset-1',
                      answers[x.id] && isAnswered(x, answers[x.id]) ? 'bg-brand-600 text-white' : 'border bg-white text-slate-600')}>
                      {x.position}
                      {answers[x.id]?.flagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-3 space-y-1 border-t pt-3 text-xs text-slate-500">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-brand-600" /> Đã trả lời</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded border bg-white" /> Chưa trả lời</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-500" /> Đánh dấu xem lại</div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0 text-sm font-semibold text-brand-700">{SECTION_LABEL[q.section]} · Câu {q.position} <span className="font-normal text-slate-500">({fmtNum(q.points, 3)} điểm)</span></div>
            <button onClick={() => update(q.id, { flagged: !a.flagged })} className={clsx('btn-sm btn shrink-0', a.flagged ? 'bg-amber-100 text-amber-800' : 'btn-outline')}><Flag className="h-4 w-4" /> <span className="sm:hidden">{a.flagged ? 'Bỏ dấu' : 'Đánh dấu'}</span><span className="hidden sm:inline">{a.flagged ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}</span></button>
          </div>

          {q.section === 'mcq' && (
            <div className="card p-4 sm:p-5">
              <div className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed">{q.display.content}</div>
              <div className="mt-4 space-y-2">
                {q.display.options.map((o: any, i: number) => (
                  <button key={o.id} onClick={() => update(q.id, { choice: o.id })} className={clsx('flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition', a.choice === o.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300')}>
                    <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', a.choice === o.id ? 'bg-brand-600 text-white' : 'bg-slate-100')}>{'ABCD'[i]}</span>
                    <span className="whitespace-pre-wrap">{o.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {q.section === 'tf' && (
            <div className="card p-4 sm:p-5">
              <div className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed">{q.display.content}</div>
              <div className="mt-4 space-y-2">
                {q.display.statements.map((s: any) => {
                  const v = a.statements?.[s.id];
                  return (
                    <div key={s.id} className="flex flex-col gap-2 rounded-lg border border-slate-200 px-3 py-3 text-sm sm:flex-row sm:items-start sm:gap-3 sm:px-4">
                      <div className="flex flex-1 gap-2"><span className="font-bold">{s.id})</span><span className="flex-1 whitespace-pre-wrap">{s.text}</span></div>
                      <div className="flex shrink-0 gap-2 sm:gap-1">
                        {[true, false].map((b) => (
                          <button key={String(b)} onClick={() => update(q.id, { statements: { ...(a.statements || {}), [s.id]: v === b ? null : b } })}
                            className={clsx('flex-1 rounded-md border px-3 py-2 text-sm font-semibold sm:flex-none sm:py-1 sm:text-xs', v === b ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white')}>{b ? 'Đúng' : 'Sai'}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {q.section === 'sql' && (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-3">
                <div className="card p-4 sm:p-5">
                  <div className="font-semibold">{q.display.title}</div>
                  <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{q.display.prompt}</div>
                </div>
                <SqlEditor value={a.sql || ''} onChange={(v) => update(q.id, { sql: v })} onRun={runSql} tables={schema} height="220px" />
                <div className="flex items-center gap-2">
                  <button className="btn-primary shrink-0 whitespace-nowrap" disabled={running} onClick={runSql}>{running ? <Spinner /> : <Play className="h-4 w-4" />} Chạy thử</button>
                  <span className="text-xs text-slate-500">Chạy trên dữ liệu mẫu, không chấm điểm. Bài được chấm sau khi nộp, trên cả dữ liệu ẩn.</span>
                </div>
                <div className="card min-w-0 overflow-x-auto p-3 sm:p-4"><div className="mb-2 text-sm font-semibold">Kết quả chạy thử</div><ResultView result={runs[q.id] || null} /></div>
              </div>
              {data.database && (
                <div className="card min-w-0 p-3 sm:p-4 xl:sticky xl:top-24 xl:self-start">
                  <div className="mb-1 font-semibold">{data.database.name}</div>
                  <div className="mb-3"><Tabs value={side} onChange={setSide} items={[{ id: 'data', label: <span className="flex items-center gap-1"><Table2 className="h-4 w-4" /> Dữ liệu</span> }, { id: 'diagram', label: <span className="flex items-center gap-1"><Network className="h-4 w-4" /> Sơ đồ quan hệ</span> }]} /></div>
                  {side === 'data' ? <DataTables tables={data.database.tables} labels={tableLabels(data.database.diagram)} /> : <SchemaDiagram diagram={data.database.diagram} compact />}
                </div>
              )}
            </div>
          )}

          <div className="sticky bottom-0 z-20 -mx-3 mt-4 flex items-center justify-between gap-2 border-t bg-white/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ChevronLeft className="h-4 w-4" /> Câu trước</button>
            <div className="text-sm font-semibold text-slate-600 lg:hidden">{idx + 1}/{qs.length}</div>
            {idx < qs.length - 1 ? <button className="btn-outline" onClick={() => setIdx(idx + 1)}>Câu sau <ChevronRight className="h-4 w-4" /></button>
              : <button className="btn-primary" onClick={() => { save(); setConfirmSubmit(true); }}><Send className="h-4 w-4" /> Nộp bài</button>}
          </div>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5 lg:hidden">
            {qs.map((x, i) => <button key={x.id} onClick={() => setIdx(i)} className={clsx('relative h-10 rounded-md text-sm font-medium', i === idx && 'ring-2 ring-brand-500', answers[x.id] && isAnswered(x, answers[x.id]) ? 'bg-brand-600 text-white' : 'border bg-white')}>{i + 1}</button>)}
          </div>
        </main>
      </div>

      <Modal open={confirmSubmit} onClose={() => !submitting && setConfirmSubmit(false)} title="Xác nhận nộp bài"
        footer={<><button className="btn-outline" disabled={submitting} onClick={() => setConfirmSubmit(false)}>Tiếp tục làm bài</button><button className="btn-primary" disabled={submitting} onClick={() => doSubmit(false)}>{submitting && <Spinner />} Nộp bài</button></>}>
        <div className="space-y-2 text-sm">
          <p>Bạn đã trả lời <b>{answeredCount}/{qs.length}</b> câu.{answeredCount < qs.length && <span className="text-rose-600"> Còn {qs.length - answeredCount} câu chưa trả lời.</span>}</p>
          {qs.some((x) => answers[x.id]?.flagged) && <p className="text-amber-700">Bạn còn {qs.filter((x) => answers[x.id]?.flagged).length} câu đánh dấu xem lại.</p>}
          <p>Sau khi nộp, bạn <b>không thể sửa</b> bài làm.</p>
        </div>
      </Modal>

      {camGate && <CameraGate cam={cam} onSkip={camSkip} />}

      <Modal open={!!warning} onClose={() => {}} closable={false} tone={warning && warning.count >= 2 ? 'danger' : 'warning'} width="max-w-lg"
        title={<span className={clsx('flex items-center gap-2', warning && warning.count >= 2 ? 'text-rose-700' : 'text-amber-700')}><ShieldAlert className="h-5 w-5" /> Cảnh báo vi phạm quy chế – lần {warning?.count}</span>}
        footer={<button className={warning && warning.count >= 2 ? 'btn-danger' : 'btn-primary'} onClick={() => { stopAlarm(); setWarning(null); }}>Tôi đã hiểu, tiếp tục làm bài</button>}>
        {warning && (
          <div className="space-y-3 text-sm">
            <p className="text-base font-medium">{warning.message}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-100 p-3"><div className="text-xs text-slate-500">Số lần vi phạm</div><div className="text-2xl font-bold">{warning.count}/{steps.length}</div></div>
              <div className="rounded-lg bg-slate-100 p-3"><div className="text-xs text-slate-500">Mức trừ hiện tại</div><div className="text-2xl font-bold text-rose-600">{fmtNum(warning.rate * 100, 0)}%</div></div>
            </div>
            <p className="text-slate-600">Quy định tiếp theo: {warning.count + 1 >= steps.length ? `lần ${steps.length} bài thi sẽ tự động nộp và bị khóa.` : steps[warning.count] > 0 ? `lần ${warning.count + 1} trừ ${pct(steps[warning.count])} tổng điểm.` : `lần ${warning.count + 1} vẫn chỉ cảnh báo, lần ${steps.length} khóa bài.`}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
