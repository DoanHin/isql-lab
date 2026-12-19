-- Bỏ 6 lớp mẫu 11A1–11A6 do bản đầu tiên tự tạo, CHỈ khi lớp chưa có học sinh và chưa gắn với đề nào.
-- Từ nay lớp được tạo khi học sinh đăng ký và tự nhập tên lớp.
delete from classes c
where c.name in ('11A1', '11A2', '11A3', '11A4', '11A5', '11A6')
  and not exists (select 1 from student_profiles p where p.class_id = c.id)
  and not exists (select 1 from exam_classes ec where ec.class_id = c.id);

-- Thêm các chủ đề Tin học 11 trước phần CSDL: dời thứ tự 12 chủ đề CSDL ra sau (chỉ khi còn thứ tự mặc định).
update topics set sort_order = 20 + substring(code from 2)::int
where code in ('T01','T02','T03','T04','T05','T06','T07','T08','T09','T10','T11','T12')
  and sort_order = substring(code from 2)::int;
