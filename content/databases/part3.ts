import { defineDb, K, F, T, I } from '../lib/dbdef.js';

export const khachSan = defineDb({
  code: 'khach_san',
  name: 'Quản lý khách sạn',
  description: 'Một khách sạn quản lý loại phòng, phòng, khách lưu trú và các lượt đặt phòng. Mỗi phòng thuộc một loại phòng có giá theo đêm; mỗi lượt đặt phòng ghi nhận khách nào đặt phòng nào, ngày nhận phòng và số đêm lưu trú.',
  tables: [
    { name: 'loai_phong', label: 'Loại phòng', columns: [K('ma_loai', 'Mã loại'), T('ten_loai', 'Tên loại', { notNull: true }), I('gia_dem', 'Giá mỗi đêm (đồng)'), I('suc_chua', 'Sức chứa (người)')], rows: [
      ['LP1', 'Tiêu chuẩn', 600000, 2], ['LP2', 'Cao cấp', 900000, 2], ['LP3', 'Gia đình', 1200000, 4], ['LP4', 'Hướng biển', 1500000, 2], ['LP5', 'Tổng thống', 4500000, 4],
    ] },
    { name: 'phong', label: 'Phòng', columns: [K('so_phong', 'Số phòng', 'INTEGER'), F('ma_loai', 'Mã loại phòng', 'loai_phong.ma_loai'), I('tang', 'Tầng'), T('tinh_trang', 'Tình trạng')], rows: [
      [101, 'LP1', 1, 'Trống'], [102, 'LP1', 1, 'Đang ở'], [103, 'LP2', 1, 'Trống'], [201, 'LP2', 2, 'Đang ở'], [202, 'LP3', 2, 'Bảo trì'], [203, 'LP3', 2, 'Trống'],
      [301, 'LP4', 3, 'Đang ở'], [302, 'LP4', 3, 'Trống'], [401, 'LP5', 4, 'Trống'], [303, 'LP1', 3, 'Đang ở'],
    ] },
    { name: 'khach', label: 'Khách', columns: [K('ma_khach', 'Mã khách'), T('ho_ten', 'Họ tên', { notNull: true }), T('quoc_tich', 'Quốc tịch'), T('dien_thoai', 'Điện thoại')], rows: [
      ['KH01', 'Nguyễn Thành Nam', 'Việt Nam', '0901111222'], ['KH02', 'Emily Clark', 'Anh', '0902222333'], ['KH03', 'Trần Mỹ Hạnh', 'Việt Nam', '0903333444'], ['KH04', 'Park Ji Hoon', 'Hàn Quốc', '0904444555'],
      ['KH05', 'Lê Văn Thịnh', 'Việt Nam', '0905555666'], ['KH06', 'Tanaka Yui', 'Nhật Bản', '0906666777'], ['KH07', 'Phan Ngọc Diệp', 'Việt Nam', '0907777888'],
    ] },
    { name: 'dat_phong', label: 'Đặt phòng', columns: [K('ma_dp', 'Mã đặt phòng', 'INTEGER'), F('ma_khach', 'Mã khách', 'khach.ma_khach'), F('so_phong', 'Số phòng', 'phong.so_phong', 'INTEGER'), T('ngay_nhan', 'Ngày nhận phòng'), I('so_dem', 'Số đêm')], rows: [
      [1, 'KH01', 102, '2024-12-01', 2], [2, 'KH02', 301, '2024-12-02', 5], [3, 'KH03', 201, '2024-12-03', 1], [4, 'KH04', 303, '2024-12-03', 3],
      [5, 'KH05', 101, '2024-11-20', 2], [6, 'KH06', 302, '2024-11-25', 4], [7, 'KH01', 203, '2024-11-10', 1], [8, 'KH07', 401, '2024-11-15', 2],
      [9, 'KH03', 103, '2024-10-30', 3], [10, 'KH02', 202, '2024-10-12', 6],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các loại phòng.', sql: 'SELECT * FROM loai_phong;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên và quốc tịch của tất cả khách.', sql: 'SELECT ho_ten, quoc_tich FROM khach;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các tình trạng phòng khác nhau (không lặp lại).', sql: 'SELECT DISTINCT tinh_trang FROM phong;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê số phòng và tầng của các phòng đang ở tình trạng "Trống".', sql: "SELECT so_phong, tang FROM phong WHERE tinh_trang = 'Trống';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê tên loại phòng và giá mỗi đêm của các loại phòng có giá trên 1000000 đồng.', sql: 'SELECT ten_loai, gia_dem FROM loai_phong WHERE gia_dem > 1000000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên và số điện thoại của khách không mang quốc tịch "Việt Nam".', sql: "SELECT ho_ten, dien_thoai FROM khach WHERE quoc_tich <> 'Việt Nam';" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã đặt phòng, số phòng và số đêm của các lượt đặt phòng nhận phòng trong tháng 12 năm 2024 (từ "2024-12-01") và lưu trú từ 2 đêm trở lên.', sql: "SELECT ma_dp, so_phong, so_dem FROM dat_phong WHERE ngay_nhan >= '2024-12-01' AND so_dem >= 2;" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên loại phòng và giá mỗi đêm, sắp xếp theo giá tăng dần.', sql: 'SELECT ten_loai, gia_dem FROM loai_phong ORDER BY gia_dem;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã đặt phòng, ngày nhận phòng và số đêm, sắp xếp theo số đêm giảm dần; nếu bằng nhau thì ngày nhận phòng sớm hơn xếp trước.', sql: 'SELECT ma_dp, ngay_nhan, so_dem FROM dat_phong ORDER BY so_dem DESC, ngay_nhan ASC;', orderKeys: [[2, 'desc'], [1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê số phòng, tên loại phòng và giá mỗi đêm của từng phòng.', sql: 'SELECT p.so_phong, l.ten_loai, l.gia_dem FROM phong p INNER JOIN loai_phong l ON p.ma_loai = l.ma_loai;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã đặt phòng, họ tên khách và ngày nhận phòng của tất cả các lượt đặt phòng.', sql: 'SELECT d.ma_dp, k.ho_ten, d.ngay_nhan FROM dat_phong d INNER JOIN khach k ON d.ma_khach = k.ma_khach;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên khách, số phòng và tổng tiền phòng (số đêm × giá mỗi đêm) của từng lượt đặt phòng.', sql: 'SELECT k.ho_ten, d.so_phong, d.so_dem * l.gia_dem AS tong_tien FROM dat_phong d INNER JOIN khach k ON d.ma_khach = k.ma_khach INNER JOIN phong p ON d.so_phong = p.so_phong INNER JOIN loai_phong l ON p.ma_loai = l.ma_loai;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm khách mới: mã "KH99", họ tên "Đinh Quốc Bảo", quốc tịch "Việt Nam", điện thoại "0909999000".', sql: "INSERT INTO khach (ma_khach, ho_ten, quoc_tich, dien_thoai) VALUES ('KH99', 'Đinh Quốc Bảo', 'Việt Nam', '0909999000');" },
    { skill: 'update', level: 'TH', prompt: 'Chuyển tình trạng tất cả các phòng đang "Bảo trì" thành "Trống".', sql: "UPDATE phong SET tinh_trang = 'Trống' WHERE tinh_trang = 'Bảo trì';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt đặt phòng có ngày nhận phòng trước "2024-11-01".', sql: "DELETE FROM dat_phong WHERE ngay_nhan < '2024-11-01';" },
  ],
});

export const duLich = defineDb({
  code: 'du_lich',
  name: 'Quản lý du lịch',
  description: 'Một công ty du lịch quản lý các điểm đến, tour du lịch, hướng dẫn viên và khách đăng ký tour. Mỗi tour đến một điểm đến chính và do một hướng dẫn viên phụ trách; mỗi lượt đăng ký ghi nhận khách đăng ký tour nào, số người đi và đã thanh toán hay chưa.',
  tables: [
    { name: 'diem_den', label: 'Điểm đến', columns: [K('ma_dd', 'Mã điểm đến'), T('ten_dd', 'Tên điểm đến', { notNull: true }), T('vung', 'Vùng miền'), T('loai_hinh', 'Loại hình')], rows: [
      ['DD1', 'Vịnh Hạ Long', 'Miền Bắc', 'Biển đảo'], ['DD2', 'Sa Pa', 'Miền Bắc', 'Núi rừng'], ['DD3', 'Phố cổ Hội An', 'Miền Trung', 'Di sản'], ['DD4', 'Phong Nha', 'Miền Trung', 'Hang động'],
      ['DD5', 'Đà Lạt', 'Tây Nguyên', 'Núi rừng'], ['DD6', 'Phú Quốc', 'Miền Nam', 'Biển đảo'], ['DD7', 'Cố đô Huế', 'Miền Trung', 'Di sản'],
    ] },
    { name: 'huong_dan_vien', label: 'Hướng dẫn viên', columns: [K('ma_hdv', 'Mã HDV'), T('ho_ten', 'Họ tên', { notNull: true }), T('ngoai_ngu', 'Ngoại ngữ'), I('so_nam', 'Số năm kinh nghiệm')], rows: [
      ['H01', 'Tống Minh Đức', 'Tiếng Anh', 8], ['H02', 'Lạc Thu Phương', 'Tiếng Hàn', 4], ['H03', 'Chu Văn Hòa', 'Tiếng Anh', 12], ['H04', 'Ninh Bảo Châu', 'Tiếng Nhật', 6], ['H05', 'Doãn Quốc Trung', 'Tiếng Pháp', 3],
    ] },
    { name: 'tour', label: 'Tour', columns: [K('ma_tour', 'Mã tour'), T('ten_tour', 'Tên tour', { notNull: true }), F('ma_dd', 'Mã điểm đến', 'diem_den.ma_dd'), F('ma_hdv', 'Mã HDV', 'huong_dan_vien.ma_hdv'), I('so_ngay', 'Số ngày'), I('gia', 'Giá mỗi người (đồng)'), T('ngay_kh', 'Ngày khởi hành')], rows: [
      ['T01', 'Hạ Long – Kỳ quan thiên nhiên', 'DD1', 'H01', 2, 2500000, '2024-12-20'], ['T02', 'Sa Pa mùa mây', 'DD2', 'H03', 3, 3200000, '2024-12-15'], ['T03', 'Hội An đêm rằm', 'DD3', 'H02', 3, 3800000, '2025-01-10'],
      ['T04', 'Khám phá Phong Nha', 'DD4', 'H03', 4, 5200000, '2025-02-05'], ['T05', 'Đà Lạt ngàn hoa', 'DD5', 'H04', 3, 3500000, '2024-12-28'], ['T06', 'Phú Quốc đảo ngọc', 'DD6', 'H01', 4, 6500000, '2025-01-20'],
      ['T07', 'Huế mộng mơ', 'DD7', 'H05', 2, 2800000, '2025-03-01'], ['T08', 'Hạ Long – Cát Bà', 'DD1', 'H04', 3, 4100000, '2025-04-10'],
    ] },
    { name: 'dang_ky', label: 'Đăng ký', columns: [K('ma_dk', 'Mã đăng ký', 'INTEGER'), F('ma_tour', 'Mã tour', 'tour.ma_tour'), T('ten_khach', 'Tên khách'), I('so_nguoi', 'Số người'), T('thanh_toan', 'Đã thanh toán (Có/Chưa)')], rows: [
      [1, 'T01', 'Gia đình anh Tuấn', 4, 'Có'], [2, 'T01', 'Chị Mai Lan', 2, 'Có'], [3, 'T02', 'Lớp 11A1 cựu', 15, 'Chưa'], [4, 'T03', 'Ông Peter', 2, 'Có'],
      [5, 'T04', 'Nhóm phượt Hà Nội', 6, 'Chưa'], [6, 'T05', 'Cô Hồng Vân', 3, 'Có'], [7, 'T06', 'Gia đình chị Hà', 5, 'Chưa'], [8, 'T02', 'Bạn Khánh', 1, 'Có'],
      [9, 'T07', 'Đoàn hưu trí', 12, 'Có'], [10, 'T08', 'Anh Quang', 2, 'Chưa'], [11, 'T05', 'Nhóm sinh viên', 8, 'Chưa'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các điểm đến.', sql: 'SELECT * FROM diem_den;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên tour, số ngày và giá của tất cả các tour.', sql: 'SELECT ten_tour, so_ngay, gia FROM tour;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các ngoại ngữ khác nhau mà hướng dẫn viên sử dụng (không lặp lại).', sql: 'SELECT DISTINCT ngoai_ngu FROM huong_dan_vien;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên các điểm đến thuộc "Miền Trung".', sql: "SELECT ten_dd FROM diem_den WHERE vung = 'Miền Trung';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê tên tour và giá của các tour có giá dưới 3500000 đồng.', sql: 'SELECT ten_tour, gia FROM tour WHERE gia < 3500000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên khách và số người của các lượt đăng ký chưa thanh toán và có từ 5 người trở lên.', sql: "SELECT ten_khach, so_nguoi FROM dang_ky WHERE thanh_toan = 'Chưa' AND so_nguoi >= 5;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê tên tour có thời gian từ 3 ngày trở lên và khởi hành trong năm 2025 (ngày khởi hành từ "2025-01-01").', sql: "SELECT ten_tour FROM tour WHERE so_ngay >= 3 AND ngay_kh >= '2025-01-01';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê họ tên hướng dẫn viên và số năm kinh nghiệm, sắp xếp theo số năm kinh nghiệm giảm dần.', sql: 'SELECT ho_ten, so_nam FROM huong_dan_vien ORDER BY so_nam DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên tour và ngày khởi hành của các tour có giá từ 3000000 đồng trở lên, sắp xếp theo ngày khởi hành sớm nhất trước.', sql: 'SELECT ten_tour, ngay_kh FROM tour WHERE gia >= 3000000 ORDER BY ngay_kh;', orderKeys: [[1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên tour và tên điểm đến của từng tour.', sql: 'SELECT t.ten_tour, d.ten_dd FROM tour t INNER JOIN diem_den d ON t.ma_dd = d.ma_dd;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên tour và họ tên hướng dẫn viên phụ trách tour đó.', sql: 'SELECT t.ten_tour, h.ho_ten FROM tour t INNER JOIN huong_dan_vien h ON t.ma_hdv = h.ma_hdv;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê tên khách, tên tour và tổng tiền phải trả (số người × giá tour) của các lượt đăng ký chưa thanh toán.', sql: "SELECT d.ten_khach, t.ten_tour, d.so_nguoi * t.gia AS tong_tien FROM dang_ky d INNER JOIN tour t ON d.ma_tour = t.ma_tour WHERE d.thanh_toan = 'Chưa';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm hướng dẫn viên mới: mã "H99", họ tên "Mẫn Thị Tuyết", ngoại ngữ "Tiếng Trung", 2 năm kinh nghiệm.', sql: "INSERT INTO huong_dan_vien (ma_hdv, ho_ten, ngoai_ngu, so_nam) VALUES ('H99', 'Mẫn Thị Tuyết', 'Tiếng Trung', 2);" },
    { skill: 'update', level: 'TH', prompt: 'Giảm 200000 đồng giá của tất cả các tour đến điểm đến có mã "DD1".', sql: "UPDATE tour SET gia = gia - 200000 WHERE ma_dd = 'DD1';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt đăng ký chưa thanh toán của tour "T05".', sql: "DELETE FROM dang_ky WHERE ma_tour = 'T05' AND thanh_toan = 'Chưa';" },
  ],
});

export const nhanVien = defineDb({
  code: 'nhan_vien',
  name: 'Quản lý nhân viên',
  description: 'Một công ty phần mềm quản lý phòng ban, nhân viên, các dự án và việc phân công nhân viên vào dự án. Mỗi nhân viên thuộc một phòng ban; một nhân viên có thể tham gia nhiều dự án với vai trò và số giờ làm khác nhau.',
  tables: [
    { name: 'phong_ban', label: 'Phòng ban', columns: [K('ma_pb', 'Mã phòng ban'), T('ten_pb', 'Tên phòng ban', { notNull: true }), T('dia_diem', 'Địa điểm')], rows: [
      ['PB1', 'Kỹ thuật', 'Tầng 5'], ['PB2', 'Kinh doanh', 'Tầng 3'], ['PB3', 'Nhân sự', 'Tầng 2'], ['PB4', 'Kế toán', 'Tầng 2'], ['PB5', 'Thiết kế', 'Tầng 4'],
    ] },
    { name: 'nhan_vien', label: 'Nhân viên', columns: [K('ma_nv', 'Mã nhân viên'), T('ho_ten', 'Họ tên', { notNull: true }), T('gioi_tinh', 'Giới tính'), F('ma_pb', 'Mã phòng ban', 'phong_ban.ma_pb'), I('luong', 'Lương tháng (đồng)'), T('ngay_vao_lam', 'Ngày vào làm')], rows: [
      ['NV01', 'Phùng Văn Khải', 'Nam', 'PB1', 25000000, '2018-03-01'], ['NV02', 'Nông Thị Hồng', 'Nữ', 'PB1', 18000000, '2021-07-15'], ['NV03', 'Lại Quốc Cường', 'Nam', 'PB2', 15000000, '2020-01-10'],
      ['NV04', 'Thái Mỹ Lệ', 'Nữ', 'PB2', 22000000, '2017-05-20'], ['NV05', 'Viên Đức Thắng', 'Nam', 'PB3', 12000000, '2022-09-01'], ['NV06', 'Kha Ngọc Trâm', 'Nữ', 'PB4', 14000000, '2019-11-11'],
      ['NV07', 'Giáp Văn Sang', 'Nam', 'PB1', 30000000, '2015-02-02'], ['NV08', 'Ngụy Thu Uyên', 'Nữ', 'PB5', 16000000, '2023-04-03'], ['NV09', 'Trang Minh Luân', 'Nam', 'PB5', 19000000, '2020-08-08'],
      ['NV10', 'Đàm Thị Vân', 'Nữ', 'PB3', 13000000, '2021-12-01'],
    ] },
    { name: 'du_an', label: 'Dự án', columns: [K('ma_da', 'Mã dự án'), T('ten_da', 'Tên dự án', { notNull: true }), I('ngan_sach', 'Ngân sách (triệu đồng)'), T('trang_thai', 'Trạng thái')], rows: [
      ['DA1', 'Ứng dụng học tập trực tuyến', 800, 'Đang thực hiện'], ['DA2', 'Website bán hàng', 350, 'Hoàn thành'], ['DA3', 'Phần mềm quản lý trường học', 1200, 'Đang thực hiện'],
      ['DA4', 'Hệ thống chấm công', 200, 'Tạm dừng'], ['DA5', 'Ứng dụng đặt xe', 950, 'Lên kế hoạch'],
    ] },
    { name: 'phan_cong', label: 'Phân công', columns: [F('ma_nv', 'Mã nhân viên', 'nhan_vien.ma_nv', 'TEXT', true), F('ma_da', 'Mã dự án', 'du_an.ma_da', 'TEXT', true), T('vai_tro', 'Vai trò'), I('so_gio', 'Số giờ làm')], rows: [
      ['NV01', 'DA1', 'Trưởng dự án', 320], ['NV02', 'DA1', 'Lập trình viên', 280], ['NV07', 'DA3', 'Trưởng dự án', 400], ['NV02', 'DA3', 'Lập trình viên', 150], ['NV09', 'DA3', 'Thiết kế', 120],
      ['NV08', 'DA2', 'Thiết kế', 90], ['NV01', 'DA2', 'Lập trình viên', 160], ['NV03', 'DA2', 'Kinh doanh', 60], ['NV04', 'DA5', 'Kinh doanh', 40], ['NV07', 'DA4', 'Lập trình viên', 75],
      ['NV06', 'DA3', 'Kế toán', 30], ['NV09', 'DA1', 'Thiết kế', 110],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các phòng ban.', sql: 'SELECT * FROM phong_ban;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên và lương tháng của tất cả nhân viên.', sql: 'SELECT ho_ten, luong FROM nhan_vien;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê họ tên nhân viên và lương năm (lương tháng × 12), đặt tên cột thứ hai là luong_nam.', sql: 'SELECT ho_ten, luong * 12 AS luong_nam FROM nhan_vien;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê họ tên các nhân viên thuộc phòng ban có mã "PB1".', sql: "SELECT ho_ten FROM nhan_vien WHERE ma_pb = 'PB1';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê tên dự án và ngân sách của các dự án có ngân sách từ 800 triệu đồng trở lên.', sql: 'SELECT ten_da, ngan_sach FROM du_an WHERE ngan_sach >= 800;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên và lương của các nhân viên nữ có lương trên 15000000 đồng.', sql: "SELECT ho_ten, luong FROM nhan_vien WHERE gioi_tinh = 'Nữ' AND luong > 15000000;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và ngày vào làm của các nhân viên vào làm trước năm 2020 (trước "2020-01-01") hoặc thuộc phòng "PB5".', sql: "SELECT ho_ten, ngay_vao_lam FROM nhan_vien WHERE ngay_vao_lam < '2020-01-01' OR ma_pb = 'PB5';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê họ tên và lương của nhân viên, sắp xếp theo lương giảm dần.', sql: 'SELECT ho_ten, luong FROM nhan_vien ORDER BY luong DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê họ tên và ngày vào làm của các nhân viên nam, sắp xếp theo ngày vào làm (người vào làm sớm nhất đứng đầu).', sql: "SELECT ho_ten, ngay_vao_lam FROM nhan_vien WHERE gioi_tinh = 'Nam' ORDER BY ngay_vao_lam;", orderKeys: [[1, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên nhân viên và tên phòng ban của nhân viên đó.', sql: 'SELECT n.ho_ten, p.ten_pb FROM nhan_vien n INNER JOIN phong_ban p ON n.ma_pb = p.ma_pb;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên dự án, mã nhân viên và vai trò trong tất cả các phân công.', sql: 'SELECT d.ten_da, c.ma_nv, c.vai_tro FROM phan_cong c INNER JOIN du_an d ON c.ma_da = d.ma_da;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên nhân viên, tên dự án và số giờ làm của các phân công thuộc dự án đang ở trạng thái "Đang thực hiện".', sql: "SELECT n.ho_ten, d.ten_da, c.so_gio FROM phan_cong c INNER JOIN nhan_vien n ON c.ma_nv = n.ma_nv INNER JOIN du_an d ON c.ma_da = d.ma_da WHERE d.trang_thai = 'Đang thực hiện';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm dự án mới: mã "DA99", tên "Chatbot hỗ trợ học sinh", ngân sách 500 triệu, trạng thái "Lên kế hoạch".', sql: "INSERT INTO du_an (ma_da, ten_da, ngan_sach, trang_thai) VALUES ('DA99', 'Chatbot hỗ trợ học sinh', 500, 'Lên kế hoạch');" },
    { skill: 'update', level: 'VD', prompt: 'Tăng lương thêm 10% cho tất cả nhân viên thuộc phòng "PB3".', sql: "UPDATE nhan_vien SET luong = luong * 1.1 WHERE ma_pb = 'PB3';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các phân công có số giờ làm dưới 50 giờ.', sql: 'DELETE FROM phan_cong WHERE so_gio < 50;' },
  ],
});

export const dienThoai = defineDb({
  code: 'dien_thoai',
  name: 'Quản lý cửa hàng điện thoại',
  description: 'Một cửa hàng điện thoại di động quản lý hãng sản xuất, mẫu điện thoại, khách hàng và các giao dịch bán hàng. Mỗi mẫu điện thoại thuộc một hãng; mỗi giao dịch ghi nhận khách mua mẫu nào, số lượng, ngày bán và thời hạn bảo hành.',
  tables: [
    { name: 'hang_sx', label: 'Hãng sản xuất', columns: [K('ma_hang', 'Mã hãng'), T('ten_hang', 'Tên hãng', { notNull: true }), T('quoc_gia', 'Quốc gia')], rows: [
      ['H1', 'Sao Việt', 'Việt Nam'], ['H2', 'Galaxia', 'Hàn Quốc'], ['H3', 'Pineapple', 'Mỹ'], ['H4', 'Xinmi', 'Trung Quốc'], ['H5', 'Nokita', 'Phần Lan'],
    ] },
    { name: 'mau_dt', label: 'Mẫu điện thoại', columns: [K('ma_mau', 'Mã mẫu'), T('ten_mau', 'Tên mẫu', { notNull: true }), F('ma_hang', 'Mã hãng', 'hang_sx.ma_hang'), I('ram', 'RAM (GB)'), I('bo_nho', 'Bộ nhớ (GB)'), I('gia', 'Giá bán (đồng)')], rows: [
      ['M01', 'SV Lite', 'H1', 4, 64, 3490000], ['M02', 'SV Pro', 'H1', 8, 256, 7990000], ['M03', 'Galaxia A5', 'H2', 6, 128, 6490000], ['M04', 'Galaxia S9', 'H2', 12, 512, 22990000],
      ['M05', 'Pineapple 15', 'H3', 6, 128, 19990000], ['M06', 'Pineapple 15 Max', 'H3', 8, 256, 29990000], ['M07', 'Xinmi Note 12', 'H4', 8, 128, 5290000], ['M08', 'Xinmi 13T', 'H4', 12, 256, 11990000],
      ['M09', 'Nokita C3', 'H5', 3, 32, 2190000], ['M10', 'Nokita G60', 'H5', 4, 128, 4590000],
    ] },
    { name: 'khach_hang', label: 'Khách hàng', columns: [K('ma_kh', 'Mã khách hàng'), T('ho_ten', 'Họ tên', { notNull: true }), T('dien_thoai', 'Điện thoại'), T('hang_tv', 'Hạng thành viên')], rows: [
      ['K01', 'Trịnh Thanh Sơn', '0981000001', 'Vàng'], ['K02', 'Lê Hoài Thương', '0981000002', 'Bạc'], ['K03', 'Quan Đức Mạnh', '0981000003', 'Thường'], ['K04', 'Hầu Thị Xuân', '0981000004', 'Kim cương'],
      ['K05', 'Lộc Văn Tài', '0981000005', 'Thường'], ['K06', 'Cấn Mỹ Dung', '0981000006', 'Bạc'], ['K07', 'Mông Quốc Việt', '0981000007', 'Vàng'],
    ] },
    { name: 'giao_dich', label: 'Giao dịch', columns: [K('ma_gd', 'Mã giao dịch', 'INTEGER'), F('ma_kh', 'Mã khách hàng', 'khach_hang.ma_kh'), F('ma_mau', 'Mã mẫu', 'mau_dt.ma_mau'), I('so_luong', 'Số lượng'), T('ngay_ban', 'Ngày bán'), I('bao_hanh', 'Bảo hành (tháng)')], rows: [
      [1, 'K01', 'M05', 1, '2024-09-02', 12], [2, 'K02', 'M03', 1, '2024-09-05', 12], [3, 'K03', 'M09', 2, '2024-09-10', 6], [4, 'K04', 'M06', 2, '2024-09-15', 24],
      [5, 'K05', 'M07', 1, '2024-09-20', 18], [6, 'K01', 'M01', 1, '2024-10-01', 12], [7, 'K06', 'M10', 1, '2024-10-03', 12], [8, 'K07', 'M08', 1, '2024-10-10', 18],
      [9, 'K04', 'M04', 1, '2024-10-12', 24], [10, 'K02', 'M02', 1, '2024-10-20', 12], [11, 'K03', 'M07', 1, '2024-11-02', 18], [12, 'K05', 'M09', 3, '2024-11-05', 6],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các hãng sản xuất.', sql: 'SELECT * FROM hang_sx;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên mẫu, RAM và bộ nhớ của tất cả mẫu điện thoại.', sql: 'SELECT ten_mau, ram, bo_nho FROM mau_dt;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các hạng thành viên khác nhau của khách hàng (không lặp lại).', sql: 'SELECT DISTINCT hang_tv FROM khach_hang;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên mẫu và giá của các mẫu điện thoại có RAM từ 8 GB trở lên.', sql: 'SELECT ten_mau, gia FROM mau_dt WHERE ram >= 8;' },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã giao dịch và ngày bán của các giao dịch có thời hạn bảo hành 24 tháng.', sql: 'SELECT ma_gd, ngay_ban FROM giao_dich WHERE bao_hanh = 24;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên mẫu điện thoại có giá từ 5000000 đến 12000000 đồng (tính cả hai đầu).', sql: 'SELECT ten_mau FROM mau_dt WHERE gia BETWEEN 5000000 AND 12000000;' },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và số điện thoại của các khách hàng hạng "Vàng" hoặc "Kim cương".', sql: "SELECT ho_ten, dien_thoai FROM khach_hang WHERE hang_tv IN ('Vàng', 'Kim cương');" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên mẫu và giá, sắp xếp theo giá tăng dần.', sql: 'SELECT ten_mau, gia FROM mau_dt ORDER BY gia;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên mẫu, bộ nhớ và giá của các mẫu có bộ nhớ từ 128 GB trở lên, sắp xếp theo bộ nhớ giảm dần, nếu bằng nhau thì theo giá tăng dần.', sql: 'SELECT ten_mau, bo_nho, gia FROM mau_dt WHERE bo_nho >= 128 ORDER BY bo_nho DESC, gia ASC;', orderKeys: [[1, 'desc'], [2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên mẫu điện thoại và tên hãng sản xuất của mẫu đó.', sql: 'SELECT m.ten_mau, h.ten_hang FROM mau_dt m INNER JOIN hang_sx h ON m.ma_hang = h.ma_hang;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã giao dịch, họ tên khách hàng và ngày bán của tất cả các giao dịch.', sql: 'SELECT g.ma_gd, k.ho_ten, g.ngay_ban FROM giao_dich g INNER JOIN khach_hang k ON g.ma_kh = k.ma_kh;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên khách hàng, tên mẫu điện thoại và thành tiền (số lượng × giá) của các giao dịch mua điện thoại do hãng có quốc gia "Hàn Quốc" sản xuất.', sql: "SELECT k.ho_ten, m.ten_mau, g.so_luong * m.gia AS thanh_tien FROM giao_dich g INNER JOIN khach_hang k ON g.ma_kh = k.ma_kh INNER JOIN mau_dt m ON g.ma_mau = m.ma_mau INNER JOIN hang_sx h ON m.ma_hang = h.ma_hang WHERE h.quoc_gia = 'Hàn Quốc';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm mẫu điện thoại mới: mã "M99", tên "SV Max", hãng "H1", RAM 12 GB, bộ nhớ 256 GB, giá 9990000.', sql: "INSERT INTO mau_dt (ma_mau, ten_mau, ma_hang, ram, bo_nho, gia) VALUES ('M99', 'SV Max', 'H1', 12, 256, 9990000);" },
    { skill: 'update', level: 'TH', prompt: 'Nâng hạng thành viên của tất cả khách hàng hạng "Bạc" lên hạng "Vàng".', sql: "UPDATE khach_hang SET hang_tv = 'Vàng' WHERE hang_tv = 'Bạc';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các giao dịch có thời hạn bảo hành dưới 12 tháng.', sql: 'DELETE FROM giao_dich WHERE bao_hanh < 12;' },
  ],
});

export const phuongTien = defineDb({
  code: 'phuong_tien',
  name: 'Quản lý phương tiện giao thông',
  description: 'Phòng cảnh sát giao thông quản lý chủ phương tiện, phương tiện đã đăng ký, các lỗi vi phạm và biên bản xử phạt. Mỗi phương tiện thuộc một chủ sở hữu; mỗi biên bản ghi nhận phương tiện vi phạm lỗi nào, ngày lập và đã nộp phạt hay chưa.',
  tables: [
    { name: 'chu_xe', label: 'Chủ xe', columns: [K('ma_cx', 'Mã chủ xe'), T('ho_ten', 'Họ tên', { notNull: true }), T('quan_huyen', 'Quận/huyện'), I('nam_sinh', 'Năm sinh')], rows: [
      ['C01', 'Hà Văn Long', 'Cầu Giấy', 1980], ['C02', 'Đoàn Thị Hiền', 'Đống Đa', 1992], ['C03', 'Khổng Minh Tuấn', 'Hà Đông', 1975], ['C04', 'Lương Bích Thủy', 'Cầu Giấy', 1988],
      ['C05', 'Tiêu Quang Hưng', 'Long Biên', 2000], ['C06', 'Thân Thị Lụa', 'Đống Đa', 1969], ['C07', 'Mạch Văn Tú', 'Hoàng Mai', 1995],
    ] },
    { name: 'phuong_tien', label: 'Phương tiện', columns: [K('bien_so', 'Biển số'), F('ma_cx', 'Mã chủ xe', 'chu_xe.ma_cx'), T('loai_xe', 'Loại xe'), T('hang_xe', 'Hãng xe'), I('nam_sx', 'Năm sản xuất'), T('mau_son', 'Màu sơn')], rows: [
      ['29A-123.45', 'C01', 'Ô tô', 'Toyota', 2019, 'Trắng'], ['29B1-678.90', 'C02', 'Xe máy', 'Honda', 2021, 'Đỏ'], ['29C-246.80', 'C03', 'Xe tải', 'Hyundai', 2016, 'Xanh'],
      ['29A-135.79', 'C04', 'Ô tô', 'Kia', 2022, 'Đen'], ['29E1-111.22', 'C05', 'Xe máy', 'Yamaha', 2023, 'Đen'], ['29A-999.88', 'C06', 'Ô tô', 'VinFast', 2023, 'Xanh'],
      ['29F1-333.44', 'C07', 'Xe máy', 'Honda', 2018, 'Trắng'], ['29A-555.66', 'C01', 'Ô tô', 'Mazda', 2020, 'Đỏ'], ['29B2-777.11', 'C04', 'Xe máy', 'Piaggio', 2017, 'Trắng'],
    ] },
    { name: 'loi_vi_pham', label: 'Lỗi vi phạm', columns: [K('ma_loi', 'Mã lỗi'), T('ten_loi', 'Tên lỗi', { notNull: true }), I('muc_phat', 'Mức phạt (đồng)')], rows: [
      ['L1', 'Vượt đèn đỏ', 4000000], ['L2', 'Không đội mũ bảo hiểm', 400000], ['L3', 'Chạy quá tốc độ', 3000000], ['L4', 'Đỗ xe sai quy định', 800000],
      ['L5', 'Đi ngược chiều', 1000000], ['L6', 'Sử dụng điện thoại khi lái xe', 2000000],
    ] },
    { name: 'bien_ban', label: 'Biên bản', columns: [K('ma_bb', 'Mã biên bản', 'INTEGER'), F('bien_so', 'Biển số', 'phuong_tien.bien_so'), F('ma_loi', 'Mã lỗi', 'loi_vi_pham.ma_loi'), T('ngay_lap', 'Ngày lập'), T('da_nop', 'Đã nộp phạt (Có/Chưa)')], rows: [
      [1, '29A-123.45', 'L1', '2024-08-12', 'Có'], [2, '29B1-678.90', 'L2', '2024-08-20', 'Có'], [3, '29C-246.80', 'L3', '2024-09-01', 'Chưa'], [4, '29A-135.79', 'L4', '2024-09-05', 'Có'],
      [5, '29E1-111.22', 'L5', '2024-09-18', 'Chưa'], [6, '29A-999.88', 'L6', '2024-10-02', 'Chưa'], [7, '29F1-333.44', 'L2', '2024-10-10', 'Có'], [8, '29A-555.66', 'L3', '2024-10-21', 'Có'],
      [9, '29A-123.45', 'L4', '2024-11-03', 'Chưa'], [10, '29B2-777.11', 'L1', '2024-11-15', 'Chưa'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các lỗi vi phạm.', sql: 'SELECT * FROM loi_vi_pham;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê biển số, loại xe và hãng xe của tất cả phương tiện.', sql: 'SELECT bien_so, loai_xe, hang_xe FROM phuong_tien;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các hãng xe khác nhau có trong bảng phuong_tien (không lặp lại).', sql: 'SELECT DISTINCT hang_xe FROM phuong_tien;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê biển số và hãng xe của các phương tiện là "Ô tô".', sql: "SELECT bien_so, hang_xe FROM phuong_tien WHERE loai_xe = 'Ô tô';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã biên bản, biển số của các biên bản chưa nộp phạt.', sql: "SELECT ma_bb, bien_so FROM bien_ban WHERE da_nop = 'Chưa';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê biển số và năm sản xuất của các xe máy sản xuất từ năm 2020 trở về sau.', sql: "SELECT bien_so, nam_sx FROM phuong_tien WHERE loai_xe = 'Xe máy' AND nam_sx >= 2020;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và quận/huyện của các chủ xe ở "Cầu Giấy" hoặc "Đống Đa" sinh từ năm 1985 trở về sau.', sql: "SELECT ho_ten, quan_huyen FROM chu_xe WHERE (quan_huyen = 'Cầu Giấy' OR quan_huyen = 'Đống Đa') AND nam_sinh >= 1985;" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên lỗi và mức phạt, sắp xếp theo mức phạt giảm dần.', sql: 'SELECT ten_loi, muc_phat FROM loi_vi_pham ORDER BY muc_phat DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê biển số, hãng xe và năm sản xuất của các ô tô, sắp xếp theo năm sản xuất tăng dần.', sql: "SELECT bien_so, hang_xe, nam_sx FROM phuong_tien WHERE loai_xe = 'Ô tô' ORDER BY nam_sx;", orderKeys: [[2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê biển số xe và họ tên chủ xe của từng phương tiện.', sql: 'SELECT p.bien_so, c.ho_ten FROM phuong_tien p INNER JOIN chu_xe c ON p.ma_cx = c.ma_cx;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã biên bản, tên lỗi và mức phạt của tất cả các biên bản.', sql: 'SELECT b.ma_bb, l.ten_loi, l.muc_phat FROM bien_ban b INNER JOIN loi_vi_pham l ON b.ma_loi = l.ma_loi;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên chủ xe, biển số và tên lỗi của các biên bản chưa nộp phạt.', sql: "SELECT c.ho_ten, b.bien_so, l.ten_loi FROM bien_ban b INNER JOIN phuong_tien p ON b.bien_so = p.bien_so INNER JOIN chu_xe c ON p.ma_cx = c.ma_cx INNER JOIN loi_vi_pham l ON b.ma_loi = l.ma_loi WHERE b.da_nop = 'Chưa';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm lỗi vi phạm mới: mã "L99", tên "Chở quá số người quy định", mức phạt 600000.', sql: "INSERT INTO loi_vi_pham (ma_loi, ten_loi, muc_phat) VALUES ('L99', 'Chở quá số người quy định', 600000);" },
    { skill: 'update', level: 'TH', prompt: 'Cập nhật trạng thái đã nộp phạt ("Có") cho tất cả các biên bản lập trước ngày "2024-10-01".', sql: "UPDATE bien_ban SET da_nop = 'Có' WHERE ngay_lap < '2024-10-01';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các biên bản đã nộp phạt.', sql: "DELETE FROM bien_ban WHERE da_nop = 'Có';" },
  ],
});
