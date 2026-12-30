# iSQL Lab – Hệ thống luyện tập, thực hành và kiểm tra cơ sở dữ liệu

Ứng dụng web dành cho môn Tin học 11 (chủ đề Cơ sở dữ liệu và ngôn ngữ SQL): học sinh luyện trắc nghiệm, đúng/sai, viết và chạy SQL trên 20 bộ CSDL mẫu; giáo viên (quản trị viên duy nhất) quản lí học sinh, ngân hàng câu hỏi, bộ CSDL, tạo đề kiểm tra theo ma trận, giám sát phòng thi và xuất bảng điểm Excel.

> **Chấm điểm hoàn toàn bằng thực thi:** câu SQL được chạy thật trên SQLite cô lập và so sánh **kết quả** (bảng kết quả hoặc trạng thái dữ liệu sau khi INSERT/UPDATE/DELETE) với câu lệnh đáp án trên bộ dữ liệu công khai và 3 bộ dữ liệu ẩn. Không so sánh chuỗi, không dùng AI.

---

## 1. Tính năng chính

| Nhóm | Nội dung |
|---|---|
| Tài khoản | Đăng kí (STT, lớp do học sinh tự gõ – ví dụ `11a1` được chuẩn hóa thành `11A1`, lớp chưa có sẽ tự tạo –, họ tên, tên đăng nhập, mật khẩu ≥ 8 kí tự) → chờ giáo viên duyệt. Một tài khoản quản trị duy nhất cấu hình ở máy chủ. Mật khẩu băm bcrypt, phiên đăng nhập JWT trong cookie `httpOnly`. |
| Luyện tập | Trắc nghiệm 4 lựa chọn, đúng/sai 4 ý: học sinh chọn chủ đề/bài (Bài 1–15 SGK Kết nối tri thức), mỗi lần bấm *Bắt đầu* máy chủ rút ngẫu nhiên **20 câu** trắc nghiệm hoặc **5 câu** đúng/sai (giáo viên đổi số câu, bật/tắt từng loại ở *Cài đặt → Luyện tập lí thuyết*). Thực hành SQL trên 20 bộ CSDL × 21 bài **chỉ mở khi giáo viên cho phép** từng bộ ở *Quản lí CSDL* (mặc định khóa). Lưu lịch sử. |
| Giao diện học sinh | Chỉ gồm Trang chủ, Luyện tập, Kiểm tra, Kết quả học tập, Tài khoản (không có mục Kho CSDL riêng; sơ đồ và dữ liệu bảng hiện ngay trong màn hình làm bài SQL). Có thanh điều hướng dưới cùng cho điện thoại. |
| Đề kiểm tra | Ma trận theo chủ đề/mức độ/số câu cho phần trắc nghiệm, đúng/sai; các “vị trí kĩ năng” cho phần SQL (SELECT, WHERE, WHERE kết hợp, ORDER BY, INNER JOIN, INSERT, UPDATE/DELETE…). Kiểm tra khả năng tạo đề trước khi phát hành, báo rõ thiếu câu. Phát hành = chụp lại (snapshot) câu hỏi, đáp án, bộ dữ liệu. Mỗi học sinh nhận một mã đề riêng, tương đương ma trận, sinh và “đóng băng” trên máy chủ khi bắt đầu; tải lại trang không đổi đề. |
| Phòng thi | Đồng hồ theo giờ máy chủ, bảng điều hướng (đã làm / chưa làm / đánh dấu), lưu tự động mỗi 15 giây và khi chuyển câu, lưu tạm khi mất mạng rồi gửi lại, tự nộp khi hết giờ, không sửa sau khi nộp. Phần SQL hiển thị song song dữ liệu các bảng và sơ đồ quan hệ, chạy thử trên dữ liệu công khai (không trả về đúng/sai). |
| Giám sát rời trang | Bật/tắt theo từng đề. Tính khi trang thi bị ẩn (chuyển tab, thu nhỏ trình duyệt, chuyển ứng dụng); riêng máy tính tính cả khi sang cửa sổ khác từ 3 giây. Zoom không bị tính. Trên máy cảm ứng, ẩn dưới 1 giây (3 giây nếu vừa chụm hai ngón) được bỏ qua. Một lần rời trang liên tục = một vi phạm, chống ghi trùng bằng mã sự kiện. Mỗi đề tự chọn số lần thì khóa bài (1–6) và mức trừ từng lần; mặc định: lần 1 cảnh báo, lần 2 trừ 20%, lần 3 trừ 50%, lần 4 tự nộp và khóa. Không cộng dồn: **Điểm cuối = Điểm bài làm × (1 − tỉ lệ trừ)**. Âm thanh cảnh báo lặp, thông báo trình duyệt, hộp thoại vàng/đỏ. Dữ liệu vi phạm lưu ở máy chủ; tải lại trang hay mất mạng không tự động tính là vi phạm. Không dùng micro, không ghi màn hình. |
| Camera phát hiện điện thoại | Mặc định tắt. Trong *Giám sát phòng thi*, giáo viên yêu cầu bật hoặc tắt cho cả đề và cho từng học sinh, kể cả khi đang thi. Nhận diện chạy ngay trên máy học sinh (YOLOX-m qua ONNX Runtime Web, dự phòng EfficientDet-Lite2 qua MediaPipe, góc cúi mặt bằng MediaPipe Face Landmarker, đều Apache 2.0; mỗi máy tải khoảng 45 MB ở lần đầu); **không ghi, không lưu, không gửi hình**, máy chủ chỉ nhận trạng thái và thời điểm. Có điện thoại (hai mức: nghi và phát hiện), cúi mặt hoặc không thấy mặt quá 5 giây (chỉ nhắc, không chuông), camera bị che hoặc bị ngắt thì mọi trang quản trị hiện cảnh báo kèm chuông. Cảnh báo **không tự trừ điểm**. Thi bằng điện thoại thì không cần camera; máy không có camera vẫn vào thi được, giáo viên thấy ai chưa bật. Cần chạy migration `0008_camera.sql`; chưa chạy thì tính năng tự tắt. Trang `/demo` thử bằng dữ liệu giả, không đụng CSDL. |
| Quản trị (13 mục) | Tổng quan (số liệu thật, phổ điểm, hoạt động gần đây), Phê duyệt tài khoản, Quản lí học sinh (duyệt/từ chối/khóa hàng loạt, sửa, đặt lại mật khẩu, xóa, xuất Excel), Ngân hàng câu hỏi (thêm/sửa/nhân bản/xóa, lọc, bật tắt, nhập Excel/JSON có kiểm tra thử, xuất Excel/JSON, tỉ lệ đúng), Quản lí CSDL (thêm bộ mới bằng tệp .sql, sửa cấu trúc, bộ test ẩn, câu hỏi SQL, kiểm chứng đáp án trước khi dùng), Quản lí đề, Giám sát phòng thi, Kết quả (chấm lại, điều chỉnh điểm/mức trừ có lí do và lịch sử, hủy vi phạm, mở lại bài, cho làm lại, xuất Excel), Thống kê luyện tập, Lịch sử hoạt động, Cài đặt, Xem giao diện học sinh, Đăng xuất. |

