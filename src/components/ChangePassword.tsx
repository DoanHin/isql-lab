import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { post } from '../api';
import { Field, Spinner } from '../ui/kit';
import { useToast } from '../ui/toast';

export default function ChangePassword({ admin }: { admin?: boolean }) {
  const toast = useToast();
  const [f, setF] = useState({ cur: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.next !== f.again) return toast('Mật khẩu nhập lại không khớp.', 'error');
    setBusy(true);
    try { const r = await post('/auth/change-password', { currentPassword: f.cur, newPassword: f.next }); toast(r.message, 'success'); setF({ cur: '', next: '', again: '' }); }
    catch (er: any) { toast(er.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Mật khẩu hiện tại"><input type="password" className="input" autoComplete="current-password" value={f.cur} onChange={(e) => setF({ ...f, cur: e.target.value })} required /></Field>
      <Field label="Mật khẩu mới" hint={admin ? 'Tối thiểu 10 ký tự, gồm cả chữ và số.' : 'Tối thiểu 8 ký tự.'}><input type="password" className="input" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required /></Field>
      <Field label="Nhập lại mật khẩu mới"><input type="password" className="input" autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} required /></Field>
      <button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : <KeyRound className="h-4 w-4" />} Đổi mật khẩu</button>
    </form>
  );
}
