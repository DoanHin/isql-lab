import { Link } from 'react-router-dom';
import { ListChecks, ToggleLeft, Code2, ArrowRight, BookOpenCheck, Check, Lock } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { StudentHeader } from './StudentLayout';

export default function PracticeHub() {
  const { data } = useApi<any[]>('/practice/topics');
  const st = useApi<any>('/practice/settings').data;
  const mcq = data?.reduce((s, t) => s + t.mcq_count, 0);
  const tf = data?.reduce((s, t) => s + t.tf_count, 0);
  const items = [
    { to: '/app/practice/mcq', title: 'Trắc nghiệm 4 lựa chọn', icon: ListChecks, meta: mcq !== undefined ? `${mcq} câu hỏi` : '', color: 'from-brand-500 to-indigo-500', ring: 'hover:border-brand-300', open: st ? st.mcq_open : true,
      points: [st ? `Mỗi lượt ${st.mcq_count} câu ngẫu nhiên` : 'Câu hỏi lấy ngẫu nhiên', 'Biết đúng/sai ngay sau mỗi câu', 'Có giải thích chi tiết'] },
    { to: '/app/practice/tf', title: 'Trắc nghiệm đúng/sai', icon: ToggleLeft, meta: tf !== undefined ? `${tf} câu hỏi` : '', color: 'from-violet-500 to-fuchsia-500', ring: 'hover:border-violet-300', open: st ? st.tf_open : true,
      points: [st ? `Mỗi lượt ${st.tf_count} câu, mỗi câu 4 ý a, b, c, d` : 'Mỗi câu gồm 4 ý a, b, c, d', 'Xác định từng ý đúng hay sai', 'Xem giải thích cho từng ý'] },
    { to: '/app/practice/sql', title: 'Thực hành SQL', icon: Code2, meta: st ? (st.sql_open_sets ? `${st.sql_open_sets} bộ CSDL đang mở` : 'Chưa mở') : '', color: 'from-teal-500 to-emerald-500', ring: 'hover:border-teal-300', open: st ? st.sql_open_sets > 0 : true,
      points: ['Viết và chạy câu lệnh thật', 'Xem bảng dữ liệu và sơ đồ quan hệ', 'Chấm tự động theo kết quả'] },
  ];
  return (
    <div>
      <StudentHeader icon={<BookOpenCheck />} title="Luyện tập" desc="Luyện không giới hạn số lần. Lịch sử được lưu để bạn theo dõi tiến bộ." />
      <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className={`group flex flex-col overflow-hidden rounded-2xl border-2 border-transparent bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl ${i.ring}`}>
            <div className={`relative h-16 bg-gradient-to-br sm:h-28 ${i.color}`}>
              <div className="absolute -bottom-6 left-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg sm:-bottom-7 sm:left-5 sm:h-14 sm:w-14"><i.icon className="h-6 w-6 text-slate-700 sm:h-7 sm:w-7" /></div>
              <div className="absolute right-4 top-4 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{i.meta}</div>
            </div>
            <div className="flex flex-1 flex-col p-4 pt-9 sm:p-5 sm:pt-10">
              <div className="text-lg font-bold text-slate-900">{i.title}</div>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm text-slate-600">
                {i.points.map((p) => <li key={p} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{p}</li>)}
              </ul>
              {i.open
                ? <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition group-hover:bg-brand-600">Bắt đầu <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></div>
                : <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-500"><Lock className="h-4 w-4" /> Giáo viên chưa mở</div>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