### Số lượng nội dung hiện có (đếm thực tế)

| Loại | Hiện có | Mục tiêu đề bài |
|---|---|---|
| Trắc nghiệm 4 lựa chọn | **635** (12 chủ đề CSDL × 40 câu + 7 chủ đề Tin học 11 khác × 20 câu + hướng nghiệp 15 câu) | 600 |
| Đúng/sai 4 ý | **135** (12 chủ đề CSDL × 8 câu + 39 câu cho 8 chủ đề còn lại) | 300 |
| Bài tập SQL | **420** (20 bộ CSDL × 21 bài, trong đó mỗi bộ có 7 bài WHERE và 6 bài INNER JOIN, đều đã kiểm chứng) | 300 |
| Bộ CSDL thực hành | **20** (mỗi bộ 3–5 bảng, 5–15 bản ghi/bảng, 1 bộ dữ liệu công khai + 3 bộ ẩn) | 20 |

Chủ đề theo mục lục SGK Tin học 11 (Kết nối tri thức), danh sách trong `content/questions/lessons.ts`: Chủ đề 1 (Bài 1–5), Chủ đề 2 (Bài 6–8), Chủ đề 3 (Bài 9) và Chủ đề 4 – Giới thiệu các hệ CSDL (Bài 10–15). Câu hỏi cũ được xếp lại vào đúng bài bằng migration `0004_bai_hoc_sgk.sql`. 15 câu “Nghề quản trị CSDL” không thuộc Bài 1–15 nên đang ẩn.

