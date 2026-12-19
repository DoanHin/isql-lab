-- Mỗi lớp, mỗi số thứ tự (STT) chỉ thuộc về một học sinh.
-- holds_seq = học sinh đang "giữ" STT đó. Tài khoản bị từ chối nhả STT để bạn khác đăng ký.
alter table student_profiles add column if not exists holds_seq boolean not null default true;

update student_profiles p set holds_seq = false
  from users u where u.id = p.user_id and u.status = 'rejected' and p.holds_seq;

-- Dữ liệu cũ có thể đã trùng STT: giữ cho người được duyệt trước (rồi người đăng ký trước),
-- các tài khoản còn lại nhả STT và hiện cảnh báo "STT trùng" để giáo viên sửa.
with ranked as (
  select p.user_id, row_number() over (
           partition by p.class_id, p.seq_no
           order by (u.status = 'approved') desc, p.approved_at nulls last, u.created_at, p.user_id) as rn
    from student_profiles p join users u on u.id = p.user_id
   where p.holds_seq
)
update student_profiles p set holds_seq = false from ranked r where r.user_id = p.user_id and r.rn > 1;

create unique index if not exists student_profiles_class_seq_uniq
  on student_profiles(class_id, seq_no) where holds_seq;
