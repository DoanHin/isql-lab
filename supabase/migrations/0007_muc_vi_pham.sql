-- Mức trừ theo từng lần rời trang, do giáo viên chọn cho từng đề, ví dụ [0, 0.2, 0.5].
-- Số phần tử = số lần vi phạm thì tự nộp và khóa bài. Để trống = cách tính cũ (0%, 20%, 50%, khóa ở lần 4).
alter table exam_configs add column if not exists penalty_steps jsonb;