Trắc nghiệm đã vượt mục tiêu 600; câu đúng/sai **chưa đủ** 300. Trang Tổng quan luôn hiển thị số thật. Giáo viên bổ sung bằng: *Ngân hàng câu hỏi → Tệp mẫu → Nhập Excel/JSON*, hoặc thêm đợt câu hỏi mới vào `content/questions/` (xem mục 8).

---

## 2. Kiến trúc

```
Trình duyệt (React + TypeScript + Tailwind, CodeMirror, Recharts)
        │  fetch /api/*  (cookie httpOnly, header X-Requested-With chống CSRF)
        ▼
Hàm máy chủ Node (api/index.ts → server/*)   ← chạy trên Vercel Functions
   ├─ PostgreSQL (Supabase): tài khoản, câu hỏi, đề, bài làm, điểm, nhật kí   ← CSDL QUẢN LÍ
   └─ SQLite WebAssembly (sql.js) trong worker thread, CSDL tạo mới trong RAM cho MỖI lần chạy ← CSDL THỰC HÀNH
```

- **Tách biệt hoàn toàn:** câu SQL của học sinh chỉ chạy trên SQLite trong bộ nhớ, được tạo từ CREATE/INSERT của bộ CSDL thực hành. Không có kết nối nào từ sandbox tới PostgreSQL, không có hệ thống tệp, không có mạng.
- **Nhiều lớp bảo vệ cho SQL học sinh** (không chỉ lọc từ khóa): phân tích từ vựng và chỉ cho phép SELECT/INSERT/UPDATE/DELETE; chặn ATTACH, PRAGMA, CREATE/DROP/ALTER, load_extension…; danh sách hàm được phép; tối đa 10 câu lệnh, 5000 kí tự; worker giới hạn bộ nhớ, `max_page_count`, giới hạn số dòng trả về; quá thời gian thì hủy worker; SELECT được kiểm tra không làm thay đổi dữ liệu; giới hạn tần suất chạy (mặc định 30 lần/phút).
- **Chấm trên máy chủ:** đáp án, bộ test ẩn, kết quả chuẩn không bao giờ được gửi xuống trình duyệt trong giờ thi. Điểm chỉ do máy chủ tính; trình duyệt không gửi điểm.
- **Không dùng localStorage làm nơi lưu chính thức.** localStorage chỉ là bộ đệm tạm (câu trả lời chưa gửi được khi mất mạng, sự kiện rời trang chờ đồng bộ); dữ liệu chính thức nằm trong PostgreSQL.

### So sánh kết quả SQL
- SELECT: so sánh đa tập các dòng (tính cả dòng trùng, NULL), không phụ thuộc tên cột/bí danh, cho phép đổi thứ tự cột nếu khớp giá trị; chỉ xét thứ tự dòng khi đề yêu cầu (có thể khai báo khóa sắp xếp, ví dụ `2 desc, 1 asc`, các dòng bằng nhau theo khóa được phép đổi chỗ).
- INSERT/UPDATE/DELETE: so sánh trạng thái **mọi bảng** sau khi chạy với trạng thái khi chạy đáp án (phát hiện cả việc sửa nhầm bảng/dòng khác).
- Chấm trên bộ công khai + 3 bộ ẩn; chế độ “theo tỉ lệ bộ test đạt” hoặc “phải đạt mọi bộ”. Dữ liệu được khôi phục trước mỗi lần chạy.

---

## 3. Chạy trên máy cá nhân

Yêu cầu: Node.js ≥ 20, PostgreSQL (cài trên máy hoặc dùng luôn Supabase).

```bash
npm install
cp .env.example .env        # rồi sửa các giá trị trong .env
npm run db:migrate          # tạo bảng trong CSDL quản lí
npm run db:seed             # nạp chủ đề, câu hỏi (lớp do học sinh tự nhập khi đăng kí), 20 bộ CSDL + 420 bài SQL (đã kiểm chứng)
npm run setup:admin         # tạo/cập nhật tài khoản quản trị duy nhất (đọc ADMIN_USERNAME, ADMIN_INITIAL_PASSWORD)
npm run dev                 # API: http://localhost:3001 · Giao diện: http://localhost:5173
```

Mở `http://localhost:5173`, bấm **Quản trị** để đăng nhập giáo viên. Sau khi đăng nhập lần đầu: **Cài đặt → Mật khẩu quản trị** để đổi mật khẩu, rồi xóa `ADMIN_INITIAL_PASSWORD` khỏi `.env`.

