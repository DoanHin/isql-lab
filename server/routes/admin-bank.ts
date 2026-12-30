import { db, type Tx } from '../db.js';
import { route, HttpError, int, str, uuid, FileResponse } from '../http.js';
import { readXlsx, xlsxResponse } from '../excel.js';
import { logActivity, LEVEL_LABEL, SKILL_LABEL } from '../util.js';
import { verifyReference, runPublic, type Skill } from '../sql/grader.js';
import { introspectSchema, loadSetSnapshot, taskDatasets } from '../sql/sets.js';
import { hiddenVariant, seedSql, type DbDef } from '../../content/lib/dbdef.js';

const LEVELS = ['NB', 'TH', 'VD'];
const SKILLS: Skill[] = ['select', 'where', 'where_combo', 'order_by', 'join', 'insert', 'update', 'delete'];

// =================== NGÂN HÀNG CÂU HỎI ===================
route('GET', '/admin/questions', 'admin', async (ctx) => {
  const qp = ctx.query;
  const type = qp.get('type'); const topic = Number(qp.get('topicId') || 0); const level = qp.get('level'); const status = qp.get('status'); const versions = qp.get('versions') === '1';
  const q = (qp.get('q') || '').trim().toLowerCase();
  const page = Math.max(1, Number(qp.get('page') || 1)); const size = Math.min(100, Math.max(10, Number(qp.get('size') || 30)));
  const where = db()`where true
    ${type ? db()`and q.type = ${type}` : db()``} ${topic ? db()`and q.topic_id = ${topic}` : db()``}
    ${level ? db()`and q.level = ${level}` : db()``} ${status ? db()`and q.status = ${status}` : db()``}
    ${versions ? db()`and to_jsonb(q)->>'variant_of' is not null` : db()``}
    ${q ? db()`and (lower(q.content) like ${'%' + q + '%'} or lower(q.code) like ${'%' + q + '%'})` : db()``}`;
  const [{ total }] = await db()`select count(*)::int as total from questions q ${where}`;
  const rows = await db()`select q.id, q.code, q.type, q.level, q.status, q.content, q.updated_at, t.name as topic_name, q.topic_id, to_jsonb(q)->>'variant_of' as variant_of,
      (select count(*)::int from questions v where to_jsonb(v)->>'variant_of' = q.id::text) as variants,
      (select count(*)::int from practice_answers pa where pa.question_id = q.id) as p_total,
      (select count(*)::int from practice_answers pa where pa.question_id = q.id and pa.is_correct) as p_correct,
      (select count(*)::int from attempt_questions aq join grading_results g on g.attempt_question_id = aq.id where aq.source_id = q.id) as e_total,
      (select count(*)::int from attempt_questions aq join grading_results g on g.attempt_question_id = aq.id where aq.source_id = q.id and g.is_correct) as e_correct
    from questions q join topics t on t.id = q.topic_id ${where} order by q.code limit ${size} offset ${(page - 1) * size}`;
  return { total, page, size, rows };
});

route('GET', '/admin/questions/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [q] = await db()`select * from questions where id = ${id}`;
  if (!q) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  const options = await db()`select label, content, is_correct from question_options where question_id = ${id} order by label`;
  const statements = await db()`select label, content, is_true, explanation from true_false_statements where question_id = ${id} order by label`;
  return { ...q, options, statements };
});

interface QInput { type: 'mcq' | 'tf'; topic_id: number; level: string; content: string; explanation: string; status: string; options?: any[]; statements?: any[] }

function parseQuestion(b: any): QInput {
  const type = b?.type === 'tf' ? 'tf' : b?.type === 'mcq' ? 'mcq' : null;
  if (!type) throw new HttpError(400, 'Loại câu hỏi không hợp lệ.');
  const level = LEVELS.includes(b.level) ? b.level : null;
  if (!level) throw new HttpError(400, 'Mức độ phải là NB, TH hoặc VD.');
  const status = ['active', 'inactive', 'draft'].includes(b.status) ? b.status : 'active';
  const out: QInput = { type, topic_id: int(b.topic_id, 'Chủ đề', { min: 1 }), level, content: str(b.content, 'Nội dung câu hỏi', { min: 5, max: 5000 }), explanation: str(b.explanation, 'Giải thích', { optional: true, max: 5000 }), status };
  if (type === 'mcq') {
    const opts = Array.isArray(b.options) ? b.options : [];
    if (opts.length !== 4) throw new HttpError(400, 'Câu trắc nghiệm cần đúng 4 phương án A, B, C, D.');
    out.options = opts.map((o: any, i: number) => ({ label: 'ABCD'[i], content: str(o.content, `Phương án ${'ABCD'[i]}`, { max: 2000 }), is_correct: !!o.is_correct }));
    if (out.options!.filter((o) => o.is_correct).length !== 1) throw new HttpError(400, 'Câu trắc nghiệm phải có đúng một đáp án chính xác.');
  } else {
    const sts = Array.isArray(b.statements) ? b.statements : [];
    if (sts.length !== 4) throw new HttpError(400, 'Câu đúng/sai cần đúng 4 nhận định a, b, c, d.');
    out.statements = sts.map((s: any, i: number) => ({ label: 'abcd'[i], content: str(s.content, `Nhận định ${'abcd'[i]}`, { max: 2000 }), is_true: s.is_true === true, explanation: str(s.explanation, 'Giải thích', { optional: true, max: 2000 }) }));
  }
  return out;
}

