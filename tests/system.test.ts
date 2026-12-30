/**
 * Kiểm thử tích hợp toàn hệ thống (API thật + PostgreSQL thật + sandbox SQLite thật).
 * Cần biến TEST_DATABASE_URL trỏ tới một CSDL PostgreSQL TRỐNG dành riêng cho kiểm thử (sẽ bị xóa sạch!).
 *   TEST_DATABASE_URL=postgres://postgres@localhost:5432/isql_test npm test
 */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { execSync } from 'node:child_process';
import type { AddressInfo } from 'node:net';
import { gradeSql } from '../server/sql/grader.js';

const TEST_DB = process.env.TEST_DATABASE_URL;
const run = TEST_DB ? describe : describe.skip;

let server: Server; let base = '';
let sql: any;

class Client {
  cookie = '';
  async req(method: string, path: string, body?: unknown) {
    const r = await fetch(base + '/api' + path, {
      method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'isql', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    const data = ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
    return { status: r.status, data: data as any };
  }
  get(p: string) { return this.req('GET', p); }
  post(p: string, b?: unknown) { return this.req('POST', p, b ?? {}); }
  put(p: string, b?: unknown) { return this.req('PUT', p, b ?? {}); }
}

const admin = new Client();
const students: Client[] = [];
let classId = 0;
let examId = '';

async function makeStudent(username: string, seq: number) {
  const c = new Client();
  const r = await c.post('/auth/register', { username, password: 'matkhau123', fullName: 'Học sinh ' + seq, seqNo: seq, classId });
  expect(r.status, JSON.stringify(r.data)).toBe(200);
  return c;
}

run('iSQL Lab – kiểm thử quy trình', () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB;
    process.env.SESSION_SECRET = 'test-secret-test-secret-test-secret-test-secret';
    process.env.ADMIN_USERNAME = 'giaovien';
    process.env.SQL_RATE_LIMIT_PER_MINUTE = '500';
    const env = { ...process.env, ADMIN_INITIAL_PASSWORD: 'GiaoVien@2025' };
    execSync(`psql "${TEST_DB}" -q -c "drop schema public cascade; create schema public;"`, { stdio: 'ignore' });
    for (const s of ['scripts/migrate.ts', 'scripts/seed.ts', 'scripts/setup-admin.ts']) execSync(`npx tsx ${s}`, { env, stdio: 'ignore' });
    const { default: handler } = await import('../server/index.js');
    ({ db: sql } = await import('../server/db.js'));
    server = createServer((req, res) => { handler(req, res); });
    await new Promise<void>((r) => server.listen(0, r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const [c] = await sql()`insert into classes(name) values ('11A1') on conflict (name) do update set name = excluded.name returning id`;
    classId = c.id;
  }, 120_000);
  afterAll(async () => { server?.close(); const { closeDb } = await import('../server/db.js'); await closeDb(); });

  it('1. Đăng ký, chờ duyệt, phê duyệt và đăng nhập học sinh', async () => {
    const s = await makeStudent('hs_an', 1);
    const dup = await new Client().post('/auth/register', { username: 'HS_AN', password: 'matkhau123', fullName: 'Trùng', seqNo: 2, classId });
    expect(dup.status).toBe(409);
    const short = await new Client().post('/auth/register', { username: 'hs_x', password: '123', fullName: 'Ngắn', seqNo: 3, classId });
    expect(short.status).toBe(400);
    const pending = await s.post('/auth/login', { username: 'hs_an', password: 'matkhau123' });
    expect(pending.status).toBe(403);
    expect(pending.data.error).toMatch(/chờ giáo viên phê duyệt/);
    expect((await admin.post('/auth/login', { username: 'giaovien', password: 'GiaoVien@2025', mode: 'admin' })).status).toBe(200);
    const list = await admin.get('/admin/students?status=pending');
    expect(list.data.length).toBe(1);
    expect(list.data[0]).not.toHaveProperty('password_hash');
    expect((await admin.post('/admin/students/approve', { ids: [list.data[0].id], action: 'approve' })).data.updated).toBe(1);
    expect((await s.post('/auth/login', { username: 'hs_an', password: 'matkhau123' })).status).toBe(200);
    expect((await s.get('/auth/me')).data.user.full_name).toBe('Học sinh 1');
    students.push(s);
    // học sinh thứ 2, 3 (duyệt hàng loạt)
    const s2 = await makeStudent('hs_binh', 2); const s3 = await makeStudent('hs_chi', 3);
    const p = await admin.get('/admin/students?status=pending');
    expect((await admin.post('/admin/students/approve', { ids: p.data.map((x: any) => x.id), action: 'approve' })).data.updated).toBe(2);
    for (const [c, u] of [[s2, 'hs_binh'], [s3, 'hs_chi']] as const) { expect((await c.post('/auth/login', { username: u, password: 'matkhau123' })).status).toBe(200); students.push(c); }
  });

  it('2. Đăng nhập quản trị an toàn', async () => {
    const bad = await new Client().post('/auth/login', { username: 'giaovien', password: 'sai-mat-khau', mode: 'admin' });
    expect(bad.status).toBe(401);
    const studentAsAdmin = await new Client().post('/auth/login', { username: 'hs_an', password: 'matkhau123', mode: 'admin' });
    expect(studentAsAdmin.status).toBe(403);
    const reg = await new Client().post('/auth/register', { username: 'giaovien', password: 'matkhau123', fullName: 'Giả mạo', seqNo: 9, classId });
    expect(reg.status).toBe(400);
    const [{ n }] = await sql()`select count(*)::int as n from users where role = 'admin'`;
    expect(n).toBe(1);
    const [{ password_hash }] = await sql()`select password_hash from users where role = 'admin'`;
    expect(password_hash).toMatch(/^\$2[aby]\$/);
  });

  it('3. Phân quyền học sinh / quản trị', async () => {
    expect((await new Client().get('/admin/dashboard')).status).toBe(401);
    expect((await students[0].get('/admin/dashboard')).status).toBe(403);
    expect((await students[0].get('/admin/results/export')).status).toBe(403);
    expect((await admin.get('/admin/dashboard')).status).toBe(200);
    // chống CSRF: thiếu header tùy chỉnh
    const r = await fetch(base + '/api/admin/students/approve', { method: 'POST', headers: { Cookie: admin.cookie, 'Content-Type': 'application/json' }, body: '{}' });
    expect(r.status).toBe(403);
  });

  it('4. Tạo đề, kiểm tra ma trận và phát hành', async () => {
    const meta = (await admin.get('/admin/exam-meta')).data;
    const t = (code: string) => meta.topics.find((x: any) => x.code === code).id;
    const now = Date.now();
    const base = {
      title: 'Kiểm tra giữa kỳ – CSDL', kind: 'midterm', open_at: new Date(now - 60_000).toISOString(), close_at: new Date(now + 3600_000).toISOString(),
      duration_minutes: 45, access_code: 'ABC123', max_attempts: 1, total_points: 10, class_ids: [classId],
      config: {
        matrix: { mcq: [{ topicIds: [t('B14')], level: null, count: 4 }, { topicIds: [t('B13')], level: 'TH', count: 3 }, { topicIds: [], level: 'NB', count: 3 }], tf: [{ topicIds: [], level: null, count: 2 }], sql: { slots: ['select', 'where', 'where_combo', 'order_by', 'join', 'update_delete'] } },
        mcq_points: 4, tf_points: 2, sql_points: 4, tf_scoring: 'ladder', sql_scoring: 'proportional', proctoring_enabled: true, lock_penalty: 0.5,
      },
    };
    // ma trận vượt quá ngân hàng → không cho phát hành, báo rõ hạng mục thiếu
    const tooMany = await admin.post('/admin/exams', { ...base, title: 'Đề quá lớn', config: { ...base.config, matrix: { ...base.config.matrix, mcq: [{ topicIds: [t('B14')], level: 'VD', count: 200 }] } } });
    const rel = await admin.post(`/admin/exams/${tooMany.data.id}/release`);
    expect(rel.status).toBe(400);
    expect(rel.data.data.problems.join(' ')).toMatch(/Thiếu câu trắc nghiệm \[Bài 14\. SQL – Ngôn ngữ truy vấn có cấu trúc – Vận dụng\]: cần 200/);
    // đề hợp lệ
    const c = await admin.post('/admin/exams', base);
    expect(c.status).toBe(200);
    examId = c.data.id;
    const chk = await admin.post(`/admin/exams/${examId}/check`);
    expect(chk.data.ok, JSON.stringify(chk.data)).toBe(true);
    expect((await admin.post(`/admin/exams/${examId}/release`)).status).toBe(200);
    const [{ n }] = await sql()`select count(*)::int as n from exam_pool_items where exam_id = ${examId}`;
    expect(n).toBeGreaterThan(50);
  });

  const attemptIds: string[] = [];
  it('5. Hai học sinh nhận đề khác nhau nhưng cấu trúc tương đương', async () => {
    const wrong = await students[0].post(`/exams/${examId}/start`, { accessCode: 'SAI', acceptRules: true });
    expect(wrong.status).toBe(400);
    for (const s of students.slice(0, 2)) {
      const r = await s.post(`/exams/${examId}/start`, { accessCode: 'ABC123', acceptRules: true });
      expect(r.status, JSON.stringify(r.data)).toBe(200);
      attemptIds.push(r.data.attemptId);
    }
    const [a, b] = await Promise.all(attemptIds.map((id, i) => students[i].get(`/attempts/${id}`)));
    const struct = (d: any) => ({ mcq: d.questions.filter((q: any) => q.section === 'mcq').length, tf: d.questions.filter((q: any) => q.section === 'tf').length, sql: d.questions.filter((q: any) => q.section === 'sql').map((q: any) => q.display.skill) });
    expect(struct(a.data).mcq).toBe(10); expect(struct(a.data).tf).toBe(2);
    expect(struct(a.data)).toEqual({ ...struct(b.data), sql: struct(a.data).sql });
    // kỹ năng SQL tương đương theo từng vị trí
    const sa = struct(a.data).sql, sb = struct(b.data).sql;
    expect(sa.slice(0, 5)).toEqual(['select', 'where', 'where_combo', 'order_by', 'join']);
    expect(sb.slice(0, 5)).toEqual(sa.slice(0, 5));
    expect(['update', 'delete']).toContain(sa[5]); expect(['update', 'delete']).toContain(sb[5]);
    expect(a.data.attempt.variant_code).not.toBe(b.data.attempt.variant_code);
    // phân bố chủ đề/mức độ giống nhau
    const dist = async (id: string) => (await sql()`select snapshot->>'topic_name' as t, snapshot->>'level' as l from attempt_questions where attempt_id = ${id} and section = 'mcq'`).map((r: any) => r.t === 'Bài 14. SQL – Ngôn ngữ truy vấn có cấu trúc' ? 'SQL' : r.l).sort();
    // mỗi đề có đúng 4 câu chủ đề SQL hoặc tương đương theo ma trận
    const da = await dist(attemptIds[0]); const db2 = await dist(attemptIds[1]);
    expect(da.filter((x: string) => x === 'SQL').length).toBeGreaterThanOrEqual(4);
    expect(db2.filter((x: string) => x === 'SQL').length).toBeGreaterThanOrEqual(4);
    // trùng lặp câu hỏi giữa hai đề được giảm tối đa
    const ids = async (id: string) => new Set((await sql()`select source_id from attempt_questions where attempt_id = ${id}`).map((r: any) => r.source_id));
    const A = await ids(attemptIds[0]), B = await ids(attemptIds[1]);
    const overlap = [...A].filter((x) => B.has(x)).length;
    expect(overlap).toBeLessThanOrEqual(2);
    // không lặp câu trong cùng đề
    expect(A.size).toBe(a.data.questions.length);
  });

  it('6. Tải lại trang vẫn giữ nguyên đề, bắt đầu lại không sinh đề mới', async () => {
    const r1 = await students[0].get(`/attempts/${attemptIds[0]}`);
    const r2 = await students[0].get(`/attempts/${attemptIds[0]}`);
    expect(r2.data.questions.map((q: any) => q.id)).toEqual(r1.data.questions.map((q: any) => q.id));
    expect(r2.data.questions.map((q: any) => q.display)).toEqual(r1.data.questions.map((q: any) => q.display));
    const again = await students[0].post(`/exams/${examId}/start`, { accessCode: 'ABC123', acceptRules: true });
    expect(again.data).toEqual({ attemptId: attemptIds[0], resumed: true });
  });

  it('7–9. Chấm SQL theo kết quả thực thi: nhiều cách viết, test ẩn, INSERT/UPDATE/DELETE', async () => {
    const schema = 'CREATE TABLE lop(ma TEXT PRIMARY KEY, ten TEXT); CREATE TABLE hs(id INTEGER PRIMARY KEY, ten TEXT, diem REAL, ma_lop TEXT REFERENCES lop(ma));';
    const ds = [
      { name: 'pub', seed: "INSERT INTO lop VALUES('A','11A'),('B','11B'); INSERT INTO hs VALUES(1,'An',8,'A'),(2,'Bình',6.5,'B'),(3,'Chi',9,'A'),(4,'Dũng',8,'B');", isPublic: true },
      { name: 'h1', seed: "INSERT INTO lop VALUES('A','11A'),('B','11B'); INSERT INTO hs VALUES(1,'An',5,'A'),(2,'Bình',9.5,'B'),(5,'Em',8.5,'A');", isPublic: false },
      { name: 'h2', seed: "INSERT INTO lop VALUES('A','11A'),('B','11B'); INSERT INTO hs VALUES(7,'Giang',7,'B'),(8,'Hà',10,'B');", isPublic: false },
    ];
    const join = { skill: 'join' as const, schema, referenceSql: 'SELECT hs.ten, lop.ten FROM hs INNER JOIN lop ON hs.ma_lop = lop.ma WHERE hs.diem >= 8', orderMatters: false };
    // 7. các cách viết khác nhau nhưng kết quả tương đương
    for (const s of [
      'select h.ten as hoc_sinh, l.ten as lop from lop l join hs h on l.ma = h.ma_lop where not h.diem < 8',
      'SELECT l.ten, h.ten FROM hs h, lop l WHERE h.ma_lop = l.ma AND h.diem >= 8', // đổi thứ tự cột
      "SELECT ten, (SELECT ten FROM lop WHERE ma = hs.ma_lop) FROM hs WHERE diem BETWEEN 8 AND 10",
    ]) expect((await gradeSql(join, ds, s)).ok, s).toBe(true);
    // 8. câu sai logic / viết cứng kết quả bị test ẩn phát hiện
    const hard = await gradeSql(join, ds, "SELECT 'An','11A' UNION ALL SELECT 'Chi','11A' UNION ALL SELECT 'Dũng','11B'");
    expect(hard.tests[0].ok).toBe(true); expect(hard.ok).toBe(false);
    const logic = await gradeSql(join, ds, "SELECT hs.ten, lop.ten FROM hs JOIN lop ON hs.ma_lop = lop.ma WHERE hs.ma_lop = 'A' OR hs.ten = 'Dũng'");
    expect(logic.tests[0].ok).toBe(true); expect(logic.passed).toBeLessThan(logic.total);
    // thứ tự khi đề yêu cầu sắp xếp (cho phép đồng hạng)
    const ord = { skill: 'order_by' as const, schema, referenceSql: 'SELECT ten, diem FROM hs ORDER BY diem DESC', orderMatters: true, orderKeys: [[1, 'desc']] as any };
    expect((await gradeSql(ord, ds, 'select ten, diem from hs order by diem desc, ten desc')).ok).toBe(true);
    expect((await gradeSql(ord, ds, 'select ten, diem from hs')).ok).toBe(false);
    // trùng lặp & NULL
    const dist = { skill: 'select' as const, schema, referenceSql: 'SELECT DISTINCT ma_lop FROM hs', orderMatters: false };
    expect((await gradeSql(dist, ds, 'SELECT ma_lop FROM hs')).ok).toBe(false);
    // 9. INSERT / UPDATE / DELETE: so sánh trạng thái, phát hiện thay đổi ngoài phạm vi
    const upd = { skill: 'update' as const, schema, referenceSql: "UPDATE hs SET diem = diem + 1 WHERE ma_lop = 'B'", orderMatters: false };
    expect((await gradeSql(upd, ds, "update hs set diem = diem + 1 where ma_lop in (select ma from lop where ten = '11B')")).ok).toBe(true);
    expect((await gradeSql(upd, ds, 'update hs set diem = diem + 1')).ok).toBe(false);
    const upd2 = await gradeSql(upd, ds, "update hs set diem = diem + 1 where ma_lop = 'B'; update lop set ten = 'X' where ma = 'A'");
    expect(upd2.ok).toBe(false); expect(upd2.tests[0].message).toMatch(/không được phép thay đổi/);
    const del = { skill: 'delete' as const, schema, referenceSql: 'DELETE FROM hs WHERE diem < 7', orderMatters: false };
    expect((await gradeSql(del, ds, 'delete from hs where not diem >= 7')).ok).toBe(true);
    expect((await gradeSql(del, ds, 'delete from hs where id = 2')).ok).toBe(false); // viết cứng theo dữ liệu mẫu
    const ins = { skill: 'insert' as const, schema, referenceSql: "INSERT INTO hs(id, ten, diem, ma_lop) VALUES (99, 'Mới', 7.5, 'A')", orderMatters: false };
    expect((await gradeSql(ins, ds, "insert into hs values (99, 'Mới', 7.5, 'A')")).ok).toBe(true);
    expect((await gradeSql(ins, ds, "insert into hs values (99, 'Mới', 7.5, 'B')")).ok).toBe(false);
  });

  it('10. Chặn câu SQL nguy hiểm và cô lập CSDL hệ thống', async () => {
    const [, ] = attemptIds;
    const att = (await students[0].get(`/attempts/${attemptIds[0]}`)).data;
    const sqlQ = att.questions.find((q: any) => q.section === 'sql');
    const bad = [
      "ATTACH DATABASE '/etc/passwd' AS x", 'PRAGMA table_info(users)', 'SELECT * FROM sqlite_master', "SELECT load_extension('/tmp/x')",
      'DROP TABLE hs', 'CREATE TABLE t(x)', 'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM c) SELECT x FROM c', "SELECT readfile('/etc/passwd')",
      'SELECT zeroblob(1000000000)', 'VACUUM',
    ];
    for (const s of bad) {
      const r = await students[0].post(`/attempts/${attemptIds[0]}/run`, { id: sqlQ.id, sql: s });
      expect(r.status).toBe(200);
      expect(r.data.ok, s).toBe(false);
    }
    // bảng tài khoản không tồn tại trong sandbox
    const r = await students[0].post(`/attempts/${attemptIds[0]}/run`, { id: sqlQ.id, sql: 'SELECT * FROM users' });
    expect(r.data.error).toMatch(/Không tồn tại bảng "users"/);
    // vòng lặp vô hạn bị ngắt theo thời gian
    // bộ CSDL chưa được giáo viên mở thì học sinh không chạy được
    expect((await students[0].post('/practice/sql/run', { setId: 1, sql: 'SELECT 1' })).status).toBe(403);
    expect((await admin.post('/admin/sets/practice', { ids: [1], open: true })).data.updated).toBe(1);
    const t0 = Date.now();
    const slow = await students[0].post('/practice/sql/run', { setId: 1, sql: 'SELECT count(*) FROM ca_si a, ca_si b, ca_si c, ca_si d, ca_si e, ca_si f, ca_si g, ca_si h, ca_si i, ca_si j, ca_si k' });
    expect(slow.data.ok).toBe(false); expect(Date.now() - t0).toBeLessThan(15000);
    // CSDL quản lý không bị ảnh hưởng
    const [{ n }] = await sql()`select count(*)::int as n from users`;
    expect(n).toBeGreaterThan(3);
  });

  it('11. Tự động lưu đáp án và mã SQL', async () => {
    const att = (await students[0].get(`/attempts/${attemptIds[0]}`)).data;
    const mcq = att.questions.find((q: any) => q.section === 'mcq');
    const tf = att.questions.find((q: any) => q.section === 'tf');
    const sq = att.questions.find((q: any) => q.section === 'sql');
    const r = await students[0].put(`/attempts/${attemptIds[0]}/answers`, { items: [{ id: mcq.id, choice: 'B', flagged: true }, { id: tf.id, statements: { a: true, b: false, c: true, d: null } }, { id: sq.id, sql: 'SELECT 1' }] });
    expect(r.data.saved).toBe(3);
    const again = (await students[0].get(`/attempts/${attemptIds[0]}`)).data;
    expect(again.questions.find((q: any) => q.id === mcq.id).answer).toEqual({ choice: 'B' });
    expect(again.questions.find((q: any) => q.id === mcq.id).flagged).toBe(true);
    expect(again.questions.find((q: any) => q.id === tf.id).answer.statements.a).toBe(true);
    expect(again.questions.find((q: any) => q.id === sq.id).sql).toBe('SELECT 1');
    // học sinh khác không ghi được vào bài của người khác
    expect((await students[1].put(`/attempts/${attemptIds[0]}/answers`, { items: [{ id: mcq.id, choice: 'A' }] })).status).toBe(404);
  });

  it('19. Không gửi đáp án, lời giải hay test ẩn xuống trình duyệt khi thi', async () => {
    const raw = JSON.stringify((await students[1].get(`/attempts/${attemptIds[1]}`)).data);
    for (const k of ['reference_sql', 'is_correct', 'is_true', 'explanation', 'Bộ kiểm thử ẩn', 'extra_cases', 'seed', 'snapshot']) expect(raw).not.toContain(k);
    const att = JSON.parse(raw);
    const sq = att.questions.find((q: any) => q.section === 'sql');
    const run = await students[1].post(`/attempts/${attemptIds[1]}/run`, { id: sq.id, sql: 'SELECT 1 AS x' });
    expect(JSON.stringify(run.data)).not.toMatch(/passed|tests|Kết quả chính xác/);
  });

  it('13–17. Giám sát rời trang: cảnh báo, trừ 20%, 50%, khóa bài lần 4, chống ghi trùng', async () => {
    const s = students[1]; const id = attemptIds[1];
    const leave = (eid: string) => s.post(`/attempts/${id}/violations`, { events: [{ id: eid, kind: 'leave', at: new Date().toISOString(), signal: 'visibility' }] });
    const back = (eid: string) => s.post(`/attempts/${id}/violations`, { events: [{ id: eid, kind: 'return', at: new Date().toISOString() }] });
    let r = await leave('ev-1');
    expect(r.data.violation_count).toBe(1); expect(r.data.penalty_rate).toBe(0); expect(r.data.message).toMatch(/lần thứ 1/);
    // 17. cùng một lần rời trang gửi lặp lại (nhiều sự kiện) → chỉ tính một
    r = await leave('ev-1'); r = await s.post(`/attempts/${id}/violations`, { events: [{ id: 'ev-1', kind: 'leave' }, { id: 'ev-1', kind: 'leave' }] });
    expect(r.data.violation_count).toBe(1);
    await back('ev-1');
    const [v1] = await sql()`select returned_at, duration_ms from exam_violations where attempt_id = ${id} and client_event_id = 'ev-1'`;
    expect(v1.returned_at).not.toBeNull();
    r = await leave('ev-2'); expect(r.data.violation_count).toBe(2); expect(r.data.penalty_rate).toBe(0.2); expect(r.data.message).toMatch(/trừ 20% tổng số điểm/);
    await back('ev-2');
    // tải lại trang không đặt lại số lần vi phạm
    expect((await s.get(`/attempts/${id}`)).data.attempt.violation_count).toBe(2);
    r = await leave('ev-3'); expect(r.data.violation_count).toBe(3); expect(r.data.penalty_rate).toBe(0.5); expect(r.data.message).toMatch(/lần thứ 4, bài thi sẽ tự động kết thúc/);
    await back('ev-3');
    r = await leave('ev-4'); expect(r.data.status).toBe('locked'); expect(r.data.violation_count).toBe(4);
    const [a] = await sql()`select status, submit_type, penalty_rate, raw_score, final_score, graded_at from exam_attempts where id = ${id}`;
    expect(a.status).toBe('locked'); expect(a.submit_type).toBe('violation'); expect(a.penalty_rate).toBe(0.5); expect(a.graded_at).not.toBeNull();
    expect(a.final_score).toBeCloseTo(Math.round(a.raw_score * 0.5 * 100) / 100, 2);
    // không thể tiếp tục làm bài hoặc tự vào lại
    expect((await s.put(`/attempts/${id}/answers`, { items: [] })).status).toBe(409);
    expect((await s.post(`/exams/${examId}/start`, { accessCode: 'ABC123', acceptRules: true })).status).toBe(400);
    const [{ n }] = await sql()`select count(*)::int as n from exam_violations where attempt_id = ${id}`;
    expect(n).toBe(4);
  });

  it('Mỗi đề tự chọn số lần vi phạm và điểm từng phần; đổi được tới khi có học sinh vào làm', async () => {
    const e0 = (await admin.get(`/admin/exams/${examId}`)).data;
    expect(e0.config.penalty_steps).toBeNull(); // đề tạo theo kiểu cũ không bị đổi
    const mk = (penalty_steps: any) => ({ title: 'Đề khóa ở lần 2', open_at: new Date(Date.now() - 60_000).toISOString(), close_at: new Date(Date.now() + 3600_000).toISOString(), duration_minutes: 30, max_attempts: 1, total_points: 10, class_ids: [classId],
      config: { matrix: { mcq: [{ topicIds: [], level: null, count: 4 }], tf: [{ topicIds: [], level: null, count: 2 }], sql: { slots: [] } }, mcq_points: 6, tf_points: 4, sql_points: 0, proctoring_enabled: true, penalty_steps } });
    expect((await admin.post('/admin/exams', mk([0.5, 0.2]))).status).toBe(400);
    const { id } = (await admin.post('/admin/exams', mk([0, 0.2, 0.5]))).data;
    expect((await admin.post(`/admin/exams/${id}/release`)).status).toBe(200);
    await admin.put(`/admin/exams/${id}`, mk([0.1, 0.3]));
    expect((await admin.get(`/admin/exams/${id}`)).data.config.penalty_steps).toEqual([0.1, 0.3]);
    const s = students[1];
    expect((await s.get('/exams/available')).data.find((x: any) => x.id === id).penalty_steps).toEqual([0.1, 0.3]);
    const at = (await s.post(`/exams/${id}/start`, { acceptRules: true })).data.attemptId;
    const d = (await s.get(`/attempts/${at}`)).data;
    expect(d.exam.penalty_steps).toEqual([0.1, 0.3]);
    expect(d.questions.filter((q: any) => q.section === 'mcq').map((q: any) => Number(q.points))).toEqual([1.5, 1.5, 1.5, 1.5]);
    await admin.put(`/admin/exams/${id}`, mk([0, 0, 1]));
    expect((await admin.get(`/admin/exams/${id}`)).data.config.penalty_steps).toEqual([0.1, 0.3]);
    const leave = (e: string) => s.post(`/attempts/${at}/violations`, { events: [{ id: e, kind: 'leave', at: new Date().toISOString() }] });
    let r = await leave('p1'); expect(r.data.penalty_rate).toBe(0.1); expect(r.data.status).toBe('in_progress');
    r = await leave('p2'); expect(r.data.penalty_rate).toBe(0.3); expect(r.data.status).toBe('locked');
    const dup = (await admin.post(`/admin/exams/${id}/duplicate`)).data.id;
    expect((await admin.get(`/admin/exams/${dup}`)).data.config.penalty_steps).toEqual([0.1, 0.3]);
    await admin.req('DELETE', `/admin/exams/${dup}`); await admin.req('DELETE', `/admin/exams/${id}?force=1`);
  });

  it('Công thức điểm: 8 điểm → 8 / 6,4 / 4', async () => {
    const id = attemptIds[1];
    await sql()`update exam_attempts set raw_score = 8, penalty_override = false where id = ${id}`;
    for (const [rate, expected] of [[0, 8], [0.2, 6.4], [0.5, 4]] as const) {
      await sql()`update exam_attempts set penalty_rate = ${rate} where id = ${id}`;
      const { recomputeFinal } = await import('../server/exam/engine.js');
      expect((await recomputeFinal(id)).final_score).toBe(expected);
    }
  });

  it('12. Tự động nộp khi hết giờ (máy chủ xác định thời hạn)', async () => {
    const id = attemptIds[0];
    await sql()`update exam_attempts set deadline_at = now() - interval '1 minute' where id = ${id}`;
    expect((await students[0].put(`/attempts/${id}/answers`, { items: [] })).status).toBe(409);
    const r = await students[0].get(`/attempts/${id}`);
    expect(r.data.finished).toBe(true);
    const [a] = await sql()`select status, submit_type, graded_at from exam_attempts where id = ${id}`;
    expect(a).toMatchObject({ status: 'submitted', submit_type: 'timeout' });
    expect(a.graded_at).not.toBeNull();
    // nộp trùng không tạo thêm bản ghi
    const again = await students[0].post(`/attempts/${id}/submit`, {});
    expect(again.data.already).toBe(true);
  });

  it('Nộp bài thủ công + chấm điểm đầy đủ phần SQL', async () => {
    const s = students[2];
    const st = await s.post(`/exams/${examId}/start`, { accessCode: 'ABC123', acceptRules: true });
    const att = (await s.get(`/attempts/${st.data.attemptId}`)).data;
    // trả lời SQL bằng đáp án chuẩn để kiểm tra điểm tối đa phần SQL
    const refs = await sql()`select id, snapshot->>'reference_sql' as r from attempt_questions where attempt_id = ${st.data.attemptId} and section = 'sql'`;
    await s.put(`/attempts/${st.data.attemptId}/answers`, { items: refs.map((x: any) => ({ id: x.id, sql: x.r })) });
    const sub = await s.post(`/attempts/${st.data.attemptId}/submit`, { items: [] });
    expect(sub.data.ok).toBe(true);
    const [a] = await sql()`select sql_score, status, submit_type from exam_attempts where id = ${st.data.attemptId}`;
    expect(a).toMatchObject({ status: 'submitted', submit_type: 'manual' });
    expect(a.sql_score).toBeCloseTo(4, 3);
    expect(att.questions.length).toBe(18);
  });

  it('Giáo viên điều chỉnh điểm, hủy vi phạm có lí do; công bố kết quả cho học sinh', async () => {
    const id = attemptIds[1];
    // học sinh chưa xem được kết quả khi chưa công bố (đề không bật "xem điểm ngay")
    expect((await students[1].get(`/attempts/${id}/review`)).status).toBe(403);
    // thiếu lí do → bị từ chối
    expect((await admin.post(`/admin/attempts/${id}/adjust`, { manual_adjustment: 1 })).status).toBe(400);
    const before = (await admin.get(`/admin/attempts/${id}`)).data.attempt;
    const adj = await admin.post(`/admin/attempts/${id}/adjust`, { manual_adjustment: 0.5, reason: 'Cộng điểm phúc khảo' });
    expect(adj.status, JSON.stringify(adj.data)).toBe(200);
    const pen = await admin.post(`/admin/attempts/${id}/penalty`, { penalty_rate: 0.2, reason: 'Xác minh lí do chính đáng' });
    expect(pen.status, JSON.stringify(pen.data)).toBe(200);
    const d = (await admin.get(`/admin/attempts/${id}`)).data;
    expect(Number(d.attempt.penalty_rate)).toBeCloseTo(0.2, 5);
    const expected = Math.max(0, Math.round((Number(d.attempt.raw_score) * 0.8 + 0.5) * 100) / 100);
    expect(Number(d.attempt.final_score)).toBeCloseTo(expected, 2);
    expect(d.adjustments.length).toBeGreaterThanOrEqual(2);
    expect(d.adjustments.every((x: any) => x.reason && x.admin)).toBe(true);
    expect(before.id).toBe(id);
    // hủy một vi phạm có ghi lí do
    if (d.violations.length) {
      const v = await admin.post(`/admin/violations/${d.violations[0].id}/void`, { reason: 'Mất điện cục bộ', voided: true });
      expect(v.status, JSON.stringify(v.data)).toBe(200);
    }
    // công bố → học sinh xem được điểm và chi tiết
    expect((await admin.post(`/admin/exams/${examId}/publish`, { published: true })).status).toBe(200);
    const rv = await students[1].get(`/attempts/${id}/review`);
    expect(rv.status).toBe(200);
    expect(rv.data.published).toBe(true);
    expect(rv.data.score.final_score).not.toBeUndefined();
    // học sinh không xem được bài của người khác
    expect((await students[0].get(`/attempts/${id}/review`)).status).toBe(404);
  });

  it('18. Xuất bảng điểm Excel', async () => {
    const r = await admin.get(`/admin/results/export?examId=${examId}`);
    expect(r.status).toBe(200);
    const buf = r.data as Buffer;
    expect(buf.subarray(0, 2).toString()).toBe('PK');
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf as any);
    const ws = wb.worksheets[0];
    const headers = (ws.getRow(1).values as any[]).filter(Boolean);
    for (const h of ['STT', 'Lớp', 'Họ và tên', 'Mã đề', 'Điểm trắc nghiệm', 'Điểm đúng/sai', 'Điểm SQL', 'Tổng điểm trước xử lý', 'Số lần vi phạm', 'Tỷ lệ trừ điểm', 'Điểm cuối cùng', 'Thời gian làm bài', 'Trạng thái']) expect(headers).toContain(h);
    expect(ws.rowCount).toBe(4);
    expect(ws.getRow(2).getCell(1).value).toBe(1); // sắp theo STT
    const st = await admin.get('/admin/students/export');
    expect((st.data as Buffer).subarray(0, 2).toString()).toBe('PK');
  });

  it('Luyện tập: trắc nghiệm, đúng/sai, SQL và chính sách xem lời giải', async () => {
    const s = students[0];
    // số câu mỗi lượt do giáo viên quy định (mặc định 20), học sinh không tự đổi được
    const p20 = await s.post('/practice/start', { kind: 'mcq', count: 3 });
    expect(p20.data.questions.length).toBe(20);
    expect((await admin.put('/admin/settings', { practice: { mcq_open: true, tf_open: false, mcq_count: 5, tf_count: 5 } })).status).toBe(200);
    expect((await s.post('/practice/start', { kind: 'tf' })).status).toBe(403);
    const p = await s.post('/practice/start', { kind: 'mcq' });
    expect(p.data.questions.length).toBe(5);
    // chỉ thấy bộ CSDL đã mở
    const sets = (await s.get('/practice/sql/sets')).data;
    expect(sets.map((x: any) => x.id)).toEqual([1]);
    expect((await s.get('/practice/sql/sets/2')).status).toBe(403);
    expect((await s.get('/practice/settings')).data).toMatchObject({ mcq_count: 5, tf_open: false, sql_open_sets: 1 });
    expect(JSON.stringify(p.data)).not.toContain('is_correct');
    const a = await s.post(`/practice/sessions/${p.data.sessionId}/answer`, { questionId: p.data.questions[0].id, choice: 'A' });
    expect(a.data).toHaveProperty('correctChoice');
    expect((await s.post(`/practice/sessions/${p.data.sessionId}/answer`, { questionId: p.data.questions[0].id, choice: 'A' })).status).toBe(400);
    const set = (await s.get('/practice/sql/sets/1')).data;
    expect(set.tasks.length).toBe(21); // 15 câu gốc + 6 câu bổ sung WHERE/INNER JOIN
    expect(JSON.stringify(set)).not.toContain('reference_sql');
    const task = set.tasks[0];
    expect((await s.get(`/practice/sql/tasks/${task.id}/solution`)).status).toBe(403);
    const chk = await s.post('/practice/sql/check', { taskId: task.id, sql: 'SELECT ma_cs, ten_cs, nam_sinh, gioi_tinh FROM ca_si' });
    expect(chk.data.ok).toBe(true); expect(chk.data.total).toBe(4);
    expect((await s.get(`/practice/sql/tasks/${task.id}/solution`)).status).toBe(200);
    const home = (await s.get('/student/home')).data;
    expect(home.sql_solved).toBe(1);
  });
  it('Học sinh tự nhập tên lớp khi đăng ký (chuẩn hóa, tự tạo lớp mới)', async () => {
    const r = await new Client().post('/auth/register', { username: 'hs_lopmoi', password: 'matkhau123', fullName: 'Lớp Mới', seqNo: 5, className: ' 11a 10 ' });
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    const [p] = await sql()`select c.name from student_profiles p join classes c on c.id = p.class_id join users u on u.id = p.user_id where u.username = 'hs_lopmoi'`;
    expect(p.name).toBe('11A10');
    const again = await new Client().post('/auth/register', { username: 'hs_lopmoi2', password: 'matkhau123', fullName: 'Lớp Mới 2', seqNo: 6, className: '11A10' });
    expect(again.status).toBe(200);
    const [{ n }] = await sql()`select count(*)::int as n from classes where name = '11A10'`;
    expect(n).toBe(1);
    expect((await new Client().post('/auth/register', { username: 'hs_lopsai', password: 'matkhau123', fullName: 'Sai', seqNo: 7, className: "11A1'; drop" })).status).toBe(400);
    expect((await new Client().post('/auth/register', { username: 'hs_lopsai2', password: 'matkhau123', fullName: 'Sai', seqNo: 7, className: '   ' })).status).toBe(400);
  });
  it('Mỗi STT trong một lớp chỉ thuộc về một học sinh', async () => {
    const reg = (username: string, seqNo: number, className = '11B9') => new Client().post('/auth/register', { username, password: 'matkhau123', fullName: 'HS ' + username, seqNo, className });
    expect((await reg('stt_a', 1)).status).toBe(200);
    const dup = await reg('stt_b', 1);
    expect(dup.status).toBe(409); expect(dup.data.error).toContain('STT 1 của lớp 11B9 đã có bạn đăng ký');
    expect((await reg('stt_c', 1, '11B8')).status).toBe(200); // lớp khác thì được
    // Đăng ký đồng thời cùng STT: chỉ một bạn thành công.
    const many = await Promise.all(['stt_d1', 'stt_d2', 'stt_d3'].map((u) => reg(u, 2)));
    expect(many.filter((r) => r.status === 200).length).toBe(1);
    // Giáo viên từ chối → STT được nhả cho bạn khác.
    const [a] = await sql()`select id from users where username = 'stt_a'`;
    expect((await admin.post('/admin/students/approve', { ids: [a.id], action: 'reject' })).status).toBe(200);
    expect((await reg('stt_e', 1)).status).toBe(200);
    // Duyệt lại tài khoản bị từ chối khi STT đã có người → báo trùng.
    const back = await admin.post('/admin/students/approve', { ids: [a.id], action: 'approve' });
    expect(back.status).toBe(409); expect(back.data.error).toContain('STT 1 lớp 11B9');
    // Giáo viên sửa STT sang số trùng → bị chặn; sang số trống → được.
    const [e] = await sql()`select p.class_id from student_profiles p join users u on u.id = p.user_id where u.username = 'stt_e'`;
    const [d] = await sql()`select u.id from users u join student_profiles p on p.user_id = u.id where p.class_id = ${e.class_id} and p.seq_no = 2 and p.holds_seq`;
    expect((await admin.put(`/admin/students/${d.id}`, { full_name: 'HS d', seq_no: 1, class_id: e.class_id, username: 'stt_dx' })).status).toBe(409);
    expect((await admin.put(`/admin/students/${d.id}`, { full_name: 'HS d', seq_no: 3, class_id: e.class_id, username: 'stt_dx' })).status).toBe(200);
  });
  it('Một bài kiểm tra mở cho từng lớp vào giờ riêng', async () => {
    const mk = async (username: string, className: string) => {
      const c = new Client();
      expect((await c.post('/auth/register', { username, password: 'matkhau123', fullName: 'HS ' + username, seqNo: 1, className })).status).toBe(200);
      const [u] = await sql()`select u.id, p.class_id from users u join student_profiles p on p.user_id = u.id where u.username = ${username}`;
      await admin.post('/admin/students/approve', { ids: [u.id], action: 'approve' });
      expect((await c.post('/auth/login', { username, password: 'matkhau123' })).status).toBe(200);
      return { c, classId: u.class_id };
    };
    const a = await mk('gio_a', '11C1'), b = await mk('gio_b', '11C2');
    const meta = (await admin.get('/admin/exam-meta')).data;
    const t14 = meta.topics.find((x: any) => x.code === 'B14').id;
    const now = Date.now(), iso = (ms: number) => new Date(now + ms).toISOString();
    const base = { title: 'Đề mở theo lớp', kind: 'regular', open_at: null, close_at: null, duration_minutes: 30, max_attempts: 1, total_points: 10, class_ids: [a.classId, b.classId],
      config: { matrix: { mcq: [{ topicIds: [t14], level: null, count: 2 }], tf: [], sql: { slots: [] } }, mcq_points: 10, tf_points: 0, sql_points: 0, proctoring_enabled: false } };
    // Lớp 11C2 chưa có giờ (không có giờ chung) → không cho phát hành, nêu tên lớp
    const bad = await admin.post('/admin/exams', { ...base, class_times: { [a.classId]: { open_at: iso(-60_000), close_at: iso(3600_000) } } });
    const r1 = await admin.post(`/admin/exams/${bad.data.id}/release`);
    expect(r1.status).toBe(400); expect(r1.data.error).toContain('11C2');
    // Mỗi lớp một giờ: 11C1 đang mở, 11C2 mở ngày mai
    const ok = await admin.post('/admin/exams', { ...base, class_times: { [a.classId]: { open_at: iso(-60_000), close_at: iso(3600_000) }, [b.classId]: { open_at: iso(86400_000), close_at: iso(90000_000) } } });
    expect((await admin.post(`/admin/exams/${ok.data.id}/release`)).status).toBe(200);
    const got = (await admin.get(`/admin/exams/${ok.data.id}`)).data;
    expect(Object.keys(got.class_times).length).toBe(2);
    const listA = (await a.c.get('/exams/available')).data.find((e: any) => e.id === ok.data.id);
    const listB = (await b.c.get('/exams/available')).data.find((e: any) => e.id === ok.data.id);
    expect(listA.phase).toBe('ongoing'); expect(listB.phase).toBe('scheduled');
    const sa = await a.c.post(`/exams/${ok.data.id}/start`, {});
    expect(sa.status, JSON.stringify(sa.data)).toBe(200);
    const [att] = await sql()`select deadline_at from exam_attempts where id = ${sa.data.attemptId}`;
    expect(+new Date(att.deadline_at)).toBeLessThanOrEqual(now + 3600_000 + 1000);
    expect((await b.c.post(`/exams/${ok.data.id}/start`, {})).status).toBe(400);
    // Giáo viên bấm "Mở ngay" cho 11C2 trên đề đã phát hành
    await admin.put(`/admin/exams/${ok.data.id}`, { ...base, class_times: { [a.classId]: { open_at: iso(-60_000), close_at: iso(3600_000) }, [b.classId]: { open_at: iso(-1000), close_at: iso(3600_000) } } });
    expect((await b.c.post(`/exams/${ok.data.id}/start`, {})).status).toBe(200);
  });

  it('Đề sau lấy phiên bản khác của cùng câu hỏi; phiên bản không lọt vào luyện tập', async () => {
    const roots = await sql()`select id from questions where code in ('DS-T14-004', 'TN-T17-011', 'TN-T17-013')`;
    expect(roots.length).toBe(3);
    const meta = (await admin.get('/admin/exam-meta')).data;
    const t = (code: string) => meta.topics.find((x: any) => x.code === code);
    // số câu trong ma trận chỉ đếm câu gốc
    expect(t('B03').tf_lv.VD).toBe(1);
    const now = Date.now();
    const make = async (title: string) => {
      const r = await admin.post('/admin/exams', {
        title, kind: 'regular', open_at: new Date(now - 60_000).toISOString(), close_at: new Date(now + 3600_000).toISOString(),
        duration_minutes: 45, max_attempts: 1, total_points: 10, class_ids: [classId],
        config: { matrix: { mcq: [{ topicIds: [t('B07').id], level: 'VD', count: 2 }], tf: [{ topicIds: [t('B03').id], level: 'VD', count: 1 }], sql: { slots: [] } }, mcq_points: 5, tf_points: 5, sql_points: 0 },
      });
      const rel = await admin.post(`/admin/exams/${r.data.id}/release`);
      expect(rel.status, JSON.stringify(rel.data)).toBe(200);
      const pool = await sql()`select snapshot->>'code' as code from exam_pool_items where exam_id = ${r.data.id} order by 1`;
      return { id: r.data.id, codes: pool.map((x: any) => x.code) as string[] };
    };
    // các đề ở bài kiểm thử trước đã rút một số câu nên xóa lịch sử của nhóm câu này để kết quả xác định
    await sql()`delete from exam_pool_items where source_id in (select id from questions where id = any(${roots.map((r: any) => r.id)}) or variant_of = any(${roots.map((r: any) => r.id)}))`;
    const exams = [await make('Lớp A'), await make('Lớp B'), await make('Lớp C')];
    for (const e of exams) expect(e.codes.length).toBe(3); // mỗi câu gốc đúng một phiên bản
    const tf = exams.map((e) => e.codes.find((c) => c.startsWith('DS-T14-004')));
    expect(new Set(tf).size).toBe(3);
    const [a, b, c] = exams.map((e) => e.codes.filter((x) => x.startsWith('TN-')).join());
    expect(a).not.toBe(b); expect(b).not.toBe(c); expect(a).toBe(c);

    // đáp án đúng/sai vẫn khớp sau khi đảo thứ tự ý
    const st = await students[0].post(`/exams/${exams[0].id}/start`, { acceptRules: true });
    expect(st.status, JSON.stringify(st.data)).toBe(200);
    const rows = await sql()`select aq.id, aq.display, aq.snapshot, a.id as attempt_id from attempt_questions aq join exam_attempts a on a.id = aq.attempt_id where a.exam_id = ${exams[0].id} and aq.section = 'tf'`;
    const bank = new Map((await sql()`select s.content, s.is_true from true_false_statements s join questions q on q.id = s.question_id where q.code like 'DS-T14-004%'`).map((x: any) => [x.content, x.is_true]));
    expect(rows[0].display.statements.map((s: any) => s.id)).toEqual(['a', 'b', 'c', 'd']);
    rows[0].display.statements.forEach((s: any, i: number) => {
      expect(rows[0].snapshot.statements[i]).toMatchObject({ label: s.id, content: s.text, is_true: bank.get(s.text) });
    });
    await admin.post(`/admin/attempts/${rows[0].attempt_id}/force-submit`, { reason: 'kiểm thử' });

    // luyện tập chỉ dùng câu gốc
    await admin.put('/admin/settings', { practice: { mcq_open: true, tf_open: true, mcq_count: 50, tf_count: 50 } });
    for (const kind of ['mcq', 'tf']) {
      const p = await students[0].post('/practice/start', { kind, topicIds: [t('B03').id] });
      expect(p.data.questions.length).toBeGreaterThan(0);
      expect(p.data.questions.filter((q: any) => /-V\d+$/.test(q.code))).toEqual([]);
    }

    // giáo viên tự tạo thêm phiên bản: bản nháp, mã kế tiếp, gắn với câu gốc
    const id = roots[0].id;
    const v = await admin.post(`/admin/questions/${id}/variant`);
    expect(v.data.code).toMatch(/-V\d$/);
    const [saved] = await sql()`select status, variant_of from questions where id = ${v.data.id}`;
    expect(saved).toMatchObject({ status: 'draft', variant_of: id });
    expect((await admin.get('/admin/questions?versions=1')).data.total).toBe(246);
  });

  it('Chưa chạy migration phiên bản câu hỏi thì hệ thống vẫn hoạt động', async () => {
    await sql()`alter table questions rename column variant_of to variant_of_tam`;
    try {
      for (const p of ['/admin/exam-meta', '/admin/dashboard', '/admin/questions']) expect((await admin.get(p)).status, p).toBe(200);
      expect((await students[0].post('/practice/start', { kind: 'mcq' })).status).toBe(200);
      expect((await admin.post(`/admin/exams/${examId}/check`)).data.ok).toBe(true);
    } finally { await sql()`alter table questions rename column variant_of_tam to variant_of`; }
  });

  it('Camera: bật/tắt cho cả đề và từng học sinh, báo giáo viên, không trừ điểm', async () => {
    const [att] = await sql()`select a.id, a.exam_id, a.user_id from exam_attempts a join users u on u.id = a.user_id where u.username = 'gio_a'`;
    const [other] = await sql()`select id from users where username = 'gio_b'`;
    const s = new Client(); await s.post('/auth/login', { username: 'gio_a', password: 'matkhau123' });
    const send = (body: any = {}) => s.post(`/attempts/${att.id}/camera`, body);
    const E = `/admin/exams/${att.exam_id}/camera`;
    // mặc định tắt → đề cũ không bị ảnh hưởng
    expect((await send()).data).toEqual({ available: true, required: false });
    expect((await admin.put(E, { required: true })).status).toBe(200);
    expect((await send({ state: 'on' })).data.required).toBe(true);
    expect((await s.get(`/exams/${att.exam_id}/camera`)).data.required).toBe(true);
    // tắt riêng một bạn; bật lại cả đề vẫn giữ ngoại lệ
    await admin.put(`${E}/students/${att.user_id}`, { required: false });
    expect((await send()).data.required).toBe(false);
    await admin.put(E, { required: true });
    expect((await send()).data.required).toBe(false);
    // tắt cả đề, bật riêng một bạn; "Tắt tất cả" thì tắt hết
    await admin.put(E, { required: false }); await admin.put(`${E}/students/${att.user_id}`, { required: true });
    expect((await send()).data.required).toBe(true);
    await admin.put(E, { required: false });
    expect((await send()).data.required).toBe(false);
    await admin.put(E, { required: true });
    // phát hiện điện thoại: chống trùng, hiện trong cảnh báo, không tính vi phạm
    await send({ state: 'on', events: [{ id: 'p1', kind: 'phone', at: Date.now(), confidence: 0.8 }] });
    await send({ state: 'on', events: [{ id: 'p1', kind: 'phone', at: Date.now(), confidence: 0.8 }, { id: 'x', kind: 'la' }] });
    let al = (await admin.get('/admin/camera/alerts')).data;
    expect(al.active).toBe(true); expect(al.alerts.length).toBe(1); expect(al.alerts[0].kind).toBe('phone'); expect(al.alerts[0].class_name).toBe('11C1');
    await send({ events: [{ id: 'p1', kind: 'phone', at: Date.now() + 5000, ended: true }] });
    const panel = (await admin.get(E)).data;
    expect(panel.events[0].ended_at).not.toBeNull();
    expect(panel.students.find((x: any) => x.user_id === att.user_id)).toMatchObject({ state: 'on', phone_count: 1 });
    const [a] = await sql()`select violation_count, penalty_rate, status from exam_attempts where id = ${att.id}`;
    expect(a).toMatchObject({ violation_count: 0, penalty_rate: 0, status: 'in_progress' });
    await admin.post('/admin/camera/alerts/seen', { ids: [al.alerts[0].id] });
    expect((await admin.get('/admin/camera/alerts')).data.alerts.length).toBe(0);
    // mức "nghi": không tính vào số lần, đã xem rồi mà chuyển thành chắc chắn thì hiện lại, không bị hạ mức ngược
    const phone = (detail?: string) => send({ state: 'on', events: [{ id: 'p2', kind: 'phone', at: Date.now(), confidence: detail ? 0.22 : 0.7, detail }] });
    const alerts = async () => (await admin.get('/admin/camera/alerts')).data.alerts;
    await phone('suspect');
    const [sus] = await alerts(); expect(sus.detail).toBe('suspect');
    expect((await admin.get(E)).data.students.find((x: any) => x.user_id === att.user_id).phone_count).toBe(1);
    await admin.post('/admin/camera/alerts/seen', { ids: [sus.id] });
    await send({ state: 'on', events: [{ id: 'h1', kind: 'phone', at: Date.now(), detail: 'headdown' }] });
    const [hd] = await alerts(); expect(hd.detail).toBe('headdown'); await admin.post('/admin/camera/alerts/seen', { ids: [hd.id] });
    await phone(); await phone('suspect');
    expect((await alerts())[0]).toMatchObject({ id: sus.id, detail: null });
    expect((await admin.get(E)).data.students.find((x: any) => x.user_id === att.user_id).phone_count).toBe(2);
    await admin.post('/admin/camera/alerts/seen', { ids: [sus.id] });
    // phân quyền
    const b = new Client(); await b.post('/auth/login', { username: 'gio_b', password: 'matkhau123' });
    expect((await b.post(`/attempts/${att.id}/camera`, { state: 'on' })).status).toBe(404);
    expect((await b.put(`${E}/students/${other.id}`, { required: false })).status).toBe(403);
    expect((await b.get('/admin/camera/alerts')).status).toBe(403);
  });
});
