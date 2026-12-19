-- Chủ đề = Bài 1–15 SGK Tin học 11 (Kết nối tri thức); thực hành SQL do giáo viên mở.
-- Tệp sinh từ content/questions/lessons.ts. Chạy lại an toàn.

alter table topics add column if not exists chapter text;
alter table database_sets add column if not exists practice_open boolean not null default false;

insert into topics(code, name, description, sort_order, chapter, is_active) values
  ('B01', 'Bài 1. Hệ điều hành', 'Lịch sử phát triển, chức năng, giao diện; hệ điều hành cho máy tính cá nhân và thiết bị di động.', 1, 'Chủ đề 1. Máy tính và xã hội tri thức', true),
  ('B02', 'Bài 2. Thực hành sử dụng hệ điều hành', 'Quản lí tệp, thư mục, đường dẫn; tìm kiếm tệp; Task Manager; cập nhật hệ điều hành.', 2, 'Chủ đề 1. Máy tính và xã hội tri thức', true),
  ('B03', 'Bài 3. Phần mềm nguồn mở và phần mềm chạy trên Internet', 'Phần mềm thương mại, miễn phí, nguồn mở; giấy phép; phần mềm chạy trên Internet.', 3, 'Chủ đề 1. Máy tính và xã hội tri thức', true),
  ('B04', 'Bài 4. Bên trong máy tính', 'CPU, bộ nhớ, bo mạch chủ; cổng logic AND, OR, NOT, XOR; đơn vị đo dữ liệu.', 4, 'Chủ đề 1. Máy tính và xã hội tri thức', true),
  ('B05', 'Bài 5. Kết nối máy tính với các thiết bị số', 'Cổng kết nối, kết nối không dây, thiết bị vào/ra, máy chiếu, máy in, điện thoại.', 5, 'Chủ đề 1. Máy tính và xã hội tri thức', true),
  ('B06', 'Bài 6. Lưu trữ và chia sẻ tệp tin trên Internet', 'Lưu trữ trực tuyến, đồng bộ, chia sẻ và phân quyền, lịch sử phiên bản.', 6, 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', true),
  ('B07', 'Bài 7. Thực hành tìm kiếm thông tin trên Internet', 'Máy tìm kiếm, từ khóa, toán tử tìm kiếm, đánh giá độ tin cậy nguồn tin.', 7, 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', true),
  ('B08', 'Bài 8. Thực hành nâng cao sử dụng thư điện tử và mạng xã hội', 'CC, BCC, chuyển tiếp, bộ lọc, chữ kí; mạng xã hội và quyền riêng tư.', 8, 'Chủ đề 2. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', true),
  ('B09', 'Bài 9. Giao tiếp an toàn trên Internet', 'Lừa đảo trực tuyến, mã độc, bắt nạt qua mạng, bảo vệ thông tin cá nhân.', 9, 'Chủ đề 3. Đạo đức, pháp luật và văn hoá trong môi trường số', true),
  ('B10', 'Bài 10. Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí', 'Dữ liệu và thông tin; nhu cầu lưu trữ, cập nhật, truy xuất dữ liệu trong quản lí.', 10, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true),
  ('B11', 'Bài 11. Cơ sở dữ liệu', 'Khái niệm CSDL; các yêu cầu: toàn vẹn, nhất quán, không dư thừa, độc lập, bảo mật.', 11, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true),
  ('B12', 'Bài 12. Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu', 'Chức năng hệ QTCSDL; thành phần hệ CSDL; CSDL tập trung, phân tán.', 12, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true),
  ('B13', 'Bài 13. Cơ sở dữ liệu quan hệ', 'Bảng, bản ghi, trường; khóa, khóa chính, khóa ngoài; liên kết giữa các bảng.', 13, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true),
  ('B14', 'Bài 14. SQL – Ngôn ngữ truy vấn có cấu trúc', 'Truy vấn; câu lệnh định nghĩa và thao tác dữ liệu; SELECT, WHERE, ORDER BY, JOIN, INSERT, UPDATE, DELETE.', 14, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true),
  ('B15', 'Bài 15. Bảo mật và an toàn hệ cơ sở dữ liệu', 'Xác thực, phân quyền, sao lưu, mã hóa; an toàn hệ CSDL.', 15, 'Chủ đề 4. Giới thiệu các hệ cơ sở dữ liệu', true)
on conflict (code) do update set name = excluded.name, description = excluded.description, chapter = excluded.chapter;

-- Chuyển câu hỏi từ thẻ cũ sang bài (câu cụ thể của bài thực hành trước, rồi theo thẻ)
update questions q set topic_id = t.id from topics t, (values
  ('TN-T13-007', 'B02'),
  ('TN-T13-011', 'B02'),
  ('TN-T13-012', 'B02'),
  ('TN-T13-013', 'B02'),
  ('TN-T13-015', 'B02'),
  ('TN-T13-016', 'B02'),
  ('TN-T13-017', 'B02'),
  ('TN-T13-018', 'B02'),
  ('TN-T13-020', 'B02'),
  ('DS-T13-002', 'B02'),
  ('DS-T13-004', 'B02'),
  ('TN-T17-003', 'B07'),
  ('TN-T17-006', 'B07'),
  ('TN-T17-007', 'B07'),
  ('TN-T17-008', 'B07'),
  ('TN-T17-009', 'B07'),
  ('TN-T17-010', 'B07'),
  ('TN-T17-011', 'B07'),
  ('TN-T17-013', 'B07'),
  ('TN-T17-018', 'B07'),
  ('TN-T17-019', 'B07'),
  ('DS-T17-002', 'B07'),
  ('DS-T17-004', 'B07'),
  ('DS-T17-005', 'B07')
) m(qcode, lesson)
where q.code = m.qcode and t.code = m.lesson and q.topic_id in (select id from topics where code like 'T%');

update questions q set topic_id = nt.id from topics ot, topics nt, (values
  ('T13', 'B01'),
  ('T14', 'B03'),
  ('T15', 'B04'),
  ('T16', 'B05'),
  ('T17', 'B06'),
  ('T18', 'B08'),
  ('T19', 'B09'),
  ('T01', 'B10'),
  ('T08', 'B11'),
  ('T02', 'B12'),
  ('T03', 'B12'),
  ('T04', 'B13'),
  ('T05', 'B13'),
  ('T06', 'B13'),
  ('T07', 'B13'),
  ('T09', 'B14'),
  ('T10', 'B14'),
  ('T11', 'B14'),
  ('T12', 'B15')
) m(tag, lesson)
where q.topic_id = ot.id and ot.code = m.tag and nt.code = m.lesson;

update sql_tasks s set topic_id = (select id from topics where code = 'B14') where topic_id in (select id from topics where code = 'T10');

-- Ẩn thẻ cũ; xóa thẻ không còn câu hỏi
update topics set is_active = false where code like 'T%';
delete from topics t where t.code like 'T%' and not exists (select 1 from questions q where q.topic_id = t.id) and not exists (select 1 from sql_tasks s where s.topic_id = t.id);
