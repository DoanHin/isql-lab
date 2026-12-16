import { Link } from 'react-router-dom';
import { ListChecks, ToggleLeft, Code2, ArrowRight } from 'lucide-react';
import { PageHeader } from '../ui/kit';
import { useApi } from '../ui/useApi';

export default function PracticeHub() {
  const { data } = useApi<any[]>('/practice/topics');
  const mcq = data?.reduce((s, t) => s + t.mcq_count, 0);
  const tf = data?.reduce((s, t) => s + t.tf_count, 0);
  const items = [
    { to: '/app/practice/mcq', title: 'Trắc nghiệm 4 lựa chọn', desc: 'Chọn chủ đề, mức độ, số câu. Xem đáp án và giải thích ngay sau mỗi câu.', icon: ListChecks, meta: mcq !== undefined ? `${mcq} câu hỏi` : '' },
    { to: '/app/practice/tf', title: 'Trắc nghiệm đúng/sai', desc: 'Mỗi câu gồm 4 ý a, b, c, d. Xác định từng ý đúng hay sai.', icon: ToggleLeft, meta: tf !== undefined ? `${tf} câu hỏi` : '' },
    { to: '/app/practice/sql', title: 'Thực hành SQL', desc: 'Viết và chạy câu lệnh trên 20 bộ CSDL, chấm tự động theo kết quả thực thi.', icon: Code2, meta: '20 bộ CSDL · 300 bài' },
  ];
  return (
    <div>
      <PageHeader title="Luyện tập" desc="Luyện tập không giới hạn số lần. Lịch sử được lưu để theo dõi tiến độ." />
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 text-white"><i.icon className="h-6 w-6" /></div>
            <div className="text-lg font-semibold">{i.title}</div>
            <p className="mt-1 flex-1 text-sm text-slate-500">{i.desc}</p>
            <div className="mt-4 flex items-center justify-between text-sm"><span className="text-slate-500">{i.meta}</span><span className="flex items-center gap-1 font-medium text-brand-600">Bắt đầu <ArrowRight className="h-4 w-4" /></span></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