async function nextCode(tx: Tx, type: string, topicId: number) {
  const [t] = await tx`select code from topics where id = ${topicId}`;
  if (!t) throw new HttpError(400, 'Chủ đề không tồn tại.');
  const prefix = `${type === 'mcq' ? 'TN' : 'DS'}-${t.code}-`;
  const [r] = await tx`select max(substring(code from ${prefix.length + 1})::int) as m from questions where code like ${prefix + '%'} and substring(code from ${prefix.length + 1}) ~ '^[0-9]+$'`;
  return prefix + String((r.m || 0) + 1).padStart(3, '0');
}

async function insertQuestion(tx: Tx, q: QInput, source = 'admin', fixedCode?: string) {
  const code = fixedCode ?? await nextCode(tx, q.type, q.topic_id);
  const diff = q.level === 'NB' ? 1 : q.level === 'TH' ? 2 : 3;
  const [row] = await tx`insert into questions(code, type, topic_id, level, difficulty, content, explanation, status, source)
    values (${code}, ${q.type}, ${q.topic_id}, ${q.level}, ${diff}, ${q.content}, ${q.explanation || null}, ${q.status}, ${source}) returning id, code`;
  for (const o of q.options || []) await tx`insert into question_options(question_id, label, content, is_correct) values (${row.id}, ${o.label}, ${o.content}, ${o.is_correct})`;
  for (const s of q.statements || []) await tx`insert into true_false_statements(question_id, label, content, is_true, explanation) values (${row.id}, ${s.label}, ${s.content}, ${s.is_true}, ${s.explanation || null})`;
  return row;
}

route('POST', '/admin/questions', 'admin', async (ctx) => {
  const q = parseQuestion(ctx.body);
  const row = await db().begin((tx) => insertQuestion(tx, q));
  await logActivity(ctx, 'question.create', row.code);
  return row;
});

route('PUT', '/admin/questions/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const q = parseQuestion(ctx.body);
  const [cur] = await db()`select type, code from questions where id = ${id}`;
  if (!cur) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  if (cur.type !== q.type) throw new HttpError(400, 'Không thể đổi loại câu hỏi. Hãy tạo câu hỏi mới.');
  await db().begin(async (tx) => {
    await tx`update questions set topic_id = ${q.topic_id}, level = ${q.level}, difficulty = ${q.level === 'NB' ? 1 : q.level === 'TH' ? 2 : 3}, content = ${q.content}, explanation = ${q.explanation || null}, status = ${q.status}, version = version + 1, updated_at = now() where id = ${id}`;
    await tx`delete from question_options where question_id = ${id}`;
    await tx`delete from true_false_statements where question_id = ${id}`;
    for (const o of q.options || []) await tx`insert into question_options(question_id, label, content, is_correct) values (${id}, ${o.label}, ${o.content}, ${o.is_correct})`;
    for (const s of q.statements || []) await tx`insert into true_false_statements(question_id, label, content, is_true, explanation) values (${id}, ${s.label}, ${s.content}, ${s.is_true}, ${s.explanation || null})`;
  });
  await logActivity(ctx, 'question.update', cur.code);
  return { ok: true };
});

route('POST', '/admin/questions/:id/duplicate', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [q] = await db()`select * from questions where id = ${id}`;
  if (!q) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  const options = await db()`select label, content, is_correct from question_options where question_id = ${id} order by label`;
  const statements = await db()`select label, content, is_true, explanation from true_false_statements where question_id = ${id} order by label`;
  const row = await db().begin((tx) => insertQuestion(tx, { type: q.type, topic_id: q.topic_id, level: q.level, content: q.content + ' (bản sao)', explanation: q.explanation, status: 'draft', options, statements } as any));
  await logActivity(ctx, 'question.duplicate', `${q.code} → ${row.code}`);
  return row;
});

/** Tạo phiên bản khác của một câu: chép nội dung câu đang chọn thành bản nháp để giáo viên sửa ý hỏi và đáp án. */
route('POST', '/admin/questions/:id/variant', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [q] = await db()`select q.*, to_jsonb(q)->>'variant_of' as parent_id from questions q where id = ${id}`;
  if (!q) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  if (!('variant_of' in q)) throw new HttpError(503, 'CSDL chưa được cập nhật để dùng phiên bản câu hỏi. Hãy chạy "Khởi tạo CSDL" trên GitHub.');
  const options = await db()`select label, content, is_correct from question_options where question_id = ${id} order by label`;
  const statements = await db()`select label, content, is_true, explanation from true_false_statements where question_id = ${id} order by label`;
  const row = await db().begin(async (tx) => {
    // khóa câu gốc để hai lần bấm liên tiếp không cấp trùng mã
    const [root] = await tx`select id, code from questions where id = ${q.parent_id || id} for update`;
    const taken = await tx`select code from questions where code like ${root.code + '-V%'}`;
    const n = Math.max(1, ...taken.map((r) => Number(/-V(\d+)$/.exec(r.code)?.[1] || 1))) + 1;
    const r = await insertQuestion(tx, { type: q.type, topic_id: q.topic_id, level: q.level, content: q.content, explanation: q.explanation, status: 'draft', options, statements } as any, 'admin', `${root.code}-V${n}`);
    await tx`update questions set variant_of = ${root.id} where id = ${r.id}`;
    return r;
  });
  await logActivity(ctx, 'question.variant', `${q.code} → ${row.code}`);
  return row;
});

