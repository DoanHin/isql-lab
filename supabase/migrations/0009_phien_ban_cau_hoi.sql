-- Một câu hỏi có thể có nhiều phiên bản: cùng kiến thức nhưng khác ý hỏi, khác đáp án.
-- variant_of = câu gốc; để trống = chính là câu gốc. Mỗi đề chỉ lấy một phiên bản của mỗi câu.
-- Chỉ THÊM cột, không sửa câu cũ. Mã nguồn vẫn chạy bình thường khi chưa có cột này.
alter table questions add column if not exists variant_of uuid references questions(id) on delete cascade;
create index if not exists questions_variant_idx on questions(variant_of) where variant_of is not null;
