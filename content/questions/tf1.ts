// Câu hỏi đúng/sai – đợt 1. Mỗi câu: ngữ cảnh + 4 nhận định a, b, c, d.
import type { Tf } from './types.js';

export const TF_1: Tf[] = [
  ['T01', 'TH', 'Thư viện trường THPT trước đây quản lí sách bằng sổ ghi chép. Mỗi lần học sinh mượn sách, thủ thư ghi tay tên học sinh, tên sách, ngày mượn. Nhà trường dự định chuyển sang quản lí bằng cơ sở dữ liệu trên máy tính.', [
    ['Dữ liệu về sách, học sinh và phiếu mượn là các dữ liệu có liên quan với nhau nên phù hợp tổ chức thành một CSDL.', true, 'Các dữ liệu này liên quan qua việc mượn – trả, phù hợp lưu trữ có tổ chức.'],
    ['Khi dùng CSDL, thủ thư có thể tìm nhanh những học sinh đang mượn sách quá hạn.', true, 'Truy vấn lọc theo ngày mượn và trạng thái trả giúp tìm nhanh.'],
    ['Chuyển sang CSDL thì không cần sao lưu vì máy tính không bao giờ mất dữ liệu.', false, 'Thiết bị có thể hỏng, nhiễm mã độc… nên vẫn phải sao lưu định kì.'],
    ['CSDL chỉ có lợi khi số lượng sách lớn hơn 1 triệu cuốn.', false, 'CSDL hữu ích ở mọi quy mô, giúp tìm kiếm, thống kê, giảm sai sót.'],
  ]],
  ['T01', 'VD', 'Một cửa hàng lưu thông tin khách hàng trong ba tệp bảng tính khác nhau: tệp bán hàng, tệp bảo hành và tệp khuyến mãi. Địa chỉ của khách được nhập lặp lại trong cả ba tệp.', [
    ['Cách lưu trữ này gây dư thừa dữ liệu.', true, 'Cùng một địa chỉ được lưu ở ba nơi.'],
    ['Khi khách đổi địa chỉ, nếu chỉ sửa ở tệp bán hàng thì dữ liệu giữa các tệp có thể mâu thuẫn.', true, 'Hai tệp còn lại vẫn lưu địa chỉ cũ.'],
    ['Tổ chức thành CSDL với bảng KHACH_HANG riêng giúp mỗi địa chỉ chỉ cần lưu ở một nơi.', true, 'Các bảng khác chỉ cần tham chiếu mã khách hàng.'],
    ['Lưu trùng lặp ở nhiều tệp giúp dữ liệu luôn nhất quán hơn.', false, 'Ngược lại, lưu trùng lặp dễ gây không nhất quán.'],
  ]],
  ['T02', 'TH', 'Trường học sử dụng hệ quản trị CSDL MySQL để quản lí điểm. Giáo viên nhập điểm qua một website; học sinh xem điểm của mình qua tài khoản cá nhân.', [
    ['MySQL là một hệ quản trị CSDL quan hệ.', true, 'MySQL là HQTCSDL quan hệ phổ biến.'],
    ['Website nhập điểm giao tiếp với dữ liệu điểm thông qua hệ quản trị CSDL.', true, 'Ứng dụng gửi yêu cầu, HQTCSDL thao tác trên CSDL.'],
    ['Việc học sinh chỉ xem được điểm của mình thể hiện chức năng kiểm soát truy cập.', true, 'Đây là phân quyền/kiểm soát truy cập.'],
    ['Hệ quản trị CSDL chỉ có chức năng lưu trữ, không hỗ trợ truy vấn dữ liệu.', false, 'HQTCSDL cung cấp đầy đủ công cụ định nghĩa, cập nhật, truy vấn và kiểm soát.'],
  ]],
  ['T02', 'VD', 'Hai thủ kho cùng lúc thao tác trên bảng TON_KHO: thủ kho A xuất 5 thùng hàng, thủ kho B nhập 10 thùng cho cùng một mặt hàng đang có 20 thùng.', [
    ['Nếu không có cơ chế điều khiển đồng thời, kết quả cuối có thể bị sai (ví dụ chỉ còn 15 hoặc 30 thùng).', true, 'Hai cập nhật ghi đè nhau gây mất cập nhật.'],
    ['Kết quả đúng sau hai thao tác là 25 thùng.', true, '20 − 5 + 10 = 25.'],
    ['HQTCSDL có thể dùng cơ chế giao dịch, khóa để bảo đảm kết quả đúng.', true, 'Giao dịch và khóa giúp các thao tác đồng thời thực hiện tuần tự hợp lệ.'],
    ['Để an toàn, mọi CSDL chỉ nên cho phép một người dùng tại một thời điểm.', false, 'HQTCSDL hỗ trợ nhiều người dùng đồng thời, không cần hạn chế như vậy.'],
  ]],
  ['T03', 'TH', 'Một hệ thống bán vé xem phim trực tuyến gồm: máy chủ lưu CSDL suất chiếu và vé, ứng dụng web cho khách đặt vé, nhân viên quản trị cập nhật lịch chiếu và một kĩ thuật viên chuyên sao lưu, cấp quyền cho CSDL.', [
    ['Hệ thống trên hoạt động theo mô hình khách – chủ.', true, 'Ứng dụng web (khách) gửi yêu cầu tới máy chủ CSDL.'],
    ['Kĩ thuật viên sao lưu, cấp quyền đóng vai trò người quản trị CSDL.', true, 'Đây là nhiệm vụ của người quản trị CSDL.'],
    ['Khách đặt vé là người lập trình ứng dụng.', false, 'Khách là người dùng cuối.'],
    ['Ứng dụng web là một thành phần của hệ CSDL.', true, 'Hệ CSDL gồm CSDL, HQTCSDL và các ứng dụng, người khai thác.'],
  ]],
  ['T03', 'VD', 'Ngân hàng có chi nhánh ở nhiều tỉnh. Dữ liệu tài khoản của khách được lưu tại máy chủ ở chi nhánh gần khách nhất, nhưng khách có thể giao dịch ở bất kì chi nhánh nào và hệ thống vẫn hoạt động như một CSDL thống nhất.', [
    ['Đây là một ví dụ về CSDL phân tán.', true, 'Dữ liệu đặt ở nhiều nơi nhưng khai thác như một CSDL logic.'],
    ['Nếu mạng giữa các chi nhánh gặp sự cố, một số giao dịch liên chi nhánh có thể bị ảnh hưởng.', true, 'CSDL phân tán phụ thuộc vào kết nối mạng.'],
    ['Trong CSDL phân tán, người dùng phải biết dữ liệu của mình nằm ở máy chủ nào mới truy cập được.', false, 'Tính trong suốt giúp người dùng không cần biết vị trí vật lí.'],
    ['Mô hình phân tán có thể giúp tăng tốc truy cập cho người dùng ở gần nơi lưu dữ liệu.', true, 'Dữ liệu đặt gần nơi sử dụng giảm độ trễ.'],
  ]],
  ['T04', 'NB', 'Cho bảng HOC_SINH gồm các cột MaHS, HoTen, NgaySinh, GioiTinh, MaLop và có 35 hàng dữ liệu.', [
    ['Bảng có 5 thuộc tính.', true, 'Có 5 cột: MaHS, HoTen, NgaySinh, GioiTinh, MaLop.'],
    ['Bảng có 35 bản ghi.', true, 'Mỗi hàng là một bản ghi.'],
    ['Trong mô hình quan hệ, bảng HOC_SINH được gọi là một quan hệ.', true, 'Mỗi bảng là một quan hệ.'],
    ['Thứ tự các cột quyết định nội dung dữ liệu, đổi thứ tự cột sẽ làm sai dữ liệu.', false, 'Các cột được phân biệt bằng tên nên đổi thứ tự không làm thay đổi ý nghĩa dữ liệu.'],
  ]],
  ['T04', 'TH', 'Bảng LOP_HOC có các cột MaLop, TenLop, GVCN, DanhSachHS; trong đó cột DanhSachHS lưu chuỗi họ tên tất cả học sinh của lớp, cách nhau bởi dấu phẩy.', [
    ['Mỗi ô của cột DanhSachHS chứa nhiều giá trị nên chưa phù hợp với mô hình quan hệ.', true, 'Giá trị ở mỗi ô nên là nguyên tố.'],
    ['Thiết kế này giúp dễ dàng tìm học sinh theo họ tên và sắp xếp học sinh theo ngày sinh.', false, 'Danh sách dạng chuỗi rất khó truy vấn, không có ngày sinh.'],
    ['Nên tách học sinh sang bảng HOC_SINH riêng có cột MaLop liên kết với LOP_HOC.', true, 'Đây là thiết kế chuẩn liên kết một – nhiều.'],
    ['Mô hình quan hệ cho phép một ô chứa danh sách nhiều giá trị khác kiểu.', false, 'Mỗi ô chứa một giá trị thuộc miền của thuộc tính.'],
  ]],
  ['T05', 'TH', 'Bảng SAN_PHAM có các trường: MaSP (văn bản), TenSP (văn bản), DonGia (số nguyên), NgayNhap (ngày), ConHang (logic).', [
    ['Trường ConHang chỉ nhận giá trị Đúng hoặc Sai.', true, 'Kiểu logic có hai giá trị.'],
    ['Có thể tính tổng giá trị hàng bằng phép toán trên trường DonGia.', true, 'DonGia là kiểu số nên dùng được trong phép tính.'],
    ['Trường NgayNhap kiểu ngày giúp sắp xếp sản phẩm theo thời gian nhập chính xác.', true, 'Kiểu ngày so sánh, sắp xếp theo thời gian đúng.'],
    ['Nếu lưu DonGia kiểu văn bản thì vẫn sắp xếp theo giá chính xác như kiểu số.', false, 'So sánh văn bản theo kí tự: "90000" > "100000" là sai về giá trị.'],
  ]],
  ['T05', 'VD', 'Một bảng DIEM_THI(MaHS, HoTen, Toan, Van, Anh, TongDiem) được giáo viên nhập tay, trong đó TongDiem do giáo viên tự cộng rồi nhập vào.', [
    ['Trường TongDiem có thể tính từ Toan, Van, Anh nên không nhất thiết phải lưu.', true, 'Dữ liệu dẫn xuất có thể tính khi truy vấn.'],
    ['Nếu sửa điểm Toán mà quên sửa TongDiem thì dữ liệu sẽ mâu thuẫn.', true, 'Lưu dữ liệu dẫn xuất dễ gây không nhất quán.'],
    ['Có thể dùng truy vấn SELECT Toan + Van + Anh để tính tổng điểm khi cần.', true, 'SQL cho phép biểu thức tính toán trong SELECT.'],
    ['Mỗi môn là một trường nên bảng có tổng cộng 4 trường.', false, 'Bảng có 6 trường: MaHS, HoTen, Toan, Van, Anh, TongDiem.'],
  ]],
  ['T06', 'TH', 'Cho bảng MUON_SACH(MaPhieu, MaBD, MaSach, NgayMuon), trong đó MaBD tham chiếu bảng BAN_DOC(MaBD, HoTen) và MaSach tham chiếu bảng SACH(MaSach, TenSach).', [
    ['MaPhieu là lựa chọn phù hợp làm khóa chính của MUON_SACH.', true, 'Mỗi phiếu có mã riêng, xác định duy nhất bản ghi.'],
    ['MaBD và MaSach là các khóa ngoại của bảng MUON_SACH.', true, 'Chúng tham chiếu khóa chính của BAN_DOC và SACH.'],
    ['Trong bảng MUON_SACH, giá trị MaBD không được lặp lại.', false, 'Một bạn đọc có thể mượn nhiều lần nên MaBD được lặp lại.'],
    ['Có thể nhập phiếu mượn với MaSach chưa có trong bảng SACH nếu HQTCSDL kiểm tra khóa ngoại.', false, 'Vi phạm toàn vẹn tham chiếu nên bị từ chối.'],
  ]],
  ['T06', 'VD', 'Bảng KET_QUA(MaHS, MaMon, HocKi, Diem) lưu điểm từng môn của học sinh theo từng học kì. Mỗi học sinh có đúng một điểm cho mỗi môn trong mỗi học kì.', [
    ['Chỉ dùng MaHS làm khóa chính là đủ.', false, 'Một học sinh có nhiều bản ghi (nhiều môn, nhiều học kì).'],
    ['Bộ ba (MaHS, MaMon, HocKi) có thể làm khóa chính.', true, 'Bộ ba xác định duy nhất một điểm.'],
    ['Cặp (MaHS, MaMon) đủ làm khóa chính nếu học sinh học một môn ở cả hai học kì.', false, 'Cùng học sinh, cùng môn sẽ có hai bản ghi ở hai học kì.'],
    ['MaHS trong KET_QUA nên là khóa ngoại tham chiếu bảng học sinh.', true, 'Đảm bảo điểm luôn thuộc về học sinh tồn tại.'],
  ]],
  ['T07', 'TH', 'CSDL câu lạc bộ có các bảng: HOC_SINH(MaHS, HoTen), CLB(MaCLB, TenCLB) và THAM_GIA(MaHS, MaCLB, NgayVao). Mỗi học sinh có thể tham gia nhiều câu lạc bộ.', [
    ['Giữa HOC_SINH và CLB có liên kết nhiều – nhiều.', true, 'Một học sinh nhiều CLB, một CLB nhiều học sinh.'],
    ['Bảng THAM_GIA đóng vai trò bảng trung gian.', true, 'Nó tách liên kết nhiều – nhiều thành hai liên kết một – nhiều.'],
    ['Khóa chính hợp lí của THAM_GIA là cặp (MaHS, MaCLB).', true, 'Mỗi học sinh tham gia mỗi CLB một lần.'],
    ['Có thể bỏ bảng THAM_GIA bằng cách thêm một cột MaCLB vào bảng HOC_SINH mà không mất thông tin.', false, 'Một cột chỉ lưu được một CLB cho mỗi học sinh.'],
  ]],
  ['T07', 'VD', 'Sơ đồ quan hệ của CSDL bán hàng: KHACH_HANG(MaKH) 1 — n DON_HANG(MaDH, MaKH) 1 — n CHI_TIET(MaDH, MaSP, SoLuong) n — 1 SAN_PHAM(MaSP).', [
    ['Mỗi đơn hàng thuộc về đúng một khách hàng.', true, 'DON_HANG chứa khóa ngoại MaKH.'],
    ['Một sản phẩm có thể xuất hiện trong nhiều đơn hàng.', true, 'SAN_PHAM 1 — n CHI_TIET.'],
    ['Để biết tên khách hàng đã mua sản phẩm X cần kết nối ít nhất bốn bảng KHACH_HANG, DON_HANG, CHI_TIET, SAN_PHAM (nếu lọc theo tên sản phẩm).', true, 'Phải đi qua chuỗi liên kết từ SAN_PHAM tới KHACH_HANG.'],
    ['Bảng CHI_TIET có liên kết trực tiếp với KHACH_HANG.', false, 'CHI_TIET chỉ liên kết với DON_HANG và SAN_PHAM.'],
  ]],
  ['T08', 'TH', 'Bảng HOC_SINH có khai báo: MaHS là khóa chính; HoTen NOT NULL; DiemTB có ràng buộc CHECK (DiemTB BETWEEN 0 AND 10); MaLop là khóa ngoại tới LOP.', [
    ['Thêm học sinh có DiemTB = 10.5 sẽ bị từ chối.', true, 'Vi phạm ràng buộc CHECK.'],
    ['Thêm học sinh không nhập họ tên vẫn được chấp nhận.', false, 'HoTen có ràng buộc NOT NULL.'],
    ['Hai học sinh có thể trùng MaHS nếu khác lớp.', false, 'Khóa chính không được trùng trong toàn bảng.'],
    ['Thêm học sinh với MaLop chưa tồn tại trong bảng LOP vi phạm toàn vẹn tham chiếu.', true, 'Khóa ngoại phải tham chiếu bản ghi tồn tại.'],
  ]],
  ['T08', 'VD', 'Giáo viên muốn xóa môn "Công nghệ" khỏi bảng MON_HOC nhưng bảng DIEM vẫn còn nhiều bản ghi điểm của môn này, với MaMon là khóa ngoại tham chiếu MON_HOC.', [
    ['Nếu ràng buộc khóa ngoại đang hoạt động, thao tác xóa có thể bị từ chối.', true, 'Xóa bản ghi đang được tham chiếu vi phạm toàn vẹn.'],
    ['Có thể xóa các bản ghi điểm của môn đó trước, rồi mới xóa môn học.', true, 'Khi không còn tham chiếu thì xóa được.'],
    ['Xóa môn học sẽ không ảnh hưởng gì đến tính nhất quán dữ liệu.', false, 'Nếu xóa được thì bảng DIEM có bản ghi "mồ côi".'],
    ['Ràng buộc toàn vẹn tham chiếu chỉ được kiểm tra khi thêm dữ liệu, không kiểm tra khi xóa.', false, 'Kiểm tra cả khi thêm, sửa và xóa.'],
  ]],
  ['T09', 'TH', 'Cho bảng SACH(MaSach, TenSach, TheLoai, NamXB, SoLuong). Thủ thư cần: (1) danh sách sách thể loại "Tin học"; (2) danh sách sách xếp theo năm xuất bản mới nhất; (3) tổng số lượng sách mỗi thể loại.', [
    ['Yêu cầu (1) cần thao tác lọc theo điều kiện.', true, 'Lọc TheLoai = \'Tin học\'.'],
    ['Yêu cầu (2) cần sắp xếp giảm dần theo NamXB.', true, 'Mới nhất trước là giảm dần.'],
    ['Yêu cầu (3) cần gộp nhóm theo TheLoai và tính tổng SoLuong.', true, 'GROUP BY TheLoai, SUM(SoLuong).'],
    ['Cả ba yêu cầu đều làm thay đổi dữ liệu trong bảng SACH.', false, 'Đây đều là truy vấn đọc dữ liệu.'],
  ]],
  ['T09', 'VD', 'Cho bảng HS(MaHS, HoTen, MaLop) có 120 bản ghi và LOP(MaLop, TenLop) có 3 bản ghi; mọi học sinh đều thuộc một lớp có trong bảng LOP.', [
    ['Truy vấn SELECT * FROM HS, LOP; (không có điều kiện nối) trả về 360 hàng.', true, 'Tích Đề-các: 120 × 3 = 360.'],
    ['Truy vấn kết nối HS với LOP theo điều kiện HS.MaLop = LOP.MaLop trả về 120 hàng.', true, 'Mỗi học sinh ghép đúng một lớp.'],
    ['Thêm điều kiện LOP.TenLop = \'11A1\' vào truy vấn kết nối sẽ cho kết quả nhiều hơn 120 hàng.', false, 'Thêm điều kiện lọc chỉ làm giảm hoặc giữ nguyên số hàng.'],
    ['Thiếu điều kiện nối khi kết nối hai bảng thường cho kết quả sai, có nhiều hàng vô nghĩa.', true, 'Mỗi học sinh bị ghép với mọi lớp.'],
  ]],
  ['T10', 'TH', "Cho câu lệnh: SELECT ho_ten, diem FROM hoc_sinh WHERE lop = '11A1' AND diem >= 8 ORDER BY diem DESC;", [
    ['Kết quả gồm hai cột ho_ten và diem.', true, 'SELECT chọn hai cột.'],
    ['Kết quả chỉ gồm học sinh lớp 11A1 có điểm từ 8 trở lên.', true, 'Hai điều kiện nối bằng AND.'],
    ['Học sinh có điểm cao nhất được xếp cuối danh sách.', false, 'DESC sắp xếp giảm dần, điểm cao nhất ở đầu.'],
    ["Nếu thay AND bằng OR, kết quả có thể chứa học sinh lớp khác có điểm từ 8 trở lên.", true, 'OR chỉ cần một điều kiện đúng.'],
  ]],
  ['T10', 'VD', 'Bảng nhan_vien(ma_nv, ho_ten, phong, luong). Một học sinh viết: SELECT ho_ten FROM nhan_vien WHERE phong = \'Kế toán\' OR phong = \'Nhân sự\' AND luong > 10000000;', [
    ['Trong SQL, toán tử AND được ưu tiên thực hiện trước OR.', true, 'Thứ tự ưu tiên: NOT, AND, OR.'],
    ['Câu lệnh trả về mọi nhân viên phòng Kế toán, bất kể lương.', true, "Điều kiện được hiểu là phong='Kế toán' OR (phong='Nhân sự' AND luong>...)."],
    ['Muốn lấy nhân viên hai phòng có lương trên 10 triệu, cần đặt hai điều kiện phòng trong ngoặc đơn.', true, '(phong = ... OR phong = ...) AND luong > ...'],
    ["Có thể viết gọn điều kiện phòng bằng phong IN ('Kế toán', 'Nhân sự').", true, 'IN tương đương nhiều điều kiện OR.'],
  ]],
  ['T11', 'TH', "Cho bảng lop(ma_lop, ten_lop, si_so) và câu lệnh: UPDATE lop SET si_so = si_so + 1 WHERE ma_lop = 'L2';", [
    ['Câu lệnh làm tăng sĩ số của lớp có mã L2 thêm 1.', true, 'SET si_so = si_so + 1 với điều kiện ma_lop.'],
    ['Câu lệnh tạo thêm một bản ghi mới trong bảng lop.', false, 'UPDATE chỉ sửa bản ghi có sẵn.'],
    ['Nếu không có lớp nào mã L2, câu lệnh không làm thay đổi dữ liệu.', true, 'Không bản ghi nào thỏa điều kiện.'],
    ['Bỏ mệnh đề WHERE thì chỉ lớp đầu tiên được tăng sĩ số.', false, 'Bỏ WHERE thì mọi lớp đều bị cập nhật.'],
  ]],
  ['T11', 'VD', 'Giáo viên cần: (1) thêm học sinh mới; (2) xóa các học sinh đã chuyển trường; (3) đổi tên một môn học; (4) tạo bảng lưu điểm rèn luyện.', [
    ['Yêu cầu (1) dùng câu lệnh INSERT INTO.', true, 'Thêm bản ghi mới.'],
    ['Yêu cầu (2) dùng câu lệnh DROP TABLE.', false, 'DROP TABLE xóa cả bảng; cần DELETE FROM ... WHERE ...'],
    ['Yêu cầu (3) dùng câu lệnh UPDATE.', true, 'Sửa giá trị trường tên môn.'],
    ['Yêu cầu (4) dùng câu lệnh CREATE TABLE.', true, 'Tạo cấu trúc bảng mới.'],
  ]],
  ['T12', 'TH', 'Website quản lí điểm của trường phân quyền: quản trị viên toàn quyền; giáo viên nhập, sửa điểm lớp mình dạy; học sinh chỉ xem điểm của bản thân.', [
    ['Học sinh có thể sửa điểm của mình nếu biết đường dẫn trang sửa điểm.', false, 'Máy chủ phải kiểm tra quyền ở mọi yêu cầu, không chỉ ẩn giao diện.'],
    ['Phân quyền như trên giúp giảm nguy cơ dữ liệu điểm bị thay đổi trái phép.', true, 'Mỗi vai trò chỉ được thao tác phù hợp.'],
    ['Giáo viên bộ môn được xem và sửa điểm của mọi lớp trong trường.', false, 'Chỉ lớp mình dạy theo quy định trên.'],
    ['Nên ghi nhật kí các lần sửa điểm để có thể kiểm tra khi cần.', true, 'Nhật kí giúp truy vết.'],
  ]],
  ['T12', 'VD', 'Một học sinh nhận được tin nhắn: "Tài khoản học tập của bạn sắp bị khóa, hãy gửi tên đăng nhập và mật khẩu qua đường link sau để xác minh".', [
    ['Đây có dấu hiệu của hình thức lừa đảo đánh cắp tài khoản (phishing).', true, 'Yêu cầu cung cấp mật khẩu qua đường link lạ.'],
    ['Học sinh nên gửi mật khẩu để tránh bị khóa tài khoản.', false, 'Không bao giờ cung cấp mật khẩu qua tin nhắn, đường link lạ.'],
    ['Nên báo cho giáo viên hoặc quản trị hệ thống về tin nhắn này.', true, 'Giúp cảnh báo và ngăn chặn.'],
    ['Nếu đã lỡ nhập mật khẩu, cần đổi mật khẩu ngay.', true, 'Hạn chế kẻ xấu sử dụng tài khoản.'],
  ]],
];