route('POST', '/admin/questions/status', 'admin', async (ctx) => {
  const ids = (Array.isArray(ctx.body?.ids) ? ctx.body.ids : []).filter((x: unknown) => typeof x === 'string');
  const status = ctx.body?.status;
  if (!['active', 'inactive', 'draft'].includes(status)) throw new HttpError(400, 'Trạng thái không hợp lệ.');
  const r = await db()`update questions set status = ${status}, updated_at = now() where id = any(${ids}::uuid[]) returning id`;
  await logActivity(ctx, 'question.status', `${r.length} câu → ${status}`);
  return { updated: r.length };
});

route('DELETE', '/admin/questions/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [q] = await db()`delete from questions where id = ${id} returning code`;
  if (!q) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  await logActivity(ctx, 'question.delete', q.code);
  return { ok: true };
});

// ---------- nhập / xuất ----------
const XLSX_COLS = [
  { header: 'loai', key: 'loai', width: 6 }, { header: 'ma', key: 'ma', width: 14 }, { header: 'chu_de', key: 'chu_de', width: 8 }, { header: 'muc_do', key: 'muc_do', width: 8 },
  { header: 'noi_dung', key: 'noi_dung', width: 60 }, { header: 'a', key: 'a', width: 30 }, { header: 'b', key: 'b', width: 30 }, { header: 'c', key: 'c', width: 30 }, { header: 'd', key: 'd', width: 30 },
  { header: 'dap_an', key: 'dap_an', width: 8 }, { header: 'giai_thich', key: 'giai_thich', width: 40 },
  { header: 'giai_thich_a', key: 'giai_thich_a', width: 30 }, { header: 'giai_thich_b', key: 'giai_thich_b', width: 30 }, { header: 'giai_thich_c', key: 'giai_thich_c', width: 30 }, { header: 'giai_thich_d', key: 'giai_thich_d', width: 30 },
  { header: 'trang_thai', key: 'trang_thai', width: 10 },
];

async function exportRows(ids?: string[]) {
  const qs = await db()`select q.*, t.code as topic_code from questions q join topics t on t.id = q.topic_id ${ids ? db()`where q.id = any(${ids})` : db()``} order by q.code`;
  const allIds = qs.map((q) => q.id);
  const opts = allIds.length ? await db()`select * from question_options where question_id = any(${allIds}) order by label` : [];
  const sts = allIds.length ? await db()`select * from true_false_statements where question_id = any(${allIds}) order by label` : [];
  return qs.map((q) => {
    if (q.type === 'mcq') {
      const o = opts.filter((x) => x.question_id === q.id);
      return { loai: 'TN', ma: q.code, chu_de: q.topic_code, muc_do: q.level, noi_dung: q.content, a: o[0]?.content, b: o[1]?.content, c: o[2]?.content, d: o[3]?.content, dap_an: o.find((x) => x.is_correct)?.label, giai_thich: q.explanation || '', trang_thai: q.status };
    }
    const s = sts.filter((x) => x.question_id === q.id);
    return { loai: 'DS', ma: q.code, chu_de: q.topic_code, muc_do: q.level, noi_dung: q.content, a: s[0]?.content, b: s[1]?.content, c: s[2]?.content, d: s[3]?.content, dap_an: s.map((x) => (x.is_true ? 'Đ' : 'S')).join(''), giai_thich: '', giai_thich_a: s[0]?.explanation || '', giai_thich_b: s[1]?.explanation || '', giai_thich_c: s[2]?.explanation || '', giai_thich_d: s[3]?.explanation || '', trang_thai: q.status };
  });
}

route('GET', '/admin/questions-export', 'admin', async (ctx) => {
  const rows = await exportRows();
  await logActivity(ctx, 'question.export', `${rows.length} câu`);
  if (ctx.query.get('format') === 'json') return new FileResponse('ngan-hang-cau-hoi.json', 'application/json; charset=utf-8', Buffer.from(JSON.stringify(rows, null, 2)));
  const topics = await db()`select code, name from topics order by sort_order`;
  return xlsxResponse('ngan-hang-cau-hoi.xlsx', [
    { name: 'Câu hỏi', columns: XLSX_COLS, rows },
    { name: 'Chủ đề', columns: [{ header: 'Mã', key: 'code', width: 8 }, { header: 'Tên chủ đề', key: 'name', width: 50 }], rows: topics },
  ]);
});

