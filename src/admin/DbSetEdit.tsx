import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, Plus, Pencil, ShieldCheck, Wand2, Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import { del, post, put, LEVEL_LABEL, SKILL_LABEL, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, ErrorBox, Field, Modal, PageHeader, PageLoading, Spinner, Tabs } from '../ui/kit';
import { useToast } from '../ui/toast';
import SchemaDiagram, { StructureTable } from '../components/SchemaDiagram';
import SqlEditor from '../components/SqlEditor';
import ResultView from '../components/ResultView';
import { SET_STATUS } from './DbSets';
import { editorSchema } from '../lib/schema';

type Tab = 'tasks' | 'structure' | 'cases' | 'try';
const T_STATUS: Record<string, [string, any]> = { active: ['Đang dùng', 'emerald'], inactive: ['Tạm ẩn', 'slate'], draft: ['Bản nháp', 'amber'] };

function Report({ rep }: { rep: any }) {
  if (!rep) return null;
  return (
    <div className={`rounded-lg p-3 text-sm ${rep.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
      <div className="flex items-center gap-2 font-semibold">{rep.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}{rep.ok ? 'Đáp án đã được kiểm chứng trên mọi bộ dữ liệu.' : 'Đáp án chưa hợp lệ – câu hỏi được lưu ở dạng bản nháp.'}</div>
      {rep.issues?.length > 0 && <ul className="mt-1 list-disc pl-5">{rep.issues.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>}
      {rep.warnings?.length > 0 && <ul className="mt-1 list-disc pl-5 text-amber-800">{rep.warnings.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>}
      {rep.summary && <div className="mt-1 text-xs opacity-80">{typeof rep.summary === 'string' ? rep.summary : JSON.stringify(rep.summary)}</div>}
    </div>
  );
}

export default function DbSetEdit() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload } = useApi<any>(`/admin/sets/${id}`);
  const [tab, setTab] = useState<Tab>('tasks');
  const [info, setInfo] = useState<any>(null);
  const [task, setTask] = useState<any>(null);
  const [rep, setRep] = useState<any>(null);
  const [kase, setKase] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [trySql, setTrySql] = useState('SELECT * FROM ');
  const [tryDs, setTryDs] = useState(0);
  const [tryRes, setTryRes] = useState<any>(null);
  const [verifyAll, setVerifyAll] = useState<any>(null);
  useEffect(() => { if (data) setInfo({ name: data.name, description: data.description || '', status: data.status, schema_sql: data.schema_sql }); }, [data]);

  if (loading) return <PageLoading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const saveInfo = async () => {
    setBusy(true);
    try { const r = await put(`/admin/sets/${id}`, info); toast(r.schemaChanged ? 'Đã lưu. Cấu trúc thay đổi nên mọi câu hỏi SQL chuyển về bản nháp – hãy kiểm chứng lại.' : 'Đã lưu bộ CSDL.', 'success'); reload(); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const removeSet = async () => {
    if (!window.confirm(`Xóa bộ CSDL "${data.name}" cùng toàn bộ câu hỏi SQL? Các đề đã phát hành vẫn giữ bản sao.`)) return;
    try { await del(`/admin/sets/${id}`); nav('/admin/databases'); } catch (e: any) { toast(e.message, 'error'); }
  };
  const saveTask = async () => {
    setBusy(true); setRep(null);
    try {
      const r = task.id ? await put(`/admin/tasks/${task.id}`, task) : await post(`/admin/sets/${id}/tasks`, { ...task, activate: task.status === 'active' });
      setRep(r.report); reload();
      if (r.report.ok) { toast('Đã lưu và kiểm chứng câu hỏi.', 'success'); setTask(null); setRep(null); }
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const setStatus = async (t: any, status: string) => { try { await post(`/admin/tasks/${t.id}/status`, { status }); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const verifyOne = async (t: any) => { try { const r = await post(`/admin/tasks/${t.id}/verify`); toast(r.ok ? `${t.code}: kiểm chứng thành công.` : `${t.code}: ${r.issues.join('; ')}`, r.ok ? 'success' : 'error'); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const removeTask = async (t: any) => { if (!window.confirm(`Xóa câu ${t.code}?`)) return; try { await del(`/admin/tasks/${t.id}`); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const doVerifyAll = async () => { setBusy(true); try { const r = await post(`/admin/sets/${id}/verify-all`, { activate: true }); setVerifyAll(r.results); reload(); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const genHidden = async () => { if (!window.confirm('Sinh lại các bộ dữ liệu ẩn chung? Bộ ẩn cũ sẽ bị thay thế và các câu hỏi cần kiểm chứng lại.')) return; try { const r = await post(`/admin/sets/${id}/generate-hidden`, { count: 3 }); toast(r.message, 'success'); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const saveCase = async () => {
    setBusy(true);
    try { if (kase.id) { const r = await put(`/admin/cases/${kase.id}`, kase); toast(r.message, 'success'); } else { await post(`/admin/sets/${id}/cases`, kase); toast('Đã thêm bộ test. Hãy kiểm chứng lại câu hỏi.', 'success'); } setKase(null); reload(); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const removeCase = async (c: any) => { if (!window.confirm(`Xóa bộ test "${c.name}"?`)) return; try { await del(`/admin/cases/${c.id}`); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const runTry = async () => { try { setTryRes(await post(`/admin/sets/${id}/try`, { sql: trySql, dataset: tryDs })); } catch (e: any) { toast(e.message, 'error'); } };
  const newTask = () => { setRep(null); setTask({ skill: 'select', level: 'NB', title: '', prompt: '', reference_sql: '', order_matters: false, order_keys_text: '', hint: '', status: 'active' }); };
  const editTask = (t: any) => { setRep(t.verify_report && !t.verified ? t.verify_report : null); setTask({ ...t, order_keys_text: (t.order_keys || []).map((k: any) => `${k[0] + 1} ${k[1]}`).join(', ') }); };

  return (
    <div className="space-y-4">
      <PageHeader title={data.name} desc={<span className="font-mono">{data.code}</span>}
        actions={<><Link to="/admin/databases" className="btn-outline"><ArrowLeft className="h-4 w-4" /> Danh sách</Link><button className="btn-outline text-rose-600" onClick={removeSet}><Trash2 className="h-4 w-4" /> Xóa</button></>} />
      {info && <div className="card grid gap-3 p-4 md:grid-cols-[2fr_3fr_1fr_auto]">
        <Field label="Tên"><input className="input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></Field>
        <Field label="Mô tả"><input className="input" value={info.description} onChange={(e) => setInfo({ ...info, description: e.target.value })} /></Field>
        <Field label="Trạng thái"><select className="input" value={info.status} onChange={(e) => setInfo({ ...info, status: e.target.value })}>{Object.entries(SET_STATUS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className="flex items-end"><button className="btn-primary" disabled={busy} onClick={saveInfo}><Save className="h-4 w-4" /> Lưu</button></div>
      </div>}
      <Tabs value={tab} onChange={setTab} items={[{ id: 'tasks', label: `Câu hỏi SQL (${data.tasks.length})` }, { id: 'structure', label: 'Cấu trúc & sơ đồ' }, { id: 'cases', label: `Bộ dữ liệu (${data.cases.length})` }, { id: 'try', label: 'Chạy thử SQL' }]} />

      {tab === 'tasks' && <div className="card overflow-x-auto">
        <div className="flex flex-wrap justify-end gap-2 border-b p-3"><button className="btn-outline btn-sm" disabled={busy} onClick={doVerifyAll}>{busy ? <Spinner /> : <ShieldCheck className="h-4 w-4" />} Kiểm chứng tất cả</button><button className="btn-primary btn-sm" onClick={newTask}><Plus className="h-4 w-4" /> Thêm câu hỏi SQL</button></div>
        {verifyAll && <div className="border-b bg-slate-50 p-3 text-sm">Kết quả kiểm chứng: {verifyAll.filter((x: any) => x.ok).length}/{verifyAll.length} đạt.{verifyAll.filter((x: any) => !x.ok).map((x: any) => <div key={x.code} className="text-rose-700">{x.code}: {x.issues.join('; ')}</div>)}</div>}
        <table className="table-std"><thead><tr><th>Mã</th><th>Dạng</th><th>Mức độ</th><th>Yêu cầu</th><th>Kiểm chứng</th><th>Trạng thái</th><th>Tỷ lệ đúng (LT)</th><th></th></tr></thead>
          <tbody>{data.tasks.map((t: any) => (
            <tr key={t.id}><td className="whitespace-nowrap font-mono text-xs">{t.code}</td><td><Badge tone="brand">{t.skill_label}</Badge></td><td>{LEVEL_LABEL[t.level]}</td>
              <td className="max-w-md"><div className="font-medium">{t.title}</div><div className="line-clamp-2 text-xs text-slate-500">{t.prompt}</div></td>
              <td>{t.verified ? <Badge tone="emerald">Đã kiểm chứng</Badge> : <Badge tone="rose">Chưa</Badge>}</td>
              <td><select className="input py-1 text-xs" value={t.status} onChange={(e) => setStatus(t, e.target.value)}>{Object.entries(T_STATUS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select></td>
              <td className="text-xs">{t.p_total ? `${fmtNum((t.p_correct / t.p_total) * 100, 0)}% (${t.p_total})` : '—'}</td>
              <td className="whitespace-nowrap"><button className="btn-ghost btn-sm" title="Sửa" onClick={() => editTask(t)}><Pencil className="h-4 w-4" /></button><button className="btn-ghost btn-sm" title="Kiểm chứng" onClick={() => verifyOne(t)}><ShieldCheck className="h-4 w-4" /></button><button className="btn-ghost btn-sm text-rose-600" onClick={() => removeTask(t)}><Trash2 className="h-4 w-4" /></button></td></tr>
          ))}</tbody></table>
      </div>}

      {tab === 'structure' && info && <div className="grid gap-4 xl:grid-cols-2">
        <div className="card space-y-3 p-4"><div className="font-semibold">Sơ đồ quan hệ</div><SchemaDiagram diagram={data.diagram} /><StructureTable diagram={data.diagram} /></div>
        <div className="card space-y-3 p-4"><div className="font-semibold">Câu lệnh khởi tạo (CREATE TABLE)</div>
          <textarea className="input min-h-[360px] font-mono text-xs" value={info.schema_sql} onChange={(e) => setInfo({ ...info, schema_sql: e.target.value })} />
          <p className="text-xs text-amber-700">Thay đổi cấu trúc sẽ chuyển mọi câu hỏi SQL của bộ này về bản nháp cho đến khi được kiểm chứng lại. Đề đã phát hành không bị ảnh hưởng (đã lưu bản sao).</p>
          <button className="btn-primary" disabled={busy} onClick={saveInfo}><Save className="h-4 w-4" /> Lưu cấu trúc</button></div>
      </div>}

      {tab === 'cases' && <div className="card overflow-x-auto">
        <div className="flex justify-end gap-2 border-b p-3"><button className="btn-outline btn-sm" onClick={genHidden}><Wand2 className="h-4 w-4" /> Sinh lại bộ dữ liệu ẩn</button><button className="btn-primary btn-sm" onClick={() => setKase({ name: 'Bộ kiểm thử bổ sung', seed_sql: '', sql_task_id: '' })}><Plus className="h-4 w-4" /> Thêm bộ test</button></div>
        <table className="table-std"><thead><tr><th>Tên</th><th>Loại</th><th>Áp dụng</th><th>Kích thước</th><th></th></tr></thead>
          <tbody>{data.cases.map((c: any) => (
            <tr key={c.id}><td className="font-medium">{c.name}</td><td>{c.is_public ? <Badge tone="teal">Công khai</Badge> : <Badge tone="violet">Ẩn</Badge>}</td>
              <td className="text-xs">{c.sql_task_id ? data.tasks.find((t: any) => t.id === c.sql_task_id)?.code : 'Mọi câu hỏi'}</td><td className="text-xs">{(c.seed_sql.match(/INSERT/gi) || []).length} lệnh INSERT</td>
              <td className="whitespace-nowrap"><button className="btn-ghost btn-sm" onClick={() => setKase(c)}><Pencil className="h-4 w-4" /></button>{!(c.is_public && !c.sql_task_id) && <button className="btn-ghost btn-sm text-rose-600" onClick={() => removeCase(c)}><Trash2 className="h-4 w-4" /></button>}</td></tr>
          ))}</tbody></table>
        <p className="p-3 text-xs text-slate-500">Bộ dữ liệu ẩn chỉ dùng ở máy chủ để chấm, không bao giờ gửi tới học sinh.</p>
      </div>}

      {tab === 'try' && <div className="card space-y-3 p-4">
        <div className="flex items-center gap-2"><span className="text-sm">Chạy trên:</span><select className="input w-64" value={tryDs} onChange={(e) => setTryDs(Number(e.target.value))}>{data.cases.filter((c: any) => !c.sql_task_id).map((c: any, i: number) => <option key={c.id} value={i}>{c.name}</option>)}</select></div>
        <SqlEditor value={trySql} onChange={setTrySql} onRun={runTry} tables={editorSchema(data.diagram)} />
        <button className="btn-primary" onClick={runTry}><Play className="h-4 w-4" /> Chạy</button>
        <ResultView result={tryRes} />
      </div>}

      <Modal open={!!task} onClose={() => setTask(null)} width="max-w-3xl" title={task?.id ? `Sửa ${task.code}` : 'Thêm câu hỏi SQL'}
        footer={<><button className="btn-outline" onClick={() => setTask(null)}>Đóng</button><button className="btn-primary" disabled={busy} onClick={saveTask}>{busy && <Spinner />} Lưu & kiểm chứng</button></>}>
        {task && <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Dạng"><select className="input" value={task.skill} onChange={(e) => setTask({ ...task, skill: e.target.value })}>{Object.entries(SKILL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Mức độ"><select className="input" value={task.level} onChange={(e) => setTask({ ...task, level: e.target.value })}>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Trạng thái sau kiểm chứng"><select className="input" value={task.status} onChange={(e) => setTask({ ...task, status: e.target.value })}><option value="active">Đang dùng</option><option value="inactive">Tạm ẩn</option><option value="draft">Bản nháp</option></select></Field>
          </div>
          <Field label="Tiêu đề"><input className="input" value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} /></Field>
          <Field label="Yêu cầu (hiển thị cho học sinh)"><textarea className="input min-h-[80px]" value={task.prompt} onChange={(e) => setTask({ ...task, prompt: e.target.value })} /></Field>
          <div><div className="label">Câu lệnh đáp án (chỉ lưu ở máy chủ)</div><SqlEditor value={task.reference_sql} onChange={(v) => setTask({ ...task, reference_sql: v })} tables={editorSchema(data.diagram)} height="120px" /></div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={task.order_matters} onChange={(e) => setTask({ ...task, order_matters: e.target.checked })} /> Yêu cầu đúng thứ tự dòng</label>
            <Field label="Khóa sắp xếp (tùy chọn)" hint='VD "2 desc, 1 asc" – số thứ tự cột trong kết quả. Các dòng bằng nhau theo khóa được phép đổi chỗ.'><input className="input" value={task.order_keys_text} onChange={(e) => setTask({ ...task, order_keys_text: e.target.value })} /></Field>
          </div>
          <Field label="Gợi ý (tùy chọn)"><input className="input" value={task.hint || ''} onChange={(e) => setTask({ ...task, hint: e.target.value })} /></Field>
          <Report rep={rep} />
        </div>}
      </Modal>
      <Modal open={!!kase} onClose={() => setKase(null)} width="max-w-3xl" title={kase?.id ? `Sửa bộ dữ liệu – ${kase.name}` : 'Thêm bộ test'}
        footer={<><button className="btn-outline" onClick={() => setKase(null)}>Hủy</button><button className="btn-primary" disabled={busy} onClick={saveCase}>{busy && <Spinner />} Lưu</button></>}>
        {kase && <div className="space-y-3">
          <Field label="Tên"><input className="input" value={kase.name} onChange={(e) => setKase({ ...kase, name: e.target.value })} /></Field>
          {!kase.id && <Field label="Áp dụng cho"><select className="input" value={kase.sql_task_id} onChange={(e) => setKase({ ...kase, sql_task_id: e.target.value })}><option value="">Mọi câu hỏi của bộ CSDL</option>{data.tasks.map((t: any) => <option key={t.id} value={t.id}>{t.code} – {t.title}</option>)}</select></Field>}
          <Field label="Dữ liệu (các lệnh INSERT INTO)"><textarea className="input min-h-[300px] font-mono text-xs" value={kase.seed_sql} onChange={(e) => setKase({ ...kase, seed_sql: e.target.value })} /></Field>
        </div>}
      </Modal>
    </div>
  );
}
