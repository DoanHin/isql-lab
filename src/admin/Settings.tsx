import { useEffect, useState } from 'react';
import { Plus, Trash2, Save, Pencil } from 'lucide-react';
import { del, post, put } from '../api';
import { useApi } from '../ui/useApi';
import { Field, PageHeader, PageLoading, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';
import ChangePassword from '../components/ChangePassword';

export default function Settings() {
  const toast = useToast();
  const st = useApi<any>('/admin/settings');
  const classes = useApi<any[]>('/admin/classes');
  const topics = useApi<any[]>('/admin/topics');
  const [policy, setPolicy] = useState<any>(null);
  const [practice, setPractice] = useState<any>(null);
  const [newClass, setNewClass] = useState('');
  const [topic, setTopic] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (st.data) { setPolicy(st.data.solution_policy); setPractice(st.data.practice); } }, [st.data]);

  const savePolicy = async () => { setBusy(true); try { await put('/admin/settings', { solution_policy: policy }); toast('Đã lưu cài đặt.', 'success'); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const savePractice = async () => { setBusy(true); try { await put('/admin/settings', { practice }); toast('Đã lưu cài đặt luyện tập.', 'success'); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const addClass = async () => { try { await post('/admin/classes', { name: newClass }); setNewClass(''); classes.reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const delClass = async (c: any) => { if (!window.confirm(`Xóa lớp ${c.name}?`)) return; try { await del(`/admin/classes/${c.id}`); classes.reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const saveTopic = async () => {
    try { if (topic.id) await put(`/admin/topics/${topic.id}`, topic); else await post('/admin/topics', topic); setTopic(null); topics.reload(); toast('Đã lưu chủ đề.', 'success'); } catch (e: any) { toast(e.message, 'error'); }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Cài đặt" desc="Cấu hình chung của hệ thống." />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 font-semibold">Luyện tập lí thuyết của học sinh</div>
          {!practice ? <PageLoading /> : <div className="space-y-3 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={practice.mcq_open} onChange={(e) => setPractice({ ...practice, mcq_open: e.target.checked })} /> Mở luyện trắc nghiệm 4 lựa chọn</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={practice.tf_open} onChange={(e) => setPractice({ ...practice, tf_open: e.target.checked })} /> Mở luyện trắc nghiệm đúng/sai</label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Số câu trắc nghiệm mỗi lượt"><input type="number" min={5} max={50} className="input" value={practice.mcq_count} onChange={(e) => setPractice({ ...practice, mcq_count: Number(e.target.value) })} /></Field>
              <Field label="Số câu đúng/sai mỗi lượt"><input type="number" min={1} max={20} className="input" value={practice.tf_count} onChange={(e) => setPractice({ ...practice, tf_count: Number(e.target.value) })} /></Field>
            </div>
            <p className="text-xs text-slate-500">Mỗi lượt học sinh nhận ngẫu nhiên đúng số câu trên. Thực hành SQL được mở theo từng bộ CSDL ở mục <b>Quản lý CSDL</b>.</p>
            <button className="btn-primary" disabled={busy} onClick={savePractice}>{busy ? <Spinner /> : <Save className="h-4 w-4" />} Lưu</button>
          </div>}
        </div>
        <div className="card p-5">
          <div className="mb-3 font-semibold">Chính sách xem lời giải SQL khi luyện tập</div>
          {!policy ? <PageLoading /> : <div className="space-y-3">
            {[['always', 'Luôn cho phép xem lời giải'], ['after_attempts', 'Cho xem sau một số lần kiểm tra đáp án'], ['after_correct', 'Chỉ cho xem sau khi làm đúng'], ['never', 'Không cho xem lời giải']].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2 text-sm"><input type="radio" checked={policy.mode === v} onChange={() => setPolicy({ ...policy, mode: v })} /> {l}</label>
            ))}
            {policy.mode === 'after_attempts' && <Field label="Số lần kiểm tra tối thiểu"><input type="number" min={1} max={20} className="input w-32" value={policy.attempts} onChange={(e) => setPolicy({ ...policy, attempts: Number(e.target.value) })} /></Field>}
            <p className="text-xs text-slate-500">Trong giờ kiểm tra, lời giải và bộ test ẩn không bao giờ được gửi tới học sinh.</p>
            <button className="btn-primary" disabled={busy} onClick={savePolicy}>{busy ? <Spinner /> : <Save className="h-4 w-4" />} Lưu</button>
          </div>}
        </div>
        <div className="card p-5">
          <div className="mb-1 font-semibold">Mật khẩu quản trị</div>
          <p className="mb-3 text-xs text-slate-500">Tài khoản quản trị: <b>{st.data?.admin_username}</b> (duy nhất, cấu hình phía máy chủ). Đổi mật khẩu sẽ đăng xuất các phiên khác.</p>
          <ChangePassword admin />
        </div>
        <div className="card p-5">
          <div className="mb-3 font-semibold">Danh sách lớp</div>
          <div className="mb-3 flex gap-2"><input className="input" placeholder="VD: 11A7" value={newClass} onChange={(e) => setNewClass(e.target.value)} /><button className="btn-primary" disabled={!newClass.trim()} onClick={addClass}><Plus className="h-4 w-4" /> Thêm</button></div>
          <ul className="divide-y text-sm">{classes.data?.map((c) => <li key={c.id} className="flex items-center justify-between py-2"><span><b>{c.name}</b> <span className="text-slate-500">· {c.students} học sinh</span></span><button className="btn-ghost btn-sm text-rose-600" onClick={() => delClass(c)}><Trash2 className="h-4 w-4" /></button></li>)}</ul>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between font-semibold">Chủ đề kiến thức <button className="btn-outline btn-sm" onClick={() => setTopic({ code: '', name: '', description: '', sort_order: 100, is_active: true })}><Plus className="h-4 w-4" /> Thêm chủ đề</button></div>
          {topic && <div className="mb-3 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-3">
            <Field label="Mã"><input className="input" disabled={!!topic.id} value={topic.code} onChange={(e) => setTopic({ ...topic, code: e.target.value })} /></Field>
            <Field label="Tên" className="col-span-2"><input className="input" value={topic.name} onChange={(e) => setTopic({ ...topic, name: e.target.value })} /></Field>
            <Field label="Thứ tự"><input className="input" type="number" value={topic.sort_order} onChange={(e) => setTopic({ ...topic, sort_order: Number(e.target.value) })} /></Field>
            <Field label="Mô tả" className="col-span-4"><input className="input" value={topic.description || ''} onChange={(e) => setTopic({ ...topic, description: e.target.value })} /></Field>
            <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={topic.is_active} onChange={(e) => setTopic({ ...topic, is_active: e.target.checked })} /> Đang sử dụng</label>
            <div className="col-span-2 flex justify-end gap-2"><button className="btn-outline btn-sm" onClick={() => setTopic(null)}>Hủy</button><button className="btn-primary btn-sm" onClick={saveTopic}>Lưu</button></div>
          </div>}
          <ul className="max-h-96 divide-y overflow-y-auto text-sm">{topics.data?.map((t) => <li key={t.id} className="flex items-center justify-between py-2"><span><span className="font-mono text-xs text-slate-400">{t.code}</span> {t.name} <span className="text-slate-500">· {t.questions} câu{!t.is_active && ' · đã tắt'}</span></span><button className="btn-ghost btn-sm" onClick={() => setTopic(t)}><Pencil className="h-4 w-4" /></button></li>)}</ul>
        </div>
      </div>
    </div>
  );
}