route('GET', '/admin/questions-template', 'admin', async () => {
  const topics = await db()`select code, name from topics order by sort_order`;
  return xlsxResponse('mau-nhap-cau-hoi.xlsx', [
    { name: 'Câu hỏi', columns: XLSX_COLS, rows: [
      { loai: 'TN', chu_de: 'T10', muc_do: 'NB', noi_dung: 'Câu lệnh SQL nào dùng để lấy dữ liệu?', a: 'SELECT', b: 'INSERT', c: 'UPDATE', d: 'DELETE', dap_an: 'A', giai_thich: 'SELECT dùng để truy vấn dữ liệu.', trang_thai: 'active' },
      { loai: 'DS', chu_de: 'T06', muc_do: 'TH', noi_dung: 'Cho bảng HOC_SINH(MaHS, HoTen, MaLop)...', a: 'MaHS là khóa chính.', b: 'MaLop là khóa ngoại.', c: 'HoTen không được trùng.', d: 'MaHS được phép NULL.', dap_an: 'ĐĐSS', giai_thich_a: '...', giai_thich_b: '...', giai_thich_c: '...', giai_thich_d: '...', trang_thai: 'active' },
    ] },
    { name: 'Hướng dẫn', columns: [{ header: 'Cột', key: 'k', width: 16 }, { header: 'Ý nghĩa', key: 'v', width: 90 }], rows: [
      { k: 'loai', v: 'TN = trắc nghiệm 4 lựa chọn; DS = đúng/sai 4 nhận định' }, { k: 'ma', v: 'Để trống khi thêm mới (hệ thống tự cấp mã).' },
      { k: 'chu_de', v: 'Mã chủ đề, xem trang "Chủ đề"' }, { k: 'muc_do', v: 'NB (nhận biết), TH (thông hiểu), VD (vận dụng)' },
      { k: 'a, b, c, d', v: 'TN: 4 phương án; DS: 4 nhận định' }, { k: 'dap_an', v: 'TN: một chữ A/B/C/D; DS: 4 ký tự Đ hoặc S theo thứ tự a, b, c, d (ví dụ ĐSĐĐ)' },
      { k: 'trang_thai', v: 'active (sử dụng) hoặc draft (bản nháp) hoặc inactive (tạm ẩn)' },
    ] },
    { name: 'Chủ đề', columns: [{ header: 'Mã', key: 'code', width: 8 }, { header: 'Tên chủ đề', key: 'name', width: 50 }], rows: topics },
  ]);
});

route('POST', '/admin/questions/import', 'admin', async (ctx) => {
  const b = ctx.body || {};
  const defaultStatus = ['active', 'draft'].includes(b.status) ? b.status : 'draft';
  let rows: any[];
  if (b.format === 'json') {
    try { rows = typeof b.data === 'string' ? JSON.parse(b.data) : b.data; } catch { throw new HttpError(400, 'Tệp JSON không hợp lệ.'); }
    if (!Array.isArray(rows)) throw new HttpError(400, 'Tệp JSON phải là một mảng câu hỏi.');
  } else rows = await readXlsx(b.data);
  if (rows.length > 3000) throw new HttpError(400, 'Mỗi lần chỉ nhập tối đa 3000 câu.');
  const topics = new Map((await db()`select id, code from topics`).map((t) => [String(t.code).toUpperCase(), t.id]));
  const parsed: QInput[] = []; const errors: string[] = [];
  rows.forEach((r, i) => {
    try {
      const loai = String(r.loai ?? r.type ?? '').toUpperCase();
      const type = loai === 'TN' || loai === 'MCQ' ? 'mcq' : loai === 'DS' || loai === 'TF' ? 'tf' : null;
      if (!type) throw new Error('cột "loai" phải là TN hoặc DS');
      const topicId = topics.get(String(r.chu_de ?? r.topic ?? '').toUpperCase());
      if (!topicId) throw new Error(`không tìm thấy chủ đề "${r.chu_de ?? r.topic ?? ''}"`);
      const ans = String(r.dap_an ?? r.answer ?? '').trim().toUpperCase();
      const texts = ['a', 'b', 'c', 'd'].map((k) => r[k] ?? r.options?.[k.toUpperCase()] ?? r.statements?.['abcd'.indexOf(k)]?.text);
      const base = { type, topic_id: topicId, level: String(r.muc_do ?? r.level ?? '').toUpperCase(), content: r.noi_dung ?? r.content, explanation: r.giai_thich ?? r.explanation ?? '', status: ['active', 'draft', 'inactive'].includes(r.trang_thai) ? r.trang_thai : defaultStatus };
      if (type === 'mcq') {
        if (!['A', 'B', 'C', 'D'].includes(ans)) throw new Error('đáp án phải là A, B, C hoặc D');
        parsed.push(parseQuestion({ ...base, options: texts.map((t, k) => ({ content: t, is_correct: 'ABCD'[k] === ans })) }));
      } else {
        const flags = ans.replace(/[^ĐDS]/g, '').split('').map((c) => c === 'Đ' || c === 'D');
        if (flags.length !== 4) throw new Error('đáp án đúng/sai phải gồm 4 ký tự Đ/S (ví dụ ĐSĐĐ)');
        parsed.push(parseQuestion({ ...base, statements: texts.map((t, k) => ({ content: t, is_true: flags[k], explanation: r['giai_thich_' + 'abcd'[k]] ?? r.statements?.[k]?.explanation ?? '' })) }));
      }
    } catch (e: any) { errors.push(`Dòng ${i + 2}: ${e.message}`); }
  });
  if (b.dryRun) return { valid: parsed.length, errors };
  if (errors.length && !b.skipErrors) throw new HttpError(400, `Có ${errors.length} dòng lỗi. Hãy sửa hoặc chọn "Bỏ qua dòng lỗi".`, { errors: errors.slice(0, 100) });
  let n = 0;
  await db().begin(async (tx) => { for (const q of parsed) { await insertQuestion(tx, q, 'import'); n++; } });
  await logActivity(ctx, 'question.import', `${n} câu`, { errors: errors.length });
  return { imported: n, errors };
});

