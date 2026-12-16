import { KeyRound, Link2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

export interface Diagram { tables: { name: string; label: string; columns: { name: string; type: string; label: string; pk: boolean; ref: string | null }[] }[]; relations: { from: string; to: string }[] }

/** Sơ đồ quan hệ: các bảng dạng thẻ, đường nối khóa ngoại → khóa chính. */
export default function SchemaDiagram({ diagram, compact }: { diagram: Diagram; compact?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ x1: number; y1: number; x2: number; y2: number }[]>([]);
  useLayoutEffect(() => {
    const calc = () => {
      const root = box.current; if (!root) return;
      const rb = root.getBoundingClientRect();
      const out: typeof lines = [];
      for (const r of diagram.relations) {
        const a = root.querySelector<HTMLElement>(`[data-col="${r.from}"]`);
        const b = root.querySelector<HTMLElement>(`[data-col="${r.to}"]`);
        if (!a || !b) continue;
        const ab = a.getBoundingClientRect(), bb = b.getBoundingClientRect();
        const leftToRight = ab.left < bb.left;
        out.push({ x1: (leftToRight ? ab.right : ab.left) - rb.left, y1: ab.top + ab.height / 2 - rb.top, x2: (leftToRight ? bb.left : bb.right) - rb.left, y2: bb.top + bb.height / 2 - rb.top });
      }
      setLines(out);
    };
    calc();
    const ro = new ResizeObserver(calc);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [diagram]);
  return (
    <div ref={box} className="relative">
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        {lines.map((l, i) => {
          const mx = (l.x1 + l.x2) / 2;
          return <g key={i}><path d={`M${l.x1},${l.y1} C${mx},${l.y1} ${mx},${l.y2} ${l.x2},${l.y2}`} fill="none" stroke="#14b8a6" strokeWidth="1.8" strokeDasharray="5 3" /><circle cx={l.x2} cy={l.y2} r="3.5" fill="#2563eb" /><circle cx={l.x1} cy={l.y1} r="3" fill="#14b8a6" /></g>;
        })}
      </svg>
      <div className={compact ? 'flex flex-wrap gap-6' : 'flex flex-wrap gap-x-14 gap-y-6'}>
        {diagram.tables.map((t) => (
          <div key={t.name} className="relative z-10 w-56 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-brand-600 to-teal-600 px-3 py-1.5 text-white">
              <div className="font-mono text-sm font-semibold">{t.name}</div>
              {t.label !== t.name && <div className="text-[11px] opacity-90">{t.label}</div>}
            </div>
            <ul className="divide-y divide-slate-100">
              {t.columns.map((c) => (
                <li key={c.name} data-col={`${t.name}.${c.name}`} className="flex items-center gap-1.5 px-3 py-1 text-xs" title={c.label}>
                  {c.pk ? <KeyRound className="h-3 w-3 shrink-0 text-amber-500" /> : c.ref ? <Link2 className="h-3 w-3 shrink-0 text-teal-600" /> : <span className="w-3" />}
                  <span className={`font-mono ${c.pk ? 'font-bold text-slate-900' : 'text-slate-700'} ${c.pk ? 'underline decoration-amber-400' : ''}`}>{c.name}</span>
                  <span className="ml-auto font-mono text-[10px] text-slate-400">{c.type}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1"><KeyRound className="h-3 w-3 text-amber-500" /> Khóa chính</span>
        <span className="flex items-center gap-1"><Link2 className="h-3 w-3 text-teal-600" /> Khóa ngoại (đường nét đứt nối tới khóa chính được tham chiếu)</span>
      </div>
    </div>
  );
}

export function StructureTable({ diagram }: { diagram: Diagram }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {diagram.tables.map((t) => (
        <div key={t.name} className="rounded-lg border border-slate-200">
          <div className="border-b bg-slate-50 px-3 py-1.5 text-sm font-semibold"><span className="font-mono">{t.name}</span> <span className="font-normal text-slate-500">– {t.label}</span></div>
          <table className="w-full text-xs">
            <thead><tr className="text-left text-slate-500"><th className="px-3 py-1">Trường</th><th className="px-3 py-1">Kiểu</th><th className="px-3 py-1">Ý nghĩa</th><th className="px-3 py-1">Khóa</th></tr></thead>
            <tbody>
              {t.columns.map((c) => (
                <tr key={c.name} className="border-t border-slate-100">
                  <td className="px-3 py-1 font-mono">{c.name}</td><td className="px-3 py-1 font-mono text-slate-500">{c.type}</td><td className="px-3 py-1">{c.label}</td>
                  <td className="px-3 py-1">{c.pk && <span className="badge bg-amber-100 text-amber-800">PK</span>} {c.ref && <span className="badge bg-teal-100 text-teal-700" title={c.ref}>FK → {c.ref}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
