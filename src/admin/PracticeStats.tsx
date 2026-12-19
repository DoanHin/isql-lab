import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, BookOpenCheck, Target, Database, Search, AlertTriangle } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { Empty, ErrorBox, PageHeader, PageLoading, Stat } from '../ui/kit';
import { fmtDate, fmtNum, SKILL_LABEL } from '../api';

const pct = (c: number, n: number) => (n ? Math.round((c / n) * 100) : null);
/** Màu theo mức (kèm số % bên cạnh, không chỉ dựa vào màu). */
const rateTone = (r: number | null) => (r === null ? 'bg-slate-200' : r >= 70 ? 'bg-emerald-500' : r >= 50 ? 'bg-amber-500' : 'bg-rose-500');
const rateText = (r: number | null) => (r === null ? 'text-slate-400' : r >= 70 ? 'text-emerald-700' : r >= 50 ? 'text-amber-700' : 'text-rose-700');

function ago(d?: string | null) {
  if (!d) return 'Chưa luyện';
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days <= 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  if (days < 30) return `${days} ngày trước`;
  return new Date(d).toLocaleDateString('vi-VN');
}

function RateRow({ label, sub, correct, total }: { label: string; sub: string; correct: number; total: number }) {
  const r = pct(correct, total);
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-slate-800" title={label}>{label}</span>
        <span className={clsx('shrink-0 font-semibold tabular-nums', rateText(r))}>{r === null ? '—' : `${r}%`}</span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={clsx('h-full rounded-full', rateTone(r))} style={{ width: `${r ?? 0}%` }} /></div>
        <span className="w-20 shrink-0 text-right text-[11px] text-slate-400">{sub}</span>
      </div>
    </div>
  );
}

type SortKey = 'seq' | 'rate_low' | 'least' | 'recent';
const SORTS: { id: SortKey; label: string }[] = [
  { id: 'seq', label: 'Theo lớp, STT' },
  { id: 'rate_low', label: 'Tỉ lệ đúng thấp trước' },
  { id: 'least', label: 'Luyện ít nhất trước' },
  { id: 'recent', label: 'Hoạt động gần đây' },
];
const PAGE = 40;

