export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) { super(message); }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; keepalive?: boolean } = {}): Promise<T> {
  // Chuyển dữ liệu thành JSON ngoài khối try: lỗi ở đây là lỗi mã, không phải lỗi mạng.
  const body = opts.body === undefined ? undefined : JSON.stringify(opts.body);
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      keepalive: opts.keepalive,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'isql' },
      body,
    });
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng.');
  }
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json().catch(() => ({})) : null;
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('isql:unauthorized'));
    throw new ApiError(res.status, data?.error || `Lỗi ${res.status}`, data?.data);
  }
  return data as T;
}
export const get = <T = any>(p: string) => api<T>(p);
export const post = <T = any>(p: string, body: unknown = {}) => api<T>(p, { method: 'POST', body });
export const put = <T = any>(p: string, body: unknown = {}) => api<T>(p, { method: 'PUT', body });
export const del = <T = any>(p: string) => api<T>(p, { method: 'DELETE' });

export async function download(path: string) {
  const res = await fetch('/api' + path, { credentials: 'same-origin' });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new ApiError(res.status, d.error || 'Không tải được tệp.');
  }
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename\*=UTF-8''([^;]+)/);
  const name = m ? decodeURIComponent(m[1]) : 'tai-xuong';
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function fileToBase64(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('Không đọc được tệp.'));
    r.readAsDataURL(f);
  });
}
export function fileToText(f: File): Promise<string> { return f.text(); }

export const fmtDate = (d?: string | Date | null) => (d ? new Date(d).toLocaleString('vi-VN', { hour12: false }) : '—');
export const fmtNum = (n: unknown, d = 2) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d }));
export const LEVEL_LABEL: Record<string, string> = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng' };
export const SKILL_LABEL: Record<string, string> = { select: 'SELECT cơ bản', where: 'WHERE', where_combo: 'WHERE kết hợp', order_by: 'ORDER BY', join: 'INNER JOIN', insert: 'INSERT INTO', update: 'UPDATE', delete: 'DELETE' };
