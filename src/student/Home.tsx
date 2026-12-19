import { Link } from 'react-router-dom';
import { BookOpenCheck, ClipboardCheck, ListChecks, ToggleLeft, Code2, ArrowRight, Clock, Play, Trophy, Flame, CheckCircle2, CalendarClock } from 'lucide-react';
import { useAuth } from '../auth';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageLoading } from '../ui/kit';
import { fmtDate, fmtNum } from '../api';

function Ring({ value, size = 112 }: { value: number; size?: number }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.2)" strokeWidth={10} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke="white" strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset .8s' }} />
    </svg>
  );
}

function Bar({ value, className = 'bg-brand-500' }: { value: number; className?: string }) {
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${className}`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} /></div>;
}

export default function Home() {
  const { user } = useAuth();
  const home = useApi<any>('/student/home');
  const pst = useApi<any>('/practice/settings').data;
  const exams = useApi<any[]>('/exams/available');
  const topics = useApi<any[]>('/practice/topics');
  const h = new Date().getHours();
  const greet = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const d = home.data;
  const open = (exams.data || []).filter((e) => e.active_attempt_id || (e.phase === 'ongoing' && e.remaining > 0));
  const upcoming = (exams.data || []).filter((e) => e.phase === 'scheduled');
  const mcq = topics.data?.reduce((s, t) => s + t.mcq_count, 0);
  const tf = topics.data?.reduce((s, t) => s + t.tf_count, 0);

  const practice = [
    { to: '/app/practice/mcq', title: 'Trắc nghiệm', desc: pst ? `${pst.mcq_count} câu ngẫu nhiên mỗi lượt` : '4 lựa chọn, có giải thích', icon: ListChecks, meta: pst && !pst.mcq_open ? 'Giáo viên chưa mở' : mcq !== undefined ? `${mcq} câu` : '', color: 'from-brand-500 to-indigo-500' },
    { to: '/app/practice/tf', title: 'Đúng / Sai', desc: 'Mỗi câu 4 ý a, b, c, d', icon: ToggleLeft, meta: pst && !pst.tf_open ? 'Giáo viên chưa mở' : tf !== undefined ? `${tf} câu` : '', color: 'from-violet-500 to-fuchsia-500' },
    { to: '/app/practice/sql', title: 'Thực hành SQL', desc: 'Viết lệnh, chấm tự động', icon: Code2, meta: pst && !pst.sql_open_sets ? 'Giáo viên chưa mở' : d ? `${d.sql_solved}/${d.sql_total} bài` : '', color: 'from-teal-500 to-emerald-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Lời chào + hành động chính */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-brand-700 to-teal-600 p-6 text-white shadow-xl sm:p-8">
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0">
            <div className="text-sm text-white/75">{greet} 👋</div>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{user?.full_name || user?.username}</h1>
            <div className="mt-2 text-sm text-white/80">{user?.role === 'admin' ? 'Đang xem giao diện học sinh với vai trò giáo viên' : `Lớp ${user?.class_name} · STT ${user?.seq_no}`}</div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/app/practice" className="btn bg-white px-5 py-2.5 text-brand-700 shadow hover:bg-brand-50"><BookOpenCheck className="h-4 w-4" /> Luyện tập ngay</Link>
              <Link to="/app/exams" className="btn border border-white/40 bg-white/10 px-5 py-2.5 text-white hover:bg-white/20">
                <ClipboardCheck className="h-4 w-4" /> Bài kiểm tra
                {open.length > 0 && <span className="ml-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-navy-900">{open.length} đang mở</span>}
              </Link>
            </div>
          </div>
          {d && (
            <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 backdrop-blur">
              <div className="relative">
                <Ring value={d.completion} />
                <div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-2xl font-bold">{fmtNum(d.completion * 100, 0)}%</div><div className="text-[11px] text-white/70">hoàn thành</div></div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2"><Flame className="h-4 w-4 text-amber-300" /> {d.sessions} phiên luyện tập</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> {d.answered ? `${fmtNum((d.correct / d.answered) * 100, 0)}% câu trả lời đúng` : 'Chưa trả lời câu nào'}</div>
                <div className="flex items-center gap-2"><Code2 className="h-4 w-4 text-teal-200" /> {d.sql_solved} bài SQL đã giải</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bài kiểm tra đang mở */}
      {open.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Bài kiểm tra đang mở</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {open.map((e) => (
              <Link key={e.id} to="/app/exams" className="group flex items-center gap-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-4 transition hover:border-emerald-400 hover:bg-emerald-50">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white"><Play className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-slate-900">{e.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-600"><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{e.duration_minutes} phút</span>{e.close_at && <span>Đóng lúc {fmtDate(e.close_at)}</span>}</div>
                </div>
                <span className="text-sm font-semibold text-emerald-700 group-hover:underline">{e.active_attempt_id ? 'Tiếp tục' : 'Vào thi'}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Luyện tập nhanh */}
      <section>
        <div className="mb-3 flex items-end justify-between"><h2 className="text-lg font-bold">Luyện tập</h2><Link to="/app/practice" className="text-sm font-medium text-brand-600 hover:underline">Xem tất cả</Link></div>
        <div className="grid gap-4 sm:grid-cols-3">
          {practice.map((p) => (
            <Link key={p.to} to={p.to} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${p.color} opacity-10 transition group-hover:opacity-20`} />
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${p.color} text-white shadow-md`}><p.icon className="h-6 w-6" /></div>
              <div className="mt-4 text-lg font-bold text-slate-900">{p.title}</div>
              <div className="text-sm text-slate-500">{p.desc}</div>
              <div className="mt-4 flex items-center justify-between text-sm"><span className="font-medium text-slate-400">{p.meta}</span><ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-600" /></div>
            </Link>
          ))}
        </div>
      </section>

      {home.loading ? <PageLoading /> : home.error ? <ErrorBox error={home.error} onRetry={home.reload} /> : d && (
        <section className="grid gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="mb-4 font-bold">Tiến độ của bạn</h2>
            <div className="space-y-4 text-sm">
              <div><div className="mb-1.5 flex justify-between"><span className="text-slate-600">Câu hỏi lý thuyết</span><span className="font-semibold">{d.q_done}<span className="text-slate-400">/{d.q_total}</span></span></div><Bar value={d.q_total ? d.q_done / d.q_total : 0} /></div>
              {d.sql_total > 0 && <div><div className="mb-1.5 flex justify-between"><span className="text-slate-600">Bài tập SQL</span><span className="font-semibold">{d.sql_solved}<span className="text-slate-400">/{d.sql_total}</span></span></div><Bar value={d.sql_total ? d.sql_solved / d.sql_total : 0} className="bg-teal-500" /></div>}
              <div><div className="mb-1.5 flex justify-between"><span className="text-slate-600">Tỷ lệ trả lời đúng</span><span className="font-semibold">{d.answered ? `${fmtNum((d.correct / d.answered) * 100, 0)}%` : '—'}</span></div><Bar value={d.answered ? d.correct / d.answered : 0} className="bg-emerald-500" /></div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Điểm kiểm tra gần đây</h2><Link to="/app/results" className="text-sm font-medium text-brand-600 hover:underline">Kết quả học tập</Link></div>
            {d.exams.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-slate-400"><Trophy className="h-8 w-8 text-slate-300" />Chưa có kết quả kiểm tra được công bố.
                {upcoming.length > 0 && <span className="flex items-center gap-1 text-slate-500"><CalendarClock className="h-4 w-4" /> Sắp tới: {upcoming[0].title} ({fmtDate(upcoming[0].open_at)})</span>}
              </div>
            ) : (
              <ul className="space-y-2">
                {d.exams.map((e: any, i: number) => {
                  const pct = e.total_points ? e.final_score / e.total_points : 0;
                  return (
                    <li key={i} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${pct >= 0.8 ? 'bg-emerald-500' : pct >= 0.5 ? 'bg-brand-500' : 'bg-amber-500'}`}>{fmtNum(e.final_score, 1)}</div>
                      <div className="min-w-0 flex-1"><div className="truncate font-medium">{e.title}</div><div className="text-xs text-slate-500">{fmtDate(e.submitted_at)}</div></div>
                      <div className="text-sm text-slate-500">/{fmtNum(e.total_points)}</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
