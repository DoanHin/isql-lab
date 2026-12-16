import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, LogIn, ShieldCheck, UserPlus, Code2, BarChart3, Lock, ArrowLeft } from 'lucide-react';
import { get, post } from '../api';
import { useAuth } from '../auth';
import { Logo, Spinner, Field } from '../ui/kit';
import { useToast } from '../ui/toast';

type Mode = 'login' | 'register' | 'admin';

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const { refresh } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ username: '', password: '', password2: '', fullName: '', seqNo: '', classId: '' });
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => { if (mode === 'register' && !classes.length) get('/public/classes').then(setClasses).catch(() => {}); }, [mode, classes.length]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null);
    if (mode === 'register') {
      if (form.password.length < 8) return setErr('Mật khẩu phải có tối thiểu 8 ký tự.');
      if (form.password !== form.password2) return setErr('Mật khẩu nhập lại không khớp.');
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        const r = await post('/auth/register', { username: form.username, password: form.password, fullName: form.fullName, seqNo: form.seqNo, classId: form.classId });
        toast(r.message, 'success');
        setMode('login'); setForm({ ...form, password: '', password2: '' });
        setErr(null);
        return;
      }
      const r = await post('/auth/login', { username: form.username, password: form.password, mode: mode === 'admin' ? 'admin' : 'student' });
      await refresh();
      nav(r.role === 'admin' ? '/admin' : '/app', { replace: true });
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-950 via-brand-800 to-teal-700 p-10 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
        <Logo size={48} dark />
        <div className="relative space-y-6">
          <h2 className="text-3xl font-bold leading-tight text-white">Học cơ sở dữ liệu<br />bằng cách <span className="text-teal-300">thực hành thật</span>.</h2>
          <ul className="space-y-3 text-sm text-blue-100">
            <li className="flex gap-3"><Code2 className="h-5 w-5 text-teal-300" /> Viết và chạy câu lệnh SQL ngay trên trình duyệt, không cần cài đặt phần mềm.</li>
            <li className="flex gap-3"><Database className="h-5 w-5 text-teal-300" /> 20 bộ cơ sở dữ liệu thực tế với sơ đồ quan hệ trực quan.</li>
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 text-teal-300" /> Chấm tự động bằng kết quả thực thi trên nhiều bộ dữ liệu kiểm thử.</li>
            <li className="flex gap-3"><BarChart3 className="h-5 w-5 text-teal-300" /> Theo dõi tiến bộ, kết quả luyện tập và kiểm tra.</li>
          </ul>
        </div>
        <div className="relative text-xs text-blue-200">Tin học 11 – Chủ đề Cơ sở dữ liệu và Ngôn ngữ SQL</div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo size={64} />
            <p className="mt-2 text-sm text-slate-500">Nền tảng luyện tập và kiểm tra cơ sở dữ liệu</p>
          </div>
          <div className="card p-6">
            {mode === 'admin' && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-navy-900 px-3 py-2 text-sm text-white"><Lock className="h-4 w-4 text-teal-300" /> Đăng nhập quản trị (giáo viên)</div>
            )}
            <h2 className="mb-4 text-lg font-semibold">{mode === 'register' ? 'Đăng ký tài khoản học sinh' : mode === 'admin' ? 'Tài khoản quản trị' : 'Đăng nhập'}</h2>
            <form onSubmit={submit} className="space-y-3">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="STT trong lớp"><input className="input" type="number" min={1} max={999} required value={form.seqNo} onChange={set('seqNo')} /></Field>
                    <Field label="Lớp" className="col-span-2">
                      <select className="input" required value={form.classId} onChange={set('classId')}>
                        <option value="">— Chọn lớp —</option>
                        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </Field>
                  </div>
                  <Field label="Họ và tên"><input className="input" required maxLength={100} value={form.fullName} onChange={set('fullName')} placeholder="Nguyễn Văn An" /></Field>
                </>
              )}
              <Field label="Tên đăng nhập" hint={mode === 'register' ? 'Chữ không dấu, số, dấu chấm hoặc gạch dưới (3–32 ký tự). Không dùng email.' : undefined}>
                <input className="input" required autoComplete="username" value={form.username} onChange={set('username')} autoFocus />
              </Field>
              <Field label="Mật khẩu" hint={mode === 'register' ? 'Tối thiểu 8 ký tự.' : undefined}>
                <input className="input" type="password" required autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} />
              </Field>
              {mode === 'register' && <Field label="Nhập lại mật khẩu"><input className="input" type="password" required value={form.password2} onChange={set('password2')} /></Field>}
              {err && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</div>}
              <button className={mode === 'admin' ? 'btn w-full bg-navy-900 text-white hover:bg-navy-800' : 'btn-primary w-full'} disabled={busy}>
                {busy ? <Spinner /> : mode === 'register' ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {mode === 'register' ? 'Đăng ký' : 'Đăng nhập'}
              </button>
            </form>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {mode !== 'login' ? (
                <button className="btn-outline col-span-2" onClick={() => { setMode('login'); setErr(null); }}><ArrowLeft className="h-4 w-4" /> Quay lại đăng nhập học sinh</button>
              ) : (
                <>
                  <button className="btn-outline" onClick={() => { setMode('register'); setErr(null); }}><UserPlus className="h-4 w-4" /> Đăng ký</button>
                  <button className="btn-outline" onClick={() => { setMode('admin'); setErr(null); }}><ShieldCheck className="h-4 w-4" /> Quản trị</button>
                </>
              )}
            </div>
            {mode === 'register' && <p className="mt-3 text-xs text-slate-500">Sau khi đăng ký, tài khoản cần được giáo viên phê duyệt trước khi sử dụng.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