// =================== BỘ CSDL & CÂU HỎI SQL ===================
route('GET', '/admin/sets', 'admin', async () => {
  return db()`select ds.id, ds.code, ds.name, ds.description, ds.status, ds.updated_at, ds.practice_open,
    (select count(*)::int from sql_tasks t where t.database_set_id = ds.id) as tasks,
    (select count(*)::int from sql_tasks t where t.database_set_id = ds.id and t.verified and t.status = 'active') as active_tasks,
    (select count(*)::int from sql_test_cases c where c.database_set_id = ds.id and not c.is_public) as hidden_cases,
    jsonb_array_length(coalesce(ds.diagram->'tables', '[]'::jsonb)) as table_count
    from database_sets ds order by ds.id`;
});

// Giáo viên mở/khóa thực hành SQL cho học sinh theo từng bộ CSDL (mặc định khóa).
route('POST', '/admin/sets/practice', 'admin', async (ctx) => {
  const open = ctx.body?.open === true;
  const ids: number[] = Array.isArray(ctx.body?.ids) ? ctx.body.ids.map(Number).filter((x: number) => Number.isInteger(x) && x > 0) : [];
  const all = ctx.body?.all === true;
  if (!all && !ids.length) throw new HttpError(400, 'Chưa chọn bộ CSDL nào.');
  const r = await db()`update database_sets set practice_open = ${open} where ${all ? db()`true` : db()`id = any(${ids})`} returning id`;
  await logActivity(ctx, open ? 'dbset.practice_open' : 'dbset.practice_close', all ? 'tất cả' : ids.join(', '), { count: r.length });
  return { ok: true, updated: r.length };
});

route('GET', '/admin/sets/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const [s] = await db()`select * from database_sets where id = ${id}`;
  if (!s) throw new HttpError(404, 'Không tìm thấy bộ CSDL.');
  const cases = await db()`select id, name, seed_sql, is_public, sql_task_id, sort_order from sql_test_cases where database_set_id = ${id} order by is_public desc, sort_order, id`;
  const tasks = await db()`select t.*, (select count(*)::int from practice_answers pa where pa.sql_task_id = t.id) as p_total,
      (select count(*)::int from practice_answers pa where pa.sql_task_id = t.id and pa.is_correct) as p_correct
    from sql_tasks t where t.database_set_id = ${id} order by t.sort_order, t.code`;
  return { ...s, cases, tasks: tasks.map((t) => ({ ...t, skill_label: SKILL_LABEL[t.skill] })) };
});

