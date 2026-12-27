# MOTOPARTS

Website mua bán xe máy cũ và phụ tùng: xe cũ là hàng độc nhất nên được giữ chỗ khi vào giỏ, phụ tùng tra cứu được theo đúng dòng xe và năm đăng ký, tồn kho suy ra từ phiếu nhập và đơn hàng, kèm trợ lý AI tư vấn tương thích xe – phụ tùng. Đồ án môn **Tiểu luận chuyên ngành (POSE431479E), 2026–2027**, Khoa Đào tạo Chất lượng cao, Trường Đại học Sư phạm Kỹ thuật TP.HCM. Giảng viên hướng dẫn: ThS. Nguyễn Đức Khoản.

| Thành viên | Phụ trách |
| :-- | :-- |
| Nguyễn Hồng Đào — 23110013 | Giao diện React, so sánh xe, đánh giá sản phẩm, báo cáo doanh thu, quản lý số khung, script dữ liệu mẫu, đóng gói Docker và triển khai Render |
| Nguyễn Khôi Nguyên — 23110044 | Thanh toán VNPay và tự hủy đơn quá hạn, trợ lý AI Gemini, hồ sơ xe của khách, tồn kho phụ tùng, lịch lắp đặt và phí công, quản lý tài khoản, gửi email |

**Bản deploy:** web https://motoparts-web.onrender.com/ · API https://motoparts-api-vjn0.onrender.com/api/products · CSDL Supabase. Gói miễn phí của Render ngủ sau 15 phút không dùng nên lần gọi đầu mất khoảng 50 giây. Thiếu khóa VNPay thì hệ thống chỉ cho đặt COD, thiếu khóa Gemini thì trợ lý báo bận; các chức năng khác vẫn chạy bình thường.

> Nhánh `master` là đồ án khác (JSP + Servlet, môn Lập trình Web). Ở thư mục gốc, `src/`, `pom.xml`, `Dockerfile`, `docker-entrypoint.sh` và `docs/` thuộc về đồ án đó, còn sót lại khi tách nhánh; chúng không tham gia biên dịch hay chạy MotoParts.

## 1. Công nghệ

| Thành phần | Dùng |
| :-- | :-- |
| Backend | Java 17, Spring Boot 3.3.13 |
| Bảo mật | Spring Security + JWT (jjwt), băm mật khẩu bằng BCrypt |
| Truy cập dữ liệu | Spring Data JPA (Hibernate 6.5) |
| CSDL | PostgreSQL trên Supabase |
| Frontend | React 19, Vite, React Router 7, Axios |
| Lưu ảnh | Supabase Storage |
| Thanh toán | VNPay Sandbox, phiên bản 2.1.0 |
| Trợ lý AI | Google Gemini API |
| Gửi email | SMTP qua Brevo |
| Triển khai | Docker (`backend/Dockerfile`) trên Render |

## 2. Tính năng

Phía khách hàng:

| UC | Nội dung |
| :-- | :-- |
| UC-01 → 04 | Đăng ký, đăng nhập, đăng xuất, quên và đặt lại mật khẩu |
| UC-05 | Xem thông báo |
| UC-06, 07 | Tìm kiếm, lọc và xem chi tiết sản phẩm |
| UC-08 | **Tra phụ tùng theo xe** — chọn hãng, dòng, năm; ra danh sách lắp được kèm số còn bán |
| UC-09 | So sánh xe máy |
| UC-10 | **Hỏi trợ lý tư vấn** — ba bước, mô hình ngôn ngữ không được chọn sản phẩm |
| UC-11, 12 | Quản lý hồ sơ xe của khách và sổ địa chỉ |
| UC-13 | **Giỏ hàng** — xe giữ chỗ 30 phút, phụ tùng kiểm tra số còn bán |
| UC-14 | **Đặt hàng** — một giao dịch, khóa dòng theo thứ tự mã sản phẩm |
| UC-15 | **Thanh toán VNPay** — bốn lớp kiểm tra, xử lý lặp không ghi trùng |
| UC-16 | Đặt lịch lắp đặt tại cửa hàng, tối đa 5 lịch một ngày, phí công 50.000đ |
| UC-17, 18 | Theo dõi đơn hàng và đánh giá sản phẩm đã mua |
| UC-19 | Gửi yêu cầu bảo hành — xe 24 tháng, phụ tùng 6 tháng kể từ ngày đặt |

Phía quản trị:

| UC | Nội dung |
| :-- | :-- |
| UC-20, 22 | Quản lý xe máy và phụ tùng kèm ảnh |
| UC-21 | **Chấm điểm tình trạng xe** — 5 hạng mục thang 1–4, quy ra thang 10 |
| UC-23 | **Quản lý luật tương thích** — sinh luật cho cả khoảng năm bằng một lần bấm |
| UC-24, 25 | Xử lý đơn hàng và lịch lắp đặt |
| UC-26 | Duyệt yêu cầu bảo hành |
| UC-27 | Xem các câu hỏi trợ lý chưa trả lời được |
| UC-28 | Quản lý tài khoản khách hàng, khóa và mở khóa |
| UC-29 | Báo cáo doanh thu |
| UC-30 | **Nhập kho phụ tùng** — tồn kho không lưu, tính lại từ phiếu nhập trừ đơn chưa hủy |

## 3. Chạy từ source

Cần JDK 17 trở lên, Node.js 18 trở lên và một PostgreSQL để kết nối. Tại thư mục gốc:

```powershell
cd backend
mvnw.cmd spring-boot:run     # terminal 1, http://localhost:8080

cd frontend
npm install
npm run dev                  # terminal 2, http://localhost:3000
```

Backend đọc cấu hình từ [application.yml](backend/src/main/resources/application.yml); biến nào không đặt thì dùng giá trị mặc định ghi trong file đó. Frontend đọc địa chỉ API từ `VITE_API_URL` trong [.env.development](frontend/.env.development).

Nạp dữ liệu mẫu sau khi backend đã chạy, theo đúng thứ tự này vì ảnh và luật tương thích phụ thuộc sản phẩm:

```powershell
node seed-products.mjs
node seed-motorbikes.mjs
node seed-photos.mjs
node seed-compatibility.mjs
```

