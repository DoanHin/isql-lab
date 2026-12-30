/**
 * Phiên bản khác của câu đúng/sai (đợt 1): giữ tình huống (hoặc đổi số liệu), thay cả 4 nhận định.
 * Định dạng: [mã câu gốc bỏ "DS-", tình huống mới hoặc null = giữ nguyên câu gốc, [[nhận định, đúng?, giải thích] × 4]].
 * Một câu gốc có thể có nhiều phiên bản, xếp theo thứ tự xuất hiện (V2, V3…).
 */
import type { Tf } from './types.js';
export type TfVariant = [string, string | null, Tf[3]];

export const TF_VARIANTS: TfVariant[] = [
  // ===== Bài 3 =====
  ['T14-004', null, [
    ['Phần mềm nguồn mở luôn kém an toàn nên trường học không được phép dùng.', false, 'Nhiều phần mềm nguồn mở được cộng đồng kiểm tra kĩ và dùng rộng rãi.'],
    ['Trước khi cài đồng loạt, nên cài thử trên một vài máy để kiểm tra mở được các tệp cũ.', true, 'Cài thử giúp phát hiện sớm vấn đề tương thích.'],
    ['Dùng phần mềm bẻ khóa là vi phạm bản quyền, kể cả khi dùng để dạy học.', true, 'Mục đích dạy học không làm phần mềm bẻ khóa trở thành hợp pháp.'],
    ['Có thể hỏi nhà cung cấp về gói giấy phép dành cho giáo dục.', true, 'Nhiều hãng có gói miễn phí hoặc giảm giá cho trường học.'],
  ]],
  ['T14-004', 'Trường có 40 máy cấu hình yếu, mạng Internet chập chờn, cần phần mềm soạn thảo văn bản với chi phí thấp.', [
    ['Chỉ dùng phần mềm soạn thảo trực tuyến là phương án ổn định nhất cho trường này.', false, 'Mạng chập chờn thì phần mềm trực tuyến dễ bị gián đoạn.'],
    ['LibreOffice cài trên máy vẫn dùng được khi mất Internet.', true, 'Phần mềm cài đặt chạy trên máy, không phụ thuộc mạng.'],
    ['Cài LibreOffice cho cả 40 máy phải mua 40 giấy phép.', false, 'LibreOffice là phần mềm nguồn mở, được cài tự do.'],
    ['Phần mềm nguồn mở không tốn tiền bản quyền nhưng trường vẫn cần công sức cài đặt và hướng dẫn sử dụng.', true, 'Chi phí triển khai, đào tạo vẫn có dù không mất tiền bản quyền.'],
  ]],
  // ===== Bài 4 =====
  ['T15-002', 'Cho A = 0, B = 1.', [
    ['A AND B = 1.', false, 'AND cần cả hai đầu vào bằng 1; ở đây A = 0 nên kết quả là 0.'],
    ['A XOR B = 1.', true, 'Hai đầu vào khác nhau nên XOR bằng 1.'],
    ['NOT B = 0.', true, 'B = 1 nên phủ định của B bằng 0.'],
    ['NOT(A AND B) = 1.', true, 'A AND B = 0, phủ định được 1.'],
  ]],
  ['T15-002', 'Cho A = 1, B = 1.', [
    ['A XOR B = 1.', false, 'Hai đầu vào giống nhau nên XOR bằng 0.'],
    ['A AND B có cùng giá trị với A OR B.', true, 'Cả hai đều bằng 1.'],
    ['NOT(A OR B) = 1.', false, 'A OR B = 1, phủ định được 0.'],
    ['Nếu đổi B thành 0 thì A AND B vẫn bằng 1.', false, 'Khi đó 1 AND 0 = 0.'],
  ]],
  ['T15-004', null, [
    ['1 byte biểu diễn được 256 giá trị khác nhau.', true, '8 bit cho 2⁸ = 256 giá trị.'],
    ['1 MB = 1024 GB.', false, 'Ngược lại, 1 GB = 1024 MB.'],
    ['16 bit bằng 16 byte.', false, '1 byte = 8 bit nên 16 bit = 2 byte.'],
    ['USB còn trống 1 GB chứa được 300 ảnh, mỗi ảnh 5 MB.', false, '300 × 5 = 1500 MB, lớn hơn 1024 MB.'],
  ]],
  ['T15-004', 'Một thẻ nhớ còn trống 2 GB. Lấy 1 GB = 1024 MB, 1 MB = 1024 KB.', [
    ['Thẻ còn trống 2048 MB.', true, '2 × 1024 = 2048 MB.'],
    ['Thẻ chứa thêm được 500 ảnh, mỗi ảnh 4 MB.', true, '500 × 4 = 2000 MB, nhỏ hơn 2048 MB.'],
    ['Một đoạn phim 2100 MB vừa đủ chép vào thẻ.', false, '2100 MB lớn hơn 2048 MB.'],
    ['Tệp 3000 KB có dung lượng lớn hơn 3 MB.', false, '3 MB = 3072 KB, lớn hơn 3000 KB.'],
  ]],
  // ===== Bài 8 =====
  ['T18-003', null, [
    ['Thư giục làm gấp trong 24 giờ là cách kẻ lừa đảo hay dùng để người nhận không kịp suy nghĩ.', true, 'Tạo áp lực thời gian là thủ đoạn phổ biến.'],
    ['Tên người gửi hiện là “Quản trị hệ thống” thì chắc chắn thư là thật.', false, 'Tên hiển thị có thể đặt tùy ý, phải xem địa chỉ gửi thật.'],
    ['Có thể tự gõ địa chỉ trang chính thức để kiểm tra tài khoản thay vì nhấp vào liên kết trong thư.', true, 'Tự gõ địa chỉ tránh được trang giả mạo.'],
    ['Trả lời thư để hỏi lại người gửi là cách xác minh an toàn nhất.', false, 'Thư trả lời sẽ về tay kẻ lừa đảo; cần xác minh qua kênh chính thức khác.'],
  ]],
  ['T18-003', 'Một bạn nhận email: “Chúc mừng bạn trúng học bổng! Mở tệp dinh-kem.exe và điền số căn cước để nhận thưởng”.', [
    ['Tệp đính kèm đuôi .exe có thể là mã độc.', true, '.exe là tệp chương trình, mở ra là chạy.'],
    ['Nên báo cáo thư này là thư rác hoặc lừa đảo.', true, 'Báo cáo giúp hệ thống chặn các thư tương tự.'],
    ['Không nên điền số căn cước khi chưa xác minh được người gửi.', true, 'Thông tin cá nhân có thể bị kẻ lừa đảo dùng vào việc xấu.'],
    ['Chuyển tiếp thư cho cả lớp cùng mở là cách kiểm tra nhanh nhất.', false, 'Làm vậy khiến nhiều máy cùng có nguy cơ nhiễm mã độc.'],
  ]],
  ['T18-005', null, [
    ['Xóa tài khoản email rồi lập tài khoản mới mỗi tháng là cách sắp xếp thư hợp lí.', false, 'Cách này làm mất thư và liên lạc; chỉ cần nhãn và bộ lọc.'],
    ['Minh có thể đánh dấu sao những thư quan trọng để tìm lại nhanh.', true, 'Đánh dấu sao giúp lọc riêng thư quan trọng.'],
    ['Lưu trữ (archive) một thư nghĩa là xóa vĩnh viễn thư đó.', false, 'Thư lưu trữ chỉ rời hộp thư đến, vẫn tìm lại được.'],
    ['Có thể tìm thư cũ theo người gửi hoặc từ khóa trong tiêu đề.', true, 'Ô tìm kiếm của dịch vụ thư hỗ trợ các điều kiện này.'],
  ]],
  ['T18-005', 'Minh là thư kí câu lạc bộ, cần gửi thông báo cho 60 thành viên, nhiều người không quen biết nhau.', [
    ['Đặt địa chỉ của 60 người vào ô BCC giúp các thành viên không thấy địa chỉ của nhau.', true, 'BCC ẩn danh sách người nhận.'],
    ['Nếu đặt 60 địa chỉ vào ô CC thì mọi người nhận đều thấy địa chỉ của nhau.', true, 'Danh sách CC hiển thị với tất cả người nhận.'],
    ['Minh có thể tạo nhóm liên hệ để lần sau không phải nhập lại từng địa chỉ.', true, 'Nhóm liên hệ (nhãn danh bạ) giúp gửi nhanh cho nhiều người.'],
    ['Không cần ghi tiêu đề thư vì người nhận sẽ tự mở ra đọc.', false, 'Tiêu đề rõ ràng giúp người nhận biết nội dung và tìm lại thư.'],
  ]],
  // ===== Bài 9 =====
  ['T19-002', null, [
    ['Virus máy tính có thể tự gắn vào tệp khác để lây lan.', true, 'Virus cần tệp chủ để tồn tại và lây sang tệp khác.'],
    ['Sâu máy tính (worm) chỉ lây được khi người dùng chép tệp bằng USB.', false, 'Sâu có thể tự lây qua mạng.'],
    ['Phần mềm gián điệp (spyware) luôn xin phép người dùng trước khi thu thập dữ liệu.', false, 'Phần mềm gián điệp hoạt động lén lút, người dùng thường không biết.'],
    ['Máy đã cài phần mềm diệt virus thì mở tệp lạ nào cũng an toàn.', false, 'Mã độc mới có thể chưa bị nhận diện, vẫn cần cẩn thận.'],
  ]],
  ['T19-002', 'Sau khi cài một trò chơi tải từ trang lạ, máy của Hùng chạy chậm, liên tục hiện quảng cáo và tự mở trang web.', [
    ['Máy của Hùng có dấu hiệu nhiễm phần mềm độc hại.', true, 'Chậm bất thường, tự hiện quảng cáo là dấu hiệu thường gặp.'],
    ['Hùng nên gỡ trò chơi và quét máy bằng phần mềm diệt virus đã cập nhật.', true, 'Đây là bước xử lí cơ bản.'],
    ['Chỉ cần xóa biểu tượng trò chơi trên màn hình là hết mã độc.', false, 'Xóa biểu tượng không gỡ chương trình khỏi máy.'],
    ['Hùng nên tắt cập nhật hệ điều hành để máy khỏi nhiễm thêm.', false, 'Bản cập nhật vá lỗ hổng bảo mật, tắt đi càng dễ bị tấn công.'],
  ]],
  ['T19-004', null, [
    ['Lập tài khoản giả để bôi nhọ bạn cùng lớp là hành vi bắt nạt qua mạng.', true, 'Mạo danh, bôi nhọ gây tổn hại cho người khác.'],
    ['Hành vi trên mạng là ẩn danh nên không thể bị xử lí.', false, 'Có thể truy tìm người thực hiện và xử lí theo quy định.'],
    ['Có thể dùng chức năng chặn và báo cáo của mạng xã hội để ngăn người bắt nạt.', true, 'Các mạng xã hội đều có công cụ này.'],
    ['Chỉ nói đùa thì không bao giờ gây tổn thương cho người khác.', false, 'Lời đùa ác ý, lặp lại vẫn có thể gây tổn thương nặng.'],
  ]],
  ['T19-004', 'Trong nhóm trò chuyện của lớp, một số bạn liên tục ghép ảnh chế giễu ngoại hình của Mai và rủ nhau không kết bạn với Mai.', [
    ['Cố ý cô lập một người trong nhóm trực tuyến cũng là một dạng bắt nạt qua mạng.', true, 'Tẩy chay, cô lập gây tổn thương tinh thần.'],
    ['Mai nên lưu lại tin nhắn, hình ảnh làm bằng chứng khi nhờ giúp đỡ.', true, 'Bằng chứng giúp thầy cô, gia đình xử lí đúng người, đúng việc.'],
    ['Bạn cùng lớp có thể giúp bằng cách lên tiếng bênh vực và báo giáo viên.', true, 'Người chứng kiến có thể giúp dừng hành vi này.'],
    ['Chuyện xảy ra trên mạng nên thầy cô và gia đình không cần can thiệp.', false, 'Người lớn cần biết để hỗ trợ và xử lí kịp thời.'],
  ]],
  // ===== Bài 12 =====
  ['T02-001', null, [
    ['Học sinh cần cài MySQL trên điện thoại thì mới xem được điểm.', false, 'Học sinh chỉ cần trình duyệt; MySQL chạy ở máy chủ.'],
    ['Có thể thay MySQL bằng PostgreSQL vì cả hai đều là hệ quản trị CSDL quan hệ.', true, 'Cả hai cùng loại, tuy có thể phải chỉnh một số câu lệnh.'],
    ['Website và MySQL là cùng một phần mềm.', false, 'Website là ứng dụng, MySQL là hệ quản trị CSDL.'],
    ['Khi giáo viên nhập điểm 12, hệ quản trị CSDL có thể từ chối nếu đã khai báo ràng buộc điểm từ 0 đến 10.', true, 'Kiểm tra ràng buộc là một chức năng của hệ quản trị CSDL.'],
  ]],
  ['T02-001', 'Một phòng khám dùng hệ quản trị CSDL PostgreSQL. Lễ tân đăng kí lượt khám, bác sĩ ghi chẩn đoán, người bệnh tra cứu kết quả trên website.', [
    ['PostgreSQL là một cơ sở dữ liệu chứa hồ sơ người bệnh.', false, 'PostgreSQL là phần mềm quản trị; hồ sơ nằm trong CSDL do nó quản lí.'],
    ['Lễ tân và bác sĩ có thể được cấp quyền khác nhau trên cùng một CSDL.', true, 'Hệ quản trị CSDL cho phép phân quyền theo người dùng.'],
    ['Hai lễ tân có thể cùng đăng kí lượt khám một lúc.', true, 'Hệ quản trị CSDL hỗ trợ nhiều người dùng đồng thời.'],
    ['Khi người bệnh tra cứu kết quả, hệ thống thực hiện một truy vấn dữ liệu.', true, 'Tra cứu là khai thác dữ liệu bằng truy vấn.'],
  ]],
  ['T02-004', null, [
    ['Mỗi thao tác của thủ thư và học sinh đều được HQTCSDL thực hiện trên cùng một CSDL.', true, 'Người dùng làm việc với CSDL chung thông qua HQTCSDL.'],
    ['Tra cứu sách làm thay đổi số lượng sách trong CSDL.', false, 'Tra cứu chỉ đọc dữ liệu.'],
    ['Nếu CSDL hỏng vào giữa tuần, khôi phục từ bản sao lưu có thể mất dữ liệu từ lần sao lưu gần nhất.', true, 'Dữ liệu phát sinh sau lần sao lưu chưa có trong bản sao.'],
    ['Thủ thư cần quyền xóa toàn bộ CSDL để thêm được sách mới.', false, 'Chỉ cần quyền thêm dữ liệu vào bảng sách.'],
  ]],
  ['T02-004', 'Siêu thị dùng một HQTCSDL để quản lí bán hàng. Thu ngân lập hóa đơn, quản lí xem doanh thu theo ngày, kĩ thuật viên theo dõi hệ thống.', [
    ['Lập hóa đơn là thao tác chỉ đọc dữ liệu.', false, 'Lập hóa đơn thêm bản ghi mới vào CSDL.'],
    ['Xem doanh thu theo ngày là thao tác khai thác dữ liệu.', true, 'Đây là truy vấn tổng hợp từ các hóa đơn.'],
    ['Thu ngân nên có quyền sửa mọi dữ liệu để xử lí cho nhanh.', false, 'Chỉ nên cấp quyền cần thiết cho việc bán hàng để giảm rủi ro.'],
    ['Đã có HQTCSDL thì siêu thị không cần kĩ thuật viên quản trị.', false, 'Vẫn cần người sao lưu, phân quyền, theo dõi và xử lí sự cố.'],
  ]],
  ['T02-006', null, [
    ['DROP TABLE thuộc nhóm định nghĩa dữ liệu.', true, 'DROP TABLE xóa cấu trúc bảng nên thuộc nhóm định nghĩa.'],
    ['UPDATE dùng để thêm một cột mới vào bảng.', false, 'Thêm cột dùng ALTER TABLE; UPDATE sửa giá trị trong bản ghi.'],
    ['GRANT và REVOKE thuộc nhóm kiểm soát quyền truy cập.', true, 'GRANT cấp quyền, REVOKE thu hồi quyền.'],
    ['Chạy câu lệnh SELECT không làm thay đổi dữ liệu trong bảng.', true, 'SELECT chỉ đọc và trả về kết quả.'],
  ]],
  ['T02-006', 'Quản trị viên cần: (1) tạo bảng PHONG, (2) nhập 10 phòng, (3) xem các phòng còn trống, (4) cho giáo viên được xem bảng PHONG.', [
    ['Việc (1) dùng câu lệnh CREATE TABLE.', true, 'CREATE TABLE tạo cấu trúc bảng mới.'],
    ['Việc (2) dùng câu lệnh ALTER TABLE.', false, 'Nhập bản ghi dùng INSERT INTO.'],
    ['Có thể làm việc (2) trước việc (1).', false, 'Phải có bảng rồi mới nhập được dữ liệu.'],
    ['Việc (4) dùng câu lệnh GRANT.', true, 'GRANT cấp quyền, ở đây là quyền SELECT trên bảng PHONG.'],
  ]],
  ['T03-001', null, [
    ['Máy chủ lưu CSDL cũng là một HQTCSDL.', false, 'Máy chủ là phần cứng; HQTCSDL là phần mềm chạy trên đó.'],
    ['Nhân viên cập nhật lịch chiếu cần quyền sửa dữ liệu suất chiếu.', true, 'Cập nhật lịch là thêm, sửa dữ liệu suất chiếu.'],
    ['Khi nhiều khách cùng đặt một ghế, hệ thống phải bảo đảm chỉ một người đặt được.', true, 'Cần kiểm soát truy cập đồng thời để tránh trùng vé.'],
    ['Khách đặt vé không cần biết viết câu lệnh SQL.', true, 'Khách thao tác trên giao diện, ứng dụng tạo câu lệnh SQL.'],
  ]],
  ['T03-001', 'Một hãng xe khách có CSDL đặt tại trụ sở; các quầy bán vé ở nhiều tỉnh kết nối qua Internet để bán vé, kĩ thuật viên ở trụ sở quản trị hệ thống.', [
    ['Đây là hệ CSDL tập trung vì dữ liệu lưu ở một nơi.', true, 'Dữ liệu chỉ đặt ở trụ sở dù được truy cập từ xa.'],
    ['Các quầy ở nhiều tỉnh nên đây chắc chắn là CSDL phân tán.', false, 'Phân tán là dữ liệu lưu ở nhiều nơi, không phải người dùng ở nhiều nơi.'],
    ['Nếu trụ sở mất điện và không có dự phòng, mọi quầy có thể không bán được vé.', true, 'Các quầy đều phụ thuộc vào CSDL ở trụ sở.'],
    ['Nhân viên quầy vé là người quản trị CSDL.', false, 'Họ là người dùng cuối của phần mềm bán vé.'],
  ]],
  ['T03-004', null, [
    ['Trình duyệt của học sinh đóng vai trò máy khách.', true, 'Trình duyệt gửi yêu cầu và hiển thị kết quả.'],
    ['Mật khẩu kết nối CSDL nên đặt trong mã giao diện để tải nhanh hơn.', false, 'Mã giao diện ai cũng xem được nên sẽ lộ mật khẩu.'],
    ['Học sinh ở nhà vẫn dùng được nếu máy có Internet và máy chủ đang hoạt động.', true, 'Mô hình khách – chủ cho phép truy cập từ xa.'],
    ['Mỗi học sinh đăng nhập thì hệ thống tạo một bản sao CSDL điểm trên máy của bạn đó.', false, 'Dữ liệu nằm ở máy chủ, trình duyệt chỉ nhận phần được phép xem.'],
  ]],
  ['T03-004', 'Phần mềm quản lí thư viện gồm ứng dụng trên máy thủ thư, ứng dụng tra cứu trên điện thoại học sinh và một máy chủ CSDL đặt tại trường.', [
    ['Hai ứng dụng khác nhau không thể dùng chung một CSDL.', false, 'Nhiều ứng dụng có thể cùng khai thác một CSDL.'],
    ['Khi thủ thư ghi nhận sách đã trả, học sinh tra cứu sau đó sẽ thấy sách còn trên giá.', true, 'Cả hai cùng đọc, ghi một CSDL nên dữ liệu thống nhất.'],
    ['Điện thoại học sinh là máy chủ của hệ thống.', false, 'Điện thoại là máy khách; máy chủ đặt tại trường.'],
    ['Hỏng một điện thoại của học sinh sẽ làm mất dữ liệu thư viện.', false, 'Dữ liệu được lưu trên máy chủ CSDL, không nằm trên điện thoại.'],
  ]],
  ['T03-006', null, [
    ['Người quản trị CSDL phải là người ghi mượn trả sách hằng ngày.', false, 'Ghi mượn trả là việc của thủ thư, người dùng cuối.'],
    ['Học sinh tra cứu sách trên website là người dùng cuối.', true, 'Các bạn khai thác dữ liệu qua ứng dụng.'],
    ['Một người có thể vừa là người quản trị CSDL vừa là người lập trình ứng dụng.', true, 'Ở đơn vị nhỏ, một người có thể đảm nhận nhiều vai trò.'],
    ['Mọi vai trò nên dùng chung một tài khoản cho tiện.', false, 'Dùng chung tài khoản thì không phân quyền và không biết ai đã thao tác.'],
  ]],
  ['T03-006', 'Bệnh viện có hệ CSDL quản lí hồ sơ: điều dưỡng nhập thông tin, nhóm kĩ sư viết và nâng cấp phần mềm, một chuyên viên phụ trách phân quyền và sao lưu.', [
    ['Nhóm kĩ sư viết phần mềm là người lập trình ứng dụng.', true, 'Họ xây dựng ứng dụng khai thác CSDL.'],
    ['Điều dưỡng là người quản trị CSDL vì trực tiếp nhập dữ liệu.', false, 'Nhập dữ liệu qua phần mềm là vai trò người dùng cuối.'],
    ['Khi một điều dưỡng nghỉ việc, chuyên viên phụ trách cần khóa tài khoản của người đó.', true, 'Quản lí tài khoản, quyền truy cập là việc của người quản trị CSDL.'],
    ['Con người không được coi là thành phần tham gia vận hành hệ CSDL.', false, 'Hệ CSDL cần người dùng, người lập trình và người quản trị.'],
  ]],
  // ===== Bài 13 =====
  ['T04-001', 'Cho bảng SACH gồm các cột MaSach, TenSach, TacGia, NamXB và có 120 hàng dữ liệu.', [
    ['Bảng có 120 thuộc tính.', false, 'Thuộc tính là cột, bảng có 4 thuộc tính.'],
    ['Mỗi hàng của bảng ứng với một cuốn sách.', true, 'Mỗi bộ mô tả một đối tượng.'],
    ['Đổi chỗ hai hàng cho nhau thì dữ liệu của bảng vẫn như cũ.', true, 'Thứ tự hàng không có ý nghĩa trong mô hình quan hệ.'],
    ['Có thể đặt tên cột TacGia thành TenSach vì hai cột cùng kiểu văn bản.', false, 'Hai cột trong một bảng không được trùng tên.'],
  ]],
  ['T04-001', 'Cho lược đồ LOP(MaLop, TenLop, GVCN). Bảng LOP hiện có 12 bộ.', [
    ['Bảng có 3 cột.', true, 'Lược đồ có 3 thuộc tính.'],
    ['Thêm một lớp mới thì bảng có 4 thuộc tính.', false, 'Thêm lớp là thêm bộ, số thuộc tính vẫn là 3.'],
    ['Cột TenLop có thể ghi tên lớp ở hàng này và ngày sinh ở hàng khác.', false, 'Mọi giá trị trong một cột phải thuộc cùng một miền giá trị.'],
    ['Nhìn vào lược đồ biết được tên giáo viên chủ nhiệm của từng lớp.', false, 'Lược đồ chỉ cho biết cấu trúc, không cho biết dữ liệu.'],
  ]],
  ['T04-003', null, [
    ['Bộ (tuple) tương ứng với một hàng.', true, 'Mỗi bộ là một hàng của bảng.'],
    ['Lược đồ quan hệ gồm tên quan hệ và danh sách thuộc tính.', true, 'Ví dụ LOP(MaLop, TenLop).'],
    ['Quan hệ trong mô hình này là bảng, không phải đường nối giữa hai bảng.', true, 'Đường nối trên sơ đồ thể hiện liên kết, còn quan hệ chính là bảng.'],
    ['Miền giá trị là số hàng của bảng.', false, 'Miền giá trị là tập giá trị một thuộc tính có thể nhận.'],
  ]],
  ['T04-003', 'Ghép thuật ngữ của mô hình quan hệ với ví dụ trên bảng HOC_SINH(MaHS, HoTen, GioiTinh).', [
    ['HoTen là một quan hệ.', false, 'HoTen là một thuộc tính.'],
    ['(“HS01”, “Trần Lan”, “Nữ”) là một bộ.', true, 'Đây là giá trị của một hàng.'],
    ['{Nam, Nữ} có thể là miền giá trị của GioiTinh.', true, 'Đó là tập giá trị mà GioiTinh được nhận.'],
    ['HOC_SINH là một thuộc tính của MaHS.', false, 'MaHS là thuộc tính của quan hệ HOC_SINH.'],
  ]],
  ['T04-007', null, [
    ['Người dùng phải biết vị trí dữ liệu trên ổ đĩa thì mới truy vấn được.', false, 'Người dùng chỉ cần nêu dữ liệu cần lấy bằng SQL.'],
    ['Mỗi bảng có tên riêng, không trùng với bảng khác trong cùng CSDL.', true, 'Tên bảng dùng để phân biệt các quan hệ.'],
    ['Một CSDL quan hệ chỉ được có đúng một bảng.', false, 'CSDL quan hệ thường có nhiều bảng liên kết với nhau.'],
    ['Mỗi cột trong bảng có một kiểu dữ liệu xác định.', true, 'Kiểu dữ liệu quy định giá trị cột được nhận.'],
  ]],
  ['T04-007', 'Một CSDL quan hệ gồm hai bảng LOP(MaLop, TenLop) và HOC_SINH(MaHS, HoTen, MaLop).', [
    ['Trường MaLop giúp liên kết hai bảng.', true, 'MaLop có ở cả hai bảng.'],
    ['Tên lớp phải được lưu lặp lại ở từng học sinh.', false, 'Chỉ cần lưu MaLop, tên lớp tra ở bảng LOP.'],
    ['CSDL này có 2 bảng với tổng cộng 5 cột.', true, 'LOP có 2 cột, HOC_SINH có 3 cột.'],
    ['Có thể dùng SQL để lấy họ tên học sinh kèm tên lớp.', true, 'Dùng truy vấn kết nối hai bảng.'],
  ]],
  ['T05-003', 'Bảng SAN_PHAM(MaSP, TenSP, DonGia, SoLuong) đang có 50 hàng.', [
    ['Bảng có 50 trường.', false, 'Bảng có 4 trường và 50 bản ghi.'],
    ['Xóa một sản phẩm thì bảng còn 3 trường.', false, 'Xóa sản phẩm làm giảm một bản ghi, số trường vẫn là 4.'],
    ['Trường DonGia nên có kiểu số.', true, 'Đơn giá cần tính toán, so sánh.'],
    ['Thêm trường HangSX sẽ làm bảng có 51 bản ghi.', false, 'Thêm trường làm tăng số cột, số bản ghi không đổi.'],
  ]],
  ['T05-003', 'Bảng PHIEU_MUON(SoPhieu, MaHS, MaSach, NgayMuon, NgayTra) đang có 200 hàng.', [
    ['NgayMuon và NgayTra nên có cùng kiểu dữ liệu.', true, 'Cả hai đều là ngày tháng.'],
    ['Mỗi bản ghi là thông tin của một lần mượn sách.', true, 'Mỗi phiếu ứng với một hàng.'],
    ['Bảng có 200 trường và 5 bản ghi.', false, 'Bảng có 5 trường và 200 bản ghi.'],
    ['Khi học sinh trả sách, phải thêm một trường mới vào bảng.', false, 'Chỉ cần sửa giá trị NgayTra của phiếu đó.'],
  ]],
  ['T05-007', null, [
    ['Ô có giá trị NULL nghĩa là ô đó chứa chữ “NULL”.', false, 'NULL là trạng thái chưa có giá trị, không phải một chuỗi.'],
    ['Khai báo NOT NULL cho một trường nghĩa là trường đó bắt buộc có giá trị.', true, 'Bản ghi thiếu giá trị ở trường này sẽ bị từ chối.'],
    ['Điều kiện Diem = NULL tìm đúng các học sinh chưa có điểm.', false, 'So sánh với NULL không cho kết quả đúng; phải dùng Diem IS NULL.'],
    ['Trường số điện thoại cá nhân có thể cho phép NULL.', true, 'Không phải ai cũng có số điện thoại riêng.'],
  ]],
  ['T05-007', 'Bảng DIEM(MaHS, DiemTin) có 40 bản ghi, trong đó 4 bạn chưa thi nên DiemTin là NULL và 1 bạn thi được 0 điểm.', [
    ['Có 5 bản ghi thỏa điều kiện DiemTin IS NULL.', false, 'Chỉ có 4 bạn chưa thi; điểm 0 không phải NULL.'],
    ['Có 36 bạn đã có điểm.', true, '40 − 4 = 36, tính cả bạn 0 điểm.'],
    ['Nhập 0 cho 4 bạn chưa thi sẽ làm sai điểm trung bình của lớp.', true, 'Các số 0 này sẽ bị tính vào trung bình.'],
    ['Các bạn chưa thi vẫn có bản ghi trong bảng.', true, 'NULL chỉ cho biết chưa có điểm, bản ghi vẫn tồn tại.'],
  ]],
  ['T06-003', null, [
    ['Hai bản ghi trong một bảng có thể có cùng giá trị khóa chính.', false, 'Khóa chính không được trùng.'],
    ['Khóa chính nên là trường ít thay đổi giá trị.', true, 'Khóa được bảng khác tham chiếu nên đổi khóa rất phiền phức.'],
    ['Khóa chính luôn phải có kiểu số.', false, 'Khóa chính có thể là văn bản, ví dụ “HS01”.'],
    ['Khi thêm bản ghi trùng khóa chính, bản ghi cũ sẽ tự bị ghi đè.', false, 'Hệ quản trị CSDL từ chối bản ghi mới và báo lỗi.'],
  ]],
  ['T06-003', 'Bảng DOC_GIA(MaDG, HoTen, NgaySinh, DienThoai) của thư viện, MaDG là khóa chính.', [
    ['Hai độc giả trùng cả họ tên lẫn ngày sinh vẫn lưu được nếu khác MaDG.', true, 'Chỉ khóa chính cần khác nhau.'],
    ['Có thể thêm độc giả mà chưa có MaDG.', false, 'Khóa chính không được để trống.'],
    ['HoTen là lựa chọn tốt hơn MaDG để làm khóa chính.', false, 'Họ tên có thể trùng.'],
    ['Biết MaDG thì xác định được duy nhất một độc giả.', true, 'Đó là vai trò của khóa chính.'],
  ]],
  ['T06-007', null, [
    ['Khóa ngoại phải có giá trị khác nhau ở mọi bản ghi.', false, 'Khóa ngoại được lặp lại, ví dụ nhiều học sinh cùng lớp.'],
    ['Khóa ngoại và khóa chính mà nó tham chiếu phải có cùng kiểu dữ liệu.', true, 'Cùng kiểu, cùng miền giá trị thì mới đối chiếu được.'],
    ['Khai báo khóa ngoại giúp ngăn việc nhập một mã không tồn tại.', true, 'Hệ quản trị CSDL kiểm tra giá trị ở bảng được tham chiếu.'],
    ['Khóa ngoại luôn là khóa chính của bảng chứa nó.', false, 'Khóa ngoại thường không phải khóa chính của bảng chứa nó.'],
  ]],
  ['T06-007', 'Cho LOP(MaLop, TenLop) và HOC_SINH(MaHS, HoTen, MaLop), trong đó HOC_SINH.MaLop là khóa ngoại tham chiếu LOP.MaLop. Bảng LOP có hai lớp L1 và L2.', [
    ['Thêm được học sinh có MaLop là L3.', false, 'L3 không có trong bảng LOP nên bị từ chối.'],
    ['Nhiều học sinh có thể cùng có MaLop là L1.', true, 'Khóa ngoại được phép lặp lại.'],
    ['Muốn thêm học sinh lớp L3 thì phải thêm lớp L3 vào bảng LOP trước.', true, 'Giá trị được tham chiếu phải tồn tại trước.'],
    ['MaHS là khóa chính của bảng HOC_SINH.', true, 'MaHS xác định duy nhất mỗi học sinh.'],
  ]],
  ['T07-003', null, [
    ['Liên kết nhiều – nhiều được tách thành hai liên kết một – nhiều nhờ bảng trung gian.', true, 'Bảng trung gian chứa khóa ngoại tới cả hai bảng.'],
    ['Trong liên kết một – nhiều giữa LOP và HOC_SINH, khóa ngoại đặt ở bảng LOP.', false, 'Khóa ngoại MaLop đặt ở HOC_SINH, phía nhiều.'],
    ['Mỗi người có đúng một căn cước là ví dụ của liên kết nhiều – nhiều.', false, 'Đây là liên kết một – một: mỗi phía ứng với đúng một đối tượng phía kia.'],
    ['Hai bảng liên kết với nhau phải có số bản ghi bằng nhau.', false, 'Số bản ghi không cần bằng nhau, ví dụ 10 lớp và 400 học sinh.'],
  ]],
  ['T07-003', 'Trường có các bảng HOC_SINH, LOP và CAU_LAC_BO. Mỗi học sinh thuộc một lớp và có thể tham gia nhiều câu lạc bộ; mỗi câu lạc bộ có nhiều học sinh.', [
    ['Liên kết giữa HOC_SINH và CAU_LAC_BO là nhiều – nhiều.', true, 'Cả hai phía đều có thể ứng với nhiều đối tượng.'],
    ['Chỉ cần thêm cột MaCLB vào bảng HOC_SINH là lưu được mọi câu lạc bộ của mỗi bạn.', false, 'Một cột chỉ lưu được một câu lạc bộ cho mỗi bạn.'],
    ['Liên kết giữa LOP và HOC_SINH cần một bảng trung gian.', false, 'Liên kết một – nhiều chỉ cần khóa ngoại MaLop ở HOC_SINH.'],
    ['Bảng THAM_GIA(MaHS, MaCLB) có hai khóa ngoại.', true, 'MaHS tham chiếu HOC_SINH, MaCLB tham chiếu CAU_LAC_BO.'],
  ]],
  ['T07-007', null, [
    ['Muốn biết bảng LOP có bao nhiêu lớp thì chỉ cần nhìn sơ đồ quan hệ.', false, 'Sơ đồ không cho biết số bản ghi, phải truy vấn.'],
    ['Sơ đồ thường đánh dấu trường nào là khóa chính của mỗi bảng.', true, 'Khóa chính thường được gạch chân hoặc có biểu tượng chìa khóa.'],
    ['Thêm một học sinh mới không làm thay đổi sơ đồ quan hệ.', true, 'Sơ đồ chỉ thay đổi khi cấu trúc bảng hoặc liên kết thay đổi.'],
    ['Nhìn sơ đồ có thể biết cần nối hai bảng qua trường nào.', true, 'Đường nối chỉ ra cặp khóa ngoại – khóa chính.'],
  ]],
  ['T07-007', 'Sơ đồ quan hệ của CSDL thư viện có ba bảng: DOC_GIA(MaDG, HoTen), SACH(MaSach, TenSach) và MUON(MaPhieu, MaDG, MaSach, NgayMuon).', [
    ['Trên sơ đồ có hai đường nối xuất phát từ bảng MUON.', true, 'MUON có hai khóa ngoại: MaDG và MaSach.'],
    ['DOC_GIA và SACH được nối trực tiếp với nhau.', false, 'Hai bảng liên hệ với nhau thông qua bảng MUON.'],
    ['Muốn liệt kê họ tên độc giả kèm tên sách đã mượn cần dùng cả ba bảng.', true, 'Họ tên và tên sách ở hai bảng, MUON cho biết ai mượn sách nào.'],
    ['Sơ đồ cho biết cuốn sách nào được mượn nhiều nhất.', false, 'Phải truy vấn dữ liệu mới biết.'],
  ]],
];
