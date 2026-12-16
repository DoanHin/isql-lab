import { defineDb, K, F, T, I } from '../lib/dbdef.js';

export const giaiDau = defineDb({
  code: 'giai_dau',
  name: 'Quản lý giải đấu thể thao',
  description: 'Hội khỏe Phù Đổng cấp tỉnh quản lý các môn thi đấu, đơn vị (trường) tham gia, vận động viên và thành tích thi đấu. Mỗi vận động viên thuộc một đơn vị; mỗi bản ghi thành tích cho biết vận động viên thi môn nào, đạt huy chương gì và thành tích cụ thể.',
  tables: [
    { name: 'mon_thi', label: 'Môn thi', columns: [K('ma_mon', 'Mã môn'), T('ten_mon', 'Tên môn', { notNull: true }), T('nhom_mon', 'Nhóm môn'), T('don_vi_do', 'Đơn vị đo thành tích')], rows: [
      ['MT1', 'Chạy 100m', 'Điền kinh', 'giây'], ['MT2', 'Nhảy xa', 'Điền kinh', 'mét'], ['MT3', 'Bơi 50m tự do', 'Bơi lội', 'giây'], ['MT4', 'Đẩy tạ', 'Điền kinh', 'mét'],
      ['MT5', 'Cầu lông đơn', 'Bóng', 'trận thắng'], ['MT6', 'Bơi 100m ếch', 'Bơi lội', 'giây'],
    ] },
    { name: 'don_vi', label: 'Đơn vị', columns: [K('ma_dv', 'Mã đơn vị'), T('ten_dv', 'Tên đơn vị', { notNull: true }), T('huyen', 'Huyện/thành phố')], rows: [
      ['DV1', 'THPT Thành phố', 'TP Trung tâm'], ['DV2', 'THPT Sông Lô', 'Sông Lô'], ['DV3', 'THPT Tam Dương', 'Tam Dương'], ['DV4', 'THPT Chuyên tỉnh', 'TP Trung tâm'], ['DV5', 'THPT Lập Thạch', 'Lập Thạch'],
    ] },
    { name: 'van_dong_vien', label: 'Vận động viên', columns: [K('ma_vdv', 'Mã VĐV'), T('ho_ten', 'Họ tên', { notNull: true }), T('gioi_tinh', 'Giới tính'), F('ma_dv', 'Mã đơn vị', 'don_vi.ma_dv'), I('nam_sinh', 'Năm sinh')], rows: [
      ['V01', 'Lê Thành Đạt', 'Nam', 'DV1', 2007], ['V02', 'Trần Ngọc Ánh', 'Nữ', 'DV1', 2008], ['V03', 'Nguyễn Văn Hiệp', 'Nam', 'DV2', 2007], ['V04', 'Phạm Thị Thu', 'Nữ', 'DV3', 2008],
      ['V05', 'Đỗ Minh Tâm', 'Nam', 'DV4', 2008], ['V06', 'Hoàng Thanh Hà', 'Nữ', 'DV4', 2007], ['V07', 'Vi Văn Thắng', 'Nam', 'DV5', 2007], ['V08', 'Bế Thị Hoa', 'Nữ', 'DV2', 2008],
      ['V09', 'Triệu Quang Huy', 'Nam', 'DV3', 2008], ['V10', 'Lục Ngọc Diệp', 'Nữ', 'DV5', 2007],
    ] },
    { name: 'thanh_tich', label: 'Thành tích', columns: [K('ma_tt', 'Mã thành tích', 'INTEGER'), F('ma_vdv', 'Mã VĐV', 'van_dong_vien.ma_vdv'), F('ma_mon', 'Mã môn', 'mon_thi.ma_mon'), T('huy_chuong', 'Huy chương'), { name: 'ket_qua', label: 'Kết quả', type: 'REAL' }], rows: [
      [1, 'V01', 'MT1', 'Vàng', 11.2], [2, 'V03', 'MT1', 'Bạc', 11.5], [3, 'V05', 'MT1', 'Đồng', 11.8], [4, 'V02', 'MT2', 'Vàng', 5.1], [5, 'V06', 'MT2', 'Bạc', 4.9],
      [6, 'V04', 'MT3', 'Vàng', 29.8], [7, 'V08', 'MT3', 'Bạc', 31.2], [8, 'V07', 'MT4', 'Vàng', 13.4], [9, 'V09', 'MT4', 'Bạc', 12.9], [10, 'V10', 'MT6', 'Vàng', 82.5],
      [11, 'V06', 'MT6', 'Đồng', 88.1], [12, 'V05', 'MT5', 'Bạc', 4], [13, 'V03', 'MT2', 'Đồng', 6.2],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các môn thi.', sql: 'SELECT * FROM mon_thi;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên, giới tính và năm sinh của tất cả vận động viên.', sql: 'SELECT ho_ten, gioi_tinh, nam_sinh FROM van_dong_vien;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các nhóm môn khác nhau trong bảng mon_thi (không lặp lại).', sql: 'SELECT DISTINCT nhom_mon FROM mon_thi;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê mã thành tích, mã vận động viên của các thành tích đạt huy chương "Vàng".', sql: "SELECT ma_tt, ma_vdv FROM thanh_tich WHERE huy_chuong = 'Vàng';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê họ tên các vận động viên thuộc đơn vị có mã "DV4".', sql: "SELECT ho_ten FROM van_dong_vien WHERE ma_dv = 'DV4';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên các vận động viên nữ sinh năm 2008.', sql: "SELECT ho_ten FROM van_dong_vien WHERE gioi_tinh = 'Nữ' AND nam_sinh = 2008;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã vận động viên và kết quả của các thành tích môn "MT1" đạt huy chương "Vàng" hoặc "Bạc".', sql: "SELECT ma_vdv, ket_qua FROM thanh_tich WHERE ma_mon = 'MT1' AND (huy_chuong = 'Vàng' OR huy_chuong = 'Bạc');" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê họ tên và năm sinh của vận động viên, sắp xếp theo năm sinh giảm dần.', sql: 'SELECT ho_ten, nam_sinh FROM van_dong_vien ORDER BY nam_sinh DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã vận động viên và kết quả của các thành tích môn chạy 100m (mã "MT1"), sắp xếp theo kết quả tăng dần (thời gian ít hơn đứng trước).', sql: "SELECT ma_vdv, ket_qua FROM thanh_tich WHERE ma_mon = 'MT1' ORDER BY ket_qua;", orderKeys: [[1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên vận động viên và tên đơn vị của vận động viên đó.', sql: 'SELECT v.ho_ten, d.ten_dv FROM van_dong_vien v INNER JOIN don_vi d ON v.ma_dv = d.ma_dv;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên môn thi, huy chương và kết quả của tất cả các thành tích.', sql: 'SELECT m.ten_mon, t.huy_chuong, t.ket_qua FROM thanh_tich t INNER JOIN mon_thi m ON t.ma_mon = m.ma_mon;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên vận động viên, tên môn thi và tên đơn vị của các thành tích đạt huy chương "Vàng".', sql: "SELECT v.ho_ten, m.ten_mon, d.ten_dv FROM thanh_tich t INNER JOIN van_dong_vien v ON t.ma_vdv = v.ma_vdv INNER JOIN mon_thi m ON t.ma_mon = m.ma_mon INNER JOIN don_vi d ON v.ma_dv = d.ma_dv WHERE t.huy_chuong = 'Vàng';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm môn thi mới: mã "MT99", tên "Nhảy cao", nhóm môn "Điền kinh", đơn vị đo "mét".', sql: "INSERT INTO mon_thi (ma_mon, ten_mon, nhom_mon, don_vi_do) VALUES ('MT99', 'Nhảy cao', 'Điền kinh', 'mét');" },
    { skill: 'update', level: 'TH', prompt: 'Sau khi phúc khảo, đổi huy chương của thành tích có mã 3 thành "Bạc".', sql: "UPDATE thanh_tich SET huy_chuong = 'Bạc' WHERE ma_tt = 3;" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các thành tích đạt huy chương "Đồng".', sql: "DELETE FROM thanh_tich WHERE huy_chuong = 'Đồng';" },
  ],
});

export const ngoaiNgu = defineDb({
  code: 'ngoai_ngu',
  name: 'Quản lý trung tâm ngoại ngữ',
  description: 'Một trung tâm ngoại ngữ quản lý giáo viên, khóa học, học viên và việc ghi danh. Mỗi khóa học do một giáo viên phụ trách; mỗi lượt ghi danh cho biết học viên học khóa nào, học phí đã đóng và điểm cuối khóa.',
  tables: [
    { name: 'giao_vien', label: 'Giáo viên', columns: [K('ma_gv', 'Mã giáo viên'), T('ho_ten', 'Họ tên', { notNull: true }), T('ngon_ngu', 'Ngôn ngữ giảng dạy'), T('quoc_tich', 'Quốc tịch')], rows: [
      ['GV1', 'Nguyễn Thu Thảo', 'Tiếng Anh', 'Việt Nam'], ['GV2', 'David Brown', 'Tiếng Anh', 'Úc'], ['GV3', 'Kim Min Ji', 'Tiếng Hàn', 'Hàn Quốc'], ['GV4', 'Lê Thanh Bình', 'Tiếng Nhật', 'Việt Nam'],
      ['GV5', 'Claire Martin', 'Tiếng Pháp', 'Pháp'], ['GV6', 'Vương Lệ Quyên', 'Tiếng Trung', 'Việt Nam'],
    ] },
    { name: 'khoa_hoc', label: 'Khóa học', columns: [K('ma_kh', 'Mã khóa học'), T('ten_kh', 'Tên khóa học', { notNull: true }), F('ma_gv', 'Mã giáo viên', 'giao_vien.ma_gv'), T('trinh_do', 'Trình độ'), I('so_buoi', 'Số buổi'), I('hoc_phi', 'Học phí (đồng)')], rows: [
      ['KH01', 'IELTS 5.5', 'GV1', 'Trung cấp', 36, 6500000], ['KH02', 'Giao tiếp tiếng Anh', 'GV2', 'Cơ bản', 24, 4200000], ['KH03', 'Tiếng Hàn sơ cấp 1', 'GV3', 'Cơ bản', 30, 3800000],
      ['KH04', 'Luyện thi N3', 'GV4', 'Trung cấp', 40, 5600000], ['KH05', 'Tiếng Pháp A1', 'GV5', 'Cơ bản', 28, 4500000], ['KH06', 'IELTS 7.0', 'GV2', 'Nâng cao', 40, 9800000],
      ['KH07', 'HSK 3', 'GV6', 'Trung cấp', 32, 4800000], ['KH08', 'Tiếng Anh thiếu nhi', 'GV1', 'Cơ bản', 20, 3000000],
    ] },
    { name: 'hoc_vien', label: 'Học viên', columns: [K('ma_hv', 'Mã học viên'), T('ho_ten', 'Họ tên', { notNull: true }), I('nam_sinh', 'Năm sinh'), T('dien_thoai', 'Điện thoại')], rows: [
      ['HV01', 'Tô Gia Hưng', 2008, '0971000101'], ['HV02', 'Lã Thị Kiều', 2007, '0971000102'], ['HV03', 'Đồng Văn Lực', 2001, '0971000103'], ['HV04', 'Mẫn Ngọc Mai', 2012, '0971000104'],
      ['HV05', 'Ân Đức Nghĩa', 1998, '0971000105'], ['HV06', 'Sầm Phương Oanh', 2009, '0971000106'], ['HV07', 'Phí Quốc Phong', 2005, '0971000107'], ['HV08', 'Yên Bảo Quyên', 2014, '0971000108'],
    ] },
    { name: 'ghi_danh', label: 'Ghi danh', columns: [F('ma_hv', 'Mã học viên', 'hoc_vien.ma_hv', 'TEXT', true), F('ma_kh', 'Mã khóa học', 'khoa_hoc.ma_kh', 'TEXT', true), I('da_dong', 'Học phí đã đóng (đồng)'), { name: 'diem_ck', label: 'Điểm cuối khóa (NULL nếu chưa thi)', type: 'REAL' }], rows: [
      ['HV01', 'KH01', 6500000, 7.5], ['HV02', 'KH01', 3000000, 6.0], ['HV02', 'KH06', 9800000, null], ['HV03', 'KH04', 5600000, 8.0], ['HV04', 'KH08', 3000000, 9.0],
      ['HV05', 'KH05', 4500000, 6.5], ['HV06', 'KH03', 2000000, null], ['HV07', 'KH02', 4200000, 8.5], ['HV07', 'KH07', 4800000, 7.0], ['HV08', 'KH08', 3000000, 8.0],
      ['HV01', 'KH03', 3800000, 9.5], ['HV03', 'KH02', 4200000, 5.5],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các giáo viên.', sql: 'SELECT * FROM giao_vien;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên khóa học, số buổi và học phí của tất cả khóa học.', sql: 'SELECT ten_kh, so_buoi, hoc_phi FROM khoa_hoc;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các trình độ khóa học khác nhau (không lặp lại).', sql: 'SELECT DISTINCT trinh_do FROM khoa_hoc;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên các khóa học có trình độ "Cơ bản".', sql: "SELECT ten_kh FROM khoa_hoc WHERE trinh_do = 'Cơ bản';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã học viên và mã khóa học của các lượt ghi danh chưa có điểm cuối khóa (diem_ck bị bỏ trống).', sql: 'SELECT ma_hv, ma_kh FROM ghi_danh WHERE diem_ck IS NULL;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên khóa học và học phí của các khóa có trình độ "Trung cấp" và học phí dưới 6000000 đồng.', sql: "SELECT ten_kh, hoc_phi FROM khoa_hoc WHERE trinh_do = 'Trung cấp' AND hoc_phi < 6000000;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và quốc tịch của các giáo viên dạy "Tiếng Anh" hoặc có quốc tịch không phải "Việt Nam".', sql: "SELECT ho_ten, quoc_tich FROM giao_vien WHERE ngon_ngu = 'Tiếng Anh' OR quoc_tich <> 'Việt Nam';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên khóa học và học phí, sắp xếp theo học phí giảm dần.', sql: 'SELECT ten_kh, hoc_phi FROM khoa_hoc ORDER BY hoc_phi DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê họ tên và năm sinh của học viên sinh từ năm 2005 trở về sau, sắp xếp theo năm sinh tăng dần.', sql: 'SELECT ho_ten, nam_sinh FROM hoc_vien WHERE nam_sinh >= 2005 ORDER BY nam_sinh;', orderKeys: [[1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên khóa học và họ tên giáo viên phụ trách khóa học đó.', sql: 'SELECT k.ten_kh, g.ho_ten FROM khoa_hoc k INNER JOIN giao_vien g ON k.ma_gv = g.ma_gv;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên học viên, mã khóa học và điểm cuối khóa của tất cả các lượt ghi danh.', sql: 'SELECT h.ho_ten, d.ma_kh, d.diem_ck FROM ghi_danh d INNER JOIN hoc_vien h ON d.ma_hv = h.ma_hv;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên học viên, tên khóa học và số tiền học phí còn thiếu (học phí khóa học trừ số đã đóng) của các lượt ghi danh chưa đóng đủ học phí.', sql: 'SELECT h.ho_ten, k.ten_kh, k.hoc_phi - d.da_dong AS con_thieu FROM ghi_danh d INNER JOIN hoc_vien h ON d.ma_hv = h.ma_hv INNER JOIN khoa_hoc k ON d.ma_kh = k.ma_kh WHERE d.da_dong < k.hoc_phi;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm khóa học mới: mã "KH99", tên "Tiếng Anh học thuật", giáo viên "GV1", trình độ "Nâng cao", 30 buổi, học phí 7000000.', sql: "INSERT INTO khoa_hoc (ma_kh, ten_kh, ma_gv, trinh_do, so_buoi, hoc_phi) VALUES ('KH99', 'Tiếng Anh học thuật', 'GV1', 'Nâng cao', 30, 7000000);" },
    { skill: 'update', level: 'TH', prompt: 'Cập nhật điểm cuối khóa bằng 0 cho các lượt ghi danh chưa có điểm (diem_ck đang để trống).', sql: 'UPDATE ghi_danh SET diem_ck = 0 WHERE diem_ck IS NULL;' },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt ghi danh của khóa học "KH02".', sql: "DELETE FROM ghi_danh WHERE ma_kh = 'KH02';" },
  ],
});

export const thoiTrang = defineDb({
  code: 'thoi_trang',
  name: 'Quản lý cửa hàng thời trang',
  description: 'Một cửa hàng thời trang quản lý danh mục, sản phẩm theo kích cỡ, khách hàng thân thiết và hóa đơn bán hàng. Mỗi sản phẩm thuộc một danh mục; mỗi hóa đơn ghi nhận khách mua sản phẩm nào, số lượng và mức giảm giá.',
  tables: [
    { name: 'danh_muc', label: 'Danh mục', columns: [K('ma_dm', 'Mã danh mục'), T('ten_dm', 'Tên danh mục', { notNull: true }), T('doi_tuong', 'Đối tượng')], rows: [
      ['DM1', 'Áo sơ mi', 'Nam'], ['DM2', 'Váy liền', 'Nữ'], ['DM3', 'Quần jean', 'Unisex'], ['DM4', 'Áo phông', 'Unisex'], ['DM5', 'Áo khoác', 'Unisex'], ['DM6', 'Đồ trẻ em', 'Trẻ em'],
    ] },
    { name: 'san_pham', label: 'Sản phẩm', columns: [K('ma_sp', 'Mã sản phẩm'), T('ten_sp', 'Tên sản phẩm', { notNull: true }), F('ma_dm', 'Mã danh mục', 'danh_muc.ma_dm'), T('kich_co', 'Kích cỡ'), T('mau_sac', 'Màu sắc'), I('gia', 'Giá (đồng)'), I('ton_kho', 'Tồn kho')], rows: [
      ['SP01', 'Sơ mi trắng công sở', 'DM1', 'M', 'Trắng', 350000, 20], ['SP02', 'Sơ mi kẻ caro', 'DM1', 'L', 'Xanh', 320000, 12], ['SP03', 'Váy hoa nhí', 'DM2', 'S', 'Hồng', 450000, 8],
      ['SP04', 'Váy dạ hội', 'DM2', 'M', 'Đen', 1200000, 3], ['SP05', 'Jean ống suông', 'DM3', 'M', 'Xanh', 420000, 15], ['SP06', 'Jean rách gối', 'DM3', 'L', 'Đen', 480000, 6],
      ['SP07', 'Áo phông in chữ', 'DM4', 'XL', 'Trắng', 150000, 40], ['SP08', 'Áo phông trơn', 'DM4', 'M', 'Đen', 120000, 50], ['SP09', 'Áo khoác gió', 'DM5', 'L', 'Xám', 550000, 10],
      ['SP10', 'Áo khoác bò', 'DM5', 'M', 'Xanh', 650000, 4], ['SP11', 'Bộ đồ bé trai', 'DM6', 'S', 'Vàng', 220000, 18],
    ] },
    { name: 'khach_hang', label: 'Khách hàng', columns: [K('ma_kh', 'Mã khách hàng'), T('ho_ten', 'Họ tên', { notNull: true }), T('gioi_tinh', 'Giới tính'), I('diem_tich_luy', 'Điểm tích lũy')], rows: [
      ['KH1', 'Đinh Thu Trang', 'Nữ', 1200], ['KH2', 'Lưu Văn Hậu', 'Nam', 300], ['KH3', 'Cao Thị Ngọc', 'Nữ', 2500], ['KH4', 'Bùi Anh Khoa', 'Nam', 0], ['KH5', 'Văn Thị Yến', 'Nữ', 800],
      ['KH6', 'Hồ Đức Phú', 'Nam', 1500],
    ] },
    { name: 'hoa_don', label: 'Hóa đơn', columns: [K('ma_hd', 'Mã hóa đơn', 'INTEGER'), F('ma_kh', 'Mã khách hàng', 'khach_hang.ma_kh'), F('ma_sp', 'Mã sản phẩm', 'san_pham.ma_sp'), I('so_luong', 'Số lượng'), I('giam_gia', 'Giảm giá (%)'), T('ngay_mua', 'Ngày mua')], rows: [
      [1, 'KH1', 'SP03', 1, 10, '2024-11-01'], [2, 'KH2', 'SP05', 2, 0, '2024-11-02'], [3, 'KH3', 'SP04', 1, 15, '2024-11-03'], [4, 'KH4', 'SP08', 3, 0, '2024-11-03'],
      [5, 'KH5', 'SP07', 2, 5, '2024-11-05'], [6, 'KH6', 'SP09', 1, 10, '2024-11-08'], [7, 'KH1', 'SP11', 2, 10, '2024-11-10'], [8, 'KH3', 'SP02', 1, 15, '2024-11-11'],
      [9, 'KH2', 'SP08', 1, 0, '2024-11-12'], [10, 'KH6', 'SP01', 2, 10, '2024-11-15'], [11, 'KH5', 'SP06', 1, 5, '2024-11-20'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các danh mục sản phẩm.', sql: 'SELECT * FROM danh_muc;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên sản phẩm, kích cỡ và giá của tất cả sản phẩm.', sql: 'SELECT ten_sp, kich_co, gia FROM san_pham;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các màu sắc sản phẩm khác nhau (không lặp lại).', sql: 'SELECT DISTINCT mau_sac FROM san_pham;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên và giá của các sản phẩm có kích cỡ "M".', sql: "SELECT ten_sp, gia FROM san_pham WHERE kich_co = 'M';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê họ tên và điểm tích lũy của các khách hàng có từ 1000 điểm tích lũy trở lên.', sql: 'SELECT ho_ten, diem_tich_luy FROM khach_hang WHERE diem_tich_luy >= 1000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên sản phẩm màu "Đen" có số lượng tồn kho dưới 10.', sql: "SELECT ten_sp FROM san_pham WHERE mau_sac = 'Đen' AND ton_kho < 10;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê tên sản phẩm và giá của các sản phẩm có tên bắt đầu bằng "Áo" và giá không vượt quá 300000 đồng.', sql: "SELECT ten_sp, gia FROM san_pham WHERE ten_sp LIKE 'Áo%' AND gia <= 300000;" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên sản phẩm và giá, sắp xếp theo giá tăng dần.', sql: 'SELECT ten_sp, gia FROM san_pham ORDER BY gia;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê họ tên khách hàng nữ và điểm tích lũy, sắp xếp theo điểm tích lũy giảm dần.', sql: "SELECT ho_ten, diem_tich_luy FROM khach_hang WHERE gioi_tinh = 'Nữ' ORDER BY diem_tich_luy DESC;", orderKeys: [[1, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên sản phẩm và tên danh mục của sản phẩm đó.', sql: 'SELECT s.ten_sp, d.ten_dm FROM san_pham s INNER JOIN danh_muc d ON s.ma_dm = d.ma_dm;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã hóa đơn, họ tên khách hàng và ngày mua của tất cả hóa đơn.', sql: 'SELECT h.ma_hd, k.ho_ten, h.ngay_mua FROM hoa_don h INNER JOIN khach_hang k ON h.ma_kh = k.ma_kh;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê mã hóa đơn, tên sản phẩm và số tiền phải trả của mỗi hóa đơn, biết số tiền = số lượng × giá × (100 − giảm giá) / 100.', sql: 'SELECT h.ma_hd, s.ten_sp, h.so_luong * s.gia * (100 - h.giam_gia) / 100 AS thanh_tien FROM hoa_don h INNER JOIN san_pham s ON h.ma_sp = s.ma_sp;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm khách hàng mới: mã "KH99", họ tên "Lò Minh Châu", giới tính "Nữ", điểm tích lũy 0.', sql: "INSERT INTO khach_hang (ma_kh, ho_ten, gioi_tinh, diem_tich_luy) VALUES ('KH99', 'Lò Minh Châu', 'Nữ', 0);" },
    { skill: 'update', level: 'TH', prompt: 'Nhập thêm hàng: tăng tồn kho thêm 10 cho các sản phẩm đang có tồn kho dưới 5.', sql: 'UPDATE san_pham SET ton_kho = ton_kho + 10 WHERE ton_kho < 5;' },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các hóa đơn không được giảm giá (giam_gia bằng 0).', sql: 'DELETE FROM hoa_don WHERE giam_gia = 0;' },
  ],
});

export const tinhNguyen = defineDb({
  code: 'tinh_nguyen',
  name: 'Quản lý hoạt động tình nguyện',
  description: 'Đoàn Thanh niên quản lý các đội tình nguyện, tình nguyện viên, chiến dịch tình nguyện và việc đăng ký tham gia. Mỗi tình nguyện viên thuộc một đội; mỗi lượt tham gia ghi nhận số giờ đóng góp của tình nguyện viên trong một chiến dịch.',
  tables: [
    { name: 'doi_tn', label: 'Đội tình nguyện', columns: [K('ma_doi', 'Mã đội'), T('ten_doi', 'Tên đội', { notNull: true }), T('doi_truong', 'Đội trưởng'), I('nam_tl', 'Năm thành lập')], rows: [
      ['DT1', 'Mùa hè xanh', 'Nguyễn Hải Đăng', 2016], ['DT2', 'Áo xanh tiếp sức', 'Lê Thu Phương', 2018], ['DT3', 'Hiến máu nhân đạo', 'Trần Quốc Anh', 2015], ['DT4', 'Xanh hóa đường phố', 'Phạm Mỹ Linh', 2020], ['DT5', 'Thắp sáng ước mơ', 'Đặng Văn Toàn', 2019],
    ] },
    { name: 'tinh_nguyen_vien', label: 'Tình nguyện viên', columns: [K('ma_tnv', 'Mã TNV'), T('ho_ten', 'Họ tên', { notNull: true }), T('lop', 'Lớp'), F('ma_doi', 'Mã đội', 'doi_tn.ma_doi'), T('gioi_tinh', 'Giới tính')], rows: [
      ['N01', 'Võ Anh Thư', '11A1', 'DT1', 'Nữ'], ['N02', 'Lê Hoàng Long', '11A2', 'DT1', 'Nam'], ['N03', 'Trần Tuệ Nhi', '12A1', 'DT2', 'Nữ'], ['N04', 'Nguyễn Gia Khánh', '10A3', 'DT3', 'Nam'],
      ['N05', 'Phạm Bảo Ngọc', '11A3', 'DT4', 'Nữ'], ['N06', 'Hồ Minh Triết', '12A2', 'DT5', 'Nam'], ['N07', 'Đỗ Quỳnh Như', '10A1', 'DT2', 'Nữ'], ['N08', 'Bùi Đức Anh', '11A1', 'DT4', 'Nam'],
      ['N09', 'Mai Khánh Vy', '12A3', 'DT5', 'Nữ'], ['N10', 'Châu Tấn Phát', '11A4', 'DT3', 'Nam'],
    ] },
    { name: 'chien_dich', label: 'Chiến dịch', columns: [K('ma_cd', 'Mã chiến dịch'), T('ten_cd', 'Tên chiến dịch', { notNull: true }), T('dia_diem', 'Địa điểm'), T('ngay_bd', 'Ngày bắt đầu'), I('so_ngay', 'Số ngày')], rows: [
      ['CD1', 'Dạy học vùng cao', 'Hà Giang', '2024-07-01', 10], ['CD2', 'Tiếp sức mùa thi', 'Hà Nội', '2024-06-25', 3], ['CD3', 'Ngày hội hiến máu', 'Hà Nội', '2024-08-10', 1],
      ['CD4', 'Trồng cây ven sông', 'Hưng Yên', '2024-09-15', 2], ['CD5', 'Trung thu cho em', 'Hòa Bình', '2024-09-14', 2], ['CD6', 'Dọn rác bãi biển', 'Thanh Hóa', '2024-10-05', 1],
    ] },
    { name: 'tham_gia', label: 'Tham gia', columns: [F('ma_tnv', 'Mã TNV', 'tinh_nguyen_vien.ma_tnv', 'TEXT', true), F('ma_cd', 'Mã chiến dịch', 'chien_dich.ma_cd', 'TEXT', true), I('so_gio', 'Số giờ đóng góp'), T('danh_gia', 'Đánh giá')], rows: [
      ['N01', 'CD1', 60, 'Xuất sắc'], ['N02', 'CD1', 55, 'Tốt'], ['N03', 'CD2', 20, 'Tốt'], ['N07', 'CD2', 18, 'Khá'], ['N04', 'CD3', 6, 'Tốt'], ['N10', 'CD3', 5, 'Khá'],
      ['N05', 'CD4', 12, 'Xuất sắc'], ['N08', 'CD4', 10, 'Tốt'], ['N06', 'CD5', 14, 'Tốt'], ['N09', 'CD5', 16, 'Xuất sắc'], ['N08', 'CD6', 6, 'Khá'], ['N01', 'CD6', 7, 'Tốt'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các đội tình nguyện.', sql: 'SELECT * FROM doi_tn;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên chiến dịch, địa điểm và số ngày của tất cả chiến dịch.', sql: 'SELECT ten_cd, dia_diem, so_ngay FROM chien_dich;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các địa điểm khác nhau đã tổ chức chiến dịch (không lặp lại).', sql: 'SELECT DISTINCT dia_diem FROM chien_dich;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê họ tên và lớp của các tình nguyện viên nữ.', sql: "SELECT ho_ten, lop FROM tinh_nguyen_vien WHERE gioi_tinh = 'Nữ';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã tình nguyện viên và mã chiến dịch của các lượt tham gia được đánh giá "Xuất sắc".', sql: "SELECT ma_tnv, ma_cd FROM tham_gia WHERE danh_gia = 'Xuất sắc';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên các chiến dịch tổ chức tại "Hà Nội" kéo dài từ 2 ngày trở lên.', sql: "SELECT ten_cd FROM chien_dich WHERE dia_diem = 'Hà Nội' AND so_ngay >= 2;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã tình nguyện viên, mã chiến dịch và số giờ của các lượt tham gia có số giờ từ 15 trở lên hoặc được đánh giá "Xuất sắc".', sql: "SELECT ma_tnv, ma_cd, so_gio FROM tham_gia WHERE so_gio >= 15 OR danh_gia = 'Xuất sắc';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên đội và năm thành lập, sắp xếp theo năm thành lập tăng dần.', sql: 'SELECT ten_doi, nam_tl FROM doi_tn ORDER BY nam_tl;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên chiến dịch và ngày bắt đầu của các chiến dịch bắt đầu từ ngày "2024-08-01" trở đi, sắp xếp theo ngày bắt đầu muộn nhất trước.', sql: "SELECT ten_cd, ngay_bd FROM chien_dich WHERE ngay_bd >= '2024-08-01' ORDER BY ngay_bd DESC;", orderKeys: [[1, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên tình nguyện viên và tên đội của tình nguyện viên đó.', sql: 'SELECT t.ho_ten, d.ten_doi FROM tinh_nguyen_vien t INNER JOIN doi_tn d ON t.ma_doi = d.ma_doi;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên chiến dịch, mã tình nguyện viên và số giờ đóng góp trong từng lượt tham gia.', sql: 'SELECT c.ten_cd, g.ma_tnv, g.so_gio FROM tham_gia g INNER JOIN chien_dich c ON g.ma_cd = c.ma_cd;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên tình nguyện viên, tên chiến dịch và địa điểm của các lượt tham gia tại chiến dịch ngoài "Hà Nội".', sql: "SELECT t.ho_ten, c.ten_cd, c.dia_diem FROM tham_gia g INNER JOIN tinh_nguyen_vien t ON g.ma_tnv = t.ma_tnv INNER JOIN chien_dich c ON g.ma_cd = c.ma_cd WHERE c.dia_diem <> 'Hà Nội';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm chiến dịch mới: mã "CD99", tên "Áo ấm mùa đông", địa điểm "Lào Cai", ngày bắt đầu "2024-12-20", kéo dài 3 ngày.', sql: "INSERT INTO chien_dich (ma_cd, ten_cd, dia_diem, ngay_bd, so_ngay) VALUES ('CD99', 'Áo ấm mùa đông', 'Lào Cai', '2024-12-20', 3);" },
    { skill: 'update', level: 'TH', prompt: 'Nâng đánh giá "Khá" thành "Tốt" cho các lượt tham gia có số giờ từ 6 trở lên.', sql: "UPDATE tham_gia SET danh_gia = 'Tốt' WHERE danh_gia = 'Khá' AND so_gio >= 6;" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt tham gia có số giờ đóng góp dưới 6 giờ.', sql: 'DELETE FROM tham_gia WHERE so_gio < 6;' },
  ],
});

export const thietBi = defineDb({
  code: 'thiet_bi',
  name: 'Quản lý thiết bị trường học',
  description: 'Bộ phận thiết bị của trường quản lý phòng học/phòng chức năng, danh mục thiết bị, giáo viên và phiếu mượn thiết bị phục vụ giảng dạy. Mỗi thiết bị đặt tại một phòng; mỗi phiếu mượn ghi nhận giáo viên mượn thiết bị nào, ngày mượn và tình trạng khi trả.',
  tables: [
    { name: 'phong', label: 'Phòng', columns: [K('ma_phong', 'Mã phòng'), T('ten_phong', 'Tên phòng', { notNull: true }), T('loai_phong', 'Loại phòng'), I('tang', 'Tầng')], rows: [
      ['P101', 'Phòng học 10A1', 'Phòng học', 1], ['P201', 'Phòng Tin học 1', 'Phòng máy', 2], ['P202', 'Phòng Tin học 2', 'Phòng máy', 2], ['P301', 'Phòng Vật lí', 'Thí nghiệm', 3],
      ['P302', 'Phòng Hóa học', 'Thí nghiệm', 3], ['P001', 'Kho thiết bị', 'Kho', 0],
    ] },
    { name: 'thiet_bi', label: 'Thiết bị', columns: [K('ma_tb', 'Mã thiết bị'), T('ten_tb', 'Tên thiết bị', { notNull: true }), T('loai_tb', 'Loại thiết bị'), F('ma_phong', 'Mã phòng', 'phong.ma_phong'), I('nam_mua', 'Năm mua'), I('gia_tri', 'Giá trị (đồng)'), T('tinh_trang', 'Tình trạng')], rows: [
      ['TB01', 'Máy chiếu Epson', 'Trình chiếu', 'P101', 2019, 12000000, 'Tốt'], ['TB02', 'Máy tính để bàn số 1', 'Máy tính', 'P201', 2021, 15000000, 'Tốt'], ['TB03', 'Máy tính để bàn số 2', 'Máy tính', 'P201', 2021, 15000000, 'Hỏng'],
      ['TB04', 'Bộ thí nghiệm quang học', 'Thí nghiệm', 'P301', 2018, 8000000, 'Tốt'], ['TB05', 'Kính hiển vi', 'Thí nghiệm', 'P302', 2017, 6500000, 'Cần sửa'], ['TB06', 'Loa kéo', 'Âm thanh', 'P001', 2020, 4000000, 'Tốt'],
      ['TB07', 'Máy chiếu vật thể', 'Trình chiếu', 'P001', 2022, 9000000, 'Tốt'], ['TB08', 'Bảng tương tác', 'Trình chiếu', 'P202', 2023, 45000000, 'Tốt'], ['TB09', 'Bộ robot giáo dục', 'Máy tính', 'P202', 2023, 25000000, 'Tốt'],
      ['TB10', 'Micro không dây', 'Âm thanh', 'P001', 2016, 2500000, 'Hỏng'],
    ] },
    { name: 'giao_vien', label: 'Giáo viên', columns: [K('ma_gv', 'Mã giáo viên'), T('ho_ten', 'Họ tên', { notNull: true }), T('to_cm', 'Tổ chuyên môn')], rows: [
      ['GV01', 'Ngô Thanh Vân', 'Tin học'], ['GV02', 'Lý Quốc Khánh', 'Vật lí'], ['GV03', 'Hà Thị Liên', 'Hóa học'], ['GV04', 'Trương Minh Nhật', 'Ngữ văn'], ['GV05', 'Phó Đức Hạnh', 'Tin học'],
      ['GV06', 'Lạc Mỹ Hoa', 'Tiếng Anh'],
    ] },
    { name: 'phieu_muon', label: 'Phiếu mượn', columns: [K('ma_phieu', 'Mã phiếu', 'INTEGER'), F('ma_gv', 'Mã giáo viên', 'giao_vien.ma_gv'), F('ma_tb', 'Mã thiết bị', 'thiet_bi.ma_tb'), T('ngay_muon', 'Ngày mượn'), I('so_tiet', 'Số tiết sử dụng'), T('tt_khi_tra', 'Tình trạng khi trả')], rows: [
      [1, 'GV04', 'TB01', '2024-09-09', 2, 'Tốt'], [2, 'GV02', 'TB04', '2024-09-10', 1, 'Tốt'], [3, 'GV06', 'TB06', '2024-09-12', 2, 'Tốt'], [4, 'GV01', 'TB08', '2024-09-16', 3, 'Tốt'],
      [5, 'GV03', 'TB05', '2024-09-20', 1, 'Cần sửa'], [6, 'GV05', 'TB09', '2024-10-01', 2, 'Tốt'], [7, 'GV04', 'TB07', '2024-10-03', 1, 'Tốt'], [8, 'GV06', 'TB10', '2024-10-08', 2, 'Hỏng'],
      [9, 'GV01', 'TB09', '2024-10-15', 4, 'Tốt'], [10, 'GV02', 'TB07', '2024-10-21', 1, 'Tốt'], [11, 'GV05', 'TB08', '2024-11-04', 2, 'Tốt'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các phòng.', sql: 'SELECT * FROM phong;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên thiết bị, năm mua và tình trạng của tất cả thiết bị.', sql: 'SELECT ten_tb, nam_mua, tinh_trang FROM thiet_bi;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các loại thiết bị khác nhau (không lặp lại).', sql: 'SELECT DISTINCT loai_tb FROM thiet_bi;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê mã và tên các thiết bị đang ở tình trạng "Hỏng".', sql: "SELECT ma_tb, ten_tb FROM thiet_bi WHERE tinh_trang = 'Hỏng';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê tên thiết bị và giá trị của các thiết bị có giá trị từ 10000000 đồng trở lên.', sql: 'SELECT ten_tb, gia_tri FROM thiet_bi WHERE gia_tri >= 10000000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên các thiết bị thuộc loại "Trình chiếu" và đang ở tình trạng "Tốt".', sql: "SELECT ten_tb FROM thiet_bi WHERE loai_tb = 'Trình chiếu' AND tinh_trang = 'Tốt';" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê tên thiết bị và năm mua của các thiết bị mua trước năm 2019 hoặc không ở tình trạng "Tốt".', sql: "SELECT ten_tb, nam_mua FROM thiet_bi WHERE nam_mua < 2019 OR tinh_trang <> 'Tốt';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên thiết bị và giá trị, sắp xếp theo giá trị giảm dần.', sql: 'SELECT ten_tb, gia_tri FROM thiet_bi ORDER BY gia_tri DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã phiếu, ngày mượn và số tiết sử dụng của các phiếu mượn có từ 2 tiết trở lên, sắp xếp theo số tiết giảm dần, nếu bằng nhau thì theo ngày mượn tăng dần.', sql: 'SELECT ma_phieu, ngay_muon, so_tiet FROM phieu_muon WHERE so_tiet >= 2 ORDER BY so_tiet DESC, ngay_muon ASC;', orderKeys: [[2, 'desc'], [1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên thiết bị và tên phòng đặt thiết bị đó.', sql: 'SELECT t.ten_tb, p.ten_phong FROM thiet_bi t INNER JOIN phong p ON t.ma_phong = p.ma_phong;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã phiếu, họ tên giáo viên mượn và ngày mượn của tất cả phiếu mượn.', sql: 'SELECT m.ma_phieu, g.ho_ten, m.ngay_muon FROM phieu_muon m INNER JOIN giao_vien g ON m.ma_gv = g.ma_gv;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên giáo viên, tên thiết bị và ngày mượn của các phiếu mượn do giáo viên tổ "Tin học" thực hiện.', sql: "SELECT g.ho_ten, t.ten_tb, m.ngay_muon FROM phieu_muon m INNER JOIN giao_vien g ON m.ma_gv = g.ma_gv INNER JOIN thiet_bi t ON m.ma_tb = t.ma_tb WHERE g.to_cm = 'Tin học';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm thiết bị mới: mã "TB99", tên "Máy in laser", loại "Máy tính", đặt tại phòng "P201", năm mua 2024, giá trị 5500000, tình trạng "Tốt".', sql: "INSERT INTO thiet_bi (ma_tb, ten_tb, loai_tb, ma_phong, nam_mua, gia_tri, tinh_trang) VALUES ('TB99', 'Máy in laser', 'Máy tính', 'P201', 2024, 5500000, 'Tốt');" },
    { skill: 'update', level: 'TH', prompt: 'Chuyển tất cả các thiết bị đang ở tình trạng "Hỏng" về phòng "P001" (kho thiết bị).', sql: "UPDATE thiet_bi SET ma_phong = 'P001' WHERE tinh_trang = 'Hỏng';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các phiếu mượn có ngày mượn trước "2024-10-01".', sql: "DELETE FROM phieu_muon WHERE ngay_muon < '2024-10-01';" },
  ],
});
