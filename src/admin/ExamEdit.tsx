import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowLeft, Save, Rocket, Undo2, Megaphone, Copy, Trash2, Plus, X, ShieldCheck, AlertTriangle, CheckCircle2, Radio, BarChart3, Wand2 } from 'lucide-react';
import { del, get, post, put, LEVEL_LABEL, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, ErrorBox, Field, PageHeader, PageLoading, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';
import { KIND_LABEL, PHASE_TONE } from './ExamList';

interface Row { topicIds: number[]; level: string | null; count: number }
const toLocal = (d?: string | null) => { if (!d) return ''; const x = new Date(d); const p = (n: number) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
const fromLocal = (s: string) => (s ? new Date(s).toISOString() : null);

const EMPTY = () => ({
  title: '', description: '', kind: 'regular', class_ids: [] as number[], open_at: '', close_at: '', duration_minutes: 45, access_code: '', max_attempts: 1, total_points: 10,
  config: { matrix: { mcq: [] as Row[], tf: [] as Row[], sql: { slots: [] as string[] } }, mcq_points: 0, tf_points: 0, sql_points: 0, tf_scoring: 'ladder', sql_scoring: 'proportional',
    shuffle_questions: true, shuffle_options: true, proctoring_enabled: true, lock_penalty: 0.5, show_score_after_submit: false, show_answers_after_publish: true, allowed_database_set_ids: [] as number[] },
});

function MatrixRows({ rows, onChange, topics, kind, disabled }: { rows: Row[]; onChange: (r: Row[]) => void; topics: any[]; kind: 'mcq' | 'tf'; disabled: boolean }) {
  const upd = (i: number, p: Partial<Row>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...p } : r)));
  return (
    <div className="space-y-2">
      {rows.map((r, i) => {
        const avail = topics.filter((t) => !r.topicIds.length || r.topicIds.includes(t.id)).reduce((s, t) => s + t[kind], 0);
        return (
          <div key={i} className="flex flex-wrap items-start gap-2 rounded-lg border bg-white p-2">
            <details className="relative min-w-[260px] flex-1">
              <summary className="input cursor-pointer list-none truncate">{r.topicIds.length ? topics.filter((t) => r.topicIds.includes(t.id)).map((t) => t.code).join(', ') : 'Tất cả chủ đề'}</summary>
              <div className="absolute z-20 mt-1 max-h-72 w-96 overflow-y-auto rounded-lg border bg-white p-2 shadow-lg">
                {topics.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50">
                    <input type="checkbox" disabled={disabled} checked={r.topicIds.includes(t.id)} onChange={(e) => upd(i, { topicIds: e.target.checked ? [...r.topicIds, t.id] : r.topicIds.filter((x) => x !== t.id) })} />
                    <span className="font-mono text-xs text-slate-400">{t.code}</span> {t.name} <span className="ml-auto text-xs text-slate-400">{t[kind]} câu</span>
                  </label>
                ))}
              </div>
            </details>
            <select className="input w-36" disabled={disabled} value={r.level || ''} onChange={(e) => upd(i, { level: e.target.value || null })}><option value="">Mọi mức độ</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <input className="input w-24" type="number" min={1} disabled={disabled} value={r.count} onChange={(e) => upd(i, { count: Number(e.target.value) })} />
            <span className="self-center whitespace-nowrap text-xs text-slate-500">câu (kho các chủ đề này: {avail} câu)</span>
            {!disabled && <button className="btn-ghost btn-sm" onClick={() => onChange(rows.filter((_, k) => k !== i))}><X className="h-4 w-4" /></button>}
          </div>
        );
      })}
      {!disabled && <button className="btn-outline btn-sm" onClick={() => onChange([...rows, { topicIds: [], level: null, count: 4 }])}><Plus className="h-4 w-4" /> Thêm dòng ma trận</button>}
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
      setF({ title: e.title, description: e.description || '', kind: e.kind, class_ids: e.class_ids, open_at: toLocal(e.open_at), close_at: toLocal(e.close_at), duration_minutes: e.duration_minutes, access_code: e.access_code || '', max_attempts: e.max_attempts, total_points: Number(e.total_points),
        config: { ...e.config, mcq_points: Number(e.config.mcq_points), tf_points: Number(e.config.tf_points), sql_points: Number(e.config.sql_points), lock_penalty: Number(e.config.lock_penalty), matrix: { mcq: e.config.matrix?.mcq || [], tf: e.config.matrix?.tf || [], sql: { slots: e.config.matrix?.sql?.slots || [] } }, allowed_database_set_ids: e.config.allowed_database_set_ids || [] } });
    } catch (e: any) { setErr(e.message); }
  };
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const body = () => ({ ...f, open_at: fromLocal(f.open_at), close_at: fromLocal(f.close_at) });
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
  const sumPts = Number(c.mcq_points) + Number(c.tf_points) + Number(c.sql_points);
  const slotLabels: Record<string, string> = meta.data?.slotLabels || {};

  const save = async () => {
    setBusy('save');
    try {
      if (isNew) { const r = await post('/admin/exams', body()); toast('Đã tạo đề (bản nháp).', 'success'); nav(`/admin/exams/${r.id}`, { replace: true }); }
      else { const r = await put(`/admin/exams/${id}`, body()); toast(r.limited ? 'Đã lưu. Đề đã phát hành nên chỉ cập nhật thông tin chung, lớp, thời gian và tùy chọn hiển thị.' : 'Đã lưu đề.', 'success'); load(); }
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
  const preset = () => setF({ ...f, duration_minutes: 45, total_points: 10, config: { ...c, mcq_points: 3, tf_points: 2, sql_points: 5,
    matrix: { mcq: [{ topicIds: [], level: 'NB', count: 6 }, { topicIds: [], level: 'TH', count: 4 }, { topicIds: [], level: 'VD', count: 2 }], tf: [{ topicIds: [], level: null, count: 2 }], sql: { slots: ['select', 'where', 'where_combo', 'order_by', 'join', 'update_delete'] } } } });

  return (
    <div className="space-y-4">
      <PageHeader title={isNew ? 'Tạo đề kiểm tra' : f.title} desc={exam && <span className="flex items-center gap-2"><Badge tone={PHASE_TONE[exam.phase]}>{exam.phase_label}</Badge>{released && 'Đề đã phát hành: ma trận và điểm đã cố định.'}</span>}
        actions={<>
          <Link to="/admin/exams" className="btn-outline"><ArrowLeft className="h-4 w-4" /></Link>
          {!isNew && <button className="btn-outline" onClick={duplicate}><Copy className="h-4 w-4" /> Nhân bản</button>}
          {!isNew && <button className="btn-outline text-rose-600" onClick={remove}><Trash2 className="h-4 w-4" /></button>}
          {released && <><Link className="btn-outline" to={`/admin/monitor?exam=${id}`}><Radio className="h-4 w-4" /> Giám sát</Link><Link className="btn-outline" to={`/admin/results?exam=${id}`}><BarChart3 className="h-4 w-4" /> Kết quả</Link></>}
          <button className="btn-primary" disabled={!!busy} onClick={save}>{busy === 'save' ? <Spinner /> : <Save className="h-4 w-4" />} Lưu</button>
          {!isNew && !released && <button className="btn-teal" disabled={!!busy || (feas && !feas.ok)} onClick={release}>{busy === 'release' ? <Spinner /> : <Rocket className="h-4 w-4" />} Phát hành</button>}
          {released && <button className="btn-outline" disabled={!!busy} onClick={() => action('unrelease', `/admin/exams/${id}/unrelease`, {}, 'Thu hồi đề về bản nháp? Chỉ thực hiện được khi chưa có học sinh làm bài.')}><Undo2 className="h-4 w-4" /> Thu hồi</button>}
          {released && (exam.results_published
            ? <button className="btn-outline" onClick={() => action('pub', `/admin/exams/${id}/publish`, { published: false })}><Megaphone className="h-4 w-4" /> Ẩn kết quả</button>
            : <button className="btn-teal" onClick={() => action('pub', `/admin/exams/${id}/publish`, { published: true }, 'Công bố kết quả cho học sinh? Các bài quá hạn sẽ được chốt và chấm.')}><Megaphone className="h-4 w-4" /> Công bố kết quả</button>)}
        </>} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="card grid gap-3 p-5 md:grid-cols-4">
            <Field label="Tên bài kiểm tra" className="md:col-span-3"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Loại"><select className="input" disabled={released} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Mô tả" className="md:col-span-4"><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Field label="Mở đề"><input type="datetime-local" className="input" value={f.open_at} onChange={(e) => setF({ ...f, open_at: e.target.value })} /></Field>
            <Field label="Đóng đề"><input type="datetime-local" className="input" value={f.close_at} onChange={(e) => setF({ ...f, close_at: e.target.value })} /></Field>
            <Field label="Thời gian làm bài (phút)"><input type="number" className="input" disabled={released} value={f.duration_minutes} onChange={(e) => setF({ ...f, duration_minutes: Number(e.target.value) })} /></Field>
            <Field label="Số lần được làm"><input type="number" min={1} className="input" value={f.max_attempts} onChange={(e) => setF({ ...f, max_attempts: Number(e.target.value) })} /></Field>
            <Field label="Mã truy cập (tùy chọn)"><input className="input" value={f.access_code} onChange={(e) => setF({ ...f, access_code: e.target.value })} /></Field>
            <Field label="Tổng điểm"><input type="number" step="0.5" className="input" disabled={released} value={f.total_points} onChange={(e) => setF({ ...f, total_points: Number(e.target.value) })} /></Field>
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
          </div>

          <div className="card space-y-4 p-5">
            <div className="flex items-center justify-between"><div className="font-semibold">Ma trận đề</div>{!released && <button className="btn-outline btn-sm" onClick={preset}><Wand2 className="h-4 w-4" /> Mẫu 45 phút (12 TN · 2 Đ/S · 6 SQL)</button>}</div>
            <section>
              <div className="mb-2 flex items-center justify-between text-sm"><b>Phần I. Trắc nghiệm 4 lựa chọn – {nM} câu</b><span className="flex items-center gap-2">Điểm phần: <input type="number" step="0.25" disabled={released} className="input w-24" value={c.mcq_points} onChange={(e) => setC({ mcq_points: Number(e.target.value) })} /></span></div>
              <MatrixRows rows={c.matrix.mcq} onChange={(r) => setM({ mcq: r })} topics={meta.data.topics} kind="mcq" disabled={released} />
            </section>
            <section>
              <div className="mb-2 flex items-center justify-between text-sm"><b>Phần II. Đúng/Sai – {nT} câu</b><span className="flex items-center gap-2">Điểm phần: <input type="number" step="0.25" disabled={released} className="input w-24" value={c.tf_points} onChange={(e) => setC({ tf_points: Number(e.target.value) })} /></span></div>
              <MatrixRows rows={c.matrix.tf} onChange={(r) => setM({ tf: r })} topics={meta.data.topics} kind="tf" disabled={released} />
              <div className="mt-2 flex items-center gap-2 text-sm">Cách chấm: <select className="input w-auto" disabled={released} value={c.tf_scoring} onChange={(e) => setC({ tf_scoring: e.target.value })}><option value="ladder">Theo số ý đúng (1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%)</option><option value="per_statement">Theo từng ý (mỗi ý 25%)</option></select></div>
            </section>
            <section>
              <div className="mb-2 flex items-center justify-between text-sm"><b>Phần III. SQL – {nS} câu (khuyến nghị 5–7)</b><span className="flex items-center gap-2">Điểm phần: <input type="number" step="0.25" disabled={released} className="input w-24" value={c.sql_points} onChange={(e) => setC({ sql_points: Number(e.target.value) })} /></span></div>
              <div className="flex flex-wrap gap-2">
                {c.matrix.sql.slots.map((s: string, i: number) => (
                  <div key={i} className="flex items-center gap-1 rounded-lg border bg-white p-1"><span className="px-1 text-xs text-slate-400">{i + 1}</span>
                    <select className="input w-48 py-1" disabled={released} value={s} onChange={(e) => setM({ sql: { slots: c.matrix.sql.slots.map((x: string, k: number) => (k === i ? e.target.value : x)) } })}>{Object.entries(slotLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    {!released && <button className="btn-ghost btn-sm" onClick={() => setM({ sql: { slots: c.matrix.sql.slots.filter((_: string, k: number) => k !== i) } })}><X className="h-4 w-4" /></button>}</div>
                ))}
                {!released && <button className="btn-outline btn-sm" onClick={() => setM({ sql: { slots: [...c.matrix.sql.slots, 'select'] } })}><Plus className="h-4 w-4" /> Thêm câu SQL</button>}
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm">Cách chấm: <select className="input w-auto" disabled={released} value={c.sql_scoring} onChange={(e) => setC({ sql_scoring: e.target.value })}><option value="proportional">Theo tỷ lệ bộ test đạt</option><option value="all_tests">Chỉ có điểm khi đạt mọi bộ test</option></select></div>
              <div className="mt-3"><div className="label">Bộ CSDL được dùng (bỏ trống = mọi bộ đủ điều kiện). Mỗi học sinh nhận một bộ CSDL, các câu SQL cùng bộ.</div>
                <div className="flex flex-wrap gap-1.5">{meta.data.sets.filter((s: any) => s.status === 'active').map((s: any) => { const on = c.allowed_database_set_ids.includes(s.id); return <button key={s.id} disabled={released} onClick={() => setC({ allowed_database_set_ids: on ? c.allowed_database_set_ids.filter((x: number) => x !== s.id) : [...c.allowed_database_set_ids, s.id] })} className={clsx('rounded-md border px-2 py-1 text-xs', on ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200')}>{s.name} <span className="opacity-60">({s.active_tasks})</span></button>; })}</div></div>
            </section>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="mb-2 flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" /> Kiểm tra khả năng tạo đề {checking && <Spinner />}</div>
            <div className="mb-2 text-sm">Tổng: {nM + nT + nS} câu · điểm các phần {fmtNum(sumPts)}/{fmtNum(f.total_points)}</div>
            {feas && <>
              {feas.ok ? <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" /> Ngân hàng đáp ứng ma trận.</div>
                : <div className="rounded-lg bg-rose-50 p-2 text-sm text-rose-800"><div className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Chưa thể phát hành</div><ul className="mt-1 list-disc pl-5">{feas.problems.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul></div>}
              {feas.info?.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-slate-600">{feas.info.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>}
            </>}
          </div>
          <div className="card space-y-2 p-5 text-sm">
            <div className="font-semibold">Tùy chọn</div>
            <label className="flex items-center gap-2"><input type="checkbox" disabled={released} checked={c.shuffle_questions} onChange={(e) => setC({ shuffle_questions: e.target.checked })} /> Xáo trộn thứ tự câu hỏi</label>
            <label className="flex items-center gap-2"><input type="checkbox" disabled={released} checked={c.shuffle_options} onChange={(e) => setC({ shuffle_options: e.target.checked })} /> Xáo trộn phương án trắc nghiệm</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.proctoring_enabled} onChange={(e) => setC({ proctoring_enabled: e.target.checked })} /> Bật giám sát rời trang</label>
            {c.proctoring_enabled && <div className="ml-6 flex items-center gap-2">Mức trừ khi bị khóa (lần 4): <select className="input w-24 py-1" disabled={released} value={c.lock_penalty} onChange={(e) => setC({ lock_penalty: Number(e.target.value) })}>{[0.5, 0.6, 0.75, 1].map((v) => <option key={v} value={v}>{v * 100}%</option>)}</select></div>}
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.show_score_after_submit} onChange={(e) => setC({ show_score_after_submit: e.target.checked })} /> Cho học sinh xem điểm ngay sau khi nộp</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.show_answers_after_publish} onChange={(e) => setC({ show_answers_after_publish: e.target.checked })} /> Hiện đáp án chi tiết khi công bố kết quả</label>
          </div>
        </div>
      </div>
    </div>
  );
}
