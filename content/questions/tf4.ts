// Câu hỏi đúng/sai – đợt 4: các chủ đề Tin học 11 trước phần CSDL (T13–T19) và hướng nghiệp (T20).
import type { Tf } from './types.js';

export const TF_4: Tf[] = [
  // ===== T13 – Hệ điều hành =====
  ['T13', 'NB', "Về hệ điều hành và chức năng của nó.", [
    ["Hệ điều hành là phần mềm ứng dụng giống trình soạn thảo văn bản.", false, "Hệ điều hành là phần mềm hệ thống."],
    ["Hệ điều hành quản lí tệp, thư mục, bộ nhớ và thiết bị.", true, "Đây là các chức năng cơ bản."],
    ["Android và iOS là các hệ điều hành cho thiết bị di động.", true, "Hai hệ điều hành di động phổ biến nhất."],
    ["Mỗi máy tính chỉ có thể cài đặt duy nhất một hệ điều hành trong suốt vòng đời.", false, "Có thể cài lại, nâng cấp hoặc cài nhiều hệ điều hành."],
  ]],
  ['T13', 'TH', "Bạn An lưu tệp D:\\HocTap\\Tin11\\BaiTap.docx rồi xóa bằng phím Delete.", [
    ["Tệp BaiTap.docx nằm trong thư mục Tin11.", true, "Thư mục chứa trực tiếp tệp đứng ngay trước tên tệp."],
    ["Thư mục HocTap nằm trong thư mục Tin11.", false, "Ngược lại: Tin11 nằm trong HocTap."],
    ["Sau khi xóa bằng phím Delete, tệp thường vào Thùng rác và có thể khôi phục.", true, "Shift + Delete mới xóa vĩnh viễn."],
    ["Đuôi .docx cho biết đây là tệp bảng tính.", false, ".docx là văn bản Word; bảng tính là .xlsx."],
  ]],
  ['T13', 'TH', "Máy tính đang mở trình duyệt, phần mềm soạn thảo và trình phát nhạc cùng lúc.", [
    ["Đây là ví dụ về khả năng đa nhiệm của hệ điều hành.", true, "Nhiều chương trình chạy đồng thời."],
    ["Hệ điều hành cấp phát bộ nhớ RAM cho từng chương trình.", true, "Quản lí bộ nhớ là nhiệm vụ của hệ điều hành."],
    ["Task Manager có thể dùng để xem chương trình nào chiếm nhiều tài nguyên.", true, "Hiển thị CPU, RAM của từng tiến trình."],
    ["Khi tắt máy, các chương trình đang mở vẫn lưu nguyên trạng thái trong RAM.", false, "RAM mất dữ liệu khi tắt nguồn."],
  ]],
  ['T13', 'VD', "Máy tính của phòng tin học thường xuyên chậm và hiện cảnh báo cập nhật bảo mật.", [
    ["Nên lưu công việc rồi cài bản cập nhật bảo mật.", true, "Vá lỗ hổng giúp máy an toàn hơn."],
    ["Tắt hẳn cập nhật sẽ giúp máy an toàn hơn.", false, "Không cập nhật thì lỗ hổng không được vá."],
    ["Có thể dùng Task Manager để kết thúc chương trình bị treo.", true, "End task cho tiến trình không phản hồi."],
    ["Định dạng lại ổ cứng là bước đầu tiên nên làm khi máy chậm.", false, "Đó là biện pháp cuối, gây mất dữ liệu."],
  ]],
  ['T13', 'NB', "So sánh giao diện dòng lệnh và giao diện đồ họa.", [
    ["MS-DOS sử dụng giao diện dòng lệnh.", true, "Người dùng gõ lệnh."],
    ["Windows sử dụng giao diện đồ họa với cửa sổ, biểu tượng.", true, "GUI thao tác bằng chuột hoặc cảm ứng."],
    ["Giao diện đồ họa không cho phép dùng bàn phím.", false, "Vẫn dùng bàn phím, phím tắt bình thường."],
    ["Hệ điều hành Linux có cả giao diện dòng lệnh và giao diện đồ họa.", true, "Terminal và các môi trường desktop."],
  ]],

  // ===== T14 – Phần mềm nguồn mở và phần mềm chạy trên Internet =====
  ['T14', 'NB', "Phân loại phần mềm theo giấy phép.", [
    ["LibreOffice là phần mềm nguồn mở.", true, "Phát hành theo giấy phép nguồn mở."],
    ["Phần mềm miễn phí nào cũng là phần mềm nguồn mở.", false, "Miễn phí chưa chắc công bố mã nguồn."],
    ["Phần mềm thương mại yêu cầu mua giấy phép để sử dụng hợp pháp.", true, "Người dùng trả phí bản quyền."],
    ["Dùng phần mềm bẻ khóa là vi phạm bản quyền.", true, "Đồng thời tiềm ẩn mã độc."],
  ]],
  ['T14', 'TH', "Nhóm học sinh soạn báo cáo chung bằng Google Docs.", [
    ["Các thành viên có thể cùng chỉnh sửa tài liệu tại cùng một thời điểm.", true, "Cộng tác thời gian thực."],
    ["Google Docs là phần mềm chạy trên Internet.", true, "Dùng qua trình duyệt."],
    ["Không cần kết nối Internet vẫn luôn cộng tác được với nhau.", false, "Cộng tác cần mạng để đồng bộ."],
    ["Có thể xem lại lịch sử chỉnh sửa của tài liệu.", true, "Lịch sử phiên bản lưu các thay đổi."],
  ]],
  ['T14', 'TH', "Về giấy phép GNU GPL.", [
    ["Người dùng được quyền xem và sửa mã nguồn.", true, "Một trong các quyền tự do cơ bản."],
    ["Có thể đem phần mềm GPL đã sửa đi phân phối dưới dạng đóng, giấu mã nguồn.", false, "GPL yêu cầu công bố mã nguồn phái sinh."],
    ["Linux được phát hành theo giấy phép GPL.", true, "Nhân Linux dùng GPL phiên bản 2."],
    ["Phần mềm GPL bắt buộc phải phát hành miễn phí, không được thu phí khi phân phối.", false, "Được thu phí phân phối nhưng phải kèm mã nguồn."],
  ]],
  ['T14', 'VD', "Trường cần phần mềm cho 40 máy, kinh phí hạn chế.", [
    ["Dùng bộ ứng dụng văn phòng nguồn mở là lựa chọn hợp pháp và tiết kiệm.", true, "Không mất phí bản quyền."],
    ["Mua một giấy phép rồi cài cho cả 40 máy là hợp pháp.", false, "Mỗi máy cần giấy phép phù hợp."],
    ["Có thể kết hợp các ứng dụng web miễn phí cho một số nhu cầu.", true, "Ví dụ trình chiếu, biểu mẫu trực tuyến."],
    ["Tải phần mềm từ trang web lạ để tiết kiệm là an toàn.", false, "Nguy cơ mã độc cao."],
  ]],
  ['T14', 'NB', "Về phần mềm chạy trên Internet.", [
    ["Phần mềm chạy trên Internet thường được dùng qua trình duyệt.", true, "Không cần cài đặt."],
    ["Dữ liệu của phần mềm chạy trên Internet thường lưu trên máy chủ của nhà cung cấp.", true, "Có thể truy cập từ nhiều thiết bị."],
    ["Phần mềm chạy trên Internet không bao giờ thu phí.", false, "Nhiều dịch vụ có gói trả phí."],
    ["Khi nhà cung cấp ngừng dịch vụ, người dùng có thể mất quyền truy cập dữ liệu.", true, "Phụ thuộc nhà cung cấp."],
  ]],

  // ===== T15 – Bên trong máy tính =====
  ['T15', 'NB', "Các thành phần bên trong máy tính.", [
    ["CPU là bộ phận xử lí và điều khiển chính.", true, "Bộ não của máy tính."],
    ["Dữ liệu trong RAM vẫn còn sau khi tắt máy.", false, "RAM là bộ nhớ tạm thời."],
    ["Ổ SSD là bộ nhớ ngoài.", true, "Lưu trữ lâu dài."],
    ["Bo mạch chủ kết nối các linh kiện với nhau.", true, "Nền tảng truyền dữ liệu giữa các linh kiện."],
  ]],
  ['T15', 'TH', "Cho A = 1, B = 0.", [
    ["A AND B = 0.", true, "AND cần cả hai bằng 1."],
    ["A OR B = 1.", true, "OR chỉ cần một đầu vào bằng 1."],
    ["A XOR B = 0.", false, "Hai đầu vào khác nhau nên XOR = 1."],
    ["NOT A = 0.", true, "Phủ định của 1 là 0."],
  ]],
  ['T15', 'VD', "Hệ thống báo động: còi kêu khi cửa bị mở (A = 1) VÀ hệ thống đang bật (B = 1).", [
    ["Điều kiện còi kêu tương ứng với A AND B.", true, "Cả hai điều kiện phải đúng."],
    ["Khi hệ thống tắt (B = 0), mở cửa vẫn làm còi kêu.", false, "A AND 0 = 0."],
    ["Nếu đổi thành “cửa mở HOẶC cửa sổ mở” thì dùng phép OR.", true, "Chỉ cần một điều kiện."],
    ["Phép NOT có thể dùng để biểu diễn “hệ thống đang tắt” từ biến B.", true, "NOT B = 1 khi B = 0."],
  ]],
  ['T15', 'TH', "Về đơn vị đo dữ liệu.", [
    ["1 byte gồm 8 bit.", true, "Định nghĩa byte."],
    ["1 KB = 1024 byte.", true, "Theo quy ước nhị phân."],
    ["1 GB nhỏ hơn 1 MB.", false, "1 GB = 1024 MB."],
    ["Tệp 3 GB không thể chép vào USB còn trống 2 500 MB.", true, "3 GB = 3 072 MB > 2 500 MB."],
  ]],
  ['T15', 'VD', "Một học sinh muốn nâng cấp laptop cũ dùng ổ HDD, RAM 4 GB, thường mở nhiều tab trình duyệt.", [
    ["Thay ổ HDD bằng SSD giúp khởi động và mở ứng dụng nhanh hơn.", true, "SSD đọc ghi nhanh hơn nhiều."],
    ["Tăng RAM giúp mở nhiều tab cùng lúc mượt hơn.", true, "Đủ bộ nhớ cho nhiều tiến trình."],
    ["Thay màn hình lớn hơn sẽ làm máy xử lí nhanh hơn.", false, "Màn hình không ảnh hưởng tốc độ xử lí."],
    ["Trước khi thay ổ cứng nên sao lưu dữ liệu.", true, "Tránh mất dữ liệu."],
  ]],

  // ===== T16 – Kết nối máy tính với thiết bị số =====
  ['T16', 'NB', "Các cổng và chuẩn kết nối phổ biến.", [
    ["Cổng HDMI truyền được cả hình ảnh và âm thanh.", true, "Tín hiệu số đa phương tiện."],
    ["Cổng RJ45 dùng để cắm cáp mạng.", true, "Cáp Ethernet."],
    ["Bluetooth là kết nối có dây.", false, "Bluetooth là kết nối không dây tầm ngắn."],
    ["USB có thể dùng cho chuột, bàn phím và thiết bị lưu trữ.", true, "Chuẩn kết nối đa năng."],
  ]],
  ['T16', 'TH', "Giáo viên nối laptop với máy chiếu nhưng không thấy hình.", [
    ["Cần kiểm tra cáp kết nối đã cắm chắc chưa.", true, "Nguyên nhân thường gặp."],
    ["Cần chọn đúng nguồn tín hiệu vào trên máy chiếu.", true, "Ví dụ HDMI 1, HDMI 2."],
    ["Tổ hợp Windows + P giúp chọn chế độ xuất hình.", true, "Nhân bản hoặc mở rộng màn hình."],
    ["Phải cài lại hệ điều hành mới chiếu được.", false, "Không cần thiết."],
  ]],
  ['T16', 'VD', "Bạn nhặt được một USB không rõ chủ ở phòng máy.", [
    ["Cắm ngay vào máy để xem của ai là an toàn.", false, "USB lạ có thể chứa mã độc."],
    ["Nên đưa cho thầy cô hoặc bộ phận phụ trách.", true, "Cách xử lí an toàn, trung thực."],
    ["USB có thể bị cài mã độc tự chạy khi cắm vào máy.", true, "Đây là hình thức tấn công phổ biến."],
    ["Có thể định dạng USB để dùng cho mình.", false, "Không phải tài sản của mình."],
  ]],
  ['T16', 'TH', "Về thiết bị vào và thiết bị ra.", [
    ["Máy quét là thiết bị vào.", true, "Đưa hình ảnh tài liệu vào máy."],
    ["Máy in là thiết bị ra.", true, "Xuất dữ liệu ra giấy."],
    ["Màn hình cảm ứng vừa là thiết bị vào vừa là thiết bị ra.", true, "Hiển thị và nhận thao tác chạm."],
    ["Loa là thiết bị vào.", false, "Loa phát âm thanh, là thiết bị ra."],
  ]],
  ['T16', 'VD', "Cần chép ảnh từ điện thoại sang máy tính khi không có Internet.", [
    ["Có thể dùng cáp USB và chọn chế độ truyền tệp trên điện thoại.", true, "Không cần mạng."],
    ["Bắt buộc phải tải lên đám mây trước.", false, "Có nhiều cách không cần Internet."],
    ["Có thể dùng thẻ nhớ và đầu đọc thẻ.", true, "Một cách truyền dữ liệu khác."],
    ["Sau khi chép xong, nên tháo thiết bị an toàn trước khi rút cáp.", true, "Tránh lỗi dữ liệu."],
  ]],

  // ===== T17 – Lưu trữ, chia sẻ và tìm kiếm thông tin =====
  ['T17', 'NB', "Về lưu trữ trực tuyến.", [
    ["Google Drive, OneDrive là dịch vụ lưu trữ trực tuyến.", true, "Lưu tệp trên máy chủ qua Internet."],
    ["Tệp lưu trực tuyến có thể truy cập từ nhiều thiết bị.", true, "Chỉ cần đăng nhập tài khoản."],
    ["Lưu trữ trực tuyến hoàn toàn không cần Internet.", false, "Cần mạng để truy cập, đồng bộ."],
    ["Có thể phân quyền xem hoặc chỉnh sửa khi chia sẻ tệp.", true, "Kiểm soát truy cập."],
  ]],
  ['T17', 'TH', "Về các toán tử tìm kiếm.", [
    ["Cụm từ trong ngoặc kép được tìm khớp chính xác.", true, "Ví dụ \"khóa chính\"."],
    ["Dấu trừ trước từ khóa giúp loại kết quả chứa từ đó.", true, "Ví dụ python -rắn."],
    ["site:edu.vn giúp tìm trong các trang có tên miền edu.vn.", true, "Lọc theo tên miền."],
    ["filetype:pdf sẽ chuyển trang web thành tệp PDF.", false, "filetype chỉ lọc kết quả theo kiểu tệp."],
  ]],
  ['T17', 'VD', "Nhóm dự án chia sẻ thư mục tài liệu trên đám mây.", [
    ["Nên chia sẻ đích danh cho từng thành viên với quyền chỉnh sửa.", true, "Đúng người, đúng quyền."],
    ["Chế độ “bất kì ai có liên kết đều được chỉnh sửa” là an toàn nhất.", false, "Liên kết lan truyền có thể bị lạm dụng."],
    ["Có thể khôi phục nội dung cũ nhờ lịch sử phiên bản.", true, "Dịch vụ lưu các phiên bản trước."],
    ["Người được chia sẻ quyền xem có thể xóa tệp gốc.", false, "Quyền xem không cho phép sửa, xóa."],
  ]],
  ['T17', 'TH', "Đánh giá độ tin cậy của thông tin trên Internet.", [
    ["Thông tin được nhiều người chia sẻ chắc chắn là đúng.", false, "Tin giả cũng lan truyền mạnh."],
    ["Nên đối chiếu với các nguồn chính thống.", true, "Ví dụ trang của cơ quan nhà nước, nhà trường."],
    ["Bài viết có tác giả, ngày đăng, nguồn trích dẫn thường đáng tin hơn.", true, "Có thể kiểm chứng."],
    ["Khi dùng thông tin cho bài tập cần ghi nguồn.", true, "Tôn trọng bản quyền, tránh đạo văn."],
  ]],
  ['T17', 'VD', "Bạn cần tài liệu ôn tập Tin học 11 dạng PDF từ các trang giáo dục.", [
    ["Truy vấn: ôn tập tin học 11 filetype:pdf site:edu.vn là phù hợp.", true, "Kết hợp lọc kiểu tệp và tên miền."],
    ["Chỉ gõ từ “pdf” là đủ.", false, "Quá chung chung."],
    ["Nên xem nguồn đăng tải trước khi tải tệp về.", true, "Tránh tệp chứa mã độc."],
    ["Có thể tự ý đăng lại tài liệu có bản quyền lên mạng xã hội để bán.", false, "Vi phạm quyền tác giả."],
  ]],

  // ===== T18 – Thư điện tử và mạng xã hội =====
  ['T18', 'NB', "Các trường khi soạn thư điện tử.", [
    ["To là người nhận chính.", true, "Người nhận trực tiếp."],
    ["Người nhận trong CC thấy được nhau.", true, "CC hiển thị công khai."],
    ["Người nhận khác thấy được địa chỉ trong BCC.", false, "BCC là bản sao ẩn."],
    ["Subject là tiêu đề thư.", true, "Tóm tắt nội dung."],
  ]],
  ['T18', 'TH', "Giáo viên gửi thông báo họp cho 40 phụ huynh.", [
    ["Đặt địa chỉ phụ huynh ở BCC để bảo vệ thông tin cá nhân.", true, "Phụ huynh không thấy địa chỉ của nhau."],
    ["Đặt tất cả ở CC là cách tốt nhất để bảo mật.", false, "CC làm lộ toàn bộ địa chỉ."],
    ["Tiêu đề thư nên nêu rõ nội dung, ví dụ “Thông báo họp phụ huynh lớp 11A1”.", true, "Giúp người nhận nắm nhanh."],
    ["Nếu phụ huynh bấm Reply All khi giáo viên dùng BCC, thư sẽ gửi tới mọi phụ huynh khác.", false, "Phụ huynh không có danh sách BCC."],
  ]],
  ['T18', 'VD', "Nhận email: “Hộp thư sắp bị khóa, nhấp vào đây và nhập mật khẩu trong 24 giờ”.", [
    ["Đây có dấu hiệu của thư lừa đảo giả mạo.", true, "Tạo áp lực thời gian, đòi mật khẩu."],
    ["Nên kiểm tra kĩ địa chỉ người gửi và tên miền liên kết.", true, "Thường là tên miền giả."],
    ["Nên nhập mật khẩu để tránh bị khóa.", false, "Sẽ bị đánh cắp tài khoản."],
    ["Bật xác thực hai yếu tố giúp giảm thiệt hại nếu lỡ lộ mật khẩu.", true, "Cần thêm mã xác thực."],
  ]],
  ['T18', 'TH', "Sử dụng mạng xã hội có trách nhiệm.", [
    ["Nên điều chỉnh quyền riêng tư để giới hạn người xem bài đăng.", true, "Bảo vệ thông tin cá nhân."],
    ["Có thể đăng ảnh của bạn bè khi chưa được đồng ý.", false, "Cần tôn trọng quyền hình ảnh."],
    ["Không nên chia sẻ thông tin chưa kiểm chứng.", true, "Tránh lan truyền tin giả."],
    ["Bình luận xúc phạm người khác trên mạng có thể bị xử phạt.", true, "Pháp luật có quy định."],
  ]],
  ['T18', 'VD', "Bạn Minh nhận rất nhiều thư từ câu lạc bộ và muốn hộp thư gọn gàng.", [
    ["Có thể tạo bộ lọc tự chuyển thư của câu lạc bộ vào một nhãn riêng.", true, "Tự động phân loại."],
    ["Bộ lọc chỉ hoạt động khi Minh mở từng thư.", false, "Bộ lọc tự áp dụng khi thư đến."],
    ["Thêm chữ kí giúp người nhận biết Minh là ai khi Minh gửi thư.", true, "Chữ kí ở cuối thư."],
    ["Tệp đính kèm lớn có thể gửi dưới dạng liên kết đám mây.", true, "Tránh vượt giới hạn dung lượng."],
  ]],

  // ===== T19 – Giao tiếp an toàn trên Internet =====
  ['T19', 'NB', "Về mật khẩu và bảo vệ tài khoản.", [
    ["Mật khẩu nên kết hợp chữ hoa, chữ thường, số và kí hiệu.", true, "Tăng độ khó đoán."],
    ["Dùng ngày sinh làm mật khẩu là an toàn.", false, "Dễ bị đoán."],
    ["Không nên dùng một mật khẩu cho mọi tài khoản.", true, "Lộ một là lộ tất cả."],
    ["Có thể cho bạn thân biết mã OTP.", false, "OTP tuyệt đối không cung cấp cho ai."],
  ]],
  ['T19', 'TH', "Về các loại mã độc.", [
    ["Ransomware mã hóa dữ liệu và đòi tiền chuộc.", true, "Đặc trưng của mã độc tống tiền."],
    ["Trojan thường giả dạng phần mềm hữu ích.", true, "Lừa người dùng tự cài đặt."],
    ["Phần mềm diệt virus không cần cập nhật.", false, "Phải cập nhật để nhận diện mã độc mới."],
    ["Sao lưu dữ liệu định kì giúp giảm thiệt hại khi bị ransomware.", true, "Có bản sao để khôi phục."],
  ]],
  ['T19', 'VD', "Tài khoản của bạn thân nhắn: “Chuyển gấp cho mình 2 triệu, mai trả”.", [
    ["Nên gọi điện trực tiếp cho bạn để xác minh.", true, "Tài khoản có thể bị chiếm đoạt."],
    ["Nên chuyển ngay vì là bạn thân.", false, "Dễ bị lừa đảo."],
    ["Nếu xác định bị lừa, nên báo cho bạn và mọi người cảnh giác.", true, "Ngăn người khác bị lừa."],
    ["Có thể gửi mã OTP để bạn xác nhận giao dịch.", false, "Không bao giờ chia sẻ OTP."],
  ]],
  ['T19', 'TH', "Về bắt nạt qua mạng.", [
    ["Đe dọa, chế giễu, phát tán ảnh làm xấu hổ người khác là bắt nạt qua mạng.", true, "Gây tổn thương tinh thần."],
    ["Nên đáp trả gay gắt để tự vệ.", false, "Làm tình hình xấu hơn."],
    ["Nên lưu lại bằng chứng và báo cho người lớn tin cậy.", true, "Để được hỗ trợ xử lí."],
    ["Người chứng kiến không có trách nhiệm gì.", false, "Không chia sẻ tiếp và hỗ trợ báo cáo."],
  ]],
  ['T19', 'VD', "Trình duyệt hiện cảnh báo “Máy bạn nhiễm virus, gọi ngay số tổng đài này”.", [
    ["Đây có thể là chiêu lừa hỗ trợ kĩ thuật giả mạo.", true, "Tạo hoảng sợ để lừa."],
    ["Nên cho người lạ điều khiển máy từ xa để sửa.", false, "Kẻ gian có thể đánh cắp dữ liệu."],
    ["Nên đóng trình duyệt và quét máy bằng phần mềm diệt virus tin cậy.", true, "Xử lí an toàn."],
    ["Biểu tượng ổ khóa https chứng tỏ trang chắc chắn không lừa đảo.", false, "https chỉ mã hóa đường truyền."],
  ]],

  // ===== T20 – Nghề quản trị cơ sở dữ liệu =====
  ['T20', 'NB', "Về công việc của người quản trị CSDL.", [
    ["Sao lưu và phục hồi dữ liệu là nhiệm vụ của người quản trị CSDL.", true, "Bảo vệ dữ liệu khi có sự cố."],
    ["Người quản trị CSDL cấp và thu hồi quyền truy cập.", true, "Quản lí người dùng và phân quyền."],
    ["Người quản trị CSDL không cần biết SQL.", false, "SQL là kĩ năng cốt lõi."],
    ["Theo dõi và tối ưu hiệu năng CSDL là một phần công việc.", true, "Giúp hệ thống chạy nhanh, ổn định."],
  ]],
  ['T20', 'TH', "Về phẩm chất và cơ hội nghề nghiệp.", [
    ["Người quản trị CSDL cần trung thực và giữ bí mật dữ liệu.", true, "Họ tiếp cận dữ liệu nhạy cảm."],
    ["Ngân hàng, bệnh viện, trường học đều cần người quản trị CSDL.", true, "Mọi tổ chức có dữ liệu lớn."],
    ["Nhu cầu nhân lực ngành này đang giảm mạnh do không còn dùng CSDL.", false, "Chuyển đổi số làm nhu cầu tăng."],
    ["Tiếng Anh chuyên ngành hữu ích cho người quản trị CSDL.", true, "Tài liệu kĩ thuật chủ yếu bằng tiếng Anh."],
  ]],
  ['T20', 'VD', "Quản trị viên CSDL của trường chuẩn bị nâng cấp hệ thống trước kì thi.", [
    ["Nên sao lưu đầy đủ trước khi nâng cấp.", true, "Có phương án khôi phục."],
    ["Nên nâng cấp ngay trong giờ thi để kịp tiến độ.", false, "Gây gián đoạn khi nhiều người đang dùng."],
    ["Nên thử nghiệm trước trên môi trường thử.", true, "Phát hiện lỗi trước khi áp dụng thật."],
    ["Có thể cấp quyền quản trị cho mọi giáo viên cho tiện.", false, "Vi phạm nguyên tắc quyền tối thiểu."],
  ]],
  ['T20', 'TH', "So sánh vai trò trong một dự án phần mềm quản lí trường học.", [
    ["Lập trình viên xây dựng chức năng của phần mềm.", true, "Viết mã ứng dụng."],
    ["Người quản trị CSDL bảo đảm CSDL vận hành an toàn, ổn định.", true, "Vận hành, bảo mật, sao lưu."],
    ["Người quản trị CSDL và lập trình viên không cần phối hợp với nhau.", false, "Hai vai trò phối hợp chặt chẽ."],
    ["Khi nhân viên nghỉ việc, cần thu hồi quyền truy cập của họ.", true, "Tránh truy cập trái phép."],
  ]],
];
