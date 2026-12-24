/** Trang /demo: thử tính năng mới bằng dữ liệu giả. KHÔNG gọi API, không đăng nhập, không đọc hay ghi CSDL. */
import { useState } from 'react';
import { Logo, Tabs } from '../ui/kit';
import { isMobileDevice } from '../camera/engine';
import CameraDemo from './CameraDemo';
import LeaveDemo from './LeaveDemo';

export default function Demo() {
  const [tab, setTab] = useState<'camera' | 'leave'>(isMobileDevice() ? 'leave' : 'camera');
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="space-y-2 border-b bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Logo size={30} />
          <div className="text-sm"><b>Bản demo.</b> Lớp học và bài thi ở đây là giả, không dùng dữ liệu thật và không ảnh hưởng trang đang chạy.</div></div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'camera', label: 'Camera (thử trên máy tính)' }, { id: 'leave', label: 'Zoom và rời trang (thử trên điện thoại)' }]} />
      </header>
      {tab === 'camera' ? <CameraDemo /> : <LeaveDemo />}
    </div>
  );
}