`npm run db:seed` chạy lại an toàn: chỉ thêm mục chưa có (theo mã), không ghi đè chỉnh sửa của giáo viên.

---

## 4. Cấu hình Supabase

1. Tạo project tại https://supabase.com (chọn vùng gần Việt Nam, ví dụ Singapore).
2. **Project Settings → Database → Connection string**, chọn **Transaction pooler** (cổng **6543**), sao chép chuỗi, thay mật khẩu CSDL → đó là `DATABASE_URL`.
3. Trên máy cá nhân, đặt `DATABASE_URL` này vào `.env`, rồi chạy `npm run db:migrate`, `npm run db:seed`, `npm run setup:admin`.
   *Không cài Node.js trên máy?* Dùng GitHub Actions: trong kho GitHub vào **Settings → Secrets and variables → Actions**, thêm secret `DATABASE_URL` và `ADMIN_INITIAL_PASSWORD`, rồi vào tab **Actions → Khởi tạo CSDL → Run workflow** (nhập tên đăng nhập giáo viên). Quy trình sẽ tạo bảng, nạp nội dung và tạo tài khoản quản trị. Chạy lại an toàn.
   *Cách khác cho bước tạo bảng:* mở **SQL Editor** của Supabase, dán nội dung `supabase/migrations/0001_init.sql` và chạy (sau đó vẫn cần `npm run db:seed` và `npm run setup:admin` từ máy cá nhân).
4. Bảo mật: migration bật **Row Level Security** cho mọi bảng và **không** tạo chính sách nào, đồng thời thu hồi quyền của vai trò `anon`/`authenticated`. Nghĩa là khóa API công khai của Supabase không đọc được dữ liệu; chỉ máy chủ của ứng dụng (kết nối bằng `DATABASE_URL`) truy cập được. **Không** đưa `DATABASE_URL` hay khóa `service_role` vào mã giao diện.

---

## 5. Tài khoản quản trị

- Chỉ có **một** tài khoản quản trị, tên do `ADMIN_USERNAME` quy định (máy chủ chỉ chấp nhận vai trò quản trị cho đúng tên này; CSDL có ràng buộc chỉ một admin).
- Tạo/đặt lại bằng `npm run setup:admin` (mật khẩu ≥ 10 kí tự, có chữ và số; lưu dạng băm bcrypt, mọi phiên cũ bị đăng xuất).
- Đổi mật khẩu trong ứng dụng: **Cài đặt → Mật khẩu quản trị**.
- Mọi API `/api/admin/*` kiểm tra vai trò quản trị ở máy chủ.

---

## 6. Đưa mã nguồn lên GitHub

```bash
git init
git add .
git commit -m "iSQL Lab"
git branch -M main
git remote add origin https://github.com/<tai-khoan>/isql-lab.git
git push -u origin main
```

`.gitignore` đã loại `node_modules`, `dist`, `.env`, `.env.local`, `.vercel`. **Không commit tệp `.env`.**

---

## 7. Triển khai lên Vercel

1. https://vercel.com → **Add New → Project** → chọn repo GitHub vừa đẩy.
2. Framework: **Vite** (đã khai báo trong `vercel.json`; build `npm run build`, thư mục `dist`).
3. **Environment Variables** (Production và Preview):

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | chuỗi Transaction pooler của Supabase (cổng 6543) |
   | `SESSION_SECRET` | chuỗi ngẫu nhiên ≥ 32 kí tự: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
   | `ADMIN_USERNAME` | trùng với tên đã dùng khi chạy `setup:admin` |
   | `SQL_RATE_LIMIT_PER_MINUTE` | (tùy chọn) mặc định 30 |

   Không cần (và không nên) khai báo `ADMIN_INITIAL_PASSWORD` trên Vercel.
4. **Deploy.** Kiểm tra `https://<ten-mien>/api/health` trả về `"ok": true, "db": true, "secret": true, "admin": true`.
5. Toàn bộ API chạy trong một hàm `api/index.ts` (bộ nhớ 1024 MB, tối đa 30 giây); `vercel.json` đã kèm tệp WebAssembly của SQLite.

**Lưu ý về thời gian:** Vercel không chạy tác vụ nền liên tục, nên bài quá giờ được chốt “lười”: khi học sinh/giáo viên mở trang, khi xem giám sát/kết quả hoặc khi công bố kết quả, máy chủ tự nộp và chấm các bài đã quá hạn (+20 giây ân hạn). Giờ làm bài của học sinh không vượt quá giờ đóng đề.

