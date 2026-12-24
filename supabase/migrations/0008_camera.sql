-- Camera phòng thi: chỉ THÊM bảng mới, không sửa bảng cũ. Không lưu hình ảnh, chỉ lưu trạng thái và thời điểm.
-- Mã nguồn vẫn chạy bình thường khi chưa có các bảng này (tính năng camera coi như tắt).
create table if not exists exam_camera_settings (
  exam_id uuid primary key references exams(id) on delete cascade,
  required boolean not null default false,
  updated_at timestamptz not null default now()
);
-- Yêu cầu riêng cho từng học sinh, được ưu tiên hơn cài đặt chung của đề.
create table if not exists exam_camera_overrides (
  exam_id uuid not null references exams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  required boolean not null,
  updated_at timestamptz not null default now(),
  primary key (exam_id, user_id)
);
create table if not exists exam_camera_status (
  attempt_id uuid primary key references exam_attempts(id) on delete cascade,
  state text not null,
  updated_at timestamptz not null default now()
);
create table if not exists exam_camera_events (
  id bigserial primary key,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  exam_id uuid not null references exams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  client_event_id text not null,
  kind text not null check (kind in ('phone', 'covered', 'off')),
  detail text,
  confidence real,
  started_at timestamptz not null,
  ended_at timestamptz,
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (attempt_id, client_event_id)
);
create index if not exists exam_camera_events_exam_idx on exam_camera_events(exam_id, id desc);
create index if not exists exam_camera_events_unseen_idx on exam_camera_events(created_at) where seen_at is null;
create index if not exists exam_camera_overrides_user_idx on exam_camera_overrides(user_id);
create index if not exists exam_camera_events_user_idx on exam_camera_events(user_id);

alter table exam_camera_settings enable row level security;
alter table exam_camera_overrides enable row level security;
alter table exam_camera_status enable row level security;
alter table exam_camera_events enable row level security;
