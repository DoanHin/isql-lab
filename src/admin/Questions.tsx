import { useEffect, useState } from 'react';
import { Plus, Upload, Download, FileSpreadsheet, Pencil, Copy, Trash2, Search, Eye, EyeOff, Layers } from 'lucide-react';
import { del, download, fileToBase64, fileToText, get, post, put, LEVEL_LABEL, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, PageLoading, Spinner, Tabs } from '../ui/kit';
import { useToast } from '../ui/toast';

const STATUS: Record<string, [string, any]> = { active: ['Đang dùng', 'emerald'], inactive: ['Tạm ẩn', 'slate'], draft: ['Bản nháp', 'amber'] };
const blank = (type: 'mcq' | 'tf', topic_id: number) => ({ type, topic_id, level: 'NB', content: '', explanation: '', status: 'active',
  options: [0, 1, 2, 3].map((i) => ({ content: '', is_correct: i === 0 })), statements: [0, 1, 2, 3].map(() => ({ content: '', is_true: true, explanation: '' })) });

export default function Questions() {
  const toast = useToast();
  const topics = useApi<any[]>('/admin/topics');
  const [type, setType] = useState<'' | 'mcq' | 'tf'>('');
  const [topicId, setTopicId] = useState('');
  const [level, setLevel] = useState('');
  const [status, setStatus] = useState('');
  const [versions, setVersions] = useState(false);
  const [q, setQ] = useState(''); const [qq, setQq] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [type, topicId, level, status, versions, qq]);
  const list = useApi<any>(`/admin/questions?type=${type}&topicId=${topicId}&level=${level}&status=${status}&versions=${versions ? 1 : ''}&q=${encodeURIComponent(qq)}&page=${page}&size=30`);
  const [edit, setEdit] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [imp, setImp] = useState(false);

  const open = async (id: string) => { try { const d = await get(`/admin/questions/${id}`); setEdit({ ...blank(d.type, d.topic_id), ...d, options: d.options.length ? d.options : blank('mcq', 0).options, statements: d.statements.length ? d.statements : blank('tf', 0).statements }); } catch (e: any) { toast(e.message, 'error'); } };
  const save = async () => {
    setBusy(true);
    try {
      const body = { ...edit, options: edit.type === 'mcq' ? edit.options : undefined, statements: edit.type === 'tf' ? edit.statements : undefined };
      if (edit.id) await put(`/admin/questions/${edit.id}`, body); else await post('/admin/questions', body);
      toast('Đã lưu câu hỏi.', 'success'); setEdit(null); list.reload();
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const dup = async (id: string) => { try { const r = await post(`/admin/questions/${id}/duplicate`); toast(`Đã nhân bản thành ${r.code} (bản nháp).`, 'success'); list.reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const variant = async (id: string) => { try { const r = await post(`/admin/questions/${id}/variant`); toast(`Đã tạo ${r.code} (bản nháp). Hãy sửa ý hỏi và đáp án rồi chuyển sang Đang dùng.`, 'success'); list.reload(); open(r.id); } catch (e: any) { toast(e.message, 'error'); } };
  const remove = async (r: any) => { if (!window.confirm(`Xóa câu ${r.code}${r.variants ? ` cùng ${r.variants} phiên bản khác của câu này` : ''}? Các đề đã phát hành vẫn giữ bản sao câu hỏi.`)) return; try { await del(`/admin/questions/${r.id}`); list.reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const bulk = async (st: string) => { if (!sel.size) return toast('Chưa chọn câu hỏi.', 'error'); try { const r = await post('/admin/questions/status', { ids: [...sel], status: st }); toast(`Đã cập nhật ${r.updated} câu.`, 'success'); setSel(new Set()); list.reload(); } catch (e: any) { toast(e.message, 'error'); } };
  const rows = list.data?.rows || [];
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.size)) : 1;

  return (
    <div>
      <PageHeader title="Ngân hàng câu hỏi" desc={list.data ? `${list.data.total} câu phù hợp bộ lọc. Câu hỏi SQL được quản lý trong mục "Quản lý CSDL".` : ''}
        actions={<>
          <button className="btn-outline" onClick={() => download('/admin/questions-template').catch((e) => toast(e.message, 'error'))}><FileSpreadsheet className="h-4 w-4" /> Tệp mẫu</button>
          <button className="btn-outline" onClick={() => setImp(true)}><Upload className="h-4 w-4" /> Nhập Excel/JSON</button>
          <button className="btn-outline" onClick={() => download('/admin/questions-export').catch((e) => toast(e.message, 'error'))}><Download className="h-4 w-4" /> Xuất Excel</button>
          <button className="btn-outline" onClick={() => download('/admin/questions-export?format=json').catch((e) => toast(e.message, 'error'))}><Download className="h-4 w-4" /> JSON</button>
          <button className="btn-primary" onClick={() => setEdit(blank('mcq', topics.data?.[0]?.id || 1))}><Plus className="h-4 w-4" /> Thêm câu hỏi</button>
        </>} />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <form onSubmit={(e) => { e.preventDefault(); setQq(q); }} className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-64 pl-9" placeholder="Tìm nội dung hoặc mã" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setQq(q)} /></form>
        <select className="input w-40" value={type} onChange={(e) => setType(e.target.value as any)}><option value="">Mọi loại</option><option value="mcq">Trắc nghiệm</option><option value="tf">Đúng/Sai</option></select>
        <select className="input w-64" value={topicId} onChange={(e) => setTopicId(e.target.value)}><option value="">Mọi chủ đề</option>{topics.data?.map((t) => <option key={t.id} value={t.id}>{t.code} – {t.name}</option>)}</select>
        <select className="input w-36" value={level} onChange={(e) => setLevel(e.target.value)}><option value="">Mọi mức độ</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="input w-36" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Mọi trạng thái</option>{Object.entries(STATUS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={versions} onChange={(e) => setVersions(e.target.checked)} /> Chỉ phiên bản khác (V2, V3…)</label>
        <div className="ml-auto flex gap-2"><span className="self-center text-sm text-slate-500">Đã chọn {sel.size}</span><button className="btn-outline btn-sm" onClick={() => bulk('active')}><Eye className="h-4 w-4" /> Bật</button><button className="btn-outline btn-sm" onClick={() => bulk('inactive')}><EyeOff className="h-4 w-4" /> Tắt</button></div>
      </div>
      {list.loading && !list.data ? <PageLoading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : !rows.length ? <Empty text="Không có câu hỏi phù hợp." /> : (
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th><input type="checkbox" checked={rows.every((r: any) => sel.has(r.id))} onChange={(e) => setSel(e.target.checked ? new Set([...sel, ...rows.map((r: any) => r.id)]) : new Set())} /></th><th>Mã</th><th>Loại</th><th>Nội dung</th><th>Chủ đề</th><th>Mức độ</th><th>Trạng thái</th><th title="Tỷ lệ đúng khi luyện tập / khi kiểm tra">Tỷ lệ đúng</th><th></th></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id}>
              <td><input type="checkbox" checked={sel.has(r.id)} onChange={() => setSel((x) => { const n = new Set(x); n.has(r.id) ? n.delete(r.id) : n.add(r.id); return n; })} /></td>
              <td className="whitespace-nowrap font-mono text-xs">{r.code}{r.variants > 0 && <div className="font-sans text-slate-500">+{r.variants} phiên bản</div>}</td><td><Badge tone={r.type === 'mcq' ? 'brand' : 'teal'}>{r.type === 'mcq' ? 'TN' : 'Đ/S'}</Badge></td>
              <td className="max-w-md"><div className="line-clamp-2">{r.content}</div></td><td className="text-xs">{r.topic_name}</td><td>{LEVEL_LABEL[r.level]}</td>
              <td><Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge></td>
              <td className="whitespace-nowrap text-xs">LT: {r.p_total ? fmtNum((r.p_correct / r.p_total) * 100, 0) + '%' : '—'} <span className="text-slate-400">({r.p_total})</span><br />KT: {r.e_total ? fmtNum((r.e_correct / r.e_total) * 100, 0) + '%' : '—'} <span className="text-slate-400">({r.e_total})</span></td>
              <td className="whitespace-nowrap"><button className="btn-ghost btn-sm" onClick={() => open(r.id)}><Pencil className="h-4 w-4" /></button><button className="btn-ghost btn-sm" title="Tạo phiên bản khác của câu này" onClick={() => variant(r.id)}><Layers className="h-4 w-4" /></button><button className="btn-ghost btn-sm" title="Nhân bản thành câu mới" onClick={() => dup(r.id)}><Copy className="h-4 w-4" /></button><button className="btn-ghost btn-sm text-rose-600" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></button></td>
            </tr>
          ))}</tbody></table>
          <div className="flex items-center justify-between border-t px-4 py-2 text-sm"><span>Trang {page}/{pages}</span><div className="flex gap-1"><button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button><button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button></div></div>
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} width="max-w-3xl" title={edit?.id ? `Sửa câu hỏi ${edit.code}` : 'Thêm câu hỏi'}
        footer={<><button className="btn-outline" onClick={() => setEdit(null)}>Hủy</button><button className="btn-primary" disabled={busy} onClick={save}>{busy && <Spinner />} Lưu</button></>}>
        {edit && <div className="space-y-3">
          {!edit.id && <Tabs value={edit.type} onChange={(t) => setEdit({ ...edit, type: t })} items={[{ id: 'mcq', label: 'Trắc nghiệm 4 lựa chọn' }, { id: 'tf', label: 'Đúng/Sai 4 nhận định' }]} />}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Chủ đề"><select className="input" value={edit.topic_id} onChange={(e) => setEdit({ ...edit, topic_id: Number(e.target.value) })}>{topics.data?.map((t) => <option key={t.id} value={t.id}>{t.code} – {t.name}</option>)}</select></Field>
            <Field label="Mức độ"><select className="input" value={edit.level} onChange={(e) => setEdit({ ...edit, level: e.target.value })}>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Trạng thái"><select className="input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{Object.entries(STATUS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          </div>
          <Field label="Nội dung câu hỏi"><textarea className="input min-h-[90px]" value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} /></Field>
          {edit.type === 'mcq' ? <div className="space-y-2">
            <div className="label">Phương án (chọn đáp án đúng)</div>
            {edit.options.map((o: any, i: number) => (
              <div key={i} className="flex items-center gap-2"><input type="radio" name="correct" checked={o.is_correct} onChange={() => setEdit({ ...edit, options: edit.options.map((x: any, k: number) => ({ ...x, is_correct: k === i })) })} /><b className="w-4">{'ABCD'[i]}</b>
                <input className="input" value={o.content} onChange={(e) => setEdit({ ...edit, options: edit.options.map((x: any, k: number) => k === i ? { ...x, content: e.target.value } : x) })} /></div>
            ))}
            <Field label="Giải thích đáp án"><textarea className="input" value={edit.explanation || ''} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} /></Field>
          </div> : <div className="space-y-2">
            <div className="label">Nhận định</div>
            {edit.statements.map((s: any, i: number) => (
              <div key={i} className="rounded-lg border p-2">
                <div className="flex items-center gap-2"><b>{'abcd'[i]})</b><input className="input" value={s.content} onChange={(e) => setEdit({ ...edit, statements: edit.statements.map((x: any, k: number) => k === i ? { ...x, content: e.target.value } : x) })} />
                  <select className="input w-28" value={s.is_true ? '1' : '0'} onChange={(e) => setEdit({ ...edit, statements: edit.statements.map((x: any, k: number) => k === i ? { ...x, is_true: e.target.value === '1' } : x) })}><option value="1">Đúng</option><option value="0">Sai</option></select></div>
                <input className="input mt-1 text-xs" placeholder="Giải thích" value={s.explanation || ''} onChange={(e) => setEdit({ ...edit, statements: edit.statements.map((x: any, k: number) => k === i ? { ...x, explanation: e.target.value } : x) })} />
              </div>
            ))}
          </div>}
        </div>}
      </Modal>
      <ImportModal open={imp} onClose={() => setImp(false)} onDone={() => { setImp(false); list.reload(); }} />
    </div>
  );
}

function ImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState('draft');
  const [skip, setSkip] = useState(false);
  const [check, setCheck] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const payload = async (dryRun: boolean) => {
    const isJson = file!.name.toLowerCase().endsWith('.json');
    return { format: isJson ? 'json' : 'xlsx', data: isJson ? await fileToText(file!) : await fileToBase64(file!), status, skipErrors: skip, dryRun };
  };
  const run = async (dry: boolean) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await post('/admin/questions/import', await payload(dry));
      if (dry) setCheck(r); else { toast(`Đã nhập ${r.imported} câu hỏi${r.errors.length ? `, bỏ qua ${r.errors.length} dòng lỗi` : ''}.`, 'success'); setFile(null); setCheck(null); onDone(); }
    } catch (e: any) { toast(e.message, 'error'); if (e.data?.errors) setCheck({ valid: 0, errors: e.data.errors }); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Nhập câu hỏi từ Excel hoặc JSON" width="max-w-2xl"
      footer={<><button className="btn-outline" onClick={onClose}>Đóng</button><button className="btn-outline" disabled={!file || busy} onClick={() => run(true)}>Kiểm tra tệp</button><button className="btn-primary" disabled={!file || busy} onClick={() => run(false)}>{busy && <Spinner />} Nhập</button></>}>
      <div className="space-y-3 text-sm">
        <p className="text-slate-600">Dùng "Tệp mẫu" để có đúng định dạng cột. Mã câu hỏi được cấp tự động. Nên nhập ở trạng thái <b>Bản nháp</b>, rà soát rồi bật sử dụng.</p>
        <input type="file" accept=".xlsx,.json" onChange={(e) => { setFile(e.target.files?.[0] || null); setCheck(null); }} />
        <div className="flex gap-4"><label className="flex items-center gap-2"><input type="radio" checked={status === 'draft'} onChange={() => setStatus('draft')} /> Nhập dạng bản nháp</label><label className="flex items-center gap-2"><input type="radio" checked={status === 'active'} onChange={() => setStatus('active')} /> Sử dụng ngay</label></div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} /> Bỏ qua dòng lỗi</label>
        {check && <div className="rounded-lg bg-slate-50 p-3"><div>Hợp lệ: <b>{check.valid}</b> · Lỗi: <b className="text-rose-600">{check.errors.length}</b></div>
          {check.errors.length > 0 && <ul className="mt-2 max-h-48 list-disc overflow-y-auto pl-5 text-xs text-rose-700">{check.errors.map((e: string, i: number) => <li key={i}>{e}</li>)}</ul>}</div>}
      </div>
    </Modal>
  );
}
