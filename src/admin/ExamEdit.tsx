import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowLeft, Save, Rocket, Undo2, Megaphone, Copy, Trash2, Plus, X, ShieldCheck, AlertTriangle, CheckCircle2, Radio, BarChart3, Wand2 } from 'lucide-react';
import { del, get, post, put, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, ErrorBox, Field, PageHeader, PageLoading, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';
import { DEFAULT_STEPS, MAX_STEPS, pct, resizeSteps, setStep, stepsOf } from '../lib/penalty';
import { KIND_LABEL, PHASE_TONE } from './ExamList';

interface Row { topicIds: number[]; level: string | null; count: number }
const toLocal = (d?: string | null) => { if (!d) return ''; const x = new Date(d); const p = (n: number) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
const fromLocal = (s: string) => (s ? new Date(s).toISOString() : null);

const EMPTY = () => ({
  title: '', description: '', kind: 'regular', class_ids: [] as number[], class_times: {} as Record<number, { open_at: string; close_at: string }>, open_at: '', close_at: '', duration_minutes: 45, access_code: '', max_attempts: 1, total_points: 10,
  config: { matrix: { mcq: [] as Row[], tf: [] as Row[], sql: { slots: [] as string[] } }, mcq_points: 2, tf_points: 3, sql_points: 5, tf_scoring: 'ladder', sql_scoring: 'proportional',
    shuffle_questions: true, shuffle_options: true, proctoring_enabled: true, penalty_steps: DEFAULT_STEPS, show_score_after_submit: false, show_answers_after_publish: true, allowed_database_set_ids: [] as number[] },
});

// Giáo viên tự đặt điểm từng phần, tổng luôn là 10; điểm mỗi câu = điểm phần ÷ số câu.
const TOTAL_POINTS = 10;
type PointKey = 'mcq_points' | 'tf_points' | 'sql_points';
const LV = ['NB', 'TH', 'VD'] as const;
const LV_SHORT: Record<string, string> = { NB: 'Biết', TH: 'Hiểu', VD: 'Vận dụng' };
const isGridRow = (r: Row) => r.topicIds.length === 1;
const perQ = (pts: number, n: number) => (n ? fmtNum(pts / n, 2) : '—');

function NumCell({ value, max, disabled, onChange, compact }: { value: number; max: number; disabled: boolean; onChange: (n: number) => void; compact?: boolean }) {
  const off = disabled || max === 0;
  return (
    <div className="flex items-center justify-center gap-1">
      <input type="number" min={0} max={max} disabled={off} value={value || ''} placeholder={max ? '0' : '–'}
        onChange={(e) => onChange(Math.max(0, Math.min(max, Math.floor(Number(e.target.value) || 0))))}
        className={clsx(compact ? 'h-8 w-10' : 'h-8 w-14', 'rounded-md border text-center text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50 disabled:text-slate-300',
          value > 0 ? 'border-brand-400 bg-brand-50 font-semibold text-brand-700' : 'border-slate-200')} />
      <span className={clsx(compact ? 'w-6' : 'w-8', 'text-left text-[11px] text-slate-400')}>/{max}</span>
    </div>
  );
}

function MatrixGrid({ mcq, tf, onChange, topics, disabled, nM, nT, pts }: {
  mcq: Row[]; tf: Row[]; onChange: (p: { mcq?: Row[]; tf?: Row[] }) => void; topics: any[]; disabled: boolean; nM: number; nT: number; pts: Record<PointKey, number>;
}) {
  const [lv, setLv] = useState(() => [...mcq, ...tf].some((r) => isGridRow(r) && r.level));
  const legacy = { mcq: mcq.filter((r) => !isGridRow(r)), tf: tf.filter((r) => !isGridRow(r)) };
  const get = (rows: Row[], tid: number, level: string | null) => rows.find((r) => isGridRow(r) && r.topicIds[0] === tid && (r.level || null) === level)?.count || 0;
  const set = (kind: 'mcq' | 'tf', tid: number, level: string | null, n: number) => {
    const rows = kind === 'mcq' ? mcq : tf;
    const rest = rows.filter((r) => !(isGridRow(r) && r.topicIds[0] === tid && (r.level || null) === level));
    onChange({ [kind]: n > 0 ? [...rest, { topicIds: [tid], level, count: n }] : rest });
  };
  const toggleLv = () => {
    const has = [...mcq, ...tf].some(isGridRow);
    if (has && !window.confirm('Đổi cách chia sẽ xóa số câu đã nhập trong bảng. Tiếp tục?')) return;
    onChange({ mcq: legacy.mcq, tf: legacy.tf });
    setLv(!lv);
  };
  const levels: (string | null)[] = lv ? [...LV] : [null];
  const bank = (t: any, kind: 'mcq' | 'tf', level: string | null) => (level ? Number(t[`${kind}_lv`]?.[level] || 0) : Number(t[kind] || 0));
  const groups: { chapter: string; items: any[] }[] = [];
  for (const t of topics) { const ch = t.chapter || 'Khác'; const g = groups.find((x) => x.chapter === ch); if (g) g.items.push(t); else groups.push({ chapter: ch, items: [t] }); }
  const colSum = (kind: 'mcq' | 'tf', level: string | null) => (kind === 'mcq' ? mcq : tf).filter((r) => isGridRow(r) && (r.level || null) === level).reduce((s, r) => s + r.count, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-slate-600">Gõ số câu muốn lấy ở từng bài. Ô trống = không lấy. Số xám là số câu đang có trong ngân hàng.</span>
        {!disabled && <label className="flex cursor-pointer items-center gap-2 text-slate-700"><input type="checkbox" checked={lv} onChange={toggleLv} /> Chia theo mức độ (Biết / Hiểu / Vận dụng)</label>}
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th rowSpan={lv ? 2 : 1} className="px-3 py-2 text-left font-semibold">Bài học</th>
              <th colSpan={levels.length} className="border-l px-2 py-2 font-semibold text-brand-700">Phần I · Trắc nghiệm</th>
              <th colSpan={levels.length} className="border-l px-2 py-2 font-semibold text-teal-700">Phần II · Đúng/Sai</th>
            </tr>
            {lv && <tr>{(['mcq', 'tf'] as const).flatMap((k) => LV.map((l, i) => <th key={k + l} className={clsx('px-1 pb-2 font-medium', i === 0 && 'border-l')}>{LV_SHORT[l]}</th>))}</tr>}
          </thead>
          <tbody>
            {groups.map((g) => (
              <Fragment key={g.chapter}>
                <tr className="bg-slate-50/60"><td colSpan={1 + levels.length * 2} className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{g.chapter}</td></tr>
                {g.items.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                    <td className="min-w-[230px] px-3 py-1.5 text-slate-800">{t.name}</td>
                    {(['mcq', 'tf'] as const).flatMap((k) => levels.map((l, i) => (
                      <td key={k + (l || '')} className={clsx(lv ? 'px-0.5 py-1.5' : 'px-1 py-1.5', i === 0 && 'border-l')}>
                        <NumCell value={get(k === 'mcq' ? mcq : tf, t.id, l)} max={bank(t, k, l)} disabled={disabled} compact={lv} onChange={(n) => set(k, t.id, l, n)} />
                      </td>
                    )))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
          <tfoot className="border-t bg-slate-50 text-xs font-semibold text-slate-700">
            {lv && <tr><td className="px-3 py-1.5 text-right font-normal text-slate-500">Theo mức độ</td>{(['mcq', 'tf'] as const).flatMap((k) => LV.map((l, i) => <td key={k + l} className={clsx('py-1.5 text-center', i === 0 && 'border-l')}>{colSum(k, l)}</td>))}</tr>}
            <tr>
              <td className="px-3 py-2 text-right">Tổng</td>
              <td colSpan={levels.length} className="border-l px-2 py-2 text-center text-brand-700">{nM} câu · {fmtNum(pts.mcq_points)} điểm · {perQ(pts.mcq_points, nM)} đ/câu</td>
              <td colSpan={levels.length} className="border-l px-2 py-2 text-center text-teal-700">{nT} câu · {fmtNum(pts.tf_points)} điểm · {perQ(pts.tf_points, nT)} đ/câu</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {(legacy.mcq.length > 0 || legacy.tf.length > 0) && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Đề này còn {legacy.mcq.length + legacy.tf.length} dòng ma trận kiểu cũ (gộp nhiều bài hoặc “tất cả chủ đề”), tổng {[...legacy.mcq, ...legacy.tf].reduce((s, r) => s + r.count, 0)} câu, vẫn được tính vào đề.
          {!disabled && <button className="ml-2 font-semibold underline" onClick={() => onChange({ mcq: mcq.filter(isGridRow), tf: tf.filter(isGridRow) })}>Xóa các dòng cũ</button>}
        </div>
      )}
    </div>
  );
}

function SectionTile({ n, title, pts, count, tone, onPts }: { n: string; title: string; pts: number; count: number; tone: string; onPts?: (v: number) => void }) {
  return (
    <div className={clsx('rounded-xl border p-3', tone)}>
      <div className="text-xs font-medium opacity-70">Phần {n}</div>
      <div className="font-semibold">{title}</div>
      <div className="mt-1 flex items-baseline gap-1">{onPts
        ? <input type="number" min={0} max={TOTAL_POINTS} step={0.25} aria-label={`Điểm phần ${title}`} value={pts} onFocus={(e) => e.target.select()}
            onChange={(e) => onPts(Math.max(0, Math.min(TOTAL_POINTS, Math.round((Number(e.target.value) || 0) * 100) / 100)))}
            className="w-24 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-2xl font-bold outline-none focus:ring-2 focus:ring-brand-200" />
        : <span className="text-2xl font-bold">{fmtNum(pts)}</span>}<span className="text-sm">điểm</span></div>
      <div className="text-xs opacity-80">{count ? `${count} câu · mỗi câu ${perQ(pts, count)} điểm` : 'Chưa có câu nào'}</div>
    </div>
  );
}

const nowLocal = (addMin = 0) => toLocal(new Date(Date.now() + addMin * 60000).toISOString());
/** Giờ làm bài từng lớp: để trống = theo giờ chung. "Mở ngay" mở cho lớp đó từ bây giờ và lưu luôn. */
function ClassTimes({ f, setF, classes, onOpenNow }: { f: any; setF: (x: any) => void; classes: any[]; onOpenNow: (next: any) => void }) {
  const rows = (classes as any[]).filter((c) => f.class_ids.includes(c.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi', { numeric: true }));
  const t = (id: number) => f.class_times?.[id] || { open_at: '', close_at: '' };
  const put = (id: number, p: any) => ({ ...f, class_times: { ...f.class_times, [id]: { ...t(id), ...p } } });
  const status = (id: number) => {
    const o = t(id).open_at || f.open_at, c = t(id).close_at || f.close_at, now = Date.now();
    if (!o || !c) return { label: 'Chưa đặt giờ', tone: 'bg-slate-100 text-slate-500' };
    if (now < +new Date(o)) return { label: 'Chưa mở', tone: 'bg-slate-100 text-slate-600' };
    if (now > +new Date(c)) return { label: 'Đã đóng', tone: 'bg-slate-200 text-slate-600' };
    return { label: 'Đang mở', tone: 'bg-emerald-100 text-emerald-700' };
  };
  return (
    <div className="md:col-span-4">
      <div className="label">Giờ làm bài của từng lớp</div>
      <div className="mb-2 text-xs text-slate-500">Mỗi lớp có thể mở vào giờ riêng. Ô để trống thì lớp đó dùng giờ mở/đóng chung ở trên. Bấm “Mở ngay” khi lớp vào phòng máy.</div>
      <div className="divide-y rounded-lg border">
        {rows.map((c) => { const st = status(c.id); const own = !!(t(c.id).open_at || t(c.id).close_at); return (
          <div key={c.id} className="flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 sm:w-32"><b className="text-sm">{c.name}</b><span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-semibold', st.tone)}>{st.label}</span></div>
            <div className="grid flex-1 grid-cols-2 gap-2">
              <label className="text-[11px] text-slate-500">Mở<input type="datetime-local" className="input mt-0.5 py-1 text-sm" value={t(c.id).open_at} onChange={(e) => setF(put(c.id, { open_at: e.target.value }))} /></label>
              <label className="text-[11px] text-slate-500">Đóng<input type="datetime-local" className="input mt-0.5 py-1 text-sm" value={t(c.id).close_at} onChange={(e) => setF(put(c.id, { close_at: e.target.value }))} /></label>
            </div>
            <div className="flex gap-1.5 sm:self-end">
              <button type="button" className="btn-teal btn-sm flex-1 sm:flex-none" onClick={() => onOpenNow(put(c.id, { open_at: nowLocal(), close_at: t(c.id).close_at && +new Date(t(c.id).close_at) > Date.now() ? t(c.id).close_at : nowLocal(Number(f.duration_minutes || 45) + 15) }))}>Mở ngay</button>
              {own && <button type="button" className="btn-ghost btn-sm" title="Bỏ giờ riêng, dùng giờ chung" onClick={() => setF(put(c.id, { open_at: '', close_at: '' }))}>Giờ chung</button>}
            </div>
          </div>); })}
      </div>
    </div>
  );
}

const RATES = [0, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1];
/** Chọn số lần rời trang thì khóa bài và mức trừ ở từng lần. */
function PenaltySteps({ steps, locked, onChange }: { steps: number[]; locked: boolean; onChange: (s: number[]) => void }) {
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

export default function ExamEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const toast = useToast();
  const meta = useApi<any>('/admin/exam-meta');
  const [f, setF] = useState<any>(isNew ? EMPTY() : null);
  const [exam, setExam] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [feas, setFeas] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState('');
  const timer = useRef<number>();

  const load = async () => {
    if (isNew) return;
    try {
      const e = await get(`/admin/exams/${id}`);
      setExam(e);
      setF({ title: e.title, description: e.description || '', kind: e.kind, class_ids: e.class_ids, class_times: Object.fromEntries(Object.entries<any>(e.class_times || {}).map(([k, t]) => [k, { open_at: toLocal(t.open_at), close_at: toLocal(t.close_at) }])), open_at: toLocal(e.open_at), close_at: toLocal(e.close_at), duration_minutes: e.duration_minutes, access_code: e.access_code || '', max_attempts: e.max_attempts, total_points: Number(e.total_points),
        config: { ...e.config, mcq_points: Number(e.config.mcq_points), tf_points: Number(e.config.tf_points), sql_points: Number(e.config.sql_points), penalty_steps: stepsOf(e.config), matrix: { mcq: e.config.matrix?.mcq || [], tf: e.config.matrix?.tf || [], sql: { slots: e.config.matrix?.sql?.slots || [] } }, allowed_database_set_ids: e.config.allowed_database_set_ids || [] } });
    } catch (e: any) { setErr(e.message); }
  };
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const body = (ff = f) => {
    const f = ff;
    const draft = !exam || exam.status === 'draft';
    const pts = draft ? { total_points: TOTAL_POINTS } : {};
    const class_times = Object.fromEntries(Object.entries<any>(f.class_times || {}).filter(([k, t]) => f.class_ids.includes(Number(k)) && (t.open_at || t.close_at)).map(([k, t]) => [k, { open_at: fromLocal(t.open_at), close_at: fromLocal(t.close_at) }]));
    return { ...f, ...pts, class_times, open_at: fromLocal(f.open_at), close_at: fromLocal(f.close_at) };
  };
  useEffect(() => {
    if (!f) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      setChecking(true);
      try { setFeas(await post('/admin/exams/check-config', body())); } catch (e: any) { setFeas({ ok: false, problems: [e.message], info: [] }); } finally { setChecking(false); }
    }, 600);
  }, [f]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <ErrorBox error={err} />;
  if (!f || meta.loading) return <PageLoading />;
  const released = exam && exam.status !== 'draft';
  const c = f.config;
  const setC = (p: any) => setF({ ...f, config: { ...c, ...p } });
  const setM = (p: any) => setC({ matrix: { ...c.matrix, ...p } });
  const nM = c.matrix.mcq.reduce((s: number, r: Row) => s + (r.count || 0), 0), nT = c.matrix.tf.reduce((s: number, r: Row) => s + (r.count || 0), 0), nS = c.matrix.sql.slots.length;
  const P = { mcq_points: Number(c.mcq_points), tf_points: Number(c.tf_points), sql_points: Number(c.sql_points), total: released ? Number(f.total_points) : TOTAL_POINTS };
  const sumPts = Math.round((P.mcq_points + P.tf_points + P.sql_points) * 100) / 100;
  const setPts = (k: PointKey) => (released ? undefined : (v: number) => setC({ [k]: v }));
  const slotLabels: Record<string, string> = meta.data?.slotLabels || {};

  const save = async (next?: any) => {
    setBusy('save');
    try {
      if (isNew) { const r = await post('/admin/exams', body(next)); toast('Đã tạo đề (bản nháp).', 'success'); nav(`/admin/exams/${r.id}`, { replace: true }); }
      else { const r = await put(`/admin/exams/${id}`, body(next)); toast(r.limited ? 'Đã lưu. Đề đã phát hành nên chỉ cập nhật thông tin chung, lớp, thời gian, tùy chọn hiển thị và mức xử lí vi phạm (nếu chưa có học sinh vào làm).' : 'Đã lưu đề.', 'success'); load(); }
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const action = async (name: string, path: string, payload: any = {}, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(name);
    try { await post(path, payload); toast('Thao tác thành công.', 'success'); load(); }
    catch (e: any) { toast(e.message, 'error'); if (e.data?.problems) setFeas(e.data); } finally { setBusy(''); }
  };
  const release = async () => { await save(); await action('release', `/admin/exams/${id}/release`, {}, 'Phát hành đề? Ngân hàng câu hỏi sẽ được chụp lại (snapshot) và không thể sửa ma trận sau khi phát hành.'); };
  const duplicate = async () => { try { const r = await post(`/admin/exams/${id}/duplicate`); toast('Đã tạo bản sao.', 'success'); nav(`/admin/exams/${r.id}`); } catch (e: any) { toast(e.message, 'error'); } };
  const remove = async () => {
    if (!window.confirm('Xóa đề kiểm tra này?')) return;
    try { await del(`/admin/exams/${id}`); nav('/admin/exams'); }
    catch (e: any) { if (e.status === 409 && window.confirm(e.message + '\nVẫn xóa?')) { await del(`/admin/exams/${id}?force=1`); nav('/admin/exams'); } else if (e.status !== 409) toast(e.message, 'error'); }
  };
  const sqlPreset = () => setM({ sql: { slots: ['select', 'where', 'where_combo', 'order_by', 'join'] } });

  return (
    <div className="space-y-4">
      <PageHeader title={isNew ? 'Tạo đề kiểm tra' : f.title} desc={exam && <span className="flex items-center gap-2"><Badge tone={PHASE_TONE[exam.phase]}>{exam.phase_label}</Badge>{released && 'Đề đã phát hành: ma trận và điểm đã cố định.'}</span>}
        actions={<>
          <Link to="/admin/exams" className="btn-outline"><ArrowLeft className="h-4 w-4" /></Link>
          {!isNew && <button className="btn-outline" onClick={duplicate}><Copy className="h-4 w-4" /> Nhân bản</button>}
          {!isNew && <button className="btn-outline text-rose-600" onClick={remove}><Trash2 className="h-4 w-4" /></button>}
          {released && <><Link className="btn-outline" to={`/admin/monitor?exam=${id}`}><Radio className="h-4 w-4" /> Giám sát</Link><Link className="btn-outline" to={`/admin/results?exam=${id}`}><BarChart3 className="h-4 w-4" /> Kết quả</Link></>}
          <button className="btn-primary" disabled={!!busy} onClick={() => save()}>{busy === 'save' ? <Spinner /> : <Save className="h-4 w-4" />} Lưu</button>
          {!isNew && !released && <button className="btn-teal" disabled={!!busy || (feas && !feas.ok)} onClick={release}>{busy === 'release' ? <Spinner /> : <Rocket className="h-4 w-4" />} Phát hành</button>}
          {released && <button className="btn-outline" disabled={!!busy} onClick={() => action('unrelease', `/admin/exams/${id}/unrelease`, {}, 'Thu hồi đề về bản nháp? Chỉ thực hiện được khi chưa có học sinh làm bài.')}><Undo2 className="h-4 w-4" /> Thu hồi</button>}
          {released && (exam.results_published
            ? <button className="btn-outline" onClick={() => action('pub', `/admin/exams/${id}/publish`, { published: false })}><Megaphone className="h-4 w-4" /> Ẩn kết quả</button>
            : <button className="btn-teal" onClick={() => action('pub', `/admin/exams/${id}/publish`, { published: true }, 'Công bố kết quả cho học sinh? Các bài quá hạn sẽ được chốt và chấm.')}><Megaphone className="h-4 w-4" /> Công bố kết quả</button>)}
        </>} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="card grid gap-3 p-5 md:grid-cols-4">
            <Field label="Tên bài kiểm tra" className="md:col-span-3"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Loại"><select className="input" disabled={released} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Mô tả" className="md:col-span-4"><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Field label="Giờ mở chung"><input type="datetime-local" className="input" value={f.open_at} onChange={(e) => setF({ ...f, open_at: e.target.value })} /></Field>
            <Field label="Giờ đóng chung"><input type="datetime-local" className="input" value={f.close_at} onChange={(e) => setF({ ...f, close_at: e.target.value })} /></Field>
            <Field label="Thời gian làm bài (phút)"><input type="number" className="input" disabled={released} value={f.duration_minutes} onChange={(e) => setF({ ...f, duration_minutes: Number(e.target.value) })} /></Field>
            <Field label="Số lần được làm"><input type="number" min={1} className="input" value={f.max_attempts} onChange={(e) => setF({ ...f, max_attempts: Number(e.target.value) })} /></Field>
            <Field label="Mã truy cập (tùy chọn)"><input className="input" value={f.access_code} onChange={(e) => setF({ ...f, access_code: e.target.value })} /></Field>
            <div className="md:col-span-2"><div className="label">Lớp được làm bài</div>
              {(() => {
                const list = (meta.data.classes as any[]).filter((cl) => cl.students > 0 || f.class_ids.includes(cl.id))
                  .sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi', { numeric: true }));
                if (!list.length) return <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-500">Chưa có lớp nào. Lớp sẽ xuất hiện khi học sinh đăng ký và nhập tên lớp.</div>;
                return (
                  <div className="flex flex-wrap gap-1.5">{list.map((cl) => { const on = f.class_ids.includes(cl.id); return (
                    <button key={cl.id} type="button" title={`${cl.approved} học sinh đã duyệt / ${cl.students} đăng ký`} onClick={() => setF({ ...f, class_ids: on ? f.class_ids.filter((x: number) => x !== cl.id) : [...f.class_ids, cl.id] })}
                      className={clsx('rounded-md border px-2.5 py-1 text-sm', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200')}>
                      {cl.name} <span className="text-xs text-slate-400">({cl.approved})</span>
                    </button>); })}
                    {list.length > 1 && <button type="button" className="rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:underline" onClick={() => setF({ ...f, class_ids: f.class_ids.length === list.length ? [] : list.map((c) => c.id) })}>{f.class_ids.length === list.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>}
                  </div>
                );
              })()}</div>
            {f.class_ids.length > 0 && <ClassTimes f={f} setF={setF} classes={meta.data.classes} onOpenNow={(next) => { setF(next); if (!isNew) save(next); }} />}
          </div>

          <div className="card space-y-5 p-5">
            <div>
              <div className="text-lg font-semibold">Ma trận đề</div>
              <div className="text-sm text-slate-500">Thầy/cô đặt điểm cho từng phần sao cho tổng là {fmtNum(P.total)} điểm. Điểm mỗi câu được chia đều tự động.</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <SectionTile n="I" title="Trắc nghiệm" pts={P.mcq_points} count={nM} onPts={setPts('mcq_points')} tone="border-brand-200 bg-brand-50/60 text-brand-800" />
              <SectionTile n="II" title="Đúng/Sai" pts={P.tf_points} count={nT} onPts={setPts('tf_points')} tone="border-teal-200 bg-teal-50/60 text-teal-800" />
              <SectionTile n="III" title="Thực hành SQL" pts={P.sql_points} count={nS} onPts={setPts('sql_points')} tone="border-amber-200 bg-amber-50/60 text-amber-800" />
            </div>
            {!released && sumPts !== P.total && <div className="rounded-lg bg-rose-50 p-2 text-sm text-rose-800">Tổng ba phần đang là <b>{fmtNum(sumPts)} điểm</b>, {sumPts < P.total ? `còn thiếu ${fmtNum(P.total - sumPts)}` : `thừa ${fmtNum(sumPts - P.total)}`} điểm. Cần đủ {fmtNum(P.total)} điểm mới phát hành được.</div>}

            <section className="space-y-2">
              <div className="font-semibold">Phần I và II · Chọn câu theo bài</div>
              <MatrixGrid mcq={c.matrix.mcq} tf={c.matrix.tf} onChange={setM} topics={meta.data.topics} disabled={released} nM={nM} nT={nT} pts={P} />
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="font-semibold">Phần III · Thực hành SQL</div><div className="text-sm text-slate-500">Mỗi dòng là một câu, chọn dạng câu lệnh cần kiểm tra. Nên có 5–7 câu.</div></div>
                {!released && c.matrix.sql.slots.length === 0 && <button className="btn-outline btn-sm" onClick={sqlPreset}><Wand2 className="h-4 w-4" /> Dùng mẫu 5 câu</button>}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {c.matrix.sql.slots.map((s: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border bg-white px-2 py-1.5">
                    <span className="w-14 shrink-0 text-xs font-semibold text-slate-500">Câu {i + 1}</span>
                    <select className="input py-1" disabled={released} value={s} onChange={(e) => setM({ sql: { slots: c.matrix.sql.slots.map((x: string, k: number) => (k === i ? e.target.value : x)) } })}>{Object.entries(slotLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    {!released && <button className="btn-ghost btn-sm" title="Bỏ câu này" onClick={() => setM({ sql: { slots: c.matrix.sql.slots.filter((_: string, k: number) => k !== i) } })}><X className="h-4 w-4" /></button>}
                  </div>
                ))}
                {!released && <button className="flex items-center justify-center gap-1 rounded-lg border border-dashed px-2 py-2 text-sm text-slate-600 hover:bg-slate-50" onClick={() => setM({ sql: { slots: [...c.matrix.sql.slots, 'select'] } })}><Plus className="h-4 w-4" /> Thêm câu SQL</button>}
              </div>
              <details className="rounded-lg border bg-slate-50/50 p-3 text-sm">
                <summary className="cursor-pointer font-medium text-slate-700">Bộ CSDL dùng cho đề: {c.allowed_database_set_ids.length ? `${c.allowed_database_set_ids.length} bộ đã chọn` : 'tất cả các bộ'} <span className="font-normal text-slate-400">(bấm để đổi)</span></summary>
                <div className="mt-2 text-xs text-slate-500">Mỗi học sinh nhận ngẫu nhiên một bộ CSDL, các câu SQL đều trên bộ đó. Không chọn bộ nào = dùng tất cả.</div>
                <div className="mt-2 flex flex-wrap gap-1.5">{meta.data.sets.filter((s: any) => s.status === 'active').map((s: any) => { const on = c.allowed_database_set_ids.includes(s.id); return <button key={s.id} disabled={released} onClick={() => setC({ allowed_database_set_ids: on ? c.allowed_database_set_ids.filter((x: number) => x !== s.id) : [...c.allowed_database_set_ids, s.id] })} className={clsx('rounded-md border px-2 py-1 text-xs', on ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white')}>{s.name}</button>; })}</div>
              </details>
            </section>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="card p-5">
            <div className="mb-2 flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" /> Kiểm tra khả năng tạo đề {checking && <Spinner />}</div>
            <div className="mb-2 text-sm">Tổng: {nM + nT + nS} câu · {fmtNum(P.total)} điểm</div>
            {feas && <>
              {feas.ok ? <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" /> Ngân hàng đáp ứng ma trận.</div>
                : <div className="rounded-lg bg-rose-50 p-2 text-sm text-rose-800"><div className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Chưa thể phát hành</div><ul className="mt-1 list-disc pl-5">{feas.problems.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul></div>}
              {feas.info?.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-slate-600">{feas.info.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>}
            </>}
          </div>
          <div className="card space-y-2 p-5 text-sm">
            <div className="font-semibold">Tùy chọn</div>
            <div className="flex flex-col gap-1">Chấm câu đúng/sai<select className="input py-1" disabled={released} value={c.tf_scoring} onChange={(e) => setC({ tf_scoring: e.target.value })}><option value="ladder">Theo số ý đúng (1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%)</option><option value="per_statement">Mỗi ý đúng 25%</option></select></div>
            <div className="flex flex-col gap-1">Chấm câu SQL<select className="input py-1" disabled={released} value={c.sql_scoring} onChange={(e) => setC({ sql_scoring: e.target.value })}><option value="proportional">Theo tỉ lệ bộ test đạt</option><option value="all_tests">Chỉ có điểm khi đạt mọi bộ test</option></select></div>
            <label className="flex items-center gap-2"><input type="checkbox" disabled={released} checked={c.shuffle_questions} onChange={(e) => setC({ shuffle_questions: e.target.checked })} /> Xáo trộn thứ tự câu hỏi</label>
            <label className="flex items-center gap-2"><input type="checkbox" disabled={released} checked={c.shuffle_options} onChange={(e) => setC({ shuffle_options: e.target.checked })} /> Xáo trộn phương án trắc nghiệm</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.proctoring_enabled} onChange={(e) => setC({ proctoring_enabled: e.target.checked })} /> Bật giám sát rời trang</label>
            {c.proctoring_enabled && <PenaltySteps steps={c.penalty_steps} locked={released && exam.attempt_count > 0} onChange={(penalty_steps) => setC({ penalty_steps })} />}
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.show_score_after_submit} onChange={(e) => setC({ show_score_after_submit: e.target.checked })} /> Cho học sinh xem điểm ngay sau khi nộp</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.show_answers_after_publish} onChange={(e) => setC({ show_answers_after_publish: e.target.checked })} /> Hiện đáp án chi tiết khi công bố kết quả</label>
          </div>
        </div>
      </div>
    </div>
  );
}
