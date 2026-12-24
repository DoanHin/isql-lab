import { useCallback, useEffect, useRef, useState } from 'react';
import { get, put } from '../api';
import { useToast } from '../ui/toast';
import { CameraControls } from '../camera/TeacherCamera';

export default function CameraPanel({ examId }: { examId: string }) {
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const cur = useRef(examId); cur.current = examId;
  const load = useCallback(async () => { try { const r = await get(`/admin/exams/${examId}/camera`); if (cur.current === examId) setD(r); } catch { /* giữ số liệu cũ, lần sau hỏi lại */ } }, [examId]);
  useEffect(() => { setD(null); load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  const act = async (path: string, required: boolean) => {
    setBusy(true);
    try { await put(path, { required }); await load(); } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  if (!d) return null;
  if (!d.available) return <div className="card p-4 text-sm text-slate-500">Camera phát hiện điện thoại: CSDL chưa được cập nhật nên tính năng đang tắt. Các phần khác không bị ảnh hưởng.</div>;
  return <CameraControls required={d.required} students={d.students} events={d.events} busy={busy}
    onAll={(v) => act(`/admin/exams/${examId}/camera`, v)} onStudent={(id, v) => act(`/admin/exams/${examId}/camera/students/${id}`, v)} />;
}
