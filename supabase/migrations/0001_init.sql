-- iSQL Lab – CSDL quản lý hệ thống (PostgreSQL / Supabase)
-- Toàn bộ truy cập đi qua backend (kết nối trực tiếp bằng DATABASE_URL).
-- RLS được bật trên mọi bảng và KHÔNG có policy nào cho anon/authenticated,
-- nên khóa công khai (anon key) của Supabase không thể đọc/ghi bất kỳ bảng nào.

create extension if not exists pgcrypto;

-- ---------- Tài khoản ----------
create table if not exists classes (
  id serial primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  password_hash text not null,
  role text not null check (role in ('student','admin')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','locked')),
  session_version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists users_username_lower_uq on users (lower(username));
-- Chỉ tồn tại DUY NHẤT một tài khoản quản trị
create unique index if not exists users_single_admin_uq on users (role) where role = 'admin';

create table if not exists student_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  full_name text not null,
  class_id int not null references classes(id),
  seq_no int not null check (seq_no > 0 and seq_no < 1000),
  approved_at timestamptz,
  approved_by uuid references users(id) on delete set null
);
create index if not exists student_profiles_class_idx on student_profiles(class_id, seq_no);

-- ---------- Ngân hàng câu hỏi ----------
create table if not exists topics (
  id serial primary key,
  code text not null unique,
  name text not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('mcq','tf')),
  topic_id int not null references topics(id),
  level text not null check (level in ('NB','TH','VD')),
  difficulty int not null default 1 check (difficulty between 1 and 3),
  content text not null,
  explanation text,
  status text not null default 'active' check (status in ('active','inactive','draft')),
  version int not null default 1,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists questions_filter_idx on questions(type, status, topic_id, level);

create table if not exists question_options (
  id serial primary key,
  question_id uuid not null references questions(id) on delete cascade,
  label char(1) not null check (label in ('A','B','C','D')),
  content text not null,
  is_correct boolean not null default false,
  unique (question_id, label)
);

create table if not exists true_false_statements (
  id serial primary key,
  question_id uuid not null references questions(id) on delete cascade,
  label char(1) not null check (label in ('a','b','c','d')),
  content text not null,
  is_true boolean not null,
  explanation text,
  unique (question_id, label)
);

-- ---------- CSDL thực hành ----------
create table if not exists database_sets (
  id serial primary key,
  code text not null unique,
  name text not null,
  description text not null default '',
  schema_sql text not null,
  diagram jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','inactive','draft')),
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sql_test_cases (
  id serial primary key,
  database_set_id int not null references database_sets(id) on delete cascade,
  sql_task_id uuid,
  name text not null,
  seed_sql text not null,
  is_public boolean not null default false,
  sort_order int not null default 0
);
create unique index if not exists sql_test_cases_public_uq on sql_test_cases(database_set_id) where is_public and sql_task_id is null;

create table if not exists sql_tasks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  database_set_id int not null references database_sets(id) on delete cascade,
  topic_id int references topics(id),
  skill text not null check (skill in ('select','where','where_combo','order_by','join','insert','update','delete')),
  level text not null default 'TH' check (level in ('NB','TH','VD')),
  title text not null,
  prompt text not null,
  reference_sql text not null,
  order_matters boolean not null default false,
  order_keys jsonb,
  check_columns_by_name boolean not null default false,
  sort_order int not null default 0,
  status text not null default 'draft' check (status in ('active','inactive','draft')),
  verified boolean not null default false,
  verified_at timestamptz,
  verify_report jsonb,
  hint text,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sql_tasks_set_idx on sql_tasks(database_set_id, skill, status);
alter table sql_test_cases drop constraint if exists sql_test_cases_task_fk;
alter table sql_test_cases add constraint sql_test_cases_task_fk foreign key (sql_task_id) references sql_tasks(id) on delete cascade;

-- ---------- Kỳ thi ----------
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  kind text not null default 'regular' check (kind in ('regular','midterm','final','mock','practical')),
  status text not null default 'draft' check (status in ('draft','released')),
  results_published boolean not null default false,
  open_at timestamptz,
  close_at timestamptz,
  duration_minutes int not null default 45 check (duration_minutes between 1 and 600),
  access_code text,
  max_attempts int not null default 1 check (max_attempts between 1 and 20),
  total_points numeric(6,2) not null default 10,
  created_by uuid references users(id) on delete set null,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists exam_classes (
  exam_id uuid not null references exams(id) on delete cascade,
  class_id int not null references classes(id) on delete cascade,
  primary key (exam_id, class_id)
);

create table if not exists exam_configs (
  exam_id uuid primary key references exams(id) on delete cascade,
  matrix jsonb not null default '{}'::jsonb,
  mcq_points numeric(6,2) not null default 0,
  tf_points numeric(6,2) not null default 0,
  sql_points numeric(6,2) not null default 0,
  tf_scoring text not null default 'ladder' check (tf_scoring in ('per_statement','ladder')),
  sql_scoring text not null default 'proportional' check (sql_scoring in ('all_tests','proportional')),
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  proctoring_enabled boolean not null default true,
  lock_penalty numeric(4,3) not null default 0.5 check (lock_penalty between 0 and 1),
  show_score_after_submit boolean not null default false,
  show_answers_after_publish boolean not null default true,
  allowed_database_set_ids int[] not null default '{}'
);

-- Ảnh chụp ngân hàng câu hỏi tại thời điểm phát hành đề
create table if not exists exam_pool_items (
  id bigserial primary key,
  exam_id uuid not null references exams(id) on delete cascade,
  item_type text not null check (item_type in ('mcq','tf','sql')),
  source_id uuid not null,
  topic_id int,
  level text,
  difficulty int,
  skill text,
  database_set_id int,
  snapshot jsonb not null,
  unique (exam_id, item_type, source_id)
);
create index if not exists exam_pool_items_idx on exam_pool_items(exam_id, item_type);

create table if not exists exam_db_snapshots (
  exam_id uuid not null references exams(id) on delete cascade,
  database_set_id int not null,
  snapshot jsonb not null,
  primary key (exam_id, database_set_id)
);

create table if not exists exam_retake_grants (
  id serial primary key,
  exam_id uuid not null references exams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  extra_attempts int not null default 1,
  reason text,
  granted_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  attempt_no int not null,
  variant_code text not null,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','locked')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  submit_type text check (submit_type in ('manual','timeout','violation','teacher')),
  database_set_id int,
  violation_count int not null default 0,
  penalty_rate numeric(4,3) not null default 0,
  penalty_override boolean not null default false,
  mcq_score numeric(6,3),
  tf_score numeric(6,3),
  sql_score numeric(6,3),
  raw_score numeric(6,3),
  final_score numeric(6,3),
  manual_adjustment numeric(6,3) not null default 0,
  graded_at timestamptz,
  last_seen_at timestamptz,
  unique (exam_id, user_id, attempt_no)
);
create index if not exists exam_attempts_exam_idx on exam_attempts(exam_id, status);
create index if not exists exam_attempts_user_idx on exam_attempts(user_id);
-- Mỗi học sinh chỉ có tối đa 1 lượt đang làm cho mỗi kỳ thi
create unique index if not exists exam_attempts_one_active_uq on exam_attempts(exam_id, user_id) where status = 'in_progress';

create table if not exists attempt_questions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  section text not null check (section in ('mcq','tf','sql')),
  position int not null,
  source_id uuid not null,
  points numeric(9,5) not null,
  snapshot jsonb not null,   -- CHỈ máy chủ: đáp án, lời giải, test ẩn
  display jsonb not null,    -- an toàn để gửi cho học sinh
  unique (attempt_id, section, position)
);

create table if not exists student_answers (
  attempt_question_id uuid primary key references attempt_questions(id) on delete cascade,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  answer jsonb,
  flagged boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists sql_submissions (
  attempt_question_id uuid primary key references attempt_questions(id) on delete cascade,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  sql text not null default '',
  run_count int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists grading_results (
  attempt_question_id uuid primary key references attempt_questions(id) on delete cascade,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  score numeric(9,5) not null,
  max_score numeric(9,5) not null,
  is_correct boolean not null default false,
  detail jsonb,
  graded_at timestamptz not null default now()
);

create table if not exists exam_violations (
  id bigserial primary key,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  exam_id uuid not null references exams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  client_event_id text not null,
  signal text not null default 'visibility',
  left_at timestamptz not null,
  returned_at timestamptz,
  duration_ms int,
  violation_no int not null,
  action text not null,
  penalty_rate numeric(4,3) not null,
  attempt_status text not null,
  voided boolean not null default false,
  created_at timestamptz not null default now(),
  unique (attempt_id, client_event_id)
);

create table if not exists score_adjustments (
  id bigserial primary key,
  attempt_id uuid not null references exam_attempts(id) on delete cascade,
  kind text not null check (kind in ('score','penalty','regrade','violation_void','retake','unlock')),
  before jsonb,
  after jsonb,
  reason text not null,
  admin_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Luyện tập ----------
create table if not exists practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('mcq','tf','sql')),
  topic_ids int[],
  level text,
  database_set_id int,
  total int not null default 0,
  correct numeric(8,3) not null default 0,
  completed boolean not null default false,
  items jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists practice_sessions_user_idx on practice_sessions(user_id, kind);

create table if not exists practice_answers (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  session_id uuid references practice_sessions(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  sql_task_id uuid references sql_tasks(id) on delete cascade,
  answer jsonb,
  sql text,
  score numeric(6,3) not null default 0,
  is_correct boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists practice_answers_user_idx on practice_answers(user_id, created_at desc);
create index if not exists practice_answers_q_idx on practice_answers(question_id);
create index if not exists practice_answers_task_idx on practice_answers(sql_task_id, user_id);

-- ---------- Hệ thống ----------
create table if not exists activity_logs (
  id bigserial primary key,
  user_id uuid references users(id) on delete set null,
  actor_role text,
  action text not null,
  target text,
  detail jsonb,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_time_idx on activity_logs(created_at desc);

create table if not exists app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists rate_limits (
  bucket text primary key,
  window_start timestamptz not null,
  hits int not null
);

-- ---------- Bảo mật: bật RLS, không mở policy nào cho client ----------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
exception when undefined_object then
  -- Chạy trên PostgreSQL thuần (không có role anon/authenticated)
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

insert into app_settings(key, value) values
  ('solution_policy', '{"mode":"after_attempts","attempts":1}'::jsonb)
on conflict (key) do nothing;
