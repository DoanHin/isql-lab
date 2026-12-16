// Câu hỏi đúng/sai – đợt 3. Mỗi câu: ngữ cảnh + 4 nhận định a, b, c, d.
import type { Tf } from './types.js';

export const TF_3: Tf[] = [
  // ===== T01 =====
  ['T01', 'TH', "Ứng dụng đặt sân bóng mini lưu: danh sách sân, khung giờ, khách đặt, trạng thái đã thanh toán hay chưa.", [
    ["Có thể tìm nhanh các sân còn trống trong khung giờ 18h–19h.", true, "Lọc theo khung giờ và trạng thái đặt."],
    ["Dữ liệu đặt sân và dữ liệu khách hàng không cần liên kết.", false, "Phải biết ai đặt để liên hệ, thu tiền."],
    ["Có thể thống kê doanh thu theo tuần từ các lượt đặt đã thanh toán.", true, "Tổng hợp theo thời gian và trạng thái."],
    ["Nếu hai khách cùng lúc đặt một sân một giờ, hệ thống cần cơ chế tránh đặt trùng.", true, "Kiểm soát truy cập đồng thời, ràng buộc duy nhất."],
  ]],
  ['T01', 'NB', "Phân biệt dữ liệu và thông tin trong hoạt động của lớp học.", [
    ["Điểm kiểm tra 15 phút của từng học sinh là dữ liệu.", true, "Giá trị ghi nhận ban đầu."],
    ["“Lớp có 5 học sinh dưới trung bình” là thông tin rút ra từ dữ liệu điểm.", true, "Kết quả xử lí (đếm, lọc)."],
    ["Thông tin luôn có trước dữ liệu.", false, "Thông tin được tạo ra từ dữ liệu."],
    ["Cùng một tập dữ liệu có thể cho nhiều thông tin khác nhau tùy cách xử lí.", true, "Ví dụ trung bình, xếp hạng, phân loại."],
  ]],
  ['T01', 'VD', "Đoàn trường ghi nhận giờ tình nguyện của học sinh bằng nhiều biểu mẫu trực tuyến riêng lẻ, mỗi hoạt động một biểu mẫu.", [
    ["Tổng hợp tổng số giờ của một học sinh qua cả năm sẽ khó khăn và dễ sót.", true, "Dữ liệu phân tán nhiều nơi."],
    ["Thống nhất vào một CSDL với bảng HOC_SINH, HOAT_DONG, THAM_GIA giúp tính tổng giờ dễ dàng.", true, "Truy vấn tổng hợp theo học sinh."],
    ["Học sinh nhập tên theo nhiều cách viết khác nhau không ảnh hưởng tới việc tổng hợp.", false, "Cần mã học sinh để định danh chính xác."],
    ["CSDL thống nhất giúp phát hiện học sinh chưa tham gia hoạt động nào.", true, "So sánh danh sách học sinh với bảng tham gia."],
  ]],
  // ===== T02 =====
  ['T02', 'TH', "Các nhóm câu lệnh trong HQTCSDL quan hệ.", [
    ["CREATE TABLE thuộc nhóm định nghĩa dữ liệu.", true, "Khai báo cấu trúc."],
    ["INSERT, UPDATE, DELETE thuộc nhóm thao tác dữ liệu.", true, "Cập nhật nội dung bảng."],
    ["SELECT thuộc nhóm định nghĩa dữ liệu.", false, "SELECT là truy vấn, thuộc nhóm thao tác dữ liệu."],
    ["Quyền thực hiện các nhóm lệnh có thể được phân cho từng người dùng.", true, "HQTCSDL hỗ trợ phân quyền."],
  ]],
  ['T02', 'NB', "Nhận định về một số hệ quản trị CSDL phổ biến.", [
    ["SQLite lưu toàn bộ CSDL trong một tệp, thường dùng trong ứng dụng di động.", true, "Đặc điểm của SQLite."],
    ["MySQL thường dùng cho các website theo mô hình khách – chủ.", true, "MySQL phổ biến cho web."],
    ["Mỗi HQTCSDL dùng một ngôn ngữ truy vấn hoàn toàn khác, không có điểm chung.", false, "Hầu hết dùng SQL chuẩn với vài khác biệt nhỏ."],
    ["Microsoft Access là một HQTCSDL dành cho máy tính cá nhân.", true, "Access là HQTCSDL quan hệ."],
  ]],
  ['T02', 'VD', "Ngân hàng xử lí giao dịch chuyển khoản gồm: kiểm tra số dư, trừ tiền tài khoản gửi, cộng tiền tài khoản nhận, ghi lịch sử.", [
    ["Các bước nên được thực hiện trong cùng một giao dịch.", true, "Đảm bảo trọn vẹn."],
    ["Nếu lỗi xảy ra sau bước trừ tiền, HQTCSDL hoàn tác để tài khoản gửi không bị mất tiền.", true, "Cơ chế khôi phục giao dịch."],
    ["Hai giao dịch đồng thời trên cùng tài khoản không cần kiểm soát.", false, "Cần kiểm soát đồng thời để tránh sai số dư."],
    ["Ghi lịch sử giao dịch giúp đối soát và truy vết khi có khiếu nại.", true, "Nhật kí phục vụ kiểm tra."],
  ]],
  // ===== T03 =====
  ['T03', 'TH', "Vai trò của con người trong hệ CSDL quản lí thư viện trường.", [
    ["Thủ thư dùng phần mềm để ghi mượn trả là người dùng cuối.", true, "Khai thác qua giao diện ứng dụng."],
    ["Thầy phụ trách tin học cài đặt, phân quyền, sao lưu là người quản trị CSDL.", true, "Nhiệm vụ của quản trị CSDL."],
    ["Học sinh tra cứu sách cũng cần quyền sửa cấu trúc bảng SACH.", false, "Chỉ cần quyền tra cứu."],
    ["Nhóm học sinh viết phần mềm tra cứu đóng vai trò người lập trình ứng dụng.", true, "Xây dựng ứng dụng khai thác CSDL."],
  ]],
  ['T03', 'NB', "Các mô hình triển khai hệ CSDL.", [
    ["Hệ CSDL tập trung lưu dữ liệu ở một vị trí.", true, "Định nghĩa tập trung."],
    ["Hệ CSDL phân tán lưu dữ liệu trên nhiều máy ở nhiều địa điểm, kết nối qua mạng.", true, "Định nghĩa phân tán."],
    ["Mô hình khách – chủ không cần mạng máy tính.", false, "Máy khách giao tiếp với máy chủ qua mạng."],
    ["CSDL cá nhân phù hợp khi chỉ một người sử dụng.", true, "Quy mô nhỏ, một người dùng."],
  ]],
  ['T03', 'VD', "Trường dự định cho học sinh xem điểm qua ứng dụng điện thoại và website, giáo viên nhập điểm qua máy tính trong phòng giáo vụ, tất cả dùng chung một máy chủ CSDL.", [
    ["Đây là hệ CSDL theo mô hình khách – chủ.", true, "Nhiều máy khách, một máy chủ."],
    ["Ứng dụng điện thoại và website có thể khai thác chung một CSDL.", true, "Nhiều ứng dụng dùng chung dữ liệu."],
    ["Mỗi ứng dụng nên tự sao chép toàn bộ CSDL về thiết bị người dùng để chạy nhanh hơn.", false, "Gây lộ dữ liệu và mất nhất quán."],
    ["Cần sao lưu máy chủ CSDL định kì vì đây là nơi lưu dữ liệu duy nhất.", true, "Giảm rủi ro mất dữ liệu."],
  ]],
  // ===== T04 =====
  ['T04', 'TH', "Cho lược đồ CA_SI(MaCS, TenCS, QueQuan) và BAI_HAT(MaBH, TenBH, MaCS, NamPhatHanh).", [
    ["Quan hệ BAI_HAT có bậc là 4.", true, "Có 4 thuộc tính."],
    ["MaCS xuất hiện ở cả hai quan hệ để thể hiện liên kết.", true, "Khóa ngoại trong BAI_HAT."],
    ["Mỗi ô NamPhatHanh có thể chứa nhiều năm cách nhau dấu phẩy.", false, "Mỗi ô một giá trị."],
    ["Các bộ trong CA_SI phải phân biệt nhau.", true, "Không có hai bộ trùng."],
  ]],
  ['T04', 'NB', "Đặc điểm của mô hình dữ liệu quan hệ.", [
    ["Dữ liệu được tổ chức thành các bảng.", true, "Đặc trưng của mô hình quan hệ."],
    ["Các bảng có thể liên kết với nhau thông qua khóa.", true, "Khóa chính – khóa ngoại."],
    ["Mô hình quan hệ chỉ dùng được cho dữ liệu dạng số.", false, "Lưu được nhiều kiểu dữ liệu."],
    ["SQL là ngôn ngữ truy vấn gắn với mô hình quan hệ.", true, "SQL dùng cho CSDL quan hệ."],
  ]],
  ['T04', 'VD', "Bảng HOA_DON(MaHD, NgayLap, TenKH, DiaChiKH, TenSP1, SL1, TenSP2, SL2, TenSP3, SL3).", [
    ["Thiết kế giới hạn mỗi hóa đơn tối đa 3 sản phẩm.", true, "Số cột cố định."],
    ["Thông tin khách hàng lặp lại ở nhiều hóa đơn gây dư thừa.", true, "Nên tách bảng KHACH_HANG."],
    ["Muốn biết tổng số lượng bán của một sản phẩm, chỉ cần một điều kiện trên một cột.", false, "Sản phẩm nằm rải ở 3 cột khác nhau."],
    ["Nên tách thành HOA_DON, KHACH_HANG, SAN_PHAM và CHI_TIET_HD.", true, "Thiết kế chuẩn hóa hơn."],
  ]],
  // ===== T05 =====
  ['T05', 'TH', "Bảng PHONG_KS(MaPhong, LoaiPhong, GiaMotDem, SoNguoiToiDa, ConTrong) có 30 bản ghi.", [
    ["GiaMotDem nên có kiểu số.", true, "Dùng để tính tiền."],
    ["ConTrong phù hợp với kiểu lôgic.", true, "Hai trạng thái."],
    ["Thêm 2 phòng mới làm bảng có 32 bản ghi.", true, "30 + 2."],
    ["Đổi giá một phòng làm số trường tăng thêm 1.", false, "Sửa giá trị không đổi cấu trúc."],
  ]],
  ['T05', 'NB', "Giá trị NULL trong bảng dữ liệu.", [
    ["NULL biểu thị giá trị chưa có hoặc chưa biết.", true, "Định nghĩa NULL."],
    ["NULL và số 0 có ý nghĩa như nhau.", false, "0 là giá trị cụ thể."],
    ["Trường khóa chính không được nhận NULL.", true, "Toàn vẹn thực thể."],
    ["Trong SQL, kiểm tra NULL dùng IS NULL thay vì = NULL.", true, "So sánh = với NULL không cho kết quả đúng."],
  ]],
  ['T05', 'VD', "Bảng THANH_VIEN(MaTV, HoTen, NgaySinh, Tuoi, NgayGiaNhap). Trường Tuoi được nhập tay khi đăng kí.", [
    ["Trường Tuoi sẽ sai lệch theo thời gian nếu không được cập nhật.", true, "Tuổi thay đổi mỗi năm."],
    ["Có thể tính tuổi từ NgaySinh khi cần nên không cần lưu Tuoi.", true, "Tránh dữ liệu dẫn xuất."],
    ["NgayGiaNhap nên có kiểu văn bản để dễ nhập.", false, "Kiểu ngày giúp so sánh, sắp xếp."],
    ["Lưu cả NgaySinh và Tuoi có thể gây mâu thuẫn dữ liệu.", true, "Hai trường có thể lệch nhau."],
  ]],
  // ===== T06 =====
  ['T06', 'TH', "CSDL nhà hàng: MON_AN(MaMon, TenMon, Gia), BAN(MaBan, SoCho), GOI_MON(MaGoi, MaBan, MaMon, SoLuong, ThoiGian).", [
    ["MaBan và MaMon trong GOI_MON là khóa ngoại.", true, "Tham chiếu BAN và MON_AN."],
    ["MaGoi là khóa chính phù hợp của GOI_MON.", true, "Mỗi lượt gọi món có mã riêng."],
    ["MaMon trong GOI_MON không được trùng nhau.", false, "Nhiều bàn có thể gọi cùng một món."],
    ["Thêm lượt gọi món với MaMon chưa có trong MON_AN vi phạm toàn vẹn tham chiếu.", true, "Khóa ngoại phải tồn tại."],
  ]],
  ['T06', 'NB', "Khóa ngoại trong CSDL quan hệ.", [
    ["Khóa ngoại dùng để liên kết hai bảng.", true, "Vai trò khóa ngoại."],
    ["Khóa ngoại tham chiếu tới khóa chính của bảng khác.", true, "Hoặc khóa duy nhất."],
    ["Giá trị khóa ngoại có thể lặp lại trong bảng chứa nó.", true, "Liên kết một – nhiều."],
    ["Mỗi bảng chỉ được có tối đa một khóa ngoại.", false, "Có thể có nhiều khóa ngoại."],
  ]],
  ['T06', 'VD', "Bảng KET_QUA_THI(SBD, MaMon, Diem) với SBD tham chiếu THI_SINH, MaMon tham chiếu MON_THI. Mỗi thí sinh thi mỗi môn một lần.", [
    ["(SBD, MaMon) là khóa chính phù hợp.", true, "Xác định duy nhất kết quả."],
    ["SBD một mình đủ làm khóa chính.", false, "Một thí sinh thi nhiều môn."],
    ["Bảng có hai khóa ngoại.", true, "SBD và MaMon."],
    ["Nhập kết quả cho môn chưa có trong MON_THI sẽ bị từ chối nếu khai báo khóa ngoại.", true, "Toàn vẹn tham chiếu."],
  ]],
  // ===== T07 =====
  ['T07', 'TH', "CSDL du lịch: TOUR(MaTour, TenTour, Gia), KHACH(MaKhach, HoTen), DAT_TOUR(MaDat, MaTour, MaKhach, NgayDi, SoNguoi).", [
    ["Giữa TOUR và KHACH là liên kết nhiều – nhiều thông qua DAT_TOUR.", true, "Khách đặt nhiều tour, tour có nhiều khách."],
    ["Muốn biết tên khách đã đặt tour “Hạ Long 2 ngày” cần kết nối ba bảng.", true, "TOUR – DAT_TOUR – KHACH."],
    ["SoNguoi nên lưu ở bảng TOUR.", false, "Số người thuộc từng lượt đặt."],
    ["Một khách có thể có nhiều bản ghi trong DAT_TOUR.", true, "Mỗi lần đặt một bản ghi."],
  ]],
  ['T07', 'NB', "Sơ đồ quan hệ của CSDL.", [
    ["Sơ đồ quan hệ thể hiện các bảng và các liên kết giữa chúng.", true, "Công dụng của sơ đồ."],
    ["Đường nối trên sơ đồ thường đi từ khóa ngoại tới khóa chính được tham chiếu.", true, "Biểu diễn liên kết."],
    ["Sơ đồ quan hệ cho biết chính xác dữ liệu từng bản ghi.", false, "Sơ đồ mô tả cấu trúc, không chứa dữ liệu."],
    ["Sơ đồ giúp viết truy vấn kết nối đúng hơn.", true, "Biết cần nối bảng nào qua trường nào."],
  ]],
  ['T07', 'VD', "CSDL giải đấu: DOI(MaDoi, TenDoi), TRAN(MaTran, DoiNha, DoiKhach, BanNha, BanKhach), với DoiNha, DoiKhach cùng tham chiếu DOI.", [
    ["Bảng TRAN có hai khóa ngoại cùng tham chiếu một bảng.", true, "DoiNha và DoiKhach."],
    ["Để hiển thị tên cả hai đội, truy vấn cần kết nối DOI hai lần với bí danh khác nhau.", true, "Mỗi khóa ngoại một lần nối."],
    ["Có thể bỏ cột DoiKhach vì đã có DoiNha.", false, "Mỗi trận có hai đội."],
    ["Một đội có thể xuất hiện ở nhiều trận với vai trò đội nhà hoặc đội khách.", true, "Liên kết một – nhiều theo từng vai trò."],
  ]],
  // ===== T08 =====
  ['T08', 'TH', "Bảng SAN_PHAM khai báo: MaSP PRIMARY KEY, TenSP NOT NULL, Gia CHECK (Gia > 0), MaVach UNIQUE.", [
    ["Không thể thêm sản phẩm có giá bằng 0.", true, "CHECK yêu cầu Gia > 0."],
    ["Có thể thêm sản phẩm không có tên.", false, "TenSP NOT NULL."],
    ["Hai sản phẩm không thể có cùng mã vạch.", true, "UNIQUE trên MaVach."],
    ["Hai sản phẩm có thể có cùng MaSP nếu khác tên.", false, "Khóa chính phải duy nhất."],
  ]],
  ['T08', 'NB', "Mục đích của ràng buộc toàn vẹn.", [
    ["Giúp ngăn dữ liệu sai đi vào CSDL.", true, "Bảo đảm tính đúng đắn."],
    ["Được HQTCSDL tự động kiểm tra khi thêm, sửa, xóa dữ liệu.", true, "Kiểm tra tự động."],
    ["Chỉ có tác dụng khi người dùng là quản trị viên.", false, "Áp dụng cho mọi thao tác."],
    ["Có thể thể hiện quy định nghiệp vụ như điểm từ 0 đến 10.", true, "Ràng buộc miền/nghiệp vụ."],
  ]],
  ['T08', 'VD', "Bảng LOP(MaLop) và HOC_SINH(MaHS, MaLop) có khóa ngoại MaLop. Nhà trường muốn gộp lớp 11A6 vào 11A5 rồi xóa lớp 11A6.", [
    ["Nếu xóa 11A6 trước khi chuyển học sinh, thao tác có thể bị từ chối.", true, "Còn học sinh tham chiếu."],
    ["Cách làm đúng: UPDATE học sinh 11A6 sang 11A5 rồi mới DELETE lớp 11A6.", true, "Giữ toàn vẹn tham chiếu."],
    ["Nếu khai báo ON DELETE CASCADE, xóa 11A6 sẽ xóa luôn học sinh của lớp đó.", true, "Xóa lan truyền."],
    ["Dùng CASCADE trong trường hợp này là an toàn vì học sinh sẽ tự chuyển sang 11A5.", false, "CASCADE xóa học sinh chứ không chuyển lớp."],
  ]],
  // ===== T09 =====
  ['T09', 'TH', "Bảng PHIM(MaPhim, TenPhim, TheLoai, ThoiLuong, NamSX) có 40 phim; 15 phim hành động, trong đó 6 phim dài trên 120 phút.", [
    ["Lọc TheLoai = 'Hành động' AND ThoiLuong > 120 trả về 6 phim.", true, "Theo dữ kiện."],
    ["Lọc TheLoai <> 'Hành động' trả về 25 phim (giả sử không có NULL).", true, "40 − 15."],
    ["Sắp xếp theo ThoiLuong giảm dần đưa phim ngắn nhất lên đầu.", false, "Giảm dần đưa phim dài nhất lên đầu."],
    ["Chọn chỉ cột TenPhim không làm thay đổi số phim trong kết quả.", true, "Chiếu cột không đổi số hàng (không DISTINCT)."],
  ]],
  ['T09', 'NB', "Các thao tác thường gặp khi truy vấn dữ liệu.", [
    ["Lọc dữ liệu theo điều kiện.", true, "WHERE."],
    ["Sắp xếp kết quả theo một hoặc nhiều trường.", true, "ORDER BY."],
    ["Kết nối dữ liệu từ nhiều bảng.", true, "JOIN."],
    ["Thay đổi kiểu dữ liệu của một trường.", false, "Đó là thay đổi cấu trúc (ALTER), không phải truy vấn."],
  ]],
  ['T09', 'VD', "Từ các bảng NHAN_VIEN(MaNV, HoTen, MaPB, Luong) và PHONG_BAN(MaPB, TenPB), cần danh sách nhân viên phòng “Kinh doanh” có lương trên 10 triệu, xếp lương giảm dần.", [
    ["Cần kết nối hai bảng theo MaPB.", true, "Tên phòng ở bảng PHONG_BAN."],
    ["Điều kiện lọc: TenPB = 'Kinh doanh' AND Luong > 10000000.", true, "Hai điều kiện đồng thời."],
    ["Có thể thay AND bằng OR mà kết quả không đổi.", false, "OR sẽ lấy cả nhân viên phòng khác lương cao."],
    ["Mệnh đề sắp xếp là ORDER BY Luong DESC.", true, "Giảm dần theo lương."],
  ]],
  // ===== T10 =====
  ['T10', 'TH', "Cho bảng sach(ma, ten, the_loai, gia) và câu lệnh: SELECT ten, gia FROM sach WHERE the_loai IN ('Truyện', 'Thơ') AND gia < 100000 ORDER BY gia;", [
    ["Kết quả gồm sách thể loại Truyện hoặc Thơ có giá dưới 100000.", true, "IN và AND."],
    ["Sách rẻ nhất trong kết quả đứng đầu.", true, "ORDER BY mặc định tăng dần."],
    ["Kết quả có cột the_loai.", false, "Chỉ chọn ten, gia."],
    ["IN ('Truyện', 'Thơ') tương đương the_loai = 'Truyện' OR the_loai = 'Thơ'.", true, "IN thay nhiều OR."],
  ]],
  ['T10', 'NB', "Cú pháp các câu lệnh SQL cơ bản.", [
    ["SELECT cot1, cot2 FROM bang; lấy hai cột từ bảng.", true, "Phép chiếu."],
    ["Giá trị văn bản được đặt trong dấu nháy đơn.", true, "Ví dụ 'Hà Nội'."],
    ["Mệnh đề WHERE đứng sau ORDER BY.", false, "WHERE đứng trước ORDER BY."],
    ["Có thể đặt bí danh cho cột bằng AS.", true, "SELECT ho_ten AS ten."],
  ]],
  ['T10', 'VD', "Cho hs(ma_hs, ten, ma_lop) và lop(ma_lop, ten_lop, gvcn). Câu lệnh: SELECT hs.ten, lop.gvcn FROM hs INNER JOIN lop ON hs.ma_lop = lop.ma_lop WHERE lop.ten_lop = '11A3';", [
    ["Câu lệnh liệt kê tên học sinh lớp 11A3 kèm giáo viên chủ nhiệm.", true, "Đúng ý nghĩa."],
    ["Học sinh có ma_lop không tồn tại trong bảng lop sẽ không xuất hiện.", true, "INNER JOIN chỉ giữ cặp khớp."],
    ["Bỏ điều kiện ON thì kết quả vẫn đúng như cũ.", false, "Sẽ thành tích Đề-các hoặc lỗi."],
    ["Có thể viết gọn bằng bí danh: FROM hs h INNER JOIN lop l ON h.ma_lop = l.ma_lop.", true, "Bí danh bảng."],
  ]],
  // ===== T11 =====
  ['T11', 'TH', "Bảng nhan_vien(ma_nv, ho_ten, phong, luong). Câu lệnh: UPDATE nhan_vien SET luong = luong * 1.1 WHERE phong = 'Kỹ thuật';", [
    ["Lương nhân viên phòng Kỹ thuật tăng 10%.", true, "Nhân 1,1."],
    ["Lương nhân viên phòng khác không đổi.", true, "Do WHERE."],
    ["Nếu bỏ WHERE, chỉ nhân viên đầu tiên được tăng lương.", false, "Mọi nhân viên sẽ được tăng."],
    ["Chạy câu lệnh hai lần thì lương tăng 21% so với ban đầu.", true, "1,1 × 1,1 = 1,21."],
  ]],
  ['T11', 'NB', "Các câu lệnh tạo lập và cập nhật dữ liệu.", [
    ["CREATE TABLE khai báo tên bảng, các cột, kiểu dữ liệu và ràng buộc.", true, "Định nghĩa bảng."],
    ["INSERT INTO có thể thêm nhiều bản ghi trong một câu lệnh.", true, "Nhiều bộ giá trị sau VALUES."],
    ["DELETE FROM bang; xóa toàn bộ bản ghi nhưng giữ cấu trúc bảng.", true, "Khác DROP TABLE."],
    ["UPDATE dùng để thêm cột mới vào bảng.", false, "Thêm cột dùng ALTER TABLE."],
  ]],
  ['T11', 'VD', "CSDL câu lạc bộ có bảng thanh_vien(ma_tv, ho_ten, ma_clb, trang_thai). Năm học mới cần: thêm thành viên mới, chuyển các thành viên đã tốt nghiệp sang trạng thái 'Cựu thành viên' thay vì xóa.", [
    ["Thêm thành viên mới dùng INSERT INTO.", true, "Thêm bản ghi."],
    ["Chuyển trạng thái dùng UPDATE … SET trang_thai = 'Cựu thành viên' WHERE …", true, "Sửa dữ liệu có điều kiện."],
    ["Giữ lại bản ghi cựu thành viên giúp vẫn thống kê được lịch sử hoạt động.", true, "Không mất dữ liệu."],
    ["Dùng DELETE sẽ tốt hơn vì vẫn giữ được lịch sử.", false, "DELETE làm mất dữ liệu."],
  ]],
  // ===== T12 =====
  ['T12', 'TH', "Website quản lí học tập lưu mật khẩu dạng băm, giới hạn số lần đăng nhập sai, tự đăng xuất sau một thời gian không hoạt động.", [
    ["Giới hạn đăng nhập sai giúp chống dò mật khẩu.", true, "Hạn chế thử liên tục."],
    ["Tự đăng xuất giúp giảm rủi ro khi người dùng quên đăng xuất ở máy chung.", true, "Phiên hết hạn."],
    ["Lưu băm giúp quản trị viên xem lại mật khẩu cũ của học sinh.", false, "Băm một chiều."],
    ["Các biện pháp này thay thế hoàn toàn việc người dùng giữ bí mật mật khẩu.", false, "Người dùng vẫn phải bảo vệ mật khẩu."],
  ]],
  ['T12', 'NB', "Đạo đức và pháp luật khi sử dụng dữ liệu.", [
    ["Không được thu thập, chia sẻ dữ liệu cá nhân của người khác khi chưa được phép.", true, "Tôn trọng quyền riêng tư."],
    ["Truy cập trái phép vào hệ thống thông tin là hành vi vi phạm pháp luật.", true, "Theo quy định pháp luật."],
    ["Chụp bảng điểm của bạn khác đăng lên mạng là bình thường.", false, "Xâm phạm dữ liệu cá nhân."],
    ["Khi phát hiện lỗ hổng bảo mật, nên báo cho người quản trị.", true, "Ứng xử có trách nhiệm."],
  ]],
  ['T12', 'VD', "Trong phòng thi trực tuyến có bật giám sát rời trang: lần 1 cảnh báo, lần 2 trừ 20%, lần 3 trừ 50%, lần 4 tự nộp bài và khóa. Một học sinh làm đúng phần bài đáng 8 điểm.", [
    ["Nếu rời trang 2 lần, điểm cuối là 6,4.", true, "8 × (1 − 0,2)."],
    ["Nếu rời trang 3 lần, điểm cuối là 8 − 2 − 5 = 1 vì các mức trừ cộng dồn.", false, "Không cộng dồn: 8 × (1 − 0,5) = 4."],
    ["Nếu rời trang 1 lần, điểm cuối vẫn là 8.", true, "Lần 1 chỉ cảnh báo."],
    ["Hệ thống giám sát này dùng webcam để quan sát học sinh.", false, "Chỉ dựa vào sự kiện rời trang của trình duyệt."],
  ]],
];
