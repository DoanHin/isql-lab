import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Database, Lock, Unlock } from 'lucide-react';
import { fileToText, post, fmtDate } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, ErrorBox, Field, Modal, PageHeader, PageLoading, Spinner, Tabs } from '../ui/kit';
import { useToast } from '../ui/toast';

export const SET_STATUS: Record<string, [string, any]> = { active: ['Đang dùng', 'emerald'], inactive: ['Tạm ẩn', 'slate'], draft: ['Bản nháp', 'amber'] };

export default function DbSets() {
  const nav = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload } = useApi<any[]>('/admin/sets');
  const [add, setAdd] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const setOpen = async (body: any) => {
    try { const r = await post('/admin/sets/practice', body); toast(body.open ? `Đã mở thực hành cho ${r.updated} bộ CSDL.` : `Đã khóa thực hành ${r.updated} bộ CSDL.`, 'success'); reload(); } catch (e: any) { toast(e.message, 'error'); }
  };
  const create = async () => {
    setBusy(true);
    try {
      const body: any = { name: add.name, code: add.code, description: add.description };
      if (add.mode === 'file') body.sql_file = add.sql_file; else { body.schema_sql = add.schema_sql; body.seed_sql = add.seed_sql; }
      const r = await post('/admin/sets', body);
      toast('Đã tạo bộ CSDL (bản nháp) và tự sinh 3 bộ dữ liệu ẩn.', 'success'); nav(`/admin/databases/${r.id}`);
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader title="Quản lý CSDL" desc="Các bộ CSDL dùng cho thực hành và phần SQL của đề kiểm tra. Học sinh chỉ thực hành được bộ nào giáo viên mở (cột Học sinh thực hành); phần SQL trong đề kiểm tra không phụ thuộc vào việc mở này."
        actions={<><button className="btn-outline" onClick={() => setOpen({ all: true, open: true })}><Unlock className="h-4 w-4" /> Mở tất cả cho học sinh</button><button className="btn-outline" onClick={() => setOpen({ all: true, open: false })}><Lock className="h-4 w-4" /> Khóa tất cả</button><button className="btn-primary" onClick={() => setAdd({ mode: 'file', name: '', code: '', description: '', sql_file: '', schema_sql: '', seed_sql: '' })}><Plus className="h-4 w-4" /> Thêm bộ CSDL</button></>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th>#</th><th>Bộ CSDL</th><th>Mã</th><th>Số bảng</th><th>Câu hỏi SQL</th><th>Đã kiểm chứng & mở</th><th>Bộ test ẩn</th><th>Trạng thái</th><th>Học sinh thực hành</th><th>Cập nhật</th></tr></thead>
          <tbody>{data!.map((s) => (
            <tr key={s.id} className="cursor-pointer" onClick={() => nav(`/admin/databases/${s.id}`)}>
              <td>{s.id}</td><td className="font-medium"><Link to={`/admin/databases/${s.id}`} className="flex items-center gap-2 text-brand-700"><Database className="h-4 w-4" />{s.name}</Link></td><td className="font-mono text-xs">{s.code}</td>
              <td>{s.table_count}</td><td>{s.tasks}</td><td>{s.active_tasks}</td><td>{s.hidden_cases}</td><td><Badge tone={SET_STATUS[s.status][1]}>{SET_STATUS[s.status][0]}</Badge></td>
              <td onClick={(e) => e.stopPropagation()}><button className={s.practice_open ? 'btn-sm btn bg-emerald-600 text-white hover:bg-emerald-700' : 'btn-sm btn-outline'} disabled={s.status !== 'active'} title={s.status !== 'active' ? 'Bộ CSDL phải ở trạng thái Đang dùng' : ''} onClick={() => setOpen({ ids: [s.id], open: !s.practice_open })}>{s.practice_open ? <><Unlock className="h-3.5 w-3.5" /> Đang mở</> : <><Lock className="h-3.5 w-3.5" /> Đang khóa</>}</button></td><td className="text-xs">{fmtDate(s.updated_at)}</td>
            </tr>
          ))}</tbody></table></div>
      )}
      <Modal open={!!add} onClose={() => setAdd(null)} title="Thêm bộ CSDL" width="max-w-3xl" footer={<><button className="btn-outline" onClick={() => setAdd(null)}>Hủy</button><button className="btn-primary" disabled={busy} onClick={create}>{busy && <Spinner />} Tạo bộ CSDL</button></>}>
        {add && <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tên bộ CSDL"><input className="input" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="VD: Quản lý ký túc xá" /></Field>
            <Field label="Mã (không dấu, gạch dưới)"><input className="input font-mono" value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} placeholder="ky_tuc_xa" /></Field>
          </div>
          <Field label="Mô tả"><textarea className="input" value={add.description} onChange={(e) => setAdd({ ...add, description: e.target.value })} /></Field>
          <Tabs value={add.mode} onChange={(m) => setAdd({ ...add, mode: m })} items={[{ id: 'file', label: 'Nhập tệp .sql' }, { id: 'manual', label: 'Nhập thủ công' }]} />
          {add.mode === 'file' ? <div className="space-y-2">
            <input type="file" accept=".sql,.txt" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setAdd({ ...add, sql_file: await fileToText(f) }); }} />
            <p className="text-xs text-slate-500">Tệp chỉ gồm các câu lệnh CREATE TABLE và INSERT INTO (cú pháp SQLite). Khóa ngoại khai báo bằng REFERENCES.</p>
            {add.sql_file && <pre className="max-h-48 overflow-auto rounded bg-slate-900 p-3 font-mono text-xs text-slate-100">{add.sql_file.slice(0, 3000)}</pre>}
          </div> : <div className="grid gap-3">
            <Field label="CREATE TABLE ..."><textarea className="input min-h-[140px] font-mono text-xs" value={add.schema_sql} onChange={(e) => setAdd({ ...add, schema_sql: e.target.value })} /></Field>
            <Field label="Dữ liệu công khai (INSERT INTO ...)"><textarea className="input min-h-[140px] font-mono text-xs" value={add.seed_sql} onChange={(e) => setAdd({ ...add, seed_sql: e.target.value })} /></Field>
          </div>}
        </div>}
      </Modal>
    </div>
  );
}
