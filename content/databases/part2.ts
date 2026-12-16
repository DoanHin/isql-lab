import { defineDb, K, F, T, I } from '../lib/dbdef.js';

export const rapPhim = defineDb({
  code: 'rap_phim',
  name: 'Quản lý rạp chiếu phim',
  description: 'Một rạp chiếu phim quản lý danh sách phim, phòng chiếu, các suất chiếu và vé đã bán. Mỗi suất chiếu chiếu một phim tại một phòng vào một ngày giờ cụ thể; mỗi vé thuộc một suất chiếu và ghi số ghế, giá vé.',
  tables: [
    { name: 'phim', label: 'Phim', columns: [K('ma_phim', 'Mã phim'), T('ten_phim', 'Tên phim', { notNull: true }), T('the_loai', 'Thể loại'), I('thoi_luong', 'Thời lượng (phút)'), I('do_tuoi', 'Độ tuổi tối thiểu'), T('quoc_gia', 'Quốc gia')], rows: [
      ['P01', 'Biển lửa', 'Hành động', 125, 16, 'Mỹ'], ['P02', 'Ngôi nhà nhỏ', 'Gia đình', 98, 0, 'Việt Nam'], ['P03', 'Bí ẩn hang sâu', 'Phiêu lưu', 110, 13, 'Hàn Quốc'],
      ['P04', 'Chú mèo thông thái', 'Hoạt hình', 90, 0, 'Nhật Bản'], ['P05', 'Đêm không ngủ', 'Kinh dị', 105, 18, 'Thái Lan'], ['P06', 'Mùa hoa gạo', 'Tình cảm', 115, 13, 'Việt Nam'],
      ['P07', 'Siêu robot', 'Khoa học viễn tưởng', 132, 13, 'Mỹ'], ['P08', 'Bóng đá học đường', 'Gia đình', 95, 0, 'Việt Nam'],
    ] },
    { name: 'phong_chieu', label: 'Phòng chiếu', columns: [K('ma_phong', 'Mã phòng'), T('ten_phong', 'Tên phòng', { notNull: true }), I('so_ghe', 'Số ghế'), T('loai_phong', 'Loại phòng')], rows: [
      ['PC1', 'Phòng 1', 120, '2D'], ['PC2', 'Phòng 2', 100, '3D'], ['PC3', 'Phòng 3', 80, '2D'], ['PC4', 'Phòng IMAX', 150, 'IMAX'], ['PC5', 'Phòng VIP', 40, 'VIP'],
    ] },
    { name: 'suat_chieu', label: 'Suất chiếu', columns: [K('ma_suat', 'Mã suất chiếu'), F('ma_phim', 'Mã phim', 'phim.ma_phim'), F('ma_phong', 'Mã phòng', 'phong_chieu.ma_phong'), T('ngay_chieu', 'Ngày chiếu'), T('gio_chieu', 'Giờ chiếu')], rows: [
      ['SC01', 'P01', 'PC4', '2024-11-01', '19:00'], ['SC02', 'P02', 'PC1', '2024-11-01', '09:00'], ['SC03', 'P04', 'PC3', '2024-11-01', '14:30'], ['SC04', 'P05', 'PC2', '2024-11-01', '21:30'],
      ['SC05', 'P06', 'PC5', '2024-11-02', '20:00'], ['SC06', 'P07', 'PC4', '2024-11-02', '18:00'], ['SC07', 'P03', 'PC1', '2024-11-02', '15:00'], ['SC08', 'P08', 'PC3', '2024-11-03', '10:00'],
      ['SC09', 'P01', 'PC2', '2024-11-03', '20:30'], ['SC10', 'P04', 'PC1', '2024-11-03', '08:30'],
    ] },
    { name: 've', label: 'Vé', columns: [K('ma_ve', 'Mã vé', 'INTEGER'), F('ma_suat', 'Mã suất chiếu', 'suat_chieu.ma_suat'), T('so_ghe', 'Số ghế'), I('gia_ve', 'Giá vé (đồng)'), T('hinh_thuc', 'Hình thức mua')], rows: [
      [1, 'SC01', 'F10', 150000, 'Online'], [2, 'SC01', 'F11', 150000, 'Online'], [3, 'SC02', 'C05', 60000, 'Tại quầy'], [4, 'SC03', 'D02', 70000, 'Online'],
      [5, 'SC04', 'H08', 90000, 'Tại quầy'], [6, 'SC05', 'A01', 250000, 'Online'], [7, 'SC05', 'A02', 250000, 'Online'], [8, 'SC06', 'G12', 160000, 'Tại quầy'],
      [9, 'SC07', 'E07', 75000, 'Online'], [10, 'SC08', 'B03', 55000, 'Tại quầy'], [11, 'SC09', 'D09', 95000, 'Online'], [12, 'SC10', 'C01', 50000, 'Tại quầy'],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các phòng chiếu.', sql: 'SELECT * FROM phong_chieu;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên phim và thời lượng của tất cả các phim.', sql: 'SELECT ten_phim, thoi_luong FROM phim;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các quốc gia sản xuất phim khác nhau (không lặp lại).', sql: 'SELECT DISTINCT quoc_gia FROM phim;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên các phim của "Việt Nam".', sql: "SELECT ten_phim FROM phim WHERE quoc_gia = 'Việt Nam';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã vé, số ghế và giá vé của các vé có giá từ 100000 đồng trở lên.', sql: 'SELECT ma_ve, so_ghe, gia_ve FROM ve WHERE gia_ve >= 100000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên phim có độ tuổi tối thiểu bằng 0 và thời lượng dưới 100 phút (phù hợp cho trẻ em).', sql: 'SELECT ten_phim FROM phim WHERE do_tuoi = 0 AND thoi_luong < 100;' },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã suất chiếu và giờ chiếu của các suất chiếu ngày "2024-11-01" diễn ra từ 19:00 trở đi.', sql: "SELECT ma_suat, gio_chieu FROM suat_chieu WHERE ngay_chieu = '2024-11-01' AND gio_chieu >= '19:00';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên phim và thời lượng, sắp xếp theo thời lượng giảm dần.', sql: 'SELECT ten_phim, thoi_luong FROM phim ORDER BY thoi_luong DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên phòng, loại phòng và số ghế của các phòng có từ 80 ghế trở lên, sắp xếp theo số ghế tăng dần.', sql: 'SELECT ten_phong, loai_phong, so_ghe FROM phong_chieu WHERE so_ghe >= 80 ORDER BY so_ghe;', orderKeys: [[2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã suất chiếu, tên phim và ngày chiếu của tất cả suất chiếu.', sql: 'SELECT s.ma_suat, p.ten_phim, s.ngay_chieu FROM suat_chieu s INNER JOIN phim p ON s.ma_phim = p.ma_phim;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã suất chiếu, tên phòng và loại phòng của từng suất chiếu.', sql: 'SELECT s.ma_suat, pc.ten_phong, pc.loai_phong FROM suat_chieu s INNER JOIN phong_chieu pc ON s.ma_phong = pc.ma_phong;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê mã vé, tên phim và giá vé của các vé được mua theo hình thức "Online".', sql: "SELECT v.ma_ve, p.ten_phim, v.gia_ve FROM ve v INNER JOIN suat_chieu s ON v.ma_suat = s.ma_suat INNER JOIN phim p ON s.ma_phim = p.ma_phim WHERE v.hinh_thuc = 'Online';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm phim mới: mã "P99", tên "Cánh diều tuổi thơ", thể loại "Gia đình", thời lượng 100 phút, độ tuổi 0, quốc gia "Việt Nam".', sql: "INSERT INTO phim (ma_phim, ten_phim, the_loai, thoi_luong, do_tuoi, quoc_gia) VALUES ('P99', 'Cánh diều tuổi thơ', 'Gia đình', 100, 0, 'Việt Nam');" },
    { skill: 'update', level: 'TH', prompt: 'Tăng giá vé thêm 20000 đồng cho tất cả các vé thuộc suất chiếu "SC05".', sql: "UPDATE ve SET gia_ve = gia_ve + 20000 WHERE ma_suat = 'SC05';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các vé được mua "Tại quầy" có giá dưới 60000 đồng.', sql: "DELETE FROM ve WHERE hinh_thuc = 'Tại quầy' AND gia_ve < 60000;" },
  ],
});

export const cauLacBo = defineDb({
  code: 'cau_lac_bo',
  name: 'Quản lý câu lạc bộ',
  description: 'Đoàn trường quản lý các câu lạc bộ học sinh, thành viên, các hoạt động của câu lạc bộ và việc tham gia hoạt động của thành viên. Mỗi thành viên thuộc một câu lạc bộ; mỗi lượt tham gia ghi nhận thành viên tham gia hoạt động nào và điểm rèn luyện được cộng.',
  tables: [
    { name: 'clb', label: 'Câu lạc bộ', columns: [K('ma_clb', 'Mã CLB'), T('ten_clb', 'Tên CLB', { notNull: true }), T('linh_vuc', 'Lĩnh vực'), I('nam_tl', 'Năm thành lập'), T('gv_phu_trach', 'Giáo viên phụ trách')], rows: [
      ['C01', 'CLB Tin học', 'Học thuật', 2015, 'Nguyễn Hữu Đạt'], ['C02', 'CLB Tiếng Anh', 'Học thuật', 2012, 'Lê Thanh Hương'], ['C03', 'CLB Bóng rổ', 'Thể thao', 2018, 'Trần Quốc Toản'],
      ['C04', 'CLB Âm nhạc', 'Nghệ thuật', 2010, 'Phạm Mai Anh'], ['C05', 'CLB Môi trường xanh', 'Xã hội', 2020, 'Đỗ Văn Khôi'], ['C06', 'CLB Cờ vua', 'Thể thao', 2016, 'Vũ Minh Trí'],
    ] },
    { name: 'thanh_vien', label: 'Thành viên', columns: [K('ma_tv', 'Mã thành viên'), T('ho_ten', 'Họ tên', { notNull: true }), T('lop', 'Lớp'), F('ma_clb', 'Mã CLB', 'clb.ma_clb'), T('chuc_vu', 'Chức vụ'), T('ngay_vao', 'Ngày gia nhập')], rows: [
      ['TV01', 'Hà Minh Khôi', '11A1', 'C01', 'Chủ nhiệm', '2023-09-10'], ['TV02', 'Lương Thu Trang', '10A2', 'C01', 'Thành viên', '2024-09-15'], ['TV03', 'Phan Gia Bảo', '12A3', 'C02', 'Chủ nhiệm', '2022-09-12'],
      ['TV04', 'Tạ Ngọc Ánh', '11A4', 'C02', 'Thành viên', '2023-10-01'], ['TV05', 'Cao Đức Thịnh', '11A2', 'C03', 'Đội trưởng', '2023-09-20'], ['TV06', 'Kim Bảo Ngân', '10A1', 'C04', 'Thành viên', '2024-09-18'],
      ['TV07', 'Mạc Văn Toàn', '12A1', 'C04', 'Chủ nhiệm', '2022-10-05'], ['TV08', 'Tôn Nữ Hà My', '11A3', 'C05', 'Thành viên', '2024-02-14'], ['TV09', 'Giang Minh Tuấn', '10A3', 'C06', 'Thành viên', '2024-09-25'],
      ['TV10', 'Lò Thị Huyền', '11A1', 'C05', 'Chủ nhiệm', '2023-03-08'], ['TV11', 'Châu Quốc Huy', '12A2', 'C03', 'Thành viên', '2022-11-11'],
    ] },
    { name: 'hoat_dong', label: 'Hoạt động', columns: [K('ma_hd', 'Mã hoạt động'), F('ma_clb', 'Mã CLB tổ chức', 'clb.ma_clb'), T('ten_hd', 'Tên hoạt động', { notNull: true }), T('ngay_tc', 'Ngày tổ chức'), T('dia_diem', 'Địa điểm')], rows: [
      ['HD01', 'C01', 'Ngày hội lập trình', '2024-10-20', 'Phòng máy 1'], ['HD02', 'C02', 'Hùng biện tiếng Anh', '2024-11-05', 'Hội trường'], ['HD03', 'C03', 'Giải bóng rổ khối 11', '2024-10-12', 'Sân thể chất'],
      ['HD04', 'C04', 'Đêm nhạc 20/11', '2024-11-19', 'Hội trường'], ['HD05', 'C05', 'Trồng cây xanh', '2024-09-28', 'Sân trường'], ['HD06', 'C01', 'Hướng dẫn làm website', '2024-12-01', 'Phòng máy 2'],
      ['HD07', 'C06', 'Giải cờ vua mở rộng', '2024-12-08', 'Thư viện'],
    ] },
    { name: 'tham_gia', label: 'Tham gia', columns: [F('ma_tv', 'Mã thành viên', 'thanh_vien.ma_tv', 'TEXT', true), F('ma_hd', 'Mã hoạt động', 'hoat_dong.ma_hd', 'TEXT', true), I('diem_rl', 'Điểm rèn luyện cộng')], rows: [
      ['TV01', 'HD01', 5], ['TV02', 'HD01', 3], ['TV01', 'HD06', 5], ['TV03', 'HD02', 5], ['TV04', 'HD02', 3], ['TV05', 'HD03', 4], ['TV11', 'HD03', 2],
      ['TV06', 'HD04', 3], ['TV07', 'HD04', 5], ['TV08', 'HD05', 2], ['TV10', 'HD05', 4], ['TV09', 'HD07', 3], ['TV02', 'HD05', 2],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các câu lạc bộ.', sql: 'SELECT * FROM clb;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên, lớp và chức vụ của tất cả thành viên.', sql: 'SELECT ho_ten, lop, chuc_vu FROM thanh_vien;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các lĩnh vực hoạt động khác nhau của câu lạc bộ (không lặp lại).', sql: 'SELECT DISTINCT linh_vuc FROM clb;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên các câu lạc bộ thuộc lĩnh vực "Thể thao".', sql: "SELECT ten_clb FROM clb WHERE linh_vuc = 'Thể thao';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê họ tên và lớp của các thành viên giữ chức vụ "Chủ nhiệm".', sql: "SELECT ho_ten, lop FROM thanh_vien WHERE chuc_vu = 'Chủ nhiệm';" },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên các hoạt động tổ chức tại "Hội trường" trong tháng 11 năm 2024 (ngày tổ chức từ "2024-11-01" đến "2024-11-30").', sql: "SELECT ten_hd FROM hoat_dong WHERE dia_diem = 'Hội trường' AND ngay_tc BETWEEN '2024-11-01' AND '2024-11-30';" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên thành viên thuộc CLB "C01" hoặc "C05" và gia nhập từ năm 2024 (ngày gia nhập từ "2024-01-01").', sql: "SELECT ho_ten FROM thanh_vien WHERE (ma_clb = 'C01' OR ma_clb = 'C05') AND ngay_vao >= '2024-01-01';" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên câu lạc bộ và năm thành lập, sắp xếp theo năm thành lập tăng dần.', sql: 'SELECT ten_clb, nam_tl FROM clb ORDER BY nam_tl;', orderKeys: [[1, 'asc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê tên hoạt động và ngày tổ chức của các hoạt động từ ngày "2024-10-01" trở đi, sắp xếp theo ngày tổ chức mới nhất trước.', sql: "SELECT ten_hd, ngay_tc FROM hoat_dong WHERE ngay_tc >= '2024-10-01' ORDER BY ngay_tc DESC;", orderKeys: [[1, 'desc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên thành viên và tên câu lạc bộ mà thành viên đó tham gia.', sql: 'SELECT t.ho_ten, c.ten_clb FROM thanh_vien t INNER JOIN clb c ON t.ma_clb = c.ma_clb;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên hoạt động và tên câu lạc bộ tổ chức hoạt động đó.', sql: 'SELECT h.ten_hd, c.ten_clb FROM hoat_dong h INNER JOIN clb c ON h.ma_clb = c.ma_clb;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên thành viên, tên hoạt động và điểm rèn luyện của các lượt tham gia được cộng từ 4 điểm trở lên.', sql: 'SELECT t.ho_ten, h.ten_hd, g.diem_rl FROM tham_gia g INNER JOIN thanh_vien t ON g.ma_tv = t.ma_tv INNER JOIN hoat_dong h ON g.ma_hd = h.ma_hd WHERE g.diem_rl >= 4;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm thành viên mới: mã "TV99", họ tên "Ninh Hoài An", lớp "10A4", CLB "C06", chức vụ "Thành viên", ngày gia nhập "2024-12-01".', sql: "INSERT INTO thanh_vien (ma_tv, ho_ten, lop, ma_clb, chuc_vu, ngay_vao) VALUES ('TV99', 'Ninh Hoài An', '10A4', 'C06', 'Thành viên', '2024-12-01');" },
    { skill: 'update', level: 'TH', prompt: 'Chuyển địa điểm của tất cả hoạt động đang tổ chức tại "Hội trường" sang "Nhà đa năng".', sql: "UPDATE hoat_dong SET dia_diem = 'Nhà đa năng' WHERE dia_diem = 'Hội trường';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt tham gia có điểm rèn luyện cộng nhỏ hơn 3.', sql: 'DELETE FROM tham_gia WHERE diem_rl < 3;' },
  ],
});

export const robotics = defineDb({
  code: 'robotics',
  name: 'Quản lý cuộc thi Robotics',
  description: 'Ban tổ chức cuộc thi Robotics học sinh quản lý các đội thi, thành viên đội, các vòng thi và kết quả thi đấu. Mỗi đội đến từ một trường; mỗi kết quả ghi điểm của một đội tại một vòng thi và thời gian hoàn thành nhiệm vụ.',
  tables: [
    { name: 'doi_thi', label: 'Đội thi', columns: [K('ma_doi', 'Mã đội'), T('ten_doi', 'Tên đội', { notNull: true }), T('truong', 'Trường'), T('tinh', 'Tỉnh/thành'), T('ten_robot', 'Tên robot')], rows: [
      ['R01', 'Tia Chớp', 'THPT Lê Hồng Phong', 'Nam Định', 'Flash-1'], ['R02', 'Kỹ Sư Nhí', 'THPT Chuyên Hà Nội', 'Hà Nội', 'MiniBot'], ['R03', 'Rồng Xanh', 'THPT Nguyễn Trãi', 'Hải Dương', 'Dragon-X'],
      ['R04', 'Bánh Răng Vàng', 'THPT Lê Quý Đôn', 'Đà Nẵng', 'GoldGear'], ['R05', 'Sao Bắc Đẩu', 'THPT Chu Văn An', 'Hà Nội', 'NorthStar'], ['R06', 'Mekong Bot', 'THPT Lý Tự Trọng', 'Cần Thơ', 'Mekong-2'],
    ] },
    { name: 'thanh_vien', label: 'Thành viên đội', columns: [K('ma_tv', 'Mã thành viên'), T('ho_ten', 'Họ tên', { notNull: true }), F('ma_doi', 'Mã đội', 'doi_thi.ma_doi'), I('lop', 'Khối lớp'), T('vai_tro', 'Vai trò')], rows: [
      ['M01', 'Đoàn Minh Trí', 'R01', 11, 'Lập trình'], ['M02', 'Lục Thanh Thủy', 'R01', 11, 'Cơ khí'], ['M03', 'Văn Đức Anh', 'R02', 10, 'Lập trình'], ['M04', 'Âu Hải Yến', 'R02', 12, 'Trưởng nhóm'],
      ['M05', 'Quách Tuấn Kiệt', 'R03', 11, 'Điện tử'], ['M06', 'Lã Bảo Trâm', 'R03', 11, 'Lập trình'], ['M07', 'Hứa Quang Vinh', 'R04', 12, 'Trưởng nhóm'], ['M08', 'Diệp Gia Linh', 'R04', 10, 'Cơ khí'],
      ['M09', 'Từ Minh Nhật', 'R05', 11, 'Lập trình'], ['M10', 'Khúc Thảo Nguyên', 'R06', 12, 'Điện tử'], ['M11', 'La Văn Phát', 'R06', 11, 'Lập trình'],
    ] },
    { name: 'vong_thi', label: 'Vòng thi', columns: [K('ma_vong', 'Mã vòng'), T('ten_vong', 'Tên vòng', { notNull: true }), T('ngay_thi', 'Ngày thi'), I('diem_toi_da', 'Điểm tối đa')], rows: [
      ['V1', 'Vòng loại', '2024-11-09', 100], ['V2', 'Tứ kết', '2024-11-16', 150], ['V3', 'Bán kết', '2024-11-23', 200], ['V4', 'Chung kết', '2024-11-30', 300], ['V5', 'Thử thách sáng tạo', '2024-12-07', 100],
    ] },
    { name: 'ket_qua', label: 'Kết quả', columns: [F('ma_doi', 'Mã đội', 'doi_thi.ma_doi', 'TEXT', true), F('ma_vong', 'Mã vòng', 'vong_thi.ma_vong', 'TEXT', true), I('diem', 'Điểm đạt'), I('thoi_gian', 'Thời gian hoàn thành (giây)')], rows: [
      ['R01', 'V1', 85, 120], ['R02', 'V1', 92, 105], ['R03', 'V1', 70, 150], ['R04', 'V1', 88, 118], ['R05', 'V1', 64, 170], ['R06', 'V1', 79, 132],
      ['R01', 'V2', 120, 140], ['R02', 'V2', 135, 128], ['R04', 'V2', 110, 160], ['R06', 'V2', 98, 175], ['R02', 'V3', 180, 150], ['R01', 'V3', 165, 162], ['R02', 'V4', 260, 210], ['R01', 'V4', 245, 205],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các vòng thi.', sql: 'SELECT * FROM vong_thi;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên đội, trường và tên robot của tất cả các đội thi.', sql: 'SELECT ten_doi, truong, ten_robot FROM doi_thi;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các vai trò khác nhau của thành viên trong các đội (không lặp lại).', sql: 'SELECT DISTINCT vai_tro FROM thanh_vien;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên đội và trường của các đội đến từ "Hà Nội".', sql: "SELECT ten_doi, truong FROM doi_thi WHERE tinh = 'Hà Nội';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã đội, mã vòng và điểm của các kết quả đạt từ 100 điểm trở lên.', sql: 'SELECT ma_doi, ma_vong, diem FROM ket_qua WHERE diem >= 100;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên các thành viên học khối 11 và đảm nhận vai trò "Lập trình".', sql: "SELECT ho_ten FROM thanh_vien WHERE lop = 11 AND vai_tro = 'Lập trình';" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã đội, điểm và thời gian của các kết quả ở vòng "V1" có điểm trên 80 hoặc thời gian hoàn thành dưới 110 giây.', sql: "SELECT ma_doi, diem, thoi_gian FROM ket_qua WHERE ma_vong = 'V1' AND (diem > 80 OR thoi_gian < 110);" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên vòng thi và điểm tối đa, sắp xếp theo điểm tối đa giảm dần.', sql: 'SELECT ten_vong, diem_toi_da FROM vong_thi ORDER BY diem_toi_da DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã đội, điểm và thời gian hoàn thành ở vòng "V1", sắp xếp theo điểm giảm dần; nếu bằng điểm thì đội có thời gian ít hơn xếp trước.', sql: "SELECT ma_doi, diem, thoi_gian FROM ket_qua WHERE ma_vong = 'V1' ORDER BY diem DESC, thoi_gian ASC;", orderKeys: [[1, 'desc'], [2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên thành viên và tên đội của từng thành viên.', sql: 'SELECT t.ho_ten, d.ten_doi FROM thanh_vien t INNER JOIN doi_thi d ON t.ma_doi = d.ma_doi;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê tên đội, mã vòng và điểm của tất cả các kết quả thi đấu.', sql: 'SELECT d.ten_doi, k.ma_vong, k.diem FROM ket_qua k INNER JOIN doi_thi d ON k.ma_doi = d.ma_doi;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê tên đội, tên vòng thi và điểm của các kết quả mà đội đạt từ 80% điểm tối đa của vòng trở lên.', sql: 'SELECT d.ten_doi, v.ten_vong, k.diem FROM ket_qua k INNER JOIN doi_thi d ON k.ma_doi = d.ma_doi INNER JOIN vong_thi v ON k.ma_vong = v.ma_vong WHERE k.diem >= 0.8 * v.diem_toi_da;' },
    { skill: 'insert', level: 'TH', prompt: 'Thêm vòng thi mới: mã "V99", tên "Trình diễn robot", ngày thi "2024-12-14", điểm tối đa 50.', sql: "INSERT INTO vong_thi (ma_vong, ten_vong, ngay_thi, diem_toi_da) VALUES ('V99', 'Trình diễn robot', '2024-12-14', 50);" },
    { skill: 'update', level: 'TH', prompt: 'Do sai sót khi nhập liệu, hãy cộng thêm 5 điểm cho tất cả kết quả của đội "R06".', sql: "UPDATE ket_qua SET diem = diem + 5 WHERE ma_doi = 'R06';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các kết quả có thời gian hoàn thành lớn hơn 170 giây.', sql: 'DELETE FROM ket_qua WHERE thoi_gian > 170;' },
  ],
});

export const benhVien = defineDb({
  code: 'benh_vien',
  name: 'Quản lý bệnh viện',
  description: 'Một bệnh viện đa khoa quản lý các khoa, bác sĩ, bệnh nhân và các lượt khám bệnh. Mỗi bác sĩ thuộc một khoa; mỗi lượt khám ghi nhận bệnh nhân được bác sĩ nào khám, ngày khám, chẩn đoán và chi phí.',
  tables: [
    { name: 'khoa', label: 'Khoa', columns: [K('ma_khoa', 'Mã khoa'), T('ten_khoa', 'Tên khoa', { notNull: true }), I('tang', 'Tầng'), T('truong_khoa', 'Trưởng khoa')], rows: [
      ['K01', 'Nội tổng hợp', 2, 'BS. Trần Văn Lâm'], ['K02', 'Ngoại', 3, 'BS. Nguyễn Thị Hòa'], ['K03', 'Nhi', 1, 'BS. Phạm Đức Thắng'], ['K04', 'Tai Mũi Họng', 4, 'BS. Lê Thị Quyên'], ['K05', 'Răng Hàm Mặt', 4, 'BS. Hoàng Văn Mạnh'],
    ] },
    { name: 'bac_si', label: 'Bác sĩ', columns: [K('ma_bs', 'Mã bác sĩ'), T('ho_ten', 'Họ tên', { notNull: true }), F('ma_khoa', 'Mã khoa', 'khoa.ma_khoa'), T('hoc_vi', 'Học vị'), I('nam_kn', 'Số năm kinh nghiệm')], rows: [
      ['BS01', 'Đỗ Minh Hiếu', 'K01', 'Thạc sĩ', 12], ['BS02', 'Vương Thu Hà', 'K01', 'Bác sĩ', 5], ['BS03', 'Lê Quang Đạo', 'K02', 'Tiến sĩ', 20], ['BS04', 'Mai Phương Thúy', 'K03', 'Thạc sĩ', 9],
      ['BS05', 'Trịnh Văn Kiên', 'K03', 'Bác sĩ', 3], ['BS06', 'Nghiêm Thị Lụa', 'K04', 'Bác sĩ chuyên khoa I', 15], ['BS07', 'Cù Đình Nam', 'K05', 'Thạc sĩ', 8], ['BS08', 'Ông Bảo Ngọc', 'K02', 'Bác sĩ', 4],
    ] },
    { name: 'benh_nhan', label: 'Bệnh nhân', columns: [K('ma_bn', 'Mã bệnh nhân'), T('ho_ten', 'Họ tên', { notNull: true }), I('nam_sinh', 'Năm sinh'), T('gioi_tinh', 'Giới tính'), T('co_bhyt', 'Có BHYT (Có/Không)')], rows: [
      ['BN01', 'Nguyễn Văn Bình', 1965, 'Nam', 'Có'], ['BN02', 'Trần Thị Cúc', 1980, 'Nữ', 'Có'], ['BN03', 'Lê Hoàng Dũng', 2015, 'Nam', 'Có'], ['BN04', 'Phạm Thu Giang', 1995, 'Nữ', 'Không'],
      ['BN05', 'Hồ Văn Hải', 1950, 'Nam', 'Có'], ['BN06', 'Đặng Thị Kim', 2018, 'Nữ', 'Có'], ['BN07', 'Vũ Tiến Long', 1988, 'Nam', 'Không'], ['BN08', 'Bạch Thị Mơ', 1972, 'Nữ', 'Có'],
      ['BN09', 'Kha Minh Nhựt', 2010, 'Nam', 'Không'],
    ] },
    { name: 'luot_kham', label: 'Lượt khám', columns: [K('ma_lk', 'Mã lượt khám', 'INTEGER'), F('ma_bn', 'Mã bệnh nhân', 'benh_nhan.ma_bn'), F('ma_bs', 'Mã bác sĩ', 'bac_si.ma_bs'), T('ngay_kham', 'Ngày khám'), T('chan_doan', 'Chẩn đoán'), I('chi_phi', 'Chi phí (đồng)')], rows: [
      [1, 'BN01', 'BS01', '2024-10-01', 'Tăng huyết áp', 250000], [2, 'BN02', 'BS02', '2024-10-01', 'Viêm dạ dày', 180000], [3, 'BN03', 'BS04', '2024-10-02', 'Sốt virus', 150000],
      [4, 'BN04', 'BS06', '2024-10-03', 'Viêm họng', 200000], [5, 'BN05', 'BS03', '2024-10-03', 'Gãy xương tay', 1500000], [6, 'BN06', 'BS05', '2024-10-04', 'Viêm phế quản', 220000],
      [7, 'BN07', 'BS07', '2024-10-05', 'Sâu răng', 300000], [8, 'BN01', 'BS01', '2024-10-15', 'Tăng huyết áp', 250000], [9, 'BN08', 'BS08', '2024-10-16', 'Viêm ruột thừa', 5000000],
      [10, 'BN09', 'BS04', '2024-10-18', 'Sốt virus', 150000], [11, 'BN02', 'BS06', '2024-10-20', 'Viêm xoang', 350000], [12, 'BN05', 'BS02', '2024-10-22', 'Tiểu đường', 280000],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các khoa trong bệnh viện.', sql: 'SELECT * FROM khoa;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê họ tên và học vị của tất cả bác sĩ.', sql: 'SELECT ho_ten, hoc_vi FROM bac_si;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các chẩn đoán khác nhau đã được ghi nhận trong các lượt khám (không lặp lại).', sql: 'SELECT DISTINCT chan_doan FROM luot_kham;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê họ tên và năm sinh của các bệnh nhân không có bảo hiểm y tế (co_bhyt là "Không").', sql: "SELECT ho_ten, nam_sinh FROM benh_nhan WHERE co_bhyt = 'Không';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê mã lượt khám, chẩn đoán và chi phí của các lượt khám có chi phí trên 300000 đồng.', sql: 'SELECT ma_lk, chan_doan, chi_phi FROM luot_kham WHERE chi_phi > 300000;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê họ tên các bác sĩ có học vị "Thạc sĩ" và có từ 9 năm kinh nghiệm trở lên.', sql: "SELECT ho_ten FROM bac_si WHERE hoc_vi = 'Thạc sĩ' AND nam_kn >= 9;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê họ tên và năm sinh của các bệnh nhân sinh trước năm 1970 hoặc sinh từ năm 2010 trở về sau.', sql: 'SELECT ho_ten, nam_sinh FROM benh_nhan WHERE nam_sinh < 1970 OR nam_sinh >= 2010;' },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê họ tên bác sĩ và số năm kinh nghiệm, sắp xếp theo số năm kinh nghiệm giảm dần.', sql: 'SELECT ho_ten, nam_kn FROM bac_si ORDER BY nam_kn DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê mã lượt khám, ngày khám và chi phí của các lượt khám từ ngày "2024-10-10" trở đi, sắp xếp theo chi phí tăng dần.', sql: "SELECT ma_lk, ngay_kham, chi_phi FROM luot_kham WHERE ngay_kham >= '2024-10-10' ORDER BY chi_phi;", orderKeys: [[2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên bác sĩ và tên khoa mà bác sĩ đó công tác.', sql: 'SELECT b.ho_ten, k.ten_khoa FROM bac_si b INNER JOIN khoa k ON b.ma_khoa = k.ma_khoa;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê họ tên bệnh nhân, ngày khám và chẩn đoán của tất cả các lượt khám.', sql: 'SELECT n.ho_ten, l.ngay_kham, l.chan_doan FROM luot_kham l INNER JOIN benh_nhan n ON l.ma_bn = n.ma_bn;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê họ tên bệnh nhân, họ tên bác sĩ và chẩn đoán của các lượt khám do bác sĩ thuộc khoa "Nhi" thực hiện.', sql: "SELECT n.ho_ten, b.ho_ten, l.chan_doan FROM luot_kham l INNER JOIN benh_nhan n ON l.ma_bn = n.ma_bn INNER JOIN bac_si b ON l.ma_bs = b.ma_bs INNER JOIN khoa k ON b.ma_khoa = k.ma_khoa WHERE k.ten_khoa = 'Nhi';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm bệnh nhân mới: mã "BN99", họ tên "Lưu Thị Ngân", năm sinh 2001, giới tính "Nữ", có BHYT "Có".', sql: "INSERT INTO benh_nhan (ma_bn, ho_ten, nam_sinh, gioi_tinh, co_bhyt) VALUES ('BN99', 'Lưu Thị Ngân', 2001, 'Nữ', 'Có');" },
    { skill: 'update', level: 'TH', prompt: 'Cập nhật số năm kinh nghiệm của tất cả bác sĩ thuộc khoa "K03" tăng thêm 1 năm.', sql: "UPDATE bac_si SET nam_kn = nam_kn + 1 WHERE ma_khoa = 'K03';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các lượt khám có chẩn đoán "Sốt virus".', sql: "DELETE FROM luot_kham WHERE chan_doan = 'Sốt virus';" },
  ],
});

export const nhaHang = defineDb({
  code: 'nha_hang',
  name: 'Quản lý nhà hàng',
  description: 'Một nhà hàng quản lý thực đơn món ăn, bàn ăn, nhân viên phục vụ, hóa đơn và các món trong hóa đơn. Mỗi hóa đơn gắn với một bàn và một nhân viên phục vụ; mỗi dòng chi tiết cho biết món và số lượng gọi.',
  tables: [
    { name: 'mon_an', label: 'Món ăn', columns: [K('ma_mon', 'Mã món'), T('ten_mon', 'Tên món', { notNull: true }), T('nhom', 'Nhóm món'), I('gia', 'Giá (đồng)'), T('con_phuc_vu', 'Còn phục vụ (Có/Không)')], rows: [
      ['MA01', 'Phở bò tái', 'Món chính', 55000, 'Có'], ['MA02', 'Bún chả', 'Món chính', 50000, 'Có'], ['MA03', 'Cơm rang dưa bò', 'Món chính', 60000, 'Có'], ['MA04', 'Nem rán', 'Khai vị', 40000, 'Có'],
      ['MA05', 'Gỏi cuốn', 'Khai vị', 35000, 'Không'], ['MA06', 'Chè khúc bạch', 'Tráng miệng', 25000, 'Có'], ['MA07', 'Trà đá', 'Đồ uống', 5000, 'Có'], ['MA08', 'Nước cam', 'Đồ uống', 30000, 'Có'],
      ['MA09', 'Lẩu thái', 'Món chính', 250000, 'Có'], ['MA10', 'Kem dừa', 'Tráng miệng', 30000, 'Không'],
    ] },
    { name: 'ban_an', label: 'Bàn ăn', columns: [K('so_ban', 'Số bàn', 'INTEGER'), T('khu_vuc', 'Khu vực'), I('so_cho', 'Số chỗ ngồi')], rows: [
      [1, 'Tầng 1', 4], [2, 'Tầng 1', 4], [3, 'Tầng 1', 6], [4, 'Tầng 2', 8], [5, 'Tầng 2', 10], [6, 'Sân vườn', 4], [7, 'Sân vườn', 6],
    ] },
    { name: 'nhan_vien', label: 'Nhân viên', columns: [K('ma_nv', 'Mã nhân viên'), T('ho_ten', 'Họ tên', { notNull: true }), T('ca_lam', 'Ca làm')], rows: [
      ['NV1', 'Hoàng Thị Na', 'Sáng'], ['NV2', 'Trương Văn Bắc', 'Chiều'], ['NV3', 'Lâm Mỹ Duyên', 'Tối'], ['NV4', 'Kiều Đức Phong', 'Tối'], ['NV5', 'Ứng Thị Hạnh', 'Sáng'],
    ] },
    { name: 'hoa_don', label: 'Hóa đơn', columns: [K('ma_hd', 'Mã hóa đơn', 'INTEGER'), F('so_ban', 'Số bàn', 'ban_an.so_ban', 'INTEGER'), F('ma_nv', 'Mã nhân viên', 'nhan_vien.ma_nv'), T('ngay', 'Ngày'), T('thanh_toan', 'Hình thức thanh toán')], rows: [
      [101, 1, 'NV1', '2024-11-10', 'Tiền mặt'], [102, 3, 'NV2', '2024-11-10', 'Chuyển khoản'], [103, 4, 'NV3', '2024-11-10', 'Thẻ'], [104, 6, 'NV4', '2024-11-11', 'Tiền mặt'],
      [105, 2, 'NV5', '2024-11-11', 'Chuyển khoản'], [106, 5, 'NV3', '2024-11-11', 'Thẻ'], [107, 7, 'NV2', '2024-11-12', 'Tiền mặt'], [108, 1, 'NV1', '2024-11-12', 'Chuyển khoản'],
    ] },
    { name: 'chi_tiet_hd', label: 'Chi tiết hóa đơn', columns: [F('ma_hd', 'Mã hóa đơn', 'hoa_don.ma_hd', 'INTEGER', true), F('ma_mon', 'Mã món', 'mon_an.ma_mon', 'TEXT', true), I('so_luong', 'Số lượng')], rows: [
      [101, 'MA01', 2], [101, 'MA07', 2], [102, 'MA02', 3], [102, 'MA04', 2], [102, 'MA08', 3], [103, 'MA09', 1], [103, 'MA07', 6], [104, 'MA03', 2],
      [105, 'MA01', 1], [105, 'MA06', 1], [106, 'MA09', 2], [106, 'MA04', 4], [107, 'MA02', 2], [108, 'MA03', 1], [108, 'MA08', 1],
    ] },
  ],
  tasks: [
    { skill: 'select', level: 'NB', prompt: 'Hiển thị toàn bộ thông tin các bàn ăn.', sql: 'SELECT * FROM ban_an;' },
    { skill: 'select', level: 'NB', prompt: 'Liệt kê tên món và giá của tất cả các món ăn.', sql: 'SELECT ten_mon, gia FROM mon_an;' },
    { skill: 'select', level: 'TH', prompt: 'Liệt kê các nhóm món khác nhau có trong thực đơn (không lặp lại).', sql: 'SELECT DISTINCT nhom FROM mon_an;' },
    { skill: 'where', level: 'NB', prompt: 'Liệt kê tên các món ăn thuộc nhóm "Món chính".', sql: "SELECT ten_mon FROM mon_an WHERE nhom = 'Món chính';" },
    { skill: 'where', level: 'TH', prompt: 'Liệt kê số bàn và khu vực của các bàn có từ 6 chỗ ngồi trở lên.', sql: 'SELECT so_ban, khu_vuc FROM ban_an WHERE so_cho >= 6;' },
    { skill: 'where_combo', level: 'TH', prompt: 'Liệt kê tên món và giá của các món còn phục vụ có giá không quá 40000 đồng.', sql: "SELECT ten_mon, gia FROM mon_an WHERE con_phuc_vu = 'Có' AND gia <= 40000;" },
    { skill: 'where_combo', level: 'VD', prompt: 'Liệt kê mã hóa đơn và ngày của các hóa đơn thanh toán bằng "Thẻ" hoặc "Chuyển khoản" trong ngày "2024-11-11".', sql: "SELECT ma_hd, ngay FROM hoa_don WHERE ngay = '2024-11-11' AND (thanh_toan = 'Thẻ' OR thanh_toan = 'Chuyển khoản');" },
    { skill: 'order_by', level: 'TH', prompt: 'Liệt kê tên món và giá, sắp xếp theo giá giảm dần.', sql: 'SELECT ten_mon, gia FROM mon_an ORDER BY gia DESC;', orderKeys: [[1, 'desc']] },
    { skill: 'order_by', level: 'VD', prompt: 'Liệt kê số bàn, khu vực và số chỗ ngồi của các bàn không thuộc khu "Sân vườn", sắp xếp theo số chỗ ngồi tăng dần.', sql: "SELECT so_ban, khu_vuc, so_cho FROM ban_an WHERE khu_vuc <> 'Sân vườn' ORDER BY so_cho;", orderKeys: [[2, 'asc']] },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã hóa đơn, họ tên nhân viên phục vụ và ngày của tất cả hóa đơn.', sql: 'SELECT h.ma_hd, n.ho_ten, h.ngay FROM hoa_don h INNER JOIN nhan_vien n ON h.ma_nv = n.ma_nv;' },
    { skill: 'join', level: 'TH', prompt: 'Liệt kê mã hóa đơn, tên món và số lượng trong từng chi tiết hóa đơn.', sql: 'SELECT c.ma_hd, m.ten_mon, c.so_luong FROM chi_tiet_hd c INNER JOIN mon_an m ON c.ma_mon = m.ma_mon;' },
    { skill: 'join', level: 'VD', prompt: 'Liệt kê mã hóa đơn, tên món, số lượng và thành tiền (số lượng × giá) của các chi tiết hóa đơn thuộc nhóm "Món chính".', sql: "SELECT c.ma_hd, m.ten_mon, c.so_luong, c.so_luong * m.gia AS thanh_tien FROM chi_tiet_hd c INNER JOIN mon_an m ON c.ma_mon = m.ma_mon WHERE m.nhom = 'Món chính';" },
    { skill: 'insert', level: 'TH', prompt: 'Thêm món mới vào thực đơn: mã "MA99", tên "Bánh cuốn", nhóm "Món chính", giá 45000, còn phục vụ "Có".', sql: "INSERT INTO mon_an (ma_mon, ten_mon, nhom, gia, con_phuc_vu) VALUES ('MA99', 'Bánh cuốn', 'Món chính', 45000, 'Có');" },
    { skill: 'update', level: 'TH', prompt: 'Tăng giá thêm 5000 đồng cho tất cả các món thuộc nhóm "Đồ uống".', sql: "UPDATE mon_an SET gia = gia + 5000 WHERE nhom = 'Đồ uống';" },
    { skill: 'delete', level: 'TH', prompt: 'Xóa các chi tiết hóa đơn của hóa đơn có mã 102.', sql: 'DELETE FROM chi_tiet_hd WHERE ma_hd = 102;' },
  ],
});
