// Câu hỏi đúng/sai – đợt 2. Mỗi câu: ngữ cảnh + 4 nhận định a, b, c, d.
import type { Tf } from './types.js';

export const TF_2: Tf[] = [
  // ===== T01 =====
  ['T01', 'NB', "Bạn Minh nhận xét về cơ sở dữ liệu (CSDL) trong buổi học đầu tiên.", [
    ["CSDL là tập hợp dữ liệu có liên quan với nhau, được tổ chức và lưu trữ để khai thác.", true, "Đây là khái niệm cơ bản về CSDL."],
    ["Một tệp nhạc MP3 đơn lẻ là một CSDL.", false, "Tệp nhạc đơn lẻ không phải tập dữ liệu có cấu trúc phục vụ truy vấn."],
    ["Dữ liệu trong CSDL có thể được nhiều người dùng cùng khai thác.", true, "Tính chia sẻ là đặc điểm quan trọng của CSDL."],
    ["Thông tin và dữ liệu là hai khái niệm hoàn toàn giống nhau.", false, "Thông tin là ý nghĩa thu được sau khi xử lí dữ liệu."],
  ]],
  ['T01', 'TH', "Nhà ăn bán trú của trường ghi số suất ăn mỗi ngày của từng lớp vào sổ. Cuối tháng, kế toán cộng tay để tính tiền cho từng học sinh.", [
    ["Cách làm thủ công dễ gây sai sót khi cộng dồn và khó tra cứu lại.", true, "Tính toán tay trên nhiều trang sổ dễ nhầm lẫn."],
    ["Nếu lưu vào CSDL, có thể thống kê nhanh số suất ăn theo lớp, theo tháng.", true, "Truy vấn thống kê thực hiện tự động."],
    ["Dữ liệu suất ăn không cần liên kết với dữ liệu học sinh.", false, "Phải biết suất ăn của học sinh nào để tính tiền."],
    ["Khi dùng CSDL, kế toán không cần kiểm tra lại dữ liệu nhập vào.", false, "Dữ liệu nhập sai vẫn cho kết quả sai; cần kiểm tra và ràng buộc."],
  ]],
  ['T01', 'VD', "Một ứng dụng học tập lưu cho mỗi học sinh: họ tên, lớp, các bài đã làm, điểm từng bài và thời gian làm.", [
    ["Từ dữ liệu này có thể biết học sinh nào chưa làm bài nào.", true, "So sánh danh sách bài với bài đã làm của từng học sinh."],
    ["Có thể tính điểm trung bình của mỗi lớp mà không cần lưu thêm trường điểm trung bình.", true, "Điểm trung bình tính được từ điểm từng bài."],
    ["Thời gian làm bài là thông tin không có giá trị khai thác.", false, "Có thể phân tích thời điểm học, thời lượng làm bài."],
    ["Nên lưu họ tên học sinh lặp lại trong mỗi bản ghi bài làm để tra cứu dễ hơn.", false, "Lưu lặp gây dư thừa; chỉ cần mã học sinh để liên kết."],
  ]],
  // ===== T02 =====
  ['T02', 'NB', "Nhận định về hệ quản trị cơ sở dữ liệu (HQTCSDL).", [
    ["HQTCSDL là phần mềm dùng để tạo lập, cập nhật và khai thác CSDL.", true, "Đây là định nghĩa HQTCSDL."],
    ["Microsoft Excel là một HQTCSDL quan hệ.", false, "Excel là phần mềm bảng tính, không phải HQTCSDL."],
    ["PostgreSQL và SQLite đều hỗ trợ ngôn ngữ SQL.", true, "Cả hai là HQTCSDL quan hệ dùng SQL."],
    ["HQTCSDL không có chức năng bảo mật dữ liệu.", false, "HQTCSDL có xác thực, phân quyền, kiểm soát truy cập."],
  ]],
  ['T02', 'TH', "Trường dùng một HQTCSDL để quản lí thư viện. Thủ thư thêm sách mới, học sinh tra cứu sách, quản trị viên sao lưu hằng tuần.", [
    ["Thêm sách mới là thao tác cập nhật dữ liệu.", true, "Thêm bản ghi thuộc nhóm cập nhật."],
    ["Tra cứu sách là thao tác khai thác (truy vấn) dữ liệu.", true, "Tìm kiếm thông tin là truy vấn."],
    ["Sao lưu hằng tuần là không cần thiết vì HQTCSDL không bao giờ lỗi.", false, "Mọi hệ thống đều có thể gặp sự cố."],
    ["Học sinh nên được quyền xóa sách khỏi CSDL để tiện sửa lỗi.", false, "Chỉ người có trách nhiệm mới được xóa; học sinh chỉ cần quyền tra cứu."],
  ]],
  ['T02', 'VD', "Một cửa hàng nhỏ đang quản lí bán hàng bằng bảng tính. Chủ cửa hàng muốn mở thêm chi nhánh và cho nhân viên ở hai nơi cùng cập nhật số lượng tồn kho.", [
    ["Bảng tính lưu trên một máy khó đáp ứng việc nhiều người cùng cập nhật an toàn.", true, "Dễ xung đột và ghi đè lẫn nhau."],
    ["Chuyển sang HQTCSDL khách – chủ giúp kiểm soát truy cập đồng thời.", true, "HQTCSDL có cơ chế giao dịch, khóa."],
    ["Mỗi chi nhánh giữ một tệp bảng tính riêng là cách đảm bảo số liệu tồn kho chung luôn nhất quán.", false, "Nhiều bản riêng dễ lệch nhau."],
    ["Khi dùng HQTCSDL, có thể phân quyền để nhân viên không sửa được giá bán.", true, "Phân quyền theo vai trò."],
  ]],
  // ===== T03 =====
  ['T03', 'NB', "Các thành phần của một hệ cơ sở dữ liệu.", [
    ["Hệ CSDL gồm CSDL, HQTCSDL và các chương trình ứng dụng, người dùng.", true, "Đây là các thành phần chính."],
    ["Người quản trị CSDL chịu trách nhiệm cấp quyền và sao lưu.", true, "Đó là nhiệm vụ của người quản trị CSDL."],
    ["Người dùng cuối phải biết viết HQTCSDL mới sử dụng được hệ thống.", false, "Người dùng cuối dùng giao diện ứng dụng."],
    ["Máy chủ và thiết bị lưu trữ là phần cứng của hệ CSDL.", true, "Phần cứng hỗ trợ vận hành hệ CSDL."],
  ]],
  ['T03', 'TH', "Website iSQL Lab có trình duyệt của học sinh, máy chủ ứng dụng và máy chủ CSDL quản lí tài khoản, điểm thi.", [
    ["Đây là hệ thống hoạt động theo mô hình khách – chủ.", true, "Trình duyệt là máy khách gửi yêu cầu tới máy chủ."],
    ["Trình duyệt của học sinh truy cập trực tiếp vào tệp CSDL điểm thi.", false, "Mọi truy cập đi qua máy chủ ứng dụng và HQTCSDL."],
    ["Máy chủ ứng dụng kiểm tra quyền trước khi trả dữ liệu cho học sinh.", true, "Kiểm tra quyền ở phía máy chủ để bảo mật."],
    ["Nếu máy chủ CSDL ngừng hoạt động, học sinh vẫn xem được điểm mới nhất.", false, "Không có máy chủ CSDL thì không truy xuất được dữ liệu."],
  ]],
  ['T03', 'VD', "Một chuỗi nhà sách có 5 cửa hàng. Phương án 1: một máy chủ CSDL tập trung ở trụ sở. Phương án 2: mỗi cửa hàng một máy chủ, đồng bộ dữ liệu với nhau (CSDL phân tán).", [
    ["Phương án 1 dễ quản trị và sao lưu hơn vì dữ liệu ở một nơi.", true, "Tập trung đơn giản hơn về quản trị."],
    ["Ở phương án 1, nếu đường truyền về trụ sở bị mất, cửa hàng có thể không tra cứu được.", true, "Phụ thuộc kết nối tới máy chủ trung tâm."],
    ["Phương án 2 hoàn toàn không cần kết nối mạng giữa các cửa hàng.", false, "Vẫn cần mạng để đồng bộ, tra cứu chéo."],
    ["Phương án 2 giúp mỗi cửa hàng vẫn bán hàng được khi một cửa hàng khác gặp sự cố.", true, "Tăng tính sẵn sàng cục bộ."],
  ]],
  // ===== T04 =====
  ['T04', 'NB', "Thuật ngữ trong mô hình dữ liệu quan hệ.", [
    ["Quan hệ tương ứng với một bảng.", true, "Quan hệ = bảng."],
    ["Bộ (tuple) tương ứng với một cột.", false, "Bộ tương ứng một hàng."],
    ["Thuộc tính tương ứng với một cột.", true, "Thuộc tính = cột."],
    ["Miền giá trị là tập giá trị mà một thuộc tính có thể nhận.", true, "Đúng định nghĩa miền."],
  ]],
  ['T04', 'TH', "Cho lược đồ SACH(MaSach, TenSach, TacGia, NamXB, SoTrang).", [
    ["Quan hệ SACH có bậc là 5.", true, "Có 5 thuộc tính."],
    ["Mỗi bộ của SACH biểu diễn thông tin của một cuốn (đầu) sách.", true, "Mỗi hàng là một đối tượng sách."],
    ["Thứ tự các thuộc tính quyết định ý nghĩa dữ liệu, đổi thứ tự cột sẽ làm sai dữ liệu.", false, "Thuộc tính xác định bằng tên, không phụ thuộc thứ tự."],
    ["Hai bộ trùng nhau hoàn toàn ở mọi thuộc tính là được phép.", false, "Các bộ trong quan hệ phải phân biệt."],
  ]],
  ['T04', 'VD', "Bảng CLB(MaCLB, TenCLB, ThanhVien), trong đó ThanhVien lưu chuỗi “HS01, HS05, HS09”.", [
    ["Cột ThanhVien vi phạm yêu cầu mỗi ô chỉ chứa một giá trị đơn.", true, "Một ô chứa nhiều mã học sinh."],
    ["Muốn tìm các CLB có học sinh HS05 sẽ khó truy vấn chính xác.", true, "Phải tìm chuỗi con, dễ nhầm như HS050."],
    ["Nên tách thành bảng THANH_VIEN(MaCLB, MaHS).", true, "Bảng trung gian cho liên kết nhiều – nhiều."],
    ["Cách lưu hiện tại giúp đếm số thành viên mỗi CLB dễ dàng bằng SQL chuẩn.", false, "Phải tách chuỗi; với bảng trung gian chỉ cần đếm hàng."],
  ]],
  // ===== T05 =====
  ['T05', 'NB', "Bảng HOC_SINH(MaHS, HoTen, NgaySinh, GioiTinh, MaLop) đang có 35 hàng.", [
    ["Bảng có 5 trường.", true, "Có 5 cột."],
    ["Bảng có 35 bản ghi.", true, "Mỗi hàng là một bản ghi."],
    ["Trường NgaySinh nên có kiểu ngày tháng.", true, "Để so sánh, tính tuổi chính xác."],
    ["Thêm một học sinh sẽ làm tăng số trường của bảng.", false, "Thêm học sinh là thêm bản ghi."],
  ]],
  ['T05', 'TH', "Bảng SAN_PHAM(MaSP, TenSP, DonGia, SoLuong, ConKinhDoanh).", [
    ["DonGia nên có kiểu số để tính tiền.", true, "Cần phép toán số học."],
    ["ConKinhDoanh chỉ nhận Có/Không nên dùng kiểu lôgic (hoặc số 0/1).", true, "Kiểu lôgic phù hợp giá trị hai trạng thái."],
    ["MaSP như “SP001” nên dùng kiểu số nguyên.", false, "Có chữ cái và số 0 đầu nên dùng văn bản."],
    ["SoLuong có thể nhận giá trị âm khi hàng hết.", false, "Số lượng tồn không âm; cần ràng buộc kiểm tra."],
  ]],
  ['T05', 'VD', "Giáo viên dùng bảng DIEM(MaHS, HoTen, Lop, Toan, Van, Anh, Tin) để lưu điểm học kì.", [
    ["Khi trường thêm môn Lịch sử, phải sửa cấu trúc bảng (thêm cột).", true, "Mỗi môn là một cột nên thêm môn phải thêm cột."],
    ["Lưu HoTen và Lop trong bảng điểm gây dư thừa nếu đã có bảng HOC_SINH.", true, "Thông tin học sinh lặp lại."],
    ["Thiết kế DIEM(MaHS, MaMon, Diem) linh hoạt hơn khi thêm môn mới.", true, "Thêm môn chỉ cần thêm bản ghi."],
    ["Thiết kế hiện tại giúp tính điểm trung bình từng môn của cả trường dễ hơn mọi thiết kế khác.", false, "Thiết kế dạng hàng (MaHS, MaMon, Diem) vẫn tính dễ bằng truy vấn."],
  ]],
  // ===== T06 =====
  ['T06', 'NB', "Nhận định về khóa chính.", [
    ["Khóa chính dùng để xác định duy nhất mỗi bản ghi trong bảng.", true, "Đúng vai trò khóa chính."],
    ["Giá trị khóa chính được phép để trống (NULL).", false, "Khóa chính không được NULL."],
    ["Một bảng có thể có khóa chính gồm nhiều trường.", true, "Khóa chính hợp."],
    ["Mỗi bảng có thể khai báo nhiều khóa chính khác nhau.", false, "Mỗi bảng chỉ có một khóa chính (có thể gồm nhiều trường)."],
  ]],
  ['T06', 'TH', "Cho các bảng LOP(MaLop, TenLop), HOC_SINH(MaHS, HoTen, MaLop), DIEM(MaHS, MaMon, Diem).", [
    ["HOC_SINH.MaLop là khóa ngoại tham chiếu LOP.MaLop.", true, "Liên kết học sinh với lớp."],
    ["DIEM.MaHS là khóa ngoại tham chiếu HOC_SINH.MaHS.", true, "Liên kết điểm với học sinh."],
    ["MaHS một mình là khóa chính phù hợp của bảng DIEM.", false, "Một học sinh có nhiều môn; cần (MaHS, MaMon)."],
    ["Khóa ngoại MaLop trong HOC_SINH không được phép trùng nhau.", false, "Nhiều học sinh cùng lớp nên trùng là bình thường."],
  ]],
  ['T06', 'VD', "Bảng KHACH_HANG(SoDienThoai, HoTen, DiaChi) dùng SoDienThoai làm khóa chính; bảng DON_HANG(MaDH, SoDienThoai, NgayDat) tham chiếu tới nó.", [
    ["Khi khách đổi số điện thoại, phải sửa cả ở bảng DON_HANG.", true, "Khóa ngoại lưu số cũ cần cập nhật theo."],
    ["Hai người dùng chung một số điện thoại gia đình sẽ không thể cùng là khách hàng.", true, "Khóa chính không được trùng."],
    ["Dùng mã khách hàng tự sinh (MaKH) làm khóa chính ổn định hơn.", true, "Mã nhân tạo ít thay đổi, luôn duy nhất."],
    ["Số điện thoại là lựa chọn khóa chính lí tưởng vì không bao giờ thay đổi.", false, "Số điện thoại có thể đổi hoặc dùng chung."],
  ]],
  // ===== T07 =====
  ['T07', 'NB', "Các kiểu liên kết giữa các bảng.", [
    ["Một lớp có nhiều học sinh là liên kết một – nhiều.", true, "Lớp (1) – học sinh (n)."],
    ["Liên kết nhiều – nhiều thường được biểu diễn trực tiếp bằng một khóa ngoại.", false, "Cần bảng trung gian."],
    ["Trong liên kết một – nhiều, khóa ngoại đặt ở bảng phía “nhiều”.", true, "Ví dụ MaLop đặt ở HOC_SINH."],
    ["Sơ đồ quan hệ giúp nhìn thấy các bảng và liên kết giữa chúng.", true, "Đó là công dụng của sơ đồ."],
  ]],
  ['T07', 'TH', "CSDL rạp phim: PHIM(MaPhim, TenPhim), PHONG(MaPhong, SucChua), SUAT_CHIEU(MaSuat, MaPhim, MaPhong, GioChieu), VE(MaVe, MaSuat, SoGhe).", [
    ["Một phim có thể có nhiều suất chiếu.", true, "PHIM (1) – SUAT_CHIEU (n)."],
    ["Bảng VE liên kết với SUAT_CHIEU qua MaSuat.", true, "MaSuat là khóa ngoại trong VE."],
    ["Muốn biết tên phim của một vé, chỉ cần đọc bảng VE.", false, "Phải nối VE → SUAT_CHIEU → PHIM."],
    ["Một suất chiếu diễn ra ở nhiều phòng khác nhau cùng lúc.", false, "Mỗi suất chiếu có một MaPhong."],
  ]],
  ['T07', 'VD', "Cần thiết kế CSDL cho cuộc thi robot: mỗi đội có nhiều thành viên, mỗi học sinh chỉ thuộc một đội; mỗi đội thi nhiều vòng, mỗi vòng có nhiều đội và mỗi đội có điểm ở từng vòng.", [
    ["Giữa DOI và HOC_SINH là liên kết một – nhiều.", true, "Mỗi học sinh thuộc một đội."],
    ["Giữa DOI và VONG_THI là liên kết nhiều – nhiều.", true, "Đội thi nhiều vòng, vòng có nhiều đội."],
    ["Điểm của đội ở từng vòng nên lưu trong bảng trung gian KET_QUA(MaDoi, MaVong, Diem).", true, "Điểm thuộc về cặp (đội, vòng)."],
    ["Nên lưu điểm ở bảng DOI với một cột Diem duy nhất.", false, "Một cột không biểu diễn được điểm theo từng vòng."],
  ]],
  // ===== T08 =====
  ['T08', 'NB', "Các loại ràng buộc toàn vẹn.", [
    ["Khóa chính không trùng và không NULL thể hiện toàn vẹn thực thể.", true, "Đúng định nghĩa."],
    ["Khóa ngoại phải tham chiếu tới giá trị tồn tại thể hiện toàn vẹn tham chiếu.", true, "Đúng định nghĩa."],
    ["Quy định điểm từ 0 đến 10 là ràng buộc miền giá trị.", true, "Giới hạn giá trị của trường."],
    ["Ràng buộc toàn vẹn làm dữ liệu kém chính xác hơn.", false, "Ràng buộc giúp dữ liệu chính xác hơn."],
  ]],
  ['T08', 'TH', "Bảng MUON(MaPhieu, MaHS, MaSach, NgayMuon, NgayTra) có khóa ngoại MaHS, MaSach.", [
    ["Thêm phiếu với MaSach không có trong bảng SACH sẽ bị từ chối khi bật kiểm tra khóa ngoại.", true, "Vi phạm toàn vẹn tham chiếu."],
    ["Có thể thêm ràng buộc CHECK (NgayTra IS NULL OR NgayTra >= NgayMuon).", true, "Đảm bảo ngày trả hợp lí."],
    ["Xóa một học sinh đang có phiếu mượn sẽ luôn được thực hiện mà không ảnh hưởng gì.", false, "Có thể bị chặn hoặc làm phiếu mượn tham chiếu sai."],
    ["NgayTra để NULL có thể biểu thị sách chưa được trả.", true, "NULL thể hiện chưa có giá trị."],
  ]],
  ['T08', 'VD', "Trong hệ thống thi trực tuyến, bảng BAI_LAM(MaBL, MaHS, MaDe, Diem) cần đảm bảo: điểm từ 0 đến 10, mỗi học sinh chỉ có một bài làm cho mỗi đề, không có bài làm của học sinh không tồn tại.", [
    ["Có thể dùng CHECK (Diem BETWEEN 0 AND 10).", true, "Ràng buộc miền cho điểm."],
    ["Có thể dùng UNIQUE (MaHS, MaDe) để mỗi học sinh một bài cho mỗi đề.", true, "Ngăn trùng cặp học sinh – đề."],
    ["Khóa ngoại MaHS tham chiếu HOC_SINH đảm bảo không có bài làm của học sinh không tồn tại.", true, "Toàn vẹn tham chiếu."],
    ["Chỉ cần kiểm tra trên giao diện web là đủ, không cần ràng buộc trong CSDL.", false, "Ràng buộc trong CSDL là lớp bảo vệ cuối cùng."],
  ]],
  // ===== T09 =====
  ['T09', 'NB', "Nhận định về truy vấn CSDL.", [
    ["Truy vấn là yêu cầu lấy thông tin từ CSDL theo điều kiện nhất định.", true, "Khái niệm truy vấn."],
    ["Truy vấn SELECT làm thay đổi dữ liệu trong bảng.", false, "SELECT chỉ đọc dữ liệu."],
    ["Kết quả truy vấn được trình bày dưới dạng bảng.", true, "Kết quả là một bảng."],
    ["Truy vấn có thể lấy dữ liệu từ nhiều bảng có liên kết.", true, "Nhờ phép kết nối."],
  ]],
  ['T09', 'TH', "Bảng SACH(MaSach, TenSach, TheLoai, NamXB, SoLuong) có 200 sách, trong đó 30 sách thể loại “Khoa học”, 12 sách khoa học xuất bản trước 2010.", [
    ["Lọc TheLoai = 'Khoa học' trả về 30 bản ghi.", true, "Có 30 sách khoa học."],
    ["Lọc TheLoai = 'Khoa học' AND NamXB >= 2010 trả về 18 bản ghi.", true, "30 − 12 = 18."],
    ["Lọc TheLoai = 'Khoa học' OR NamXB < 2010 chắc chắn trả về 12 bản ghi.", false, "OR lấy hợp hai tập, ít nhất 30 bản ghi."],
    ["Sắp xếp theo NamXB không làm thay đổi số bản ghi kết quả.", true, "Sắp xếp chỉ đổi thứ tự."],
  ]],
  ['T09', 'VD', "Ban giám hiệu cần báo cáo: tên học sinh, tên lớp và điểm Tin học của các học sinh có điểm Tin dưới 5, xếp theo lớp rồi theo tên. Dữ liệu nằm ở HOC_SINH(MaHS, HoTen, MaLop), LOP(MaLop, TenLop), DIEM(MaHS, MaMon, Diem).", [
    ["Truy vấn cần kết nối cả ba bảng.", true, "Tên lớp, tên học sinh và điểm nằm ở ba bảng."],
    ["Điều kiện lọc gồm MaMon là môn Tin và Diem < 5.", true, "Hai điều kiện kết hợp bằng AND."],
    ["Sắp xếp theo TenLop rồi HoTen.", true, "Hai khóa sắp xếp theo thứ tự yêu cầu."],
    ["Chỉ cần bảng DIEM vì đã có điểm.", false, "Thiếu tên học sinh và tên lớp."],
  ]],
  // ===== T10 =====
  ['T10', 'NB', "Các thành phần của câu lệnh SELECT.", [
    ["FROM chỉ ra bảng lấy dữ liệu.", true, "Đúng vai trò FROM."],
    ["WHERE dùng để sắp xếp kết quả.", false, "Sắp xếp dùng ORDER BY; WHERE dùng để lọc."],
    ["ORDER BY ... DESC sắp xếp giảm dần.", true, "DESC = giảm dần."],
    ["SELECT DISTINCT loại bỏ các hàng trùng lặp trong kết quả.", true, "DISTINCT bỏ trùng."],
  ]],
  ['T10', 'TH', "Cho bảng nhan_vien(ma_nv, ho_ten, phong, luong) và câu lệnh: SELECT ho_ten, luong FROM nhan_vien WHERE phong = 'Kế toán' ORDER BY luong DESC;", [
    ["Kết quả chỉ gồm hai cột ho_ten và luong.", true, "Chỉ chọn hai cột."],
    ["Kết quả chỉ gồm nhân viên phòng Kế toán.", true, "Do điều kiện WHERE."],
    ["Nhân viên lương cao nhất xuất hiện ở cuối danh sách.", false, "DESC xếp lương cao nhất lên đầu."],
    ["Câu lệnh làm thay đổi lương của nhân viên.", false, "SELECT chỉ đọc dữ liệu."],
  ]],
  ['T10', 'VD', "Bảng hs(ma, ten, lop, diem_tin). Bạn Lan viết: SELECT ten FROM hs WHERE lop = '11A1' OR lop = '11A2' AND diem_tin >= 8;", [
    ["Do AND ưu tiên hơn OR, mọi học sinh lớp 11A1 đều xuất hiện bất kể điểm.", true, "Biểu thức hiểu là lop='11A1' OR (lop='11A2' AND diem_tin>=8)."],
    ["Muốn lấy học sinh hai lớp có điểm từ 8 trở lên cần viết (lop = '11A1' OR lop = '11A2') AND diem_tin >= 8.", true, "Ngoặc đổi thứ tự ưu tiên."],
    ["Có thể viết gọn điều kiện lớp bằng lop IN ('11A1', '11A2').", true, "IN tương đương nhiều OR."],
    ["Câu lệnh của Lan báo lỗi cú pháp.", false, "Câu lệnh hợp lệ nhưng sai ý nghĩa."],
  ]],
  // ===== T11 =====
  ['T11', 'NB', "Các câu lệnh cập nhật dữ liệu trong SQL.", [
    ["INSERT INTO dùng để thêm bản ghi.", true, "Đúng."],
    ["UPDATE dùng để sửa dữ liệu đã có.", true, "Đúng."],
    ["DELETE FROM xóa cả cấu trúc bảng.", false, "DELETE chỉ xóa bản ghi; DROP TABLE mới xóa bảng."],
    ["CREATE TABLE dùng để tạo bảng mới.", true, "Đúng."],
  ]],
  ['T11', 'TH', "Bảng sach(ma, ten, so_luong). Thực hiện lần lượt: (1) UPDATE sach SET so_luong = so_luong + 5 WHERE ma = 'S02'; (2) DELETE FROM sach WHERE so_luong = 0;", [
    ["Lệnh (1) tăng thêm 5 cuốn cho sách S02.", true, "Cộng 5 vào giá trị cũ."],
    ["Lệnh (1) đặt số lượng mọi sách bằng 5.", false, "Có WHERE nên chỉ sách S02."],
    ["Lệnh (2) xóa các sách hết hàng.", true, "Các bản ghi so_luong = 0."],
    ["Nếu S02 trước đó có số lượng 0 thì sau hai lệnh S02 bị xóa.", false, "Sau lệnh (1) S02 có 5 cuốn nên không bị xóa."],
  ]],
  ['T11', 'VD', "Thầy giáo cần: chuyển học sinh HS07 từ lớp 11A1 sang 11A3 và xóa các phiếu mượn sách đã trả của năm học trước, trên bảng hoc_sinh(ma_hs, ho_ten, ma_lop) và muon(ma, ma_hs, ngay_muon, da_tra).", [
    ["Câu lệnh UPDATE hoc_sinh SET ma_lop = '11A3' WHERE ma_hs = 'HS07'; đáp ứng yêu cầu thứ nhất.", true, "Chỉ sửa bản ghi HS07."],
    ["Câu lệnh UPDATE hoc_sinh SET ma_lop = '11A3'; cũng đúng vì ngắn gọn hơn.", false, "Thiếu WHERE sẽ chuyển mọi học sinh."],
    ["Yêu cầu thứ hai cần DELETE với điều kiện da_tra và ngày mượn thuộc năm học trước.", true, "Hai điều kiện kết hợp bằng AND."],
    ["Nên chạy SELECT với cùng điều kiện trước khi DELETE để kiểm tra.", true, "Tránh xóa nhầm."],
  ]],
  // ===== T12 =====
  ['T12', 'NB', "Bảo mật và phân quyền truy cập dữ liệu.", [
    ["Mật khẩu mạnh nên dài, kết hợp chữ hoa, chữ thường, số và kí tự đặc biệt.", true, "Tăng độ khó đoán."],
    ["Chia sẻ mật khẩu cho bạn thân là an toàn.", false, "Mật khẩu phải giữ bí mật."],
    ["Phân quyền giúp mỗi người chỉ thao tác trong phạm vi được phép.", true, "Mục đích phân quyền."],
    ["Sao lưu dữ liệu là một biện pháp bảo vệ dữ liệu.", true, "Giúp phục hồi khi sự cố."],
  ]],
  ['T12', 'TH', "Hệ thống iSQL Lab: học sinh chỉ xem kết quả của mình; giáo viên quản trị xem kết quả mọi học sinh; mật khẩu được lưu dạng băm.", [
    ["Học sinh không xem được điểm của bạn khác là kết quả của phân quyền.", true, "Phân quyền theo vai trò."],
    ["Lưu mật khẩu dạng băm giúp giáo viên đọc được mật khẩu gốc của học sinh khi cần.", false, "Băm là một chiều, không khôi phục được mật khẩu gốc."],
    ["Khi học sinh quên mật khẩu, giáo viên đặt lại mật khẩu mới thay vì xem mật khẩu cũ.", true, "Đúng quy trình khi lưu băm."],
    ["Kiểm tra quyền chỉ cần làm ở giao diện, máy chủ không cần kiểm tra.", false, "Máy chủ phải kiểm tra quyền vì giao diện có thể bị can thiệp."],
  ]],
  ['T12', 'VD', "Một học sinh nhận được đường link “Cập nhật thông tin tài khoản học tập” yêu cầu nhập tên đăng nhập và mật khẩu, trang web có địa chỉ lạ, giao diện giống trang của trường.", [
    ["Đây có dấu hiệu của hình thức lừa đảo giả mạo (phishing).", true, "Địa chỉ lạ, giả giao diện để lấy mật khẩu."],
    ["Nên kiểm tra kĩ địa chỉ trang web trước khi nhập thông tin.", true, "Biện pháp phòng tránh cơ bản."],
    ["Nếu đã lỡ nhập mật khẩu, cần đổi mật khẩu ngay và báo cho giáo viên.", true, "Giảm thiệt hại."],
    ["Có thể chuyển tiếp link cho cả lớp để mọi người cùng cập nhật.", false, "Làm lan rộng rủi ro."],
  ]],
];