function splitSql(src: string) {
  const out: string[] = []; let cur = ''; let q: string | null = null;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (!q && c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; cur += '\n'; continue; }
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; cur += c; continue; }
    if (c === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function splitSchemaAndSeed(sqlText: string) {
  const stmts = splitSql(sqlText);
  const schema: string[] = []; const seed: string[] = [];
  for (const s of stmts) {
    const w = s.split(/\s+/)[0].toUpperCase();
    if (w === 'CREATE') schema.push(s + ';'); else if (w === 'INSERT') seed.push(s + ';');
    else if (w === 'PRAGMA' || w === 'BEGIN' || w === 'COMMIT') continue;
    else throw new HttpError(400, `Tệp SQL chỉ được chứa CREATE TABLE và INSERT INTO (gặp: "${s.slice(0, 40)}...").`);
  }
  if (schema.some((s) => !/^CREATE\s+TABLE/i.test(s))) throw new HttpError(400, 'Chỉ hỗ trợ CREATE TABLE trong tệp khởi tạo.');
  return { schema: schema.join('\n'), seed: seed.join('\n') };
}

function topoTables(tables: any[]) {
  const names = new Set(tables.map((t) => t.name)); const done: any[] = []; const seen = new Set<string>();
  const visit = (t: any, depth = 0) => {
    if (seen.has(t.name) || depth > 50) return; seen.add(t.name);
    for (const c of t.columns) if (c.ref) { const rt = c.ref.split('.')[0]; if (names.has(rt) && rt !== t.name) visit(tables.find((x) => x.name === rt), depth + 1); }
    done.push(t);
  };
  tables.forEach((t) => visit(t));
  return done;
}

/** Sinh tự động các bộ dữ liệu ẩn từ dữ liệu công khai. */
async function generateHidden(schema: string, publicSeed: string, code: string, count: number) {
  const info = await introspectSchema(schema, publicSeed);
  const tables = topoTables(info.tables).map((t) => ({ name: t.name, label: t.name, columns: t.columns.map((c: any) => ({ name: c.name, type: c.type.includes('INT') ? 'INTEGER' : c.type.includes('REAL') || c.type.includes('NUM') || c.type.includes('FLOA') || c.type.includes('DOUB') ? 'REAL' : 'TEXT', label: c.name, pk: c.pk, ref: c.ref || undefined, notNull: c.notNull })), rows: info.state[t.name]?.rows || [] }));
  const def = { code, name: code, description: '', tables, tasks: [] } as unknown as DbDef;
  return Array.from({ length: count }, (_, k) => seedSql(hiddenVariant(def, k + 1 + Math.floor(Math.random() * 1000))));
}

route('POST', '/admin/sets', 'admin', async (ctx) => {
  const b = ctx.body || {};
  const name = str(b.name, 'Tên bộ CSDL', { min: 3, max: 200 });
  const code = str(b.code, 'Mã bộ CSDL', { min: 2, max: 40 }).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(code)) throw new HttpError(400, 'Mã bộ CSDL chỉ gồm chữ thường không dấu, số và dấu gạch dưới.');
  let schema = String(b.schema_sql || ''); let seed = String(b.seed_sql || '');
  if (b.sql_file) ({ schema, seed } = splitSchemaAndSeed(String(b.sql_file)));
  if (!schema.trim()) throw new HttpError(400, 'Thiếu câu lệnh CREATE TABLE.');
  const info = await introspectSchema(schema, seed);
  if (!info.tables.length) throw new HttpError(400, 'Không tìm thấy bảng nào trong câu lệnh khởi tạo.');
  const hidden = await generateHidden(schema, seed, code, 3);
  const id = await db().begin(async (tx) => {
    const [s] = await tx`insert into database_sets(code, name, description, schema_sql, diagram, status) values (${code}, ${name}, ${str(b.description, 'Mô tả', { optional: true, max: 5000 })}, ${schema}, ${tx.json({ tables: info.tables, relations: info.relations } as any)}, 'draft') returning id`;
    await tx`insert into sql_test_cases(database_set_id, name, seed_sql, is_public, sort_order) values (${s.id}, 'Dữ liệu công khai', ${seed}, true, 0)`;
    for (const [i, h] of hidden.entries()) await tx`insert into sql_test_cases(database_set_id, name, seed_sql, is_public, sort_order) values (${s.id}, ${'Bộ kiểm thử ẩn ' + (i + 1)}, ${h}, false, ${i + 1})`;
    return s.id;
  });
  await logActivity(ctx, 'dbset.create', code);
  return { id };
});

route('PUT', '/admin/sets/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const b = ctx.body || {};
  const [cur] = await db()`select * from database_sets where id = ${id}`;
  if (!cur) throw new HttpError(404, 'Không tìm thấy bộ CSDL.');
  const schema = b.schema_sql !== undefined ? String(b.schema_sql) : cur.schema_sql;
  let diagram = cur.diagram;
  const schemaChanged = schema !== cur.schema_sql;
  if (schemaChanged) {
    const [pub] = await db()`select seed_sql from sql_test_cases where database_set_id = ${id} and is_public and sql_task_id is null`;
    const info = await introspectSchema(schema, pub?.seed_sql || '');
    diagram = { tables: info.tables.map((t: any) => ({ ...t, label: cur.diagram?.tables?.find((x: any) => x.name === t.name)?.label || t.name, columns: t.columns.map((c: any) => ({ ...c, label: cur.diagram?.tables?.find((x: any) => x.name === t.name)?.columns?.find((y: any) => y.name === c.name)?.label || c.name })) })), relations: info.relations };
  }
  if (b.diagram_labels && typeof b.diagram_labels === 'object') {
    diagram = { ...diagram, tables: diagram.tables.map((t: any) => ({ ...t, label: b.diagram_labels[t.name]?.label || t.label, columns: t.columns.map((c: any) => ({ ...c, label: b.diagram_labels[t.name]?.columns?.[c.name] || c.label })) })) };
  }
  const status = ['active', 'inactive', 'draft'].includes(b.status) ? b.status : cur.status;
  await db()`update database_sets set name = ${str(b.name ?? cur.name, 'Tên', { max: 200 })}, description = ${String(b.description ?? cur.description).slice(0, 5000)}, schema_sql = ${schema}, diagram = ${db().json(diagram)}, status = ${status}, version = version + ${schemaChanged ? 1 : 0}, updated_at = now() where id = ${id}`;
  if (schemaChanged) await db()`update sql_tasks set verified = false, status = 'draft', updated_at = now() where database_set_id = ${id}`;
  await logActivity(ctx, 'dbset.update', cur.code, { schemaChanged, status });
  return { ok: true, schemaChanged };
});

route('DELETE', '/admin/sets/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const [s] = await db()`delete from database_sets where id = ${id} returning code`;
  if (!s) throw new HttpError(404, 'Không tìm thấy bộ CSDL.');
  await logActivity(ctx, 'dbset.delete', s.code);
  return { ok: true };
});

route('POST', '/admin/sets/:id/try', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const snap = await loadSetSnapshot(id);
  const idx = Math.max(0, Math.min(snap.datasets.length - 1, Number(ctx.body?.dataset || 0)));
  return runPublic(snap.schema, snap.datasets[idx].seed, str(ctx.body?.sql, 'Câu lệnh SQL', { max: 20000 }));
});