---

## 8. Nội dung và mở rộng ngân hàng

- `content/questions/mcqN.ts`, `tfN.ts`: các đợt câu hỏi. Thêm đợt mới **vào cuối** `MCQ_BATCHES`/`TF_BATCHES` trong `content/questions/index.ts` để giữ nguyên mã câu cũ, rồi chạy `npm run validate:content` và `npm run db:seed`.
- `content/databases/part1–4.ts`: 20 bộ CSDL (cấu trúc, dữ liệu, 15 bài có đáp án). Bộ dữ liệu ẩn sinh tự động, cố định theo mã bộ CSDL.
- `content/databases/bo-sung-where-join.ts`: 6 bài bổ sung cho mỗi bộ (3 WHERE, 3 INNER JOIN). Thêm bài mới **vào cuối** danh sách của bộ rồi chạy `npm run validate:content` và `npm run db:seed`; bộ CSDL đã có trên hệ thống cũng nhận được bài mới.
- **Phiên bản khác của câu hỏi** (`content/questions/bien-the-mcq.ts`, `bien-the-tf.ts`): cùng kiến thức với câu gốc nhưng khác ý hỏi, khác đáp án; mã dạng `TN-T01-003-V2`. Khi phát hành, mỗi câu chỉ góp một phiên bản vào đề: phiên bản chưa ra ở đề nào hoặc ra lâu nhất. Vì vậy nên tạo **mỗi lớp một đề**. Phiên bản khác không xuất hiện trong phần luyện tập và không tính vào số câu của ngân hàng. Giáo viên tự thêm bằng nút “Tạo phiên bản khác” trong Ngân hàng câu hỏi.
- `npm run validate:content`: kiểm tra mọi câu hỏi (đủ 4 phương án, không trùng, có giải thích…) và chạy đáp án của 420 bài SQL trên mọi bộ dữ liệu.
- Giáo viên có thể nhập câu hỏi qua giao diện (Excel theo tệp mẫu, hoặc JSON) và thêm bộ CSDL bằng tệp `.sql` (chỉ CREATE TABLE + INSERT INTO). Câu SQL mới chỉ được dùng sau khi **kiểm chứng đáp án** thành công; chưa kiểm chứng sẽ ở trạng thái bản nháp và không vào đề chính thức.

---

## 9. Kiểm thử

```bash
# CSDL PostgreSQL riêng cho kiểm thử – bộ test sẽ XÓA và tạo lại schema public của CSDL này
TEST_DATABASE_URL=postgres://postgres@localhost:5432/isql_test npm test
npm run validate:content
npm run typecheck
```

`tests/system.test.ts` kiểm thử tích hợp các luồng: đăng kí → chờ duyệt → duyệt → đăng nhập; chặn API quản trị với học sinh; luyện tập trắc nghiệm, đúng/sai, SQL; chấm SQL đúng/sai/hard-code theo dữ liệu mẫu bị phát hiện ở bộ ẩn; chặn câu lệnh nguy hiểm; tạo đề, kiểm tra thiếu câu, phát hành, sinh đề riêng, tải lại không đổi đề, lưu tự động, hết giờ tự nộp, nộp hai lần, vi phạm 1–4 (0% / 20% / 50% / khóa bài), điều chỉnh điểm có lịch sử, công bố kết quả, xuất Excel; công thức điểm cuối.

Kết quả lần chạy gần nhất trong môi trường phát triển: **18/18 bài kiểm thử đạt**; `validate:content`: 0 lỗi (41 cảnh báo “bộ ẩn cho kết quả giống bộ công khai” ở một số bài SELECT đơn giản – không ảnh hưởng tính đúng). Ngoài ra đã chạy tự động trên trình duyệt (Chrome không giao diện): đăng kí, duyệt, luyện tập, tạo và phát hành đề qua giao diện, vào thi có giám sát, mô phỏng rời trang lần 1–2, tải lại trang (giữ nguyên mã đề và số vi phạm), nộp bài, giáo viên xem chi tiết bài.

**Chưa kiểm chứng trong môi trường phát triển:** triển khai thật trên Vercel + Supabase (cần tài khoản của nhà trường). Hãy chạy thử theo mục 7 và một bài kiểm tra thử nghiệm trước khi dùng cho bài kiểm tra chính thức.

