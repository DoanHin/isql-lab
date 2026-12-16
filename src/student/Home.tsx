import { Link } from 'react-router-dom';
import { BookOpenCheck, ClipboardCheck, Database, BarChart3, UserCircle2, Target, CheckCircle2, Code2, Layers } from 'lucide-react';
import { useAuth } from '../auth';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageLoading, Progress, Stat } from '../ui/kit';
import { fmtDate, fmtNum } from '../api';

const CARDS = [
  { to: '/app/practice', title: 'Luyện tập', desc: 'Trắc nghiệm, đúng/sai và thực hành SQL không giới hạn.', icon: BookOpenCheck, color: 'from-brand-500 to-brand-600' },
  { to: '/app/exams', title: 'Kiểm tra', desc: 'Làm các bài kiểm tra giáo viên đã giao cho lớp.', icon: ClipboardCheck, color: 'from-teal-500 to-teal-600' },
  { to: '/app/databases', title: 'Kho CSDL', desc: 'Xem cấu trúc, quan hệ và dữ liệu của 20 bộ CSDL mẫu.', icon: Database, color: 'from-sky-500 to-cyan-600' },
  { to: '/app/results', title: 'Kết quả học tập', desc: 'Theo dõi tiến độ luyện tập và điểm kiểm tra.', icon: BarChart3, color: 'from-indigo-500 to-brand-600' },
  { to: '/app/account', title: 'Thông tin tài khoản', desc: 'Xem thông tin cá nhân và đổi mật khẩu.', icon: UserCircle2, color: 'from-slate-500 to-slate-700' },
];

export default function Home() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi<any>('/student/home');
  const h = new Date().getHours();
  const greet = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-teal-500 p-6 text-white shadow">
        <div className="text-sm opacity-90">{greet},</div>
        <div className="mt-1 text-2xl font-bold">{user?.full_name || user?.username}</div>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          {user?.role === 'admin' ? <span className="rounded-full bg-white/20 px-3 py-1">Đang xem giao diện học sinh với vai trò giáo viên</span> : <>
            <span className="rounded-full bg-white/20 px-3 py-1">Lớp {user?.class_name}</span>
            <span className="rounded-full bg-white/20 px-3 py-1">STT {user?.seq_no}</span>
            <span className="rounded-full bg-white/20 px-3 py-1">@{user?.username}</span>
          </>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CARDS.map((c) => (
          <Link key={c.to} to={c.to} className="card group p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${c.color} text-white`}><c.icon className="h-5 w-5" /></div>
            <div className="font-semibold text-slate-900 group-hover:text-brand-700">{c.title}</div>
            <div className="mt-1 text-xs text-slate-500">{c.desc}</div>
          </Link>
        ))}
      </div>

      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Câu lý thuyết đã làm" value={data.answered} icon={<Layers className="h-5 w-5" />} hint={`${data.q_done}/${data.q_total} câu khác nhau`} />
            <Stat label="Tỷ lệ đúng" tone="emerald" value={data.answered ? `${fmtNum((data.correct / data.answered) * 100, 0)}%` : '—'} icon={<CheckCircle2 className="h-5 w-5" />} hint={`${data.correct} câu đúng hoàn toàn`} />
            <Stat label="Bài SQL đã giải" tone="teal" value={`${data.sql_solved}/${data.sql_total}`} icon={<Code2 className="h-5 w-5" />} hint={`${data.sql_checks} lần kiểm tra đáp án`} />
            <Stat label="Mức độ hoàn thành" tone="amber" value={`${fmtNum(data.completion * 100, 1)}%`} icon={<Target className="h-5 w-5" />} hint={`${data.sessions} phiên luyện tập`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <div className="mb-3 font-semibold">Tiến độ chung</div>
              <div className="space-y-3 text-sm">
                <div><div className="mb-1 flex justify-between"><span>Ngân hàng câu hỏi lý thuyết</span><span>{data.q_done}/{data.q_total}</span></div><Progress value={data.q_total ? data.q_done / data.q_total : 0} /></div>
                <div><div className="mb-1 flex justify-between"><span>Bài tập SQL</span><span>{data.sql_solved}/{data.sql_total}</span></div><Progress tone="teal" value={data.sql_total ? data.sql_solved / data.sql_total : 0} /></div>
              </div>
            </div>
            <div className="card p-5">
              <div className="mb-3 font-semibold">Kết quả kiểm tra gần đây</div>
              {data.exams.length === 0 ? <div className="text-sm text-slate-400">Chưa có kết quả kiểm tra được công bố.</div> : (
                <ul className="divide-y text-sm">
                  {data.exams.map((e: any, i: number) => (
                    <li key={i} className="flex items-center justify-between py-2"><div><div className="font-medium">{e.title}</div><div className="text-xs text-slate-500">{fmtDate(e.submitted_at)}</div></div><div className="font-bold text-brand-700">{fmtNum(e.final_score)}/{fmtNum(e.total_points)}</div></li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