// ---------- bộ test ----------
route('POST', '/admin/sets/:id/cases', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const b = ctx.body || {};
  const seed = str(b.seed_sql, 'Dữ liệu (INSERT)', { max: 500000 });
  const [s] = await db()`select schema_sql from database_sets where id = ${id}`;
  await introspectSchema(s.schema_sql, seed); // kiểm tra chạy được
  const taskId = b.sql_task_id ? uuid(b.sql_task_id) : null;
  const [c] = await db()`insert into sql_test_cases(database_set_id, sql_task_id, name, seed_sql, is_public, sort_order) values (${id}, ${taskId}, ${str(b.name, 'Tên bộ test', { max: 100 })}, ${seed}, false, 50) returning id`;
  await db()`update sql_tasks set verified = false, status = 'draft' where ${taskId ? db()`id = ${taskId}` : db()`database_set_id = ${id}`}`;
  await logActivity(ctx, 'testcase.create', String(id));
  return c;
});

route('PUT', '/admin/cases/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ test');
  const [c] = await db()`select c.*, s.schema_sql from sql_test_cases c join database_sets s on s.id = c.database_set_id where c.id = ${id}`;
  if (!c) throw new HttpError(404, 'Không tìm thấy bộ test.');
  const seed = str(ctx.body?.seed_sql, 'Dữ liệu', { max: 500000 });
  await introspectSchema(c.schema_sql, seed);
  await db()`update sql_test_cases set seed_sql = ${seed}, name = ${str(ctx.body?.name ?? c.name, 'Tên', { max: 100 })} where id = ${id}`;
  await db()`update sql_tasks set verified = false, status = 'draft' where ${c.sql_task_id ? db()`id = ${c.sql_task_id}` : db()`database_set_id = ${c.database_set_id}`}`;
  await logActivity(ctx, 'testcase.update', String(id));
  return { ok: true, message: 'Đã lưu. Các câu hỏi liên quan cần được kiểm chứng lại.' };
});

route('DELETE', '/admin/cases/:id', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ test');
  const [c] = await db()`select * from sql_test_cases where id = ${id}`;
  if (!c) throw new HttpError(404, 'Không tìm thấy bộ test.');
  if (c.is_public && !c.sql_task_id) throw new HttpError(400, 'Không thể xóa bộ dữ liệu công khai.');
  await db()`delete from sql_test_cases where id = ${id}`;
  await logActivity(ctx, 'testcase.delete', String(id));
  return { ok: true };
});

route('POST', '/admin/sets/:id/generate-hidden', 'admin', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  const snap = await loadSetSnapshot(id);
  const pub = snap.datasets.find((d) => d.isPublic)!;
  const n = int(ctx.body?.count, 'Số bộ', { min: 1, max: 5, def: 3 });
  const hidden = await generateHidden(snap.schema, pub.seed, snap.code, n);
  await db().begin(async (tx) => {
    await tx`delete from sql_test_cases where database_set_id = ${id} and not is_public and sql_task_id is null`;
    for (const [i, h] of hidden.entries()) await tx`insert into sql_test_cases(database_set_id, name, seed_sql, is_public, sort_order) values (${id}, ${'Bộ kiểm thử ẩn ' + (i + 1)}, ${h}, false, ${i + 1})`;
    await tx`update sql_tasks set verified = false, status = 'draft' where database_set_id = ${id}`;
  });
  await logActivity(ctx, 'testcase.generate', snap.code, { n });
  return { ok: true, message: `Đã sinh ${n} bộ dữ liệu ẩn. Hãy bấm "Kiểm chứng tất cả" để đưa các câu hỏi trở lại sử dụng.` };
});

// ---------- câu hỏi SQL ----------
function parseTask(b: any) {
  const skill = SKILLS.includes(b?.skill) ? b.skill : null;
  if (!skill) throw new HttpError(400, 'Dạng câu SQL không hợp lệ.');
  let orderKeys: [number, 'asc' | 'desc'][] | null = null;
  if (b.order_keys_text) {
    orderKeys = String(b.order_keys_text).split(',').map((p: string) => p.trim()).filter(Boolean).map((p: string) => {
      const m = p.match(/^(\d+)\s*(asc|desc)?$/i);
      if (!m) throw new HttpError(400, 'Khóa sắp xếp phải có dạng "2 desc, 1 asc" (số thứ tự cột kết quả, bắt đầu từ 1).');
      return [Number(m[1]) - 1, (m[2] || 'asc').toLowerCase() as 'asc' | 'desc'];
    });
  }
  return {
    skill, level: LEVELS.includes(b.level) ? b.level : 'TH', title: str(b.title, 'Tiêu đề', { max: 200, optional: true }) || 'Câu hỏi SQL',
    prompt: str(b.prompt, 'Yêu cầu', { min: 5, max: 5000 }), reference_sql: str(b.reference_sql, 'Câu lệnh đáp án', { max: 20000 }),
    order_matters: !!b.order_matters || !!orderKeys?.length, order_keys: orderKeys, hint: str(b.hint, 'Gợi ý', { optional: true, max: 2000 }),
  };
}

