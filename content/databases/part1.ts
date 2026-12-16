import { defineDb, K, F, T, I, R } from '../lib/dbdef.js';

export const amNhac = defineDb({
  code: 'am_nhac',
  name: 'Quản lý âm nhạc',
  description: 'Một hãng thu âm cần quản lý thông tin nhạc sĩ, ca sĩ, các bài hát và những bản thu âm. Mỗi bài hát do một nhạc sĩ sáng tác; một bài hát có thể được nhiều ca sĩ thu âm, mỗi bản thu âm ghi nhận năm thu và lượt nghe trên nền tảng trực tuyến.',
  tables: [
    { name: 'nhac_si', label: 'Nhạc sĩ', columns: [K('ma_ns', 'Mã nhạc sĩ'), T('ten_ns', 'Tên nhạc sĩ', { notNull: true }), I('nam_sinh', 'Năm sinh'), T('que_quan', 'Quê quán')], rows: [
      ['NS01', 'Lê Minh Khang', 1955, 'Hà Nội'], ['NS02', 'Trần Quốc Bảo', 1962, 'Huế'], ['NS03', 'Nguyễn Thu Hà', 1978, 'Hà Nội'],
      ['NS04', 'Phạm Đức Long', 1969, 'Đà Nẵng'], ['NS05', 'Võ Hoài Nam', 1985, 'TP Hồ Chí Minh'], ['NS06', 'Đặng Ngọc Lan', 1990, 'Cần Thơ'],
      ['NS07', 'Hoàng Văn Sơn', 1948, 'Nghệ An'],
    ] },
    { name: 'ca_si', label: 'Ca sĩ', columns: [K('ma_cs', 'Mã ca sĩ'), T('ten_cs', 'Tên ca sĩ', { notNull: true }), I('nam_sinh', 'Năm sinh'), T('gioi_tinh', 'Giới tính')], rows: [
      ['CS01', 'Mai Thanh Trúc', 1992, 'Nữ'], ['CS02', 'Lý Hải Đăng', 1988, 'Nam'], ['CS03', 'Ngô Bảo Anh', 1999, 'Nữ'], ['CS04', 'Trịnh Gia Huy', 1995, 'Nam'],
      ['CS05', 'Phan Diệu Linh', 1986, 'Nữ'], ['CS06', 'Đỗ Minh Quân', 2001, 'Nam'], ['CS07', 'Lâm Tường Vy', 1997, 'Nữ'], ['CS08', 'Vũ Thành Đạt', 1990, 'Nam'],
    ] },
    { name: 'bai_hat', label: 'Bài hát', columns: [K('ma_bh', 'Mã bài hát'), T('ten_bh', 'Tên bài hát', { notNull: true }), F('ma_ns', 'Mã nhạc sĩ', 'nhac_si.ma_ns'), T('the_loai', 'Thể loại'), I('nam_st', 'Năm sáng tác')], rows: [
      ['BH01', 'Mùa thu Hà Nội', 'NS01', 'Trữ tình', 1985], ['BH02', 'Dòng sông quê mẹ', 'NS02', 'Dân ca', 1990], ['BH03', 'Phố cổ về đêm', 'NS03', 'Trữ tình', 2005],
      ['BH04', 'Chạy theo giấc mơ', 'NS05', 'Nhạc trẻ', 2015], ['BH05', 'Biển xanh gọi mời', 'NS04', 'Trữ tình', 1998], ['BH06', 'Tuổi mười bảy', 'NS05', 'Nhạc trẻ', 2018],
      ['BH07', 'Câu hò miền Trung', 'NS02', 'Dân ca', 1995], ['BH08', 'Hành khúc tuổi trẻ', 'NS07', 'Cách mạng', 1975], ['BH09', 'Ánh đèn thành phố', 'NS06', 'Nhạc trẻ', 2020],
      ['BH10', 'Mưa trên phố Huế', 'NS02', 'Trữ tình', 2001], ['BH11', 'Đất nước mến yêu', 'NS07', 'Cách mạng', 1980], ['BH12', 'Ngày mai nắng lên', 'NS06', 'Nhạc trẻ', 2022],
    ] },
    { name: 'ban_thu_am', label: 'Bản thu âm', columns: [K('ma_bta', 'Mã bản thu âm'), F('ma_bh', 'Mã bài hát', 'bai_hat.ma_bh'), F('ma_cs', 'Mã ca sĩ', 'ca_si.ma_cs'), I('nam_thu', 'Năm thu âm'), I('luot_nghe', 'Lượt nghe')], rows: [
      ['BT01', 'BH01', 'CS05', 2010, 120000], ['BT02', 'BH01', 'CS01', 2018, 350000], ['BT03', 'BH02', 'CS02', 2012, 80000], ['BT04', 'BH03', 'CS07', 2019, 410000],
      ['BT05', 'BH04', 'CS04', 2016, 950000], ['BT06', 'BH04', 'CS06', 2021, 620000], ['BT07', 'BH05', 'CS08', 2015, 150000], ['BT08', 'BH06', 'CS03', 2019, 1200000],
      ['BT09', 'BH07', 'CS02', 2014, 60000], ['BT10', 'BH08', 'CS08', 2020, 90000], ['BT11', 'BH09', 'CS06', 2021, 780000], ['BT12', 'BH10', 'CS05', 2017, 230000],
      ['BT13', 'BH12', 'CS03', 2023, 540000],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin của tất cả ca sĩ.', sql: 'SELECT * FROM ca_si;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên bài hát và thể loại của tất cả bài hát.', sql: 'SELECT ten_bh, the_loai FROM bai_hat;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các thể loại nhạc khác nhau có trong bảng bai_hat (mỗi thể loại chỉ xuất hiện một lần).', sql: 'SELECT DISTINCT the_loai FROM bai_hat;' },
    { skill: 'where', level: 'NB', prompt: 'Cho biết tên và năm sinh của các ca sĩ có giới tính là "Nữ".', sql: "SELECT ten_cs, nam_sinh FROM ca_si WHERE gioi_tinh = 'Nữ';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã bản thu âm và lượt nghe của các bản thu âm có trên 500000 lượt nghe.', sql: 'SELECT ma_bta, luot_nghe FROM ban_thu_am WHERE luot_nghe > 500000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên các bài hát thuộc thể loại "Trữ tình" được sáng tác từ năm 2000 trở về sau.', sql: "SELECT ten_bh FROM bai_hat WHERE the_loai = 'Trữ tình' AND nam_st >= 2000;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê tên và quê quán của các nhạc sĩ quê ở "Hà Nội" hoặc "Huế".', sql: "SELECT ten_ns, que_quan FROM nhac_si WHERE que_quan = 'Hà Nội' OR que_quan = 'Huế';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên ca sĩ và năm sinh, sắp xếp theo năm sinh tăng dần.', sql: 'SELECT ten_cs, nam_sinh FROM ca_si ORDER BY nam_sinh ASC;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã bản thu âm, năm thu âm và lượt nghe của các bản thu âm từ năm 2019 trở về sau, sắp xếp theo lượt nghe giảm dần.', sql: 'SELECT ma_bta, nam_thu, luot_nghe FROM ban_thu_am WHERE nam_thu >= 2019 ORDER BY luot_nghe DESC;', orderKeys: [[2, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên bài hát và tên nhạc sĩ đã sáng tác bài hát đó.', sql: 'SELECT bai_hat.ten_bh, nhac_si.ten_ns FROM bai_hat INNER JOIN nhac_si ON bai_hat.ma_ns = nhac_si.ma_ns;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã bản thu âm, tên ca sĩ thể hiện và năm thu âm của tất cả bản thu âm.', sql: 'SELECT b.ma_bta, c.ten_cs, b.nam_thu FROM ban_thu_am b INNER JOIN ca_si c ON b.ma_cs = c.ma_cs;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê tên bài hát, tên ca sĩ và lượt nghe của các bản thu âm có trên 300000 lượt nghe.', sql: 'SELECT bh.ten_bh, cs.ten_cs, bt.luot_nghe FROM ban_thu_am bt INNER JOIN bai_hat bh ON bt.ma_bh = bh.ma_bh INNER JOIN ca_si cs ON bt.ma_cs = cs.ma_cs WHERE bt.luot_nghe > 300000;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm ca sĩ mới vào bảng ca_si: mã "CS99", tên "Hồ Ngọc Diệp", năm sinh 2003, giới tính "Nữ".', sql: "INSERT INTO ca_si (ma_cs, ten_cs, nam_sinh, gioi_tinh) VALUES ('CS99', 'Hồ Ngọc Diệp', 2003, 'Nữ');" },
    { skill: 'update', level: 'TH', prompt: 'Tăng thêm 10000 lượt nghe cho tất cả các bản thu âm được thu vào năm 2021.', sql: 'UPDATE ban_thu_am SET luot_nghe = luot_nghe + 10000 WHERE nam_thu = 2021;' },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các bản thu âm có dưới 100000 lượt nghe.', sql: 'DELETE FROM ban_thu_am WHERE luot_nghe < 100000;' },
  ],
});

export const thuVien = defineDb({
  code: 'thu_vien',
  name: 'Quản lý thư viện',
  description: 'Thư viện trường THPT quản lý đầu sách, tác giả, bạn đọc (học sinh) và các phiếu mượn sách. Mỗi cuốn sách thuộc một tác giả chính; mỗi phiếu mượn ghi nhận học sinh mượn cuốn sách nào, ngày mượn, số ngày mượn và đã trả hay chưa.',
  tables: [
    { name: 'tac_gia', label: 'Tác giả', columns: [K('ma_tg', 'Mã tác giả'), T('ten_tg', 'Tên tác giả', { notNull: true }), T('quoc_tich', 'Quốc tịch')], rows: [
      ['TG01', 'Nguyễn Văn Thành', 'Việt Nam'], ['TG02', 'Lê Thu Trang', 'Việt Nam'], ['TG03', 'John Miller', 'Mỹ'], ['TG04', 'Akira Sato', 'Nhật Bản'],
      ['TG05', 'Phạm Hồng Sơn', 'Việt Nam'], ['TG06', 'Marie Dubois', 'Pháp'],
    ] },
    { name: 'sach', label: 'Sách', columns: [K('ma_sach', 'Mã sách'), T('ten_sach', 'Tên sách', { notNull: true }), F('ma_tg', 'Mã tác giả', 'tac_gia.ma_tg'), T('the_loai', 'Thể loại'), I('nam_xb', 'Năm xuất bản'), I('so_luong', 'Số lượng bản')], rows: [
      ['S01', 'Lập trình Python cơ bản', 'TG01', 'Tin học', 2020, 12], ['S02', 'Cơ sở dữ liệu nhập môn', 'TG02', 'Tin học', 2019, 8], ['S03', 'Hành trình vũ trụ', 'TG03', 'Khoa học', 2015, 5],
      ['S04', 'Truyện cổ làng quê', 'TG05', 'Văn học', 2010, 7], ['S05', 'Robot và tương lai', 'TG04', 'Khoa học', 2021, 4], ['S06', 'Thuật toán vui', 'TG01', 'Tin học', 2022, 10],
      ['S07', 'Mùa hè xanh', 'TG02', 'Văn học', 2017, 6], ['S08', 'Lịch sử nước Pháp', 'TG06', 'Lịch sử', 2012, 3], ['S09', 'Toán học quanh ta', 'TG05', 'Khoa học', 2018, 9],
      ['S10', 'Kỹ năng học tập', 'TG03', 'Kỹ năng', 2023, 15],
    ] },
    { name: 'ban_doc', label: 'Bạn đọc', columns: [K('ma_bd', 'Mã bạn đọc'), T('ho_ten', 'Họ tên', { notNull: true }), T('lop', 'Lớp'), T('gioi_tinh', 'Giới tính')], rows: [
      ['BD01', 'Trần Minh Anh', '11A1', 'Nữ'], ['BD02', 'Lê Quang Huy', '11A2', 'Nam'], ['BD03', 'Phạm Thảo Vy', '11A1', 'Nữ'], ['BD04', 'Nguyễn Đức Tài', '10A3', 'Nam'],
      ['BD05', 'Đỗ Khánh Linh', '12A1', 'Nữ'], ['BD06', 'Vũ Hoàng Nam', '11A2', 'Nam'], ['BD07', 'Bùi Ngọc Hân', '10A1', 'Nữ'], ['BD08', 'Hoàng Gia Bảo', '12A2', 'Nam'],
    ] },
    { name: 'phieu_muon', label: 'Phiếu mượn', columns: [K('ma_pm', 'Mã phiếu mượn', 'INTEGER'), F('ma_bd', 'Mã bạn đọc', 'ban_doc.ma_bd'), F('ma_sach', 'Mã sách', 'sach.ma_sach'), T('ngay_muon', 'Ngày mượn (YYYY-MM-DD)'), I('so_ngay', 'Số ngày mượn'), T('da_tra', 'Đã trả (Có/Chưa)')], rows: [
      [1, 'BD01', 'S01', '2024-09-05', 14, 'Có'], [2, 'BD02', 'S03', '2024-09-07', 7, 'Có'], [3, 'BD03', 'S02', '2024-09-10', 14, 'Chưa'], [4, 'BD01', 'S06', '2024-09-15', 21, 'Chưa'],
      [5, 'BD04', 'S04', '2024-09-18', 7, 'Có'], [6, 'BD05', 'S08', '2024-09-20', 10, 'Có'], [7, 'BD06', 'S05', '2024-10-01', 14, 'Chưa'], [8, 'BD07', 'S07', '2024-10-03', 7, 'Có'],
      [9, 'BD02', 'S09', '2024-10-08', 14, 'Chưa'], [10, 'BD08', 'S10', '2024-10-12', 30, 'Có'], [11, 'BD03', 'S06', '2024-10-15', 14, 'Chưa'], [12, 'BD05', 'S01', '2024-10-20', 7, 'Có'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin của các tác giả.', sql: 'SELECT * FROM tac_gia;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên sách và năm xuất bản của tất cả các cuốn sách.', sql: 'SELECT ten_sach, nam_xb FROM sach;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê họ tên và lớp của tất cả bạn đọc.', sql: 'SELECT ho_ten, lop FROM ban_doc;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên sách và số lượng của các cuốn sách thuộc thể loại "Tin học".', sql: "SELECT ten_sach, so_luong FROM sach WHERE the_loai = 'Tin học';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã phiếu mượn, mã bạn đọc của các phiếu mượn chưa trả sách (da_tra là "Chưa").', sql: "SELECT ma_pm, ma_bd FROM phieu_muon WHERE da_tra = 'Chưa';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên sách thuộc thể loại "Khoa học" và được xuất bản từ năm 2016 trở đi.', sql: "SELECT ten_sach FROM sach WHERE the_loai = 'Khoa học' AND nam_xb >= 2016;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên của các bạn đọc học lớp "11A1" hoặc "11A2".', sql: "SELECT ho_ten FROM ban_doc WHERE lop = '11A1' OR lop = '11A2';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên sách và số lượng, sắp xếp theo số lượng giảm dần.', sql: 'SELECT ten_sach, so_luong FROM sach ORDER BY so_luong DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên sách và năm xuất bản của các sách thể loại "Tin học" hoặc "Khoa học", sắp xếp theo năm xuất bản tăng dần.', sql: "SELECT ten_sach, nam_xb FROM sach WHERE the_loai IN ('Tin học', 'Khoa học') ORDER BY nam_xb;", orderKeys: [[1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên sách và tên tác giả của từng cuốn sách.', sql: 'SELECT s.ten_sach, t.ten_tg FROM sach s INNER JOIN tac_gia t ON s.ma_tg = t.ma_tg;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã phiếu mượn, họ tên bạn đọc và ngày mượn của tất cả phiếu mượn.', sql: 'SELECT p.ma_pm, b.ho_ten, p.ngay_muon FROM phieu_muon p INNER JOIN ban_doc b ON p.ma_bd = b.ma_bd;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên bạn đọc và tên sách của những phiếu mượn chưa trả sách.', sql: "SELECT b.ho_ten, s.ten_sach FROM phieu_muon p INNER JOIN ban_doc b ON p.ma_bd = b.ma_bd INNER JOIN sach s ON p.ma_sach = s.ma_sach WHERE p.da_tra = 'Chưa';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm bạn đọc mới: mã "BD99", họ tên "Lý Thanh Tâm", lớp "11A3", giới tính "Nữ".', sql: "INSERT INTO ban_doc (ma_bd, ho_ten, lop, gioi_tinh) VALUES ('BD99', 'Lý Thanh Tâm', '11A3', 'Nữ');" },
    { skill: 'update', level: 'TH', prompt: 'Cập nhật trạng thái đã trả (da_tra = "Có") cho tất cả các phiếu mượn của bạn đọc có mã "BD03".', sql: "UPDATE phieu_muon SET da_tra = 'Có' WHERE ma_bd = 'BD03';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các phiếu mượn đã trả sách và có số ngày mượn dưới 10 ngày.', sql: "DELETE FROM phieu_muon WHERE da_tra = 'Có' AND so_ngay < 10;" },
  ],
});

export const diemHocSinh = defineDb({
  code: 'diem_hoc_sinh',
  name: 'Quản lý điểm học sinh',
  description: 'Nhà trường quản lý lớp học, học sinh, các môn học và điểm tổng kết học kì của từng học sinh theo từng môn. Mỗi học sinh thuộc một lớp; mỗi bản ghi điểm cho biết điểm của một học sinh ở một môn.',
  tables: [
    { name: 'lop', label: 'Lớp', columns: [K('ma_lop', 'Mã lớp'), T('ten_lop', 'Tên lớp', { notNull: true }), T('gvcn', 'Giáo viên chủ nhiệm'), I('si_so', 'Sĩ số')], rows: [
      ['L1', '11A1', 'Nguyễn Thị Mai', 40], ['L2', '11A2', 'Trần Văn Hùng', 38], ['L3', '11A3', 'Lê Thị Hoa', 42], ['L4', '11A4', 'Phạm Quốc Việt', 39], ['L5', '11A5', 'Đỗ Thu Hằng', 41],
    ] },
    { name: 'hoc_sinh', label: 'Học sinh', columns: [K('ma_hs', 'Mã học sinh'), T('ho_ten', 'Họ tên', { notNull: true }), T('gioi_tinh', 'Giới tính'), I('nam_sinh', 'Năm sinh'), F('ma_lop', 'Mã lớp', 'lop.ma_lop')], rows: [
      ['HS01', 'Nguyễn An Bình', 'Nam', 2008, 'L1'], ['HS02', 'Trần Bảo Châu', 'Nữ', 2008, 'L1'], ['HS03', 'Lê Đức Duy', 'Nam', 2008, 'L2'], ['HS04', 'Phạm Gia Hân', 'Nữ', 2008, 'L2'],
      ['HS05', 'Hoàng Khánh Linh', 'Nữ', 2007, 'L3'], ['HS06', 'Vũ Minh Khoa', 'Nam', 2008, 'L3'], ['HS07', 'Đặng Ngọc Mai', 'Nữ', 2008, 'L4'], ['HS08', 'Bùi Quang Nhật', 'Nam', 2008, 'L4'],
      ['HS09', 'Ngô Phương Thảo', 'Nữ', 2008, 'L5'], ['HS10', 'Đinh Tuấn Kiệt', 'Nam', 2007, 'L5'],
    ] },
    { name: 'mon_hoc', label: 'Môn học', columns: [K('ma_mon', 'Mã môn'), T('ten_mon', 'Tên môn', { notNull: true }), I('so_tiet', 'Số tiết/tuần')], rows: [
      ['M01', 'Toán', 4], ['M02', 'Ngữ văn', 4], ['M03', 'Tin học', 2], ['M04', 'Vật lí', 2], ['M05', 'Tiếng Anh', 3],
    ] },
    { name: 'diem', label: 'Điểm', columns: [F('ma_hs', 'Mã học sinh', 'hoc_sinh.ma_hs', 'TEXT', true), F('ma_mon', 'Mã môn', 'mon_hoc.ma_mon', 'TEXT', true), R('diem_tk', 'Điểm tổng kết')], rows: [
      ['HS01', 'M01', 8.5], ['HS01', 'M03', 9.0], ['HS02', 'M01', 7.0], ['HS02', 'M02', 8.0], ['HS03', 'M03', 6.5], ['HS03', 'M04', 5.5],
      ['HS04', 'M02', 9.0], ['HS04', 'M05', 8.5], ['HS05', 'M01', 4.5], ['HS05', 'M03', 7.5], ['HS06', 'M04', 8.0], ['HS07', 'M05', 9.5],
      ['HS08', 'M01', 6.0], ['HS09', 'M03', 10.0], ['HS10', 'M02', 5.0],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin trong bảng mon_hoc.', sql: 'SELECT * FROM mon_hoc;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên và giới tính của tất cả học sinh.', sql: 'SELECT ho_ten, gioi_tinh FROM hoc_sinh;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê tên lớp và giáo viên chủ nhiệm của tất cả các lớp.', sql: 'SELECT ten_lop, gvcn FROM lop;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê mã học sinh, mã môn của các bản ghi điểm có điểm tổng kết từ 8.0 trở lên.', sql: 'SELECT ma_hs, ma_mon FROM diem WHERE diem_tk >= 8.0;' },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê họ tên các học sinh thuộc lớp có mã "L3".', sql: "SELECT ho_ten FROM hoc_sinh WHERE ma_lop = 'L3';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê mã học sinh và điểm tổng kết môn có mã "M01" của những học sinh đạt dưới 7.0 điểm.', sql: "SELECT ma_hs, diem_tk FROM diem WHERE ma_mon = 'M01' AND diem_tk < 7.0;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và mã lớp của các học sinh nữ học lớp "L1" hoặc "L2".', sql: "SELECT ho_ten, ma_lop FROM hoc_sinh WHERE gioi_tinh = 'Nữ' AND (ma_lop = 'L1' OR ma_lop = 'L2');" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên lớp và sĩ số, sắp xếp theo sĩ số giảm dần.', sql: 'SELECT ten_lop, si_so FROM lop ORDER BY si_so DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã học sinh, mã môn và điểm tổng kết của những bản ghi điểm từ 6.0 trở lên, sắp xếp theo điểm tổng kết giảm dần.', sql: 'SELECT ma_hs, ma_mon, diem_tk FROM diem WHERE diem_tk >= 6.0 ORDER BY diem_tk DESC;', orderKeys: [[2, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên học sinh và tên lớp mà học sinh đó đang học.', sql: 'SELECT h.ho_ten, l.ten_lop FROM hoc_sinh h INNER JOIN lop l ON h.ma_lop = l.ma_lop;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên học sinh, mã môn và điểm tổng kết của tất cả bản ghi điểm.', sql: 'SELECT h.ho_ten, d.ma_mon, d.diem_tk FROM diem d INNER JOIN hoc_sinh h ON d.ma_hs = h.ma_hs;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên học sinh và điểm tổng kết môn "Tin học" của các học sinh có điểm môn này.', sql: "SELECT h.ho_ten, d.diem_tk FROM diem d INNER JOIN hoc_sinh h ON d.ma_hs = h.ma_hs INNER JOIN mon_hoc m ON d.ma_mon = m.ma_mon WHERE m.ten_mon = 'Tin học';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm học sinh mới: mã "HS99", họ tên "Mạc Thanh Tú", giới tính "Nam", năm sinh 2008, thuộc lớp "L2".', sql: "INSERT INTO hoc_sinh (ma_hs, ho_ten, gioi_tinh, nam_sinh, ma_lop) VALUES ('HS99', 'Mạc Thanh Tú', 'Nam', 2008, 'L2');" },
    { skill: 'update', level: 'TH', prompt: 'Cộng thêm 0.5 điểm tổng kết cho tất cả học sinh ở môn có mã "M03".', sql: "UPDATE diem SET diem_tk = diem_tk + 0.5 WHERE ma_mon = 'M03';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các bản ghi điểm có điểm tổng kết dưới 5.0.', sql: 'DELETE FROM diem WHERE diem_tk < 5.0;' },
  ],
});

export const banHang = defineDb({
  code: 'ban_hang',
  name: 'Quản lý bán hàng',
  description: 'Một cửa hàng văn phòng phẩm quản lý khách hàng, sản phẩm, đơn hàng và chi tiết đơn hàng. Mỗi đơn hàng thuộc một khách hàng và có thể gồm nhiều sản phẩm với số lượng khác nhau.',
  tables: [
    { name: 'khach_hang', label: 'Khách hàng', columns: [K('ma_kh', 'Mã khách hàng'), T('ten_kh', 'Tên khách hàng', { notNull: true }), T('thanh_pho', 'Thành phố'), T('dien_thoai', 'Điện thoại')], rows: [
      ['KH01', 'Nguyễn Hải Yến', 'Hà Nội', '0912000111'], ['KH02', 'Trần Văn Phúc', 'Hải Phòng', '0913000222'], ['KH03', 'Lê Bích Ngọc', 'Hà Nội', '0914000333'],
      ['KH04', 'Công ty Minh Tiến', 'Đà Nẵng', '0236000444'], ['KH05', 'Phạm Thị Lan', 'Huế', '0915000555'], ['KH06', 'Trường THCS Kim Đồng', 'Hà Nội', '0243000666'],
      ['KH07', 'Võ Thành Công', 'Cần Thơ', '0916000777'],
    ] },
    { name: 'san_pham', label: 'Sản phẩm', columns: [K('ma_sp', 'Mã sản phẩm'), T('ten_sp', 'Tên sản phẩm', { notNull: true }), T('loai', 'Loại'), I('don_gia', 'Đơn giá (đồng)'), I('ton_kho', 'Số lượng tồn kho')], rows: [
      ['SP01', 'Bút bi xanh', 'Bút', 5000, 500], ['SP02', 'Bút chì 2B', 'Bút', 4000, 300], ['SP03', 'Vở 200 trang', 'Vở', 18000, 250], ['SP04', 'Vở 96 trang', 'Vở', 9000, 400],
      ['SP05', 'Thước kẻ 30cm', 'Dụng cụ', 7000, 120], ['SP06', 'Máy tính cầm tay', 'Thiết bị', 450000, 25], ['SP07', 'Balo học sinh', 'Thiết bị', 320000, 15],
      ['SP08', 'Hộp bút màu 24 màu', 'Dụng cụ', 65000, 60], ['SP09', 'Bút dạ quang', 'Bút', 8000, 200], ['SP10', 'Giấy kiểm tra (xấp)', 'Vở', 12000, 180],
    ] },
    { name: 'don_hang', label: 'Đơn hàng', columns: [K('ma_dh', 'Mã đơn hàng', 'INTEGER'), F('ma_kh', 'Mã khách hàng', 'khach_hang.ma_kh'), T('ngay_dat', 'Ngày đặt'), T('trang_thai', 'Trạng thái')], rows: [
      [1, 'KH01', '2024-08-01', 'Đã giao'], [2, 'KH02', '2024-08-03', 'Đã giao'], [3, 'KH06', '2024-08-10', 'Đã giao'], [4, 'KH03', '2024-08-15', 'Đang giao'],
      [5, 'KH04', '2024-08-20', 'Đã hủy'], [6, 'KH01', '2024-09-02', 'Đang giao'], [7, 'KH05', '2024-09-05', 'Đã giao'], [8, 'KH07', '2024-09-09', 'Chờ xử lý'],
      [9, 'KH06', '2024-09-12', 'Chờ xử lý'],
    ] },
    { name: 'chi_tiet_dh', label: 'Chi tiết đơn hàng', columns: [F('ma_dh', 'Mã đơn hàng', 'don_hang.ma_dh', 'INTEGER', true), F('ma_sp', 'Mã sản phẩm', 'san_pham.ma_sp', 'TEXT', true), I('so_luong', 'Số lượng')], rows: [
      [1, 'SP01', 20], [1, 'SP03', 10], [2, 'SP06', 1], [3, 'SP04', 100], [3, 'SP05', 50], [3, 'SP01', 100], [4, 'SP08', 2], [5, 'SP07', 1],
      [6, 'SP02', 10], [6, 'SP09', 5], [7, 'SP03', 15], [8, 'SP06', 2], [9, 'SP10', 40], [9, 'SP04', 60],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin của các khách hàng.', sql: 'SELECT * FROM khach_hang;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên sản phẩm và đơn giá của tất cả sản phẩm.', sql: 'SELECT ten_sp, don_gia FROM san_pham;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các thành phố khác nhau mà khách hàng sinh sống (không lặp lại).', sql: 'SELECT DISTINCT thanh_pho FROM khach_hang;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên và đơn giá của các sản phẩm thuộc loại "Bút".', sql: "SELECT ten_sp, don_gia FROM san_pham WHERE loai = 'Bút';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã đơn hàng và ngày đặt của các đơn hàng có trạng thái "Đã giao".', sql: "SELECT ma_dh, ngay_dat FROM don_hang WHERE trang_thai = 'Đã giao';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên sản phẩm có đơn giá từ 10000 đến 100000 đồng (tính cả hai đầu).', sql: 'SELECT ten_sp FROM san_pham WHERE don_gia >= 10000 AND don_gia <= 100000;' },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê tên khách hàng và số điện thoại của những khách hàng ở "Hà Nội" hoặc "Huế".', sql: "SELECT ten_kh, dien_thoai FROM khach_hang WHERE thanh_pho = 'Hà Nội' OR thanh_pho = 'Huế';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên sản phẩm và đơn giá, sắp xếp theo đơn giá tăng dần.', sql: 'SELECT ten_sp, don_gia FROM san_pham ORDER BY don_gia;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên sản phẩm và số lượng tồn kho của các sản phẩm có tồn kho dưới 300, sắp xếp theo tồn kho giảm dần.', sql: 'SELECT ten_sp, ton_kho FROM san_pham WHERE ton_kho < 300 ORDER BY ton_kho DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã đơn hàng, tên khách hàng và ngày đặt của tất cả đơn hàng.', sql: 'SELECT d.ma_dh, k.ten_kh, d.ngay_dat FROM don_hang d INNER JOIN khach_hang k ON d.ma_kh = k.ma_kh;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã đơn hàng, tên sản phẩm và số lượng trong từng chi tiết đơn hàng.', sql: 'SELECT c.ma_dh, s.ten_sp, c.so_luong FROM chi_tiet_dh c INNER JOIN san_pham s ON c.ma_sp = s.ma_sp;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê tên khách hàng, tên sản phẩm và số lượng đã đặt trong các đơn hàng có trạng thái "Đã giao".', sql: "SELECT k.ten_kh, s.ten_sp, c.so_luong FROM chi_tiet_dh c INNER JOIN don_hang d ON c.ma_dh = d.ma_dh INNER JOIN khach_hang k ON d.ma_kh = k.ma_kh INNER JOIN san_pham s ON c.ma_sp = s.ma_sp WHERE d.trang_thai = 'Đã giao';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm sản phẩm mới: mã "SP99", tên "Bìa kẹp hồ sơ", loại "Dụng cụ", đơn giá 15000, tồn kho 80.', sql: "INSERT INTO san_pham (ma_sp, ten_sp, loai, don_gia, ton_kho) VALUES ('SP99', 'Bìa kẹp hồ sơ', 'Dụng cụ', 15000, 80);" },
    { skill: 'update', level: 'VD', prompt: 'Giảm 10% đơn giá cho tất cả sản phẩm thuộc loại "Thiết bị".', sql: "UPDATE san_pham SET don_gia = don_gia * 0.9 WHERE loai = 'Thiết bị';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các chi tiết đơn hàng có số lượng nhỏ hơn 5.', sql: 'DELETE FROM chi_tiet_dh WHERE so_luong < 5;' },
  ],
});

export const bongDa = defineDb({
  code: 'bong_da',
  name: 'Quản lý bóng đá',
  description: 'Ban tổ chức giải bóng đá học sinh quản lý đội bóng, cầu thủ, các trận đấu và bàn thắng. Mỗi cầu thủ thuộc một đội; mỗi trận đấu có đội nhà, đội khách và tỉ số; mỗi bàn thắng ghi nhận cầu thủ ghi bàn trong trận nào, phút thứ mấy.',
  tables: [
    { name: 'doi_bong', label: 'Đội bóng', columns: [K('ma_doi', 'Mã đội'), T('ten_doi', 'Tên đội', { notNull: true }), T('truong', 'Trường'), T('hlv', 'Huấn luyện viên')], rows: [
      ['D01', 'Sao Mai', 'THPT Chu Văn An', 'Nguyễn Văn Tâm'], ['D02', 'Đại Bàng', 'THPT Lê Quý Đôn', 'Trần Minh Đức'], ['D03', 'Sóng Biển', 'THPT Nguyễn Huệ', 'Lê Hoàng Phong'],
      ['D04', 'Thần Tốc', 'THPT Trần Phú', 'Phạm Văn Lực'], ['D05', 'Ngôi Sao Xanh', 'THPT Phan Bội Châu', 'Võ Thanh Hải'],
    ] },
    { name: 'cau_thu', label: 'Cầu thủ', columns: [K('ma_ct', 'Mã cầu thủ'), T('ho_ten', 'Họ tên', { notNull: true }), F('ma_doi', 'Mã đội', 'doi_bong.ma_doi'), T('vi_tri', 'Vị trí'), I('so_ao', 'Số áo'), I('nam_sinh', 'Năm sinh')], rows: [
      ['CT01', 'Nguyễn Hữu Thắng', 'D01', 'Tiền đạo', 9, 2007], ['CT02', 'Trần Văn Quyết', 'D01', 'Thủ môn', 1, 2007], ['CT03', 'Lê Công Vinh', 'D02', 'Tiền đạo', 10, 2008],
      ['CT04', 'Phạm Đức Huy', 'D02', 'Tiền vệ', 8, 2007], ['CT05', 'Hoàng Anh Tú', 'D03', 'Hậu vệ', 4, 2008], ['CT06', 'Vũ Quang Hải', 'D03', 'Tiền vệ', 19, 2007],
      ['CT07', 'Đỗ Tiến Linh', 'D04', 'Tiền đạo', 22, 2008], ['CT08', 'Bùi Văn Toàn', 'D04', 'Hậu vệ', 3, 2007], ['CT09', 'Ngô Minh Phúc', 'D05', 'Tiền đạo', 11, 2008],
      ['CT10', 'Đinh Thanh Bình', 'D05', 'Thủ môn', 1, 2007], ['CT11', 'Lý Văn Hậu', 'D01', 'Tiền vệ', 6, 2008], ['CT12', 'Mai Đức Chinh', 'D02', 'Hậu vệ', 5, 2008],
    ] },
    { name: 'tran_dau', label: 'Trận đấu', columns: [K('ma_tran', 'Mã trận', 'INTEGER'), F('doi_nha', 'Mã đội nhà', 'doi_bong.ma_doi'), F('doi_khach', 'Mã đội khách', 'doi_bong.ma_doi'), T('ngay_da', 'Ngày thi đấu'), I('ban_nha', 'Số bàn đội nhà'), I('ban_khach', 'Số bàn đội khách')], rows: [
      [1, 'D01', 'D02', '2024-10-05', 2, 1], [2, 'D03', 'D04', '2024-10-05', 0, 0], [3, 'D05', 'D01', '2024-10-12', 1, 3], [4, 'D02', 'D03', '2024-10-12', 2, 2],
      [5, 'D04', 'D05', '2024-10-19', 3, 1], [6, 'D01', 'D03', '2024-10-19', 0, 0], [7, 'D02', 'D04', '2024-10-26', 0, 0], [8, 'D03', 'D05', '2024-10-26', 0, 0],
    ] },
    { name: 'ban_thang', label: 'Bàn thắng', columns: [K('ma_bt', 'Mã bàn thắng', 'INTEGER'), F('ma_tran', 'Mã trận', 'tran_dau.ma_tran', 'INTEGER'), F('ma_ct', 'Mã cầu thủ ghi bàn', 'cau_thu.ma_ct'), I('phut', 'Phút ghi bàn')], rows: [
      [1, 1, 'CT01', 15], [2, 1, 'CT11', 60], [3, 1, 'CT03', 78], [4, 3, 'CT09', 30], [5, 3, 'CT01', 41], [6, 3, 'CT01', 70], [7, 3, 'CT11', 88],
      [8, 4, 'CT03', 12], [9, 4, 'CT04', 55], [10, 4, 'CT06', 63], [11, 4, 'CT05', 90], [12, 5, 'CT07', 8], [13, 5, 'CT07', 34], [14, 5, 'CT08', 77],
      [15, 5, 'CT09', 81],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các đội bóng.', sql: 'SELECT * FROM doi_bong;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên, vị trí và số áo của tất cả cầu thủ.', sql: 'SELECT ho_ten, vi_tri, so_ao FROM cau_thu;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các vị trí thi đấu khác nhau của cầu thủ (không lặp lại).', sql: 'SELECT DISTINCT vi_tri FROM cau_thu;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê họ tên và mã đội của các cầu thủ chơi ở vị trí "Tiền đạo".', sql: "SELECT ho_ten, ma_doi FROM cau_thu WHERE vi_tri = 'Tiền đạo';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã bàn thắng, mã cầu thủ của các bàn thắng được ghi từ phút 60 trở đi.', sql: 'SELECT ma_bt, ma_ct FROM ban_thang WHERE phut >= 60;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên các cầu thủ thuộc đội "D01" sinh năm 2008.', sql: "SELECT ho_ten FROM cau_thu WHERE ma_doi = 'D01' AND nam_sinh = 2008;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã trận, ngày thi đấu của các trận hòa hoặc các trận đội nhà ghi từ 3 bàn trở lên.', sql: 'SELECT ma_tran, ngay_da FROM tran_dau WHERE ban_nha = ban_khach OR ban_nha >= 3;' },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê họ tên và số áo của các cầu thủ, sắp xếp theo số áo tăng dần.', sql: 'SELECT ho_ten, so_ao FROM cau_thu ORDER BY so_ao;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã bàn thắng, mã trận và phút ghi bàn của các bàn thắng trong hiệp 1 (phút không quá 45), sắp xếp theo phút ghi bàn tăng dần.', sql: 'SELECT ma_bt, ma_tran, phut FROM ban_thang WHERE phut <= 45 ORDER BY phut;', orderKeys: [[2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên cầu thủ và tên đội bóng mà cầu thủ đó thi đấu.', sql: 'SELECT c.ho_ten, d.ten_doi FROM cau_thu c INNER JOIN doi_bong d ON c.ma_doi = d.ma_doi;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên cầu thủ ghi bàn và phút ghi bàn của tất cả các bàn thắng.', sql: 'SELECT c.ho_ten, b.phut FROM ban_thang b INNER JOIN cau_thu c ON b.ma_ct = c.ma_ct;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê mã trận, ngày thi đấu và tên đội nhà của các trận mà đội nhà thắng (ghi nhiều bàn hơn đội khách).', sql: 'SELECT t.ma_tran, t.ngay_da, d.ten_doi FROM tran_dau t INNER JOIN doi_bong d ON t.doi_nha = d.ma_doi WHERE t.ban_nha > t.ban_khach;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm cầu thủ mới: mã "CT99", họ tên "Kiều Văn Mạnh", đội "D04", vị trí "Tiền vệ", số áo 17, năm sinh 2008.', sql: "INSERT INTO cau_thu (ma_ct, ho_ten, ma_doi, vi_tri, so_ao, nam_sinh) VALUES ('CT99', 'Kiều Văn Mạnh', 'D04', 'Tiền vệ', 17, 2008);" },
    { skill: 'update', level: 'TH', prompt: 'Đổi tên huấn luyện viên của đội có mã "D03" thành "Hồ Quang Minh".', sql: "UPDATE doi_bong SET hlv = 'Hồ Quang Minh' WHERE ma_doi = 'D03';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các bàn thắng được ghi trong trận có mã 5.', sql: 'DELETE FROM ban_thang WHERE ma_tran = 5;' },
  ],
});
