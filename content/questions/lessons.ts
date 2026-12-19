/**
 * Chủ đề hiển thị cho học sinh và giáo viên = các bài trong SGK Tin học 11 (Kết nối tri thức), Chủ đề 1–4.
 * Câu hỏi trong content/ được gắn "thẻ" cũ T01–T20; bảng dưới đây quy đổi thẻ (và một số mã câu cụ thể) sang bài.
 */
export const CHAPTERS = {
  C1: 'Chủ đề 1. Máy tính và xã hội tri thức',
  C2: 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
  C3: 'Chủ đề 3. Đạo đức, pháp luật và văn hoá trong môi trường số',
  C4: 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu',
} as const;

export const LESSONS: { code: string; sort: number; chapter: string; name: string; description: string }[] = [
  { code: 'B01', sort: 1, chapter: CHAPTERS.C1, name: 'Bài 1. Hệ điều hành', description: 'Lịch sử phát triển, chức năng, giao diện; hệ điều hành cho máy tính cá nhân và thiết bị di động.' },
  { code: 'B02', sort: 2, chapter: CHAPTERS.C1, name: 'Bài 2. Thực hành sử dụng hệ điều hành', description: 'Quản lí tệp, thư mục, đường dẫn; tìm kiếm tệp; Task Manager; cập nhật hệ điều hành.' },
  { code: 'B03', sort: 3, chapter: CHAPTERS.C1, name: 'Bài 3. Phần mềm nguồn mở và phần mềm chạy trên Internet', description: 'Phần mềm thương mại, miễn phí, nguồn mở; giấy phép; phần mềm chạy trên Internet.' },
  { code: 'B04', sort: 4, chapter: CHAPTERS.C1, name: 'Bài 4. Bên trong máy tính', description: 'CPU, bộ nhớ, bo mạch chủ; cổng logic AND, OR, NOT, XOR; đơn vị đo dữ liệu.' },
  { code: 'B05', sort: 5, chapter: CHAPTERS.C1, name: 'Bài 5. Kết nối máy tính với các thiết bị số', description: 'Cổng kết nối, kết nối không dây, thiết bị vào/ra, máy chiếu, máy in, điện thoại.' },
  { code: 'B06', sort: 6, chapter: CHAPTERS.C2, name: 'Bài 6. Lưu trữ và chia sẻ tệp tin trên Internet', description: 'Lưu trữ trực tuyến, đồng bộ, chia sẻ và phân quyền, lịch sử phiên bản.' },
  { code: 'B07', sort: 7, chapter: CHAPTERS.C2, name: 'Bài 7. Thực hành tìm kiếm thông tin trên Internet', description: 'Máy tìm kiếm, từ khóa, toán tử tìm kiếm, đánh giá độ tin cậy nguồn tin.' },
  { code: 'B08', sort: 8, chapter: CHAPTERS.C2, name: 'Bài 8. Thực hành nâng cao sử dụng thư điện tử và mạng xã hội', description: 'CC, BCC, chuyển tiếp, bộ lọc, chữ kí; mạng xã hội và quyền riêng tư.' },
  { code: 'B09', sort: 9, chapter: CHAPTERS.C3, name: 'Bài 9. Giao tiếp an toàn trên Internet', description: 'Lừa đảo trực tuyến, mã độc, bắt nạt qua mạng, bảo vệ thông tin cá nhân.' },
  { code: 'B10', sort: 10, chapter: CHAPTERS.C4, name: 'Bài 10. Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí', description: 'Dữ liệu và thông tin; nhu cầu lưu trữ, cập nhật, truy xuất dữ liệu trong quản lí.' },
  { code: 'B11', sort: 11, chapter: CHAPTERS.C4, name: 'Bài 11. Cơ sở dữ liệu', description: 'Khái niệm CSDL; các yêu cầu: toàn vẹn, nhất quán, không dư thừa, độc lập, bảo mật.' },
  { code: 'B12', sort: 12, chapter: CHAPTERS.C4, name: 'Bài 12. Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu', description: 'Chức năng hệ QTCSDL; thành phần hệ CSDL; CSDL tập trung, phân tán.' },
  { code: 'B13', sort: 13, chapter: CHAPTERS.C4, name: 'Bài 13. Cơ sở dữ liệu quan hệ', description: 'Bảng, bản ghi, trường; khóa, khóa chính, khóa ngoài; liên kết giữa các bảng.' },
  { code: 'B14', sort: 14, chapter: CHAPTERS.C4, name: 'Bài 14. SQL – Ngôn ngữ truy vấn có cấu trúc', description: 'Truy vấn; câu lệnh định nghĩa và thao tác dữ liệu; SELECT, WHERE, ORDER BY, JOIN, INSERT, UPDATE, DELETE.' },
  { code: 'B15', sort: 15, chapter: CHAPTERS.C4, name: 'Bài 15. Bảo mật và an toàn hệ cơ sở dữ liệu', description: 'Xác thực, phân quyền, sao lưu, mã hóa; an toàn hệ CSDL.' },
];

/** Thẻ cũ → bài. T20 (nghề quản trị CSDL) không thuộc Bài 1–15 nên để ẩn. */
export const TAG_TO_LESSON: Record<string, string> = {
  T13: 'B01', T14: 'B03', T15: 'B04', T16: 'B05', T17: 'B06', T18: 'B08', T19: 'B09',
  T01: 'B10', T08: 'B11', T02: 'B12', T03: 'B12', T04: 'B13', T05: 'B13', T06: 'B13', T07: 'B13',
  T09: 'B14', T10: 'B14', T11: 'B14', T12: 'B15',
};

/** Các câu cụ thể thuộc bài thực hành (theo mã câu). */
export const CODE_TO_LESSON: Record<string, string> = Object.fromEntries([
  ...[7, 11, 12, 13, 15, 16, 17, 18, 20].map((n) => [`TN-T13-${String(n).padStart(3, '0')}`, 'B02']),
  ...[2, 4].map((n) => [`DS-T13-${String(n).padStart(3, '0')}`, 'B02']),
  ...[3, 6, 7, 8, 9, 10, 11, 13, 18, 19].map((n) => [`TN-T17-${String(n).padStart(3, '0')}`, 'B07']),
  ...[2, 4, 5].map((n) => [`DS-T17-${String(n).padStart(3, '0')}`, 'B07']),
]);

export function lessonOf(code: string, tag: string): string | null {
  return CODE_TO_LESSON[code] ?? TAG_TO_LESSON[tag] ?? null;
}