async function verifyTask(taskId: string) {
  const [t] = await db()`select * from sql_tasks where id = ${taskId}`;
  const snap = await loadSetSnapshot(t.database_set_id);
  const ds = await taskDatasets(snap, t.id);
  const rep = await verifyReference({ skill: t.skill, schema: snap.schema, referenceSql: t.reference_sql, orderMatters: t.order_matters, orderKeys: t.order_keys }, ds);
  await db()`update sql_tasks set verified = ${rep.ok}, verified_at = ${rep.ok ? new Date() : null}, verify_report = ${db().json(rep as any)}, status = case when ${rep.ok} then status else 'draft' end where id = ${taskId}`;
  return rep;
}

route('POST', '/admin/sets/:id/tasks', 'admin', async (ctx) => {
  const setId = int(ctx.params.id, 'Mã bộ CSDL');
  const t = parseTask(ctx.body);
  const [s] = await db()`select code from database_sets where id = ${setId}`;
  if (!s) throw new HttpError(404, 'Không tìm thấy bộ CSDL.');
  const [{ m }] = await db()`select coalesce(max(sort_order), 0)::int as m from sql_tasks where database_set_id = ${setId}`;
  const [topic] = await db()`select id from topics where code = 'B14'`;
  let code = `SQL-${s.code}-${String(m + 1).padStart(2, '0')}`;
  const [dup] = await db()`select 1 from sql_tasks where code = ${code}`;
  if (dup) code += '-' + Date.now().toString(36).slice(-4);
  const [row] = await db()`insert into sql_tasks(code, database_set_id, topic_id, skill, level, title, prompt, reference_sql, order_matters, order_keys, hint, sort_order, status)
    values (${code}, ${setId}, ${topic?.id ?? null}, ${t.skill}, ${t.level}, ${t.title}, ${t.prompt}, ${t.reference_sql}, ${t.order_matters}, ${t.order_keys ? db().json(t.order_keys) : null}, ${t.hint || null}, ${m + 1}, 'draft') returning id`;
  const rep = await verifyTask(row.id);
  if (rep.ok && ctx.body?.activate) await db()`update sql_tasks set status = 'active' where id = ${row.id}`;
  await logActivity(ctx, 'sqltask.create', code, { verified: rep.ok });
  return { id: row.id, code, report: rep };
});

route('PUT', '/admin/tasks/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const t = parseTask(ctx.body);
  const [cur] = await db()`select code from sql_tasks where id = ${id}`;
  if (!cur) throw new HttpError(404, 'Không tìm thấy câu hỏi SQL.');
  await db()`update sql_tasks set skill = ${t.skill}, level = ${t.level}, title = ${t.title}, prompt = ${t.prompt}, reference_sql = ${t.reference_sql}, order_matters = ${t.order_matters},
    order_keys = ${t.order_keys ? db().json(t.order_keys) : null}, hint = ${t.hint || null}, verified = false, status = 'draft', version = version + 1, updated_at = now() where id = ${id}`;
  const rep = await verifyTask(id);
  const want = ctx.body?.status;
  if (rep.ok && (want === 'active' || want === 'inactive')) await db()`update sql_tasks set status = ${want} where id = ${id}`;
  await logActivity(ctx, 'sqltask.update', cur.code, { verified: rep.ok });
  return { ok: true, report: rep };
});

route('POST', '/admin/tasks/:id/status', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const status = ctx.body?.status;
  if (!['active', 'inactive', 'draft'].includes(status)) throw new HttpError(400, 'Trạng thái không hợp lệ.');
  const [t] = await db()`select verified, code from sql_tasks where id = ${id}`;
  if (!t) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  if (status === 'active' && !t.verified) throw new HttpError(400, 'Câu hỏi chưa được kiểm chứng đáp án nên chưa thể đưa vào sử dụng.');
  await db()`update sql_tasks set status = ${status}, updated_at = now() where id = ${id}`;
  await logActivity(ctx, 'sqltask.status', t.code, { status });
  return { ok: true };
});

route('POST', '/admin/tasks/:id/verify', 'admin', async (ctx) => {
  const rep = await verifyTask(uuid(ctx.params.id));
  return rep;
});

route('POST', '/admin/sets/:id/verify-all', 'admin', async (ctx) => {
  const setId = int(ctx.params.id, 'Mã bộ CSDL');
  const tasks = await db()`select id, code from sql_tasks where database_set_id = ${setId}`;
  const out = [];
  for (const t of tasks) {
    const rep = await verifyTask(t.id);
    if (rep.ok && ctx.body?.activate !== false) await db()`update sql_tasks set status = 'active' where id = ${t.id} and status = 'draft'`;
    out.push({ code: t.code, ok: rep.ok, issues: rep.issues, warnings: rep.warnings });
  }
  await logActivity(ctx, 'sqltask.verify_all', String(setId), { ok: out.filter((o) => o.ok).length, total: out.length });
  return { results: out };
});

route('DELETE', '/admin/tasks/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [t] = await db()`delete from sql_tasks where id = ${id} returning code`;
  if (!t) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  await logActivity(ctx, 'sqltask.delete', t.code);
  return { ok: true };
});

route('GET', '/admin/meta', 'admin', async () => ({
  levels: Object.entries(LEVEL_LABEL).map(([k, v]) => ({ id: k, name: v })),
  skills: Object.entries(SKILL_LABEL).map(([k, v]) => ({ id: k, name: v })),
}));
