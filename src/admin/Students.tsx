import { useMemo, useState } from 'react';
import { Check, X, Lock, Unlock, Pencil, KeyRound, Trash2, Download, Search, RotateCw } from 'lucide-react';
import { del, download, post, put, fmtDate } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, PageLoading, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';

const ST: Record<string, [string, any]> = { pending: ['Chờ duyệt', 'amber'], approved: ['Đã duyệt', 'emerald'], rejected: ['Bị từ chối', 'rose'], locked: ['Đã khóa', 'slate'] };

export default function Students({ mode }: { mode: 'approvals' | 'all' }) {
  const toast = useToast();
  const classes = useApi<any[]>('/admin/classes');
  const [q, setQ] = useState('');
  const [qq, setQq] = useState('');
  const [classId, setClassId] = useState('');
  const [status, setStatus] = useState(mode === 'approvals' ? 'pending' : '');
  const list = useApi<any[]>(`/admin/students?status=${status}&classId=${classId}&q=${encodeURIComponent(qq)}`);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<any>(null);
  const [reset, setReset] = useState<any>(null);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = list.data || [];
  const allSel = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const selIds = useMemo(() => rows.filter((r) => sel.has(r.id)).map((r) => r.id), [rows, sel]);

  const act = async (action: string, ids: string[]) => {
    if (!ids.length) return toast('Chưa chọn tài khoản nào.', 'error');
    try { const r = await post('/admin/students/approve', { action, ids }); toast(`Đã cập nhật ${r.updated} tài khoản.`, 'success'); setSel(new Set()); list.reload(); } catch (e: any) { toast(e.message, 'error'); }
  };
  const remove = async (s: any) => {
    if (!window.confirm(`Xóa tài khoản ${s.full_name} (${s.username})? Thao tác không thể hoàn tác.`)) return;
    try { await del(`/admin/students/${s.id}`); toast('Đã xóa tài khoản.', 'success'); list.reload(); }
    catch (e: any) {
      if (e.status === 409 && window.confirm(e.message + '\n\nBấm OK để xóa cả tài khoản và toàn bộ kết quả kiểm tra của học sinh này.')) {
        try { await del(`/admin/students/${s.id}?force=1`); toast('Đã xóa tài khoản và kết quả.', 'success'); list.reload(); } catch (e2: any) { toast(e2.message, 'error'); }
      } else if (e.status !== 409) toast(e.message, 'error');
    }
  };
  const saveEdit = async () => {
    setBusy(true);
    try { await put(`/admin/students/${edit.id}`, edit); toast('Đã lưu thông tin học sinh.', 'success'); setEdit(null); list.reload(); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const doReset = async () => {
    setBusy(true);
    try { await post(`/admin/students/${reset.id}/reset-password`, { password: pw }); toast(`Đã đặt lại mật khẩu cho ${reset.username}. Hãy gửi mật khẩu mới cho học sinh.`, 'success'); setReset(null); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const genPw = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 10; i++) s += c[Math.floor(Math.random() * c.length)]; setPw(s); };

  return (
    <div>
      <PageHeader title={mode === 'approvals' ? 'Phê duyệt tài khoản' : 'Quản lý học sinh'} desc={mode === 'approvals' ? 'Tài khoản học sinh mới đăng ký cần giáo viên phê duyệt trước khi sử dụng.' : 'Tìm kiếm, chỉnh sửa, khóa/mở khóa, đặt lại mật khẩu và xuất danh sách học sinh.'}
        actions={<><button className="btn-outline" onClick={list.reload}><RotateCw className="h-4 w-4" /></button>{mode === 'all' && <button className="btn-outline" onClick={() => download(`/admin/students/export?classId=${classId}`).catch((e) => toast(e.message, 'error'))}><Download className="h-4 w-4" /> Xuất Excel</button>}</>} />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <form onSubmit={(e) => { e.preventDefault(); setQq(q); }} className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-64 pl-9" placeholder="Tìm họ tên, tên đăng nhập" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setQq(q)} /></form>
        <select className="input w-40" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Tất cả lớp</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="input w-40" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Mọi trạng thái</option>{Object.entries(ST).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
        <div className="ml-auto flex flex-wrap gap-2">
          <span className="self-center text-sm text-slate-500">Đã chọn {selIds.length}</span>
          <button className="btn-teal btn-sm" onClick={() => act('approve', selIds)}><Check className="h-4 w-4" /> Duyệt</button>
          <button className="btn-outline btn-sm" onClick={() => act('reject', selIds)}><X className="h-4 w-4" /> Từ chối</button>
          <button className="btn-outline btn-sm" onClick={() => act('lock', selIds)}><Lock className="h-4 w-4" /> Khóa</button>
          <button className="btn-outline btn-sm" onClick={() => act('unlock', selIds)}><Unlock className="h-4 w-4" /> Mở khóa</button>
        </div>
      </div>
      {list.loading ? <PageLoading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : !rows.length ? <Empty text={mode === 'approvals' ? 'Không có tài khoản nào đang chờ duyệt.' : 'Không có học sinh phù hợp.'} /> : (
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th><input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(rows.map((r) => r.id)))} /></th><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Tên đăng nhập</th><th>Trạng thái</th><th>Đăng ký</th><th>Đăng nhập gần nhất</th><th className="text-right">Thao tác</th></tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.id}>
              <td><input type="checkbox" checked={sel.has(s.id)} onChange={() => setSel((x) => { const n = new Set(x); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n; })} /></td>
              <td>{s.class_name}</td><td>{s.seq_no}{s.holds_seq === false && s.status !== 'rejected' && <span title="STT này đã thuộc về học sinh khác trong lớp. Bấm Sửa để đổi STT." className="ml-1 rounded bg-rose-100 px-1 text-[10px] font-semibold text-rose-700">trùng</span>}</td><td className="font-medium">{s.full_name}</td><td className="font-mono text-xs">{s.username}</td>
              <td><Badge tone={ST[s.status]?.[1]}>{ST[s.status]?.[0]}</Badge></td><td className="text-xs">{fmtDate(s.created_at)}</td><td className="text-xs">{fmtDate(s.last_login_at)}</td>
              <td className="whitespace-nowrap text-right">
                {s.status === 'pending' && <><button className="btn-ghost btn-sm text-emerald-600" title="Duyệt" onClick={() => act('approve', [s.id])}><Check className="h-4 w-4" /></button><button className="btn-ghost btn-sm text-rose-600" title="Từ chối" onClick={() => act('reject', [s.id])}><X className="h-4 w-4" /></button></>}
                {s.status === 'approved' && <button className="btn-ghost btn-sm" title="Khóa" onClick={() => act('lock', [s.id])}><Lock className="h-4 w-4" /></button>}
                {(s.status === 'locked' || s.status === 'rejected') && <button className="btn-ghost btn-sm" title="Mở khóa / duyệt" onClick={() => act('unlock', [s.id])}><Unlock className="h-4 w-4" /></button>}
                <button className="btn-ghost btn-sm" title="Sửa" onClick={() => setEdit({ id: s.id, full_name: s.full_name, seq_no: s.seq_no, class_id: s.class_id, username: s.username })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost btn-sm" title="Đặt lại mật khẩu" onClick={() => { setReset(s); setPw(''); }}><KeyRound className="h-4 w-4" /></button>
                <button className="btn-ghost btn-sm text-rose-600" title="Xóa" onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></button>
              </td>
            </tr>
          ))}</tbody></table></div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Sửa thông tin học sinh" footer={<><button className="btn-outline" onClick={() => setEdit(null)}>Hủy</button><button className="btn-primary" disabled={busy} onClick={saveEdit}>{busy && <Spinner />} Lưu</button></>}>
        {edit && <div className="grid grid-cols-2 gap-3">
          <Field label="Họ và tên" className="col-span-2"><input className="input" value={edit.full_name} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} /></Field>
          <Field label="Lớp"><select className="input" value={edit.class_id} onChange={(e) => setEdit({ ...edit, class_id: Number(e.target.value) })}>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="STT"><input className="input" type="number" value={edit.seq_no} onChange={(e) => setEdit({ ...edit, seq_no: Number(e.target.value) })} /></Field>
          <Field label="Tên đăng nhập" className="col-span-2"><input className="input" value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></Field>
        </div>}
      </Modal>
      <Modal open={!!reset} onClose={() => setReset(null)} title={`Đặt lại mật khẩu – ${reset?.full_name}`} footer={<><button className="btn-outline" onClick={() => setReset(null)}>Hủy</button><button className="btn-primary" disabled={busy || pw.length < 8} onClick={doReset}>{busy && <Spinner />} Đặt lại</button></>}>
        <p className="mb-3 text-sm text-slate-500">Hệ thống không lưu và không thể hiển thị mật khẩu cũ. Nhập mật khẩu mới (≥ 8 ký tự) và gửi cho học sinh; học sinh nên đổi lại sau khi đăng nhập.</p>
        <div className="flex gap-2"><input className="input font-mono" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mật khẩu mới" /><button className="btn-outline" onClick={genPw}>Tạo ngẫu nhiên</button></div>
      </Modal>
    </div>
  );
}
