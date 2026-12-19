import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowLeft, Play, CheckCheck, RotateCcw, History, ChevronLeft, ChevronRight, Lightbulb, CheckCircle2, XCircle, Network, Table2 } from 'lucide-react';
import { get, post, LEVEL_LABEL } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, ErrorBox, Modal, PageLoading, Spinner, Tabs } from '../ui/kit';
import { useToast } from '../ui/toast';
import SqlEditor from '../components/SqlEditor';
import ResultView, { type RunResult } from '../components/ResultView';
import SchemaDiagram from '../components/SchemaDiagram';
import DataTables from '../components/DataTables';
import { editorSchema, tableLabels } from '../lib/schema';

export default function SqlWorkspace() {
  const { id } = useParams();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi<any>(`/practice/sql/sets/${id}`);
  const [idx, setIdx] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [run, setRun] = useState<RunResult | null>(null);
  const [check, setCheck] = useState<any>(null);
  const [busy, setBusy] = useState<'' | 'run' | 'check'>('');
  const [side, setSide] = useState<'data' | 'diagram'>('data');
  const [solution, setSolution] = useState<string | null>(null);
  const schema = useMemo(() => editorSchema(data?.diagram), [data]);
  const task = data?.tasks?.[idx];
  const sql = task ? drafts[task.id] ?? '' : '';

  useEffect(() => { setRun(null); setCheck(null); }, [idx]);
  useEffect(() => {
    if (!data) return;
    const d: Record<string, string> = {};
    for (const t of data.tasks) if (t.last_sql) d[t.id] = t.last_sql;
    setDrafts((x) => ({ ...d, ...x }));
  }, [data]);

  const setSql = (v: string) => task && setDrafts((d) => ({ ...d, [task.id]: v }));
  const doRun = useCallback(async () => {
    if (!sql.trim()) return toast('Hãy nhập câu lệnh SQL.', 'error');
    setBusy('run'); setCheck(null);
    try { setRun(await post('/practice/sql/run', { setId: Number(id), sql })); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(''); }
  }, [sql, id, toast]);
  const doCheck = async () => {
    if (!sql.trim()) return toast('Hãy nhập câu lệnh SQL.', 'error');
    setBusy('check');
    try {
      const r = await post('/practice/sql/check', { taskId: task.id, sql });
      setCheck(r);
      setData((d: any) => ({ ...d, tasks: d.tasks.map((t: any) => t.id === task.id ? { ...t, tries: t.tries + 1, solved: t.solved || r.ok, last_sql: sql } : t) }));
      if (!r.error) post('/practice/sql/run', { setId: Number(id), sql }).then(setRun).catch(() => {});
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const showSolution = async () => {
    try { const r = await get(`/practice/sql/tasks/${task.id}/solution`); setSolution(r.sql); } catch (e: any) { toast(e.message, 'error'); }
  };

  if (loading) return <PageLoading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.tasks.length) return <ErrorBox error="Bộ CSDL này chưa có bài tập đang mở." />;
  const solved = data.tasks.filter((t: any) => t.solved).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/app/practice/sql" className="btn-ghost btn-sm"><ArrowLeft className="h-4 w-4" /></Link>
          <div className="min-w-0"><div className="truncate text-lg font-bold">{data.name}</div><div className="text-xs text-slate-500">Đã giải {solved}/{data.tasks.length} bài · Dữ liệu được khôi phục về ban đầu trước mỗi lần chạy</div></div>
        </div>
        <div className="-mx-1 flex w-full gap-1 overflow-x-auto px-1 py-1 sm:w-auto sm:flex-wrap sm:overflow-visible">
          {data.tasks.map((t: any, i: number) => (
            <button key={t.id} title={t.title} onClick={() => setIdx(i)} className={clsx('h-9 w-9 shrink-0 rounded-md text-xs font-semibold sm:h-8 sm:w-8', i === idx && 'ring-2 ring-brand-500 ring-offset-1', t.solved ? 'bg-emerald-500 text-white' : t.tries ? 'bg-amber-100 text-amber-800' : 'border bg-white')}>{i + 1}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-400">{task.code}</span>
              <Badge tone="brand">{task.skill_label}</Badge><Badge>{LEVEL_LABEL[task.level]}</Badge>
              {task.solved ? <Badge tone="emerald">Đã giải</Badge> : task.tries ? <Badge tone="amber">Đã thử {task.tries} lần</Badge> : null}
            </div>
            <div className="font-semibold">Bài {idx + 1}. {task.title}</div>
            <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{task.prompt}</div>
          </div>
          <SqlEditor value={sql} onChange={setSql} onRun={doRun} tables={schema} height="200px" />
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <button className="btn-primary" disabled={!!busy} onClick={doRun}>{busy === 'run' ? <Spinner /> : <Play className="h-4 w-4" />} Chạy SQL</button>
              <button className="btn-teal" disabled={!!busy} onClick={doCheck}>{busy === 'check' ? <Spinner /> : <CheckCheck className="h-4 w-4" />} Kiểm tra<span className="hidden sm:inline"> đáp án</span></button>
              <div className="col-span-2 flex gap-2 sm:contents">
                <button className="btn-outline flex-1 px-2 sm:flex-none sm:px-4" onClick={() => { setSql(''); setRun(null); setCheck(null); }}><RotateCcw className="h-4 w-4" /> Làm lại</button>
                <button className="btn-outline flex-1 px-2 sm:flex-none sm:px-4" disabled={!task.last_sql} onClick={() => task.last_sql && setSql(task.last_sql)} title="Khôi phục câu lệnh đã kiểm tra gần nhất"><History className="h-4 w-4" /> Khôi phục</button>
                <button className="btn-outline flex-1 px-2 sm:flex-none sm:px-4" onClick={showSolution}><Lightbulb className="h-4 w-4" /> Lời giải</button>
              </div>
              <div className="col-span-2 flex gap-2 sm:ml-auto">
                <button className="btn-outline flex-1 sm:flex-none" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ChevronLeft className="h-4 w-4" /> Bài trước</button>
                <button className="btn-outline flex-1 sm:flex-none" disabled={idx === data.tasks.length - 1} onClick={() => setIdx(idx + 1)}>Bài sau <ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
          {check && (
            <div className={clsx('rounded-lg border p-4 text-sm', check.ok ? 'border-emerald-300 bg-emerald-50' : 'border-rose-200 bg-rose-50')}>
              <div className="flex items-center gap-2 font-semibold">{check.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <XCircle className="h-5 w-5 text-rose-600" />}
                {check.ok ? 'Chính xác! Câu lệnh cho kết quả đúng trên mọi bộ dữ liệu kiểm tra.' : `Chưa đúng – đạt ${check.passed}/${check.total} bộ dữ liệu kiểm tra.`}</div>
              {check.error && <div className="mt-2 text-rose-700">{check.error}</div>}
              <ul className="mt-2 space-y-1">
                {check.tests.map((t: any, i: number) => (
                  <li key={i} className="flex gap-2"><span>{t.ok ? '✅' : '❌'}</span><span><b>{t.isPublic ? 'Dữ liệu công khai' : `Bộ dữ liệu ẩn ${i}`}:</b> {t.message}</span></li>
                ))}
              </ul>
            </div>
          )}
          <div className="card min-w-0 overflow-x-auto p-3 sm:p-4"><div className="mb-2 text-sm font-semibold">Kết quả thực thi</div><ResultView result={run} /></div>
        </div>
        <div className="card min-w-0 p-3 sm:p-4 xl:sticky xl:top-20 xl:self-start">
          <div className="mb-3"><Tabs value={side} onChange={setSide} items={[{ id: 'data', label: <span className="flex items-center gap-1"><Table2 className="h-4 w-4" /> Dữ liệu các bảng</span> }, { id: 'diagram', label: <span className="flex items-center gap-1"><Network className="h-4 w-4" /> Sơ đồ quan hệ</span> }]} /></div>
          {side === 'data' ? <DataTables tables={data.tables} labels={tableLabels(data.diagram)} /> : <SchemaDiagram diagram={data.diagram} compact />}
        </div>
      </div>
      <Modal open={solution !== null} onClose={() => setSolution(null)} title="Lời giải tham khảo" width="max-w-2xl"
        footer={<><button className="btn-outline" onClick={() => setSolution(null)}>Đóng</button><button className="btn-primary" onClick={() => { setSql(solution || ''); setSolution(null); }}>Chép vào trình soạn</button></>}>
        <p className="mb-2 text-sm text-slate-500">Đây là một cách viết đúng. Câu lệnh khác vẫn được chấm đúng nếu cho cùng kết quả trên mọi bộ dữ liệu.</p>
        <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-sm text-slate-100">{solution}</pre>
      </Modal>
    </div>
  );
}