export default function PracticeStats() {
  const classes = useApi<any[]>('/admin/classes');
  const [classId, setClassId] = useState('');
  const { data, error, loading, reload } = useApi<any>(`/admin/practice-stats?classId=${classId}`);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('seq');
  const [onlyIdle, setOnlyIdle] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const classList = (classes.data || []).filter((c: any) => (c.students ?? 1) > 0).sort((a: any, b: any) => String(a.name).localeCompare(String(b.name), 'vi', { numeric: true }));
  const students: any[] = data?.students || [];

  const sum = useMemo(() => {
    const week = Date.now() - 7 * 86400000;
    const active = students.filter((s) => s.answered + s.sql_checks > 0);
    return {
      total: students.length,
      active: active.length,
      week: students.filter((s) => s.last_active && new Date(s.last_active).getTime() > week).length,
      answered: students.reduce((a, s) => a + s.answered, 0),
      correct: students.reduce((a, s) => a + s.correct, 0),
      sqlSolved: students.reduce((a, s) => a + s.sql_solved, 0),
    };
  }, [students]);

  const byClass = useMemo(() => {
    const m = new Map<string, { name: string; total: number; active: number; answered: number; correct: number; sql: number }>();
    for (const s of students) {
      const x = m.get(s.class_name) || { name: s.class_name, total: 0, active: 0, answered: 0, correct: 0, sql: 0 };
      x.total++; if (s.answered + s.sql_checks > 0) x.active++; x.answered += s.answered; x.correct += s.correct; x.sql += s.sql_solved;
      m.set(s.class_name, x);
    }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
  }, [students]);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    let r = students.filter((s) => (!k || s.full_name.toLowerCase().includes(k) || String(s.seq_no) === k) && (!onlyIdle || s.answered + s.sql_checks === 0));
    const rate = (s: any) => (s.answered ? s.correct / s.answered : 2);
    if (sort === 'rate_low') r = [...r].sort((a, b) => rate(a) - rate(b));
    if (sort === 'least') r = [...r].sort((a, b) => a.answered + a.sql_checks - (b.answered + b.sql_checks));
    if (sort === 'recent') r = [...r].sort((a, b) => (b.last_active ? +new Date(b.last_active) : 0) - (a.last_active ? +new Date(a.last_active) : 0));
    return r;
  }, [students, q, sort, onlyIdle]);

  const avgRate = pct(sum.correct, sum.answered);
  const showCompare = !classId && byClass.length > 1;
  const weak = (data?.byTopic || []).filter((t: any) => t.answered >= 10 && (pct(t.correct, t.answered) ?? 100) < 50);

  return (
    <div className="space-y-4">
      <PageHeader title="Thống kê luyện tập" desc="Học sinh đã luyện tập đến đâu, bài nào còn yếu."
        actions={<select className="input w-full sm:w-44" value={classId} onChange={(e) => { setClassId(e.target.value); setLimit(PAGE); }}>
          <option value="">Tất cả các lớp</option>{classList.map((c: any) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
        </select>} />

      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Đã luyện tập" value={<>{sum.active}<span className="text-base font-medium text-slate-400">/{sum.total}</span></>} icon={<Users className="h-5 w-5" />} hint={`${sum.week} bạn luyện trong 7 ngày qua`} />
          <Stat label="Câu lí thuyết đã làm" value={fmtNum(sum.answered, 0)} icon={<BookOpenCheck className="h-5 w-5" />} tone="teal" hint={sum.active ? `TB ${fmtNum(sum.answered / sum.active, 0)} câu/bạn` : '—'} />
          <Stat label="Tỉ lệ đúng trung bình" value={avgRate === null ? '—' : `${avgRate}%`} icon={<Target className="h-5 w-5" />} tone={avgRate === null ? 'slate' : avgRate >= 70 ? 'emerald' : avgRate >= 50 ? 'amber' : 'rose'} hint="Trắc nghiệm và đúng/sai" />
          <Stat label="Bài SQL đã giải" value={fmtNum(sum.sqlSolved, 0)} icon={<Database className="h-5 w-5" />} tone="amber" hint="Tính mỗi bài một lần/bạn" />
        </div>

        {weak.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div><b>Bài cần ôn lại</b> (tỉ lệ đúng dưới 50%): {weak.map((t: any) => t.name).join('; ')}.</div>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-5">
          <div className="card p-4 sm:p-5 lg:col-span-3">
            <div className="mb-1 font-semibold">Hoạt động 14 ngày qua</div>
            <div className="mb-3 text-xs text-slate-500">Số câu học sinh trả lời mỗi ngày (lí thuyết và SQL).</div>
            {!data.daily.some((d: any) => d.n) ? <Empty text="Chưa có học sinh luyện tập trong 14 ngày qua." /> : (
              <div className="h-52"><ResponsiveContainer>
                <BarChart data={data.daily} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#eef2f7" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={(v: any, k: any) => [v, k === 'n' ? 'Câu trả lời' : 'Học sinh']} labelFormatter={(l) => `Ngày ${l}`} />
                  <Bar dataKey="n" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer></div>
            )}
          </div>
          <div className="card p-4 sm:p-5 lg:col-span-2">
            <div className="mb-1 font-semibold">Kĩ năng SQL</div>
            <div className="mb-1 text-xs text-slate-500">Tỉ lệ lượt kiểm tra đúng.</div>
            {!data.bySkill.length ? <Empty text="Chưa có lượt thực hành SQL." /> : <div className="divide-y divide-slate-100">
              {data.bySkill.map((s: any) => <RateRow key={s.skill} label={SKILL_LABEL[s.skill] || s.skill} sub={`${s.checks} lượt`} correct={s.correct} total={s.checks} />)}
            </div>}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-5">
          <div className={clsx('card p-4 sm:p-5', showCompare ? 'lg:col-span-3' : 'lg:col-span-5')}>
            <div className="mb-1 font-semibold">Tỉ lệ đúng theo bài</div>
            <div className="mb-1 text-xs text-slate-500">Xanh ≥ 70% · vàng 50–69% · đỏ dưới 50%.</div>
            {!data.byTopic.length ? <Empty text="Chưa có lượt luyện lí thuyết." /> : <div className={clsx('divide-y divide-slate-100', !showCompare && 'lg:grid lg:grid-cols-2 lg:gap-x-8 lg:divide-y-0')}>
              {data.byTopic.map((t: any) => <RateRow key={t.code} label={t.name} sub={`${t.answered} câu`} correct={t.correct} total={t.answered} />)}
            </div>}
          </div>
          {showCompare && (
            <div className="card p-4 sm:p-5 lg:col-span-2">
              <div className="mb-3 font-semibold">So sánh các lớp</div>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead className="text-left text-xs text-slate-500"><tr><th className="pb-2 font-medium">Lớp</th><th className="pb-2 font-medium">Đã luyện</th><th className="pb-2 text-right font-medium">Đúng</th><th className="pb-2 text-right font-medium">SQL</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{byClass.map((c) => { const r = pct(c.correct, c.answered); return (
                  <tr key={c.name} className="cursor-pointer hover:bg-slate-50" onClick={() => { const x = classList.find((k: any) => k.name === c.name); if (x) setClassId(String(x.id)); }}>
                    <td className="py-2 font-semibold text-brand-700">{c.name}</td>
                    <td className="py-2 tabular-nums">{c.active}/{c.total}</td>
                    <td className={clsx('py-2 text-right font-semibold tabular-nums', rateText(r))}>{r === null ? '—' : `${r}%`}</td>
                    <td className="py-2 text-right tabular-nums">{c.sql}</td>
                  </tr>); })}</tbody>
              </table></div>
              <div className="mt-2 text-xs text-slate-400">Bấm vào một lớp để xem riêng lớp đó.</div>
            </div>
          )}
        </div>

        <div className="card p-0">
          <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center sm:p-4">
            <div className="font-semibold sm:mr-auto">Từng học sinh <span className="font-normal text-slate-400">({list.length})</span></div>
            <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" /><input className="input pl-8 sm:w-56" placeholder="Tìm tên hoặc STT" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} /></div>
            <select className="input sm:w-52" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            <label className="flex items-center gap-2 whitespace-nowrap text-sm"><input type="checkbox" checked={onlyIdle} onChange={(e) => { setOnlyIdle(e.target.checked); setLimit(PAGE); }} /> Chỉ bạn chưa luyện</label>
          </div>
          {!list.length ? <div className="p-4"><Empty text={students.length ? 'Không có học sinh phù hợp.' : 'Chưa có học sinh được duyệt.'} /></div> : <>
            {/* Máy tính: bảng */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr>
                <th className="px-4 py-2 font-medium">Học sinh</th>
                <th className="px-4 py-2 font-medium">Lí thuyết</th>
                <th className="w-48 px-4 py-2 font-medium">Tỉ lệ đúng</th>
                <th className="px-4 py-2 text-right font-medium">SQL đã giải</th>
                <th className="px-4 py-2 text-right font-medium">Lần gần nhất</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">{list.slice(0, limit).map((s) => { const r = pct(s.correct, s.answered); return (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-2.5"><div className="font-medium text-slate-800">{s.full_name}</div><div className="text-xs text-slate-500">Lớp {s.class_name} · STT {s.seq_no}</div></td>
                  <td className="px-4 py-2.5 tabular-nums">{s.answered ? <>{s.answered} câu <span className="text-xs text-slate-400">· {s.sessions} lượt</span></> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-4 py-2.5">{r === null ? <span className="text-slate-400">—</span> : <div className="flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={clsx('h-full rounded-full', rateTone(r))} style={{ width: `${r}%` }} /></div><span className={clsx('w-10 text-right text-xs font-semibold tabular-nums', rateText(r))}>{r}%</span></div>}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{s.sql_solved || <span className="text-slate-400">0</span>}</td>
                  <td className="px-4 py-2.5 text-right text-xs text-slate-500" title={fmtDate(s.last_active)}>{ago(s.last_active)}</td>
                </tr>); })}</tbody>
            </table>
            {/* Điện thoại: thẻ */}
            <div className="divide-y divide-slate-100 md:hidden">{list.slice(0, limit).map((s) => { const r = pct(s.correct, s.answered); return (
              <div key={s.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><div className="truncate font-medium text-slate-800">{s.full_name}</div><div className="text-xs text-slate-500">Lớp {s.class_name} · STT {s.seq_no} · {ago(s.last_active)}</div></div>
                  <span className={clsx('shrink-0 text-sm font-semibold tabular-nums', rateText(r))}>{r === null ? '—' : `${r}%`}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={clsx('h-full rounded-full', rateTone(r))} style={{ width: `${r ?? 0}%` }} /></div>
                <div className="mt-1.5 flex gap-4 text-xs text-slate-500"><span>{s.answered} câu lí thuyết</span><span>{s.sql_solved} bài SQL</span></div>
              </div>); })}</div>
            {list.length > limit && <div className="border-t p-3 text-center"><button className="btn-outline btn-sm" onClick={() => setLimit(limit + PAGE * 2)}>Xem thêm ({list.length - limit} bạn)</button></div>}
          </>}
        </div>
      </>}
    </div>
  );
}
