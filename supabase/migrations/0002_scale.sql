-- Chỉ mục phục vụ quy mô ~700 học sinh / nhiều lớp thi cùng lúc.
create index if not exists student_answers_attempt_idx on student_answers(attempt_id);
create index if not exists sql_submissions_attempt_idx on sql_submissions(attempt_id);
create index if not exists grading_results_attempt_idx on grading_results(attempt_id);
create index if not exists exam_violations_exam_idx on exam_violations(exam_id, user_id);
create index if not exists score_adjustments_attempt_idx on score_adjustments(attempt_id);
create index if not exists exam_attempts_exam_user_idx on exam_attempts(exam_id, user_id);
create index if not exists exam_attempts_deadline_idx on exam_attempts(deadline_at) where status = 'in_progress';
create index if not exists practice_answers_user_q_idx on practice_answers(user_id, question_id) where question_id is not null;
create index if not exists rate_limits_window_idx on rate_limits(window_start);
create index if not exists activity_logs_user_idx on activity_logs(user_id, created_at desc);
