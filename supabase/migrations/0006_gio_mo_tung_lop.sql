-- Một bài kiểm tra có thể mở cho từng lớp vào giờ riêng.
-- Để trống = dùng giờ mở/đóng chung của bài kiểm tra.
alter table exam_classes add column if not exists open_at timestamptz;
alter table exam_classes add column if not exists close_at timestamptz;