---

## 10. Quy mô ~11 lớp / 700 học sinh

- **Cùng vùng máy chủ:** `vercel.json` đặt hàm API ở vùng `sin1` (Singapore), trùng vùng Supabase `ap-southeast-1`. Nếu Supabase ở vùng khác, sửa `regions` cho khớp, vì mỗi truy vấn đi xa sẽ chậm thêm hàng trăm mili giây.
- **Kết nối CSDL:** luôn dùng *Transaction pooler* (cổng 6543). Mỗi phiên bản hàm giữ tối đa 3 kết nối (đổi bằng biến `DB_POOL_MAX` nếu cần).
- **Chỉ mục:** `supabase/migrations/0002_scale.sql` thêm chỉ mục cho các bảng bài làm, vi phạm, chấm điểm. Chạy lại quy trình *Actions → Khởi tạo CSDL* (hoặc dán tệp này vào SQL Editor của Supabase) sau khi cập nhật mã.
- **Sinh đề và chấm bài** ghi toàn bộ câu hỏi/kết quả của một bài trong một câu lệnh; khóa theo đề chỉ giữ trong lúc chọn câu.
- **Đăng kí theo phòng máy:** cả phòng máy thường chung một địa chỉ IP, nên giới hạn đăng kí là 300 lần/giờ/IP.
- **Đã đo trên máy phát triển** (một tiến trình Node, PostgreSQL cục bộ), 700 học sinh cùng một đề 20 câu, tất cả thao tác gửi cùng lúc: bắt đầu thi xong trong 6,2 giây (700 mã đề khác nhau), tải đề p95 0,7 giây, lưu tự động p95 0,45 giây, chạy thử SQL p95 0,8 giây, nộp và chấm cả 700 bài trong 11,3 giây; 0 lỗi. Trên Vercel các yêu cầu được chia cho nhiều phiên bản hàm nên phần tính toán (băm mật khẩu, chạy SQL, chấm) song song hơn; phần chưa đo được là độ trễ thật giữa Vercel và Supabase gói Nano. Nên cho từng lớp (40–65 học sinh) thi theo ca thay vì cả 700 em bấm cùng một giây.
- **Gói Supabase Nano** (miễn phí): đủ cho số lượng bản ghi này (700 học sinh × vài chục đề vẫn dưới 100 MB), nhưng dự án miễn phí sẽ tạm dừng sau 7 ngày không có truy cập – mở trang web trước buổi thi để đánh thức.

## 11. Giới hạn cần biết

- Giám sát rời trang chỉ là **công cụ hỗ trợ**. Trình duyệt không thể phát hiện mọi hình thức gian lận (ví dụ thiết bị thứ hai); một số tình huống hợp lệ (thông báo hệ thống, hộp thoại in…) có thể bị ghi nhận – giáo viên có thể hủy vi phạm, đổi mức trừ có ghi lí do.
- Camera có thể bỏ sót (điện thoại nhỏ, bị tay che, ở ngoài khung hình) hoặc báo nhầm vật giống điện thoại. Hãy coi cảnh báo là lời nhắc để đến kiểm tra, không phải bằng chứng.
- Âm thanh và thông báo cảnh báo phụ thuộc quyền trình duyệt (học sinh cần cho phép thông báo khi vào phòng thi).
- SQLite được dùng cho phần thực hành nên cú pháp theo SQLite (tương thích các câu lệnh SQL cơ bản trong chương trình Tin học 11).

---

## 12. Cấu trúc thư mục

```
api/index.ts                 Hàm Vercel (gọi server/index.ts)
server/                      API: http.ts (router, CSRF, phân quyền), auth.ts, db.ts, excel.ts
  routes/                    auth, exam (phòng thi), practice, admin, admin-bank, admin-exams
  sql/                       validate.ts (kiểm tra câu lệnh), sandbox.ts (SQLite WASM), grader.ts, sets.ts
  exam/engine.ts             ma trận, kiểm tra khả năng, phát hành, sinh đề, chấm, vi phạm
content/                     20 bộ CSDL + ngân hàng câu hỏi
supabase/migrations/         lược đồ PostgreSQL (RLS)
scripts/                     migrate, seed, setup-admin, validate-content
src/                         giao diện React (student/, admin/, components/, ui/)
tests/system.test.ts         kiểm thử tích hợp
```