Các script cần `API_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong biến môi trường, không ghi thẳng vào file.

## 4. Biến môi trường

Mọi khóa bí mật nạp lúc chạy, **không có giá trị nào trong mã nguồn hay trong Git**. Trên máy cá nhân đặt ở Run Configuration của IntelliJ, khi triển khai đặt ở Environment Variables của Render. Không commit `.env`, bản sao lưu CSDL hay khóa.

| Nhóm | Biến |
| :-- | :-- |
| CSDL | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` |
| Bảo mật | `JWT_SECRET` (≥ 32 ký tự), `JWT_EXPIRATION_MINUTES` |
| Quản trị | `ADMIN_EMAIL`, `ADMIN_PASSWORD` — tạo tài khoản Admin lần đầu |
| Ảnh | `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_BUCKET` |
| VNPay | `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAY_URL`, `VNPAY_RETURN_URL`, `VNPAY_EXPIRE_MINUTES` |
| Trợ lý AI | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_SECONDS` |
| Email | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` |
| Kiểm thử | `TEST_DB_URL`, `TEST_DB_USERNAME`, `TEST_DB_PASSWORD` — xem mục 6 |
| Khác | `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `CART_HOLD_MINUTES`, `INITIAL_STOCK` |

## 5. Những chỗ khác một trang thương mại điện tử thường

**Xe máy là hàng độc nhất.** Mỗi chiếc chỉ có một cái, nên thêm vào giỏ là giữ chỗ 30 phút. Không có job chạy nền: mỗi lần đọc giỏ mới so `addedAt` với mốc hiện tại, và dòng chỉ bị gỡ khi vừa hết hạn vừa có khách khác đang giữ. Phụ tùng là hàng tồn kho nên không giữ chỗ.

**Tồn kho không lưu.** Số còn bán = tổng đã nhập − tổng trong các đơn chưa hủy, tính lại mỗi lần hỏi. Hủy đơn tự trả hàng về kho mà không cần lệnh nào. Danh sách nhiều sản phẩm dùng `StockService.availableFor` lấy tất cả bằng đúng hai câu truy vấn, tránh N+1.

**Khóa dòng theo thứ tự cố định.** Tài khoản → sản phẩm (sắp theo mã) → ngày lắp đặt, giống nhau ở giỏ hàng, đặt hàng và bảo hành, nên không thể khóa chéo.

**Luật tương thích theo từng năm.** `CompatibilityRule` nối `VehicleModel` với `SparePart`, mỗi năm của mỗi dòng xe là một dòng riêng, để tra cứu bằng phép nối bảng có chỉ mục thay vì tách chuỗi "2015-2020".

**Trợ lý AI ba bước.** Gemini đọc câu hỏi thành tiêu chí có cấu trúc → code lọc sản phẩm thật trong CSDL → Gemini viết lời tư vấn trên đúng danh sách đó. Mô hình không kết nối CSDL và không chọn sản phẩm; danh sách thẻ sản phẩm trả cho giao diện lấy từ kết quả lọc chứ không từ lời văn. Gemini hỏng ở bước 1 thì câu hỏi ghi `UNANSWERED` cho Admin xem, hỏng ở bước 3 thì vẫn trả lời được bằng danh sách đã lọc.

**Thanh toán idempotent.** Thông báo VNPay qua bốn lớp: chữ ký HMAC-SHA512, so sánh hằng thời gian, đúng mã website, đúng số tiền. Khóa dòng đơn rồi kiểm tra trạng thái lần thanh toán, nên cùng một thông báo gửi nhiều lần chỉ ghi nhận một lần. Đơn VNPay quá 15 phút chưa trả tiền thì tự hủy, nhưng chỉ khi không còn liên kết thanh toán nào còn hiệu lực, cộng thêm 2 phút chờ IPN.

**Máy trạng thái đơn nằm trong enum.** Luật chuyển trạng thái khai trong `OrderStatus.getNextStatuses()`, giao diện Admin đọc chính danh sách đó để sinh nút, nên nút hiện ra và luật máy chủ không lệch nhau. Hoàn thành cần đã thu tiền; hủy cần chưa thu tiền.

**Khóa tài khoản có hiệu lực ngay.** `JwtAuthenticationFilter` đọc lại tài khoản từ CSDL ở mỗi request và kiểm tra bảng khóa, nên Admin khóa một tài khoản thì yêu cầu kế tiếp của người đó nhận `403` dù token còn hạn.

## 6. Kiểm thử

```powershell
$env:TEST_DB_URL="jdbc:postgresql://localhost:5432/motoparts_test"
$env:TEST_DB_USERNAME="postgres"
$env:TEST_DB_PASSWORD="<mật khẩu Postgres>"
.\mvnw.cmd -f backend/pom.xml test
```

17 lớp kiểm thử, 220 test. 15 trong 17 lớp cần một **CSDL kiểm thử** khai qua `TEST_DB_URL`; không đặt thì các lớp đó tự bỏ qua nhờ `@EnabledIfEnvironmentVariable`, và kết quả sẽ báo `Skipped: 196` chứ không báo lỗi. **Đừng trỏ `TEST_DB_URL` vào CSDL thật** — kiểm thử chạy với `ddl-auto=update` và có tạo, xóa dữ liệu.

Lần chạy gần nhất (27/12/2026): `Tests run: 220, Failures: 0, Errors: 0, Skipped: 0`, chạy với PostgreSQL thật, không test nào bị bỏ qua.

## 7. Bản đồ code

Backend chia gói **theo nghiệp vụ**, không theo tầng; trong mỗi gói vẫn đủ `controller` → `service` → `repository`, nên sửa một chức năng chỉ cần mở một thư mục. Frontend để trang ở `src/pages`, gọi API qua `src/api`, trạng thái đăng nhập ở `src/context`.

```
com.nguyen.motoparts
├── account         Tài khoản, địa chỉ, khóa tài khoản
├── advisory        Trợ lý AI tư vấn, phiên chat
├── aftersales      Bảo hành, đánh giá sản phẩm, thông báo
├── auth            Đăng ký, đăng nhập, quên mật khẩu
├── cart            Giỏ hàng
├── catalog         Sản phẩm, ảnh, phiếu nhập kho
├── compatibility   Luật tương thích xe – phụ tùng
├── order           Đơn hàng, thanh toán, lịch lắp đặt
├── report          Báo cáo doanh thu
├── vehicle         Dòng xe tham chiếu, hồ sơ xe của khách
└── common / mail / security    Hạ tầng dùng chung
```

| Tài liệu | Nội dung |
| :-- | :-- |
| [backend/README.md](backend/README.md) | Ghi chú thiết kế backend: lý do chia gói theo nghiệp vụ, quy ước đặt tên, cấu trúc từng gói |
| [backend/Dockerfile](backend/Dockerfile) | Đóng gói backend thành jar chạy trên Render; đặt múi giờ `Asia/Ho_Chi_Minh` vì máy chủ Render chạy UTC |
| [backend/http](backend/http) | File `.http` để thử API trực tiếp trong IntelliJ |
| [application.yml](backend/src/main/resources/application.yml) | Toàn bộ cấu hình và giá trị mặc định |
