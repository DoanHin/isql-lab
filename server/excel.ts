import ExcelJS from 'exceljs';
import { FileResponse, HttpError } from './http.js';

export interface SheetSpec { name: string; columns: { header: string; key: string; width?: number }[]; rows: Record<string, unknown>[]; title?: string }

export async function xlsxResponse(filename: string, sheets: SheetSpec[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'iSQL Lab';
  wb.created = new Date();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    ws.columns = s.columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 16 }));
    const head = ws.getRow(1);
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    head.alignment = { vertical: 'middle', wrapText: true };
    for (const r of s.rows) ws.addRow(r);
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    ws.eachRow((row, i) => { if (i > 1) row.alignment = { vertical: 'top', wrapText: true }; });
  }
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return new FileResponse(filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buf);
}

/** Đọc sheet đầu tiên của tệp Excel (base64) thành mảng đối tượng theo tiêu đề cột. */
export async function readXlsx(base64: string): Promise<Record<string, string>[]> {
  if (typeof base64 !== 'string' || !base64) throw new HttpError(400, 'Thiếu tệp Excel.');
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(Buffer.from(base64, 'base64') as any); } catch { throw new HttpError(400, 'Không đọc được tệp Excel (.xlsx).'); }
  const ws = wb.worksheets[0];
  if (!ws) throw new HttpError(400, 'Tệp Excel không có trang tính nào.');
  const headers: string[] = [];
  ws.getRow(1).eachCell((c, i) => { headers[i] = String(c.text || '').trim().toLowerCase(); });
  const out: Record<string, string>[] = [];
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const o: Record<string, string> = {};
    let any = false;
    row.eachCell({ includeEmpty: false }, (c, i) => { if (headers[i]) { o[headers[i]] = String(c.text ?? '').trim(); if (o[headers[i]]) any = true; } });
    if (any) out.push(o);
  });
  return out;
}
