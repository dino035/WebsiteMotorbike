-- Ghi lại mọi lệnh ALTER/UPDATE đã chạy trên CSDL Supabase dùng chung của bản JSP (WebsiteMotorbike), theo thứ tự thời gian.
-- Mỗi lệnh kèm một dòng chú thích: ngày, nhánh, mục đích.
-- 2026-10-06: schema ban đầu do JPA tạo tự động (schema-generation = create), chưa có lệnh nào cần ghi.
-- 2026-10-07: feature/cart thêm hai bảng mới shoppingcart và cartitem (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ).
-- 2026-10-07: feature/order thêm 3 bảng mới orders, orderitem, payment (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ). Đặt hàng chuyển xe sang status SOLD trong bảng product.
-- 2026-10-07: feature/admin-orders không thêm bảng hay cột mới; Admin đổi trạng thái đơn hàng, xác nhận thu tiền COD (payment.status -> PAID), hủy đơn trả xe về AVAILABLE trong bảng product.
-- 2026-10-08: feature/product-review thêm bảng mới productreview (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ).
-- 2026-10-08: feature/warranty thêm bảng mới warrantyrequest (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ).
-- 2026-10-08: feature/installation thêm bảng mới installationrequest (JPA tự tạo khi chạy lần đầu). DeliveryMethod thêm giá trị INSTALL (cột deliverymethod lưu chuỗi nên không cần ALTER). Phí công lắp đặt được cộng vào orders.totalamount.
-- 2026-10-08: feature/account-management thêm bảng mới accountlock (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ; không thêm cột vào bảng users). Có dòng trong accountlock = tài khoản bị khóa.
-- 2026-10-08: feature/reset-password thêm bảng mới passwordresettoken (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ; không đổi bảng users). Thêm thư viện angus-mail vào pom.xml và cấu hình email mail.properties (không commit, xem mail.example.properties).
-- 2026-10-08: feature/address thêm bảng mới address (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ). Đơn hàng vẫn chụp lại họ tên, số điện thoại, địa chỉ nên không tham chiếu Address.
-- 2026-10-08: feature/vnpay thêm bảng mới onlinepayment (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ). Mỗi lần trả tiền VNPay là một dòng; Payment vẫn là nguồn sự thật về đã thanh toán hay chưa. Cần file src/main/resources/vnpay.properties trên mọi máy (xem vnpay.example.properties), không commit.
-- 2026-10-08: feature/vehicle-photo thêm bảng mới vehiclephoto, tạo thủ công trên Supabase (không để JPA tự tạo) để có khóa ngoại ON DELETE CASCADE tới motorbike(productid) và bật Row Level Security. Ảnh lưu trên Supabase Storage (bucket vehicle-photos), cột imageurl là link công khai. Cần 3 biến môi trường trên mọi máy: SUPABASE_URL, SUPABASE_BUCKET, SUPABASE_KEY (không commit).
CREATE TABLE IF NOT EXISTS vehiclephoto (
                                            photoid      VARCHAR(255) PRIMARY KEY,
    imageurl     VARCHAR(500),
    caption      VARCHAR(255),
    storagepath  VARCHAR(255),
    motorbike_id VARCHAR(255) NOT NULL REFERENCES motorbike(productid) ON DELETE CASCADE
    );
ALTER TABLE vehiclephoto ENABLE ROW LEVEL SECURITY;

-- 2026-10-08: feature/sparepart-photo thêm bảng mới sparepartphoto, tạo thủ công trên Supabase (không để JPA tự tạo) để có khóa ngoại ON DELETE CASCADE tới sparepart(productid) và bật Row Level Security. Dùng chung bucket vehicle-photos (thư mục spareparts/), cột imageurl là link công khai.
CREATE TABLE IF NOT EXISTS sparepartphoto (
                                              photoid      VARCHAR(255) PRIMARY KEY,
    imageurl     VARCHAR(500),
    caption      VARCHAR(255),
    storagepath  VARCHAR(255),
    sparepart_id VARCHAR(255) NOT NULL REFERENCES sparepart(productid) ON DELETE CASCADE
    );
ALTER TABLE sparepartphoto ENABLE ROW LEVEL SECURITY;

-- 2026-10-09: đổi bucket ảnh từ vehicle-photos sang photos (dùng chung cho xe và phụ tùng, thư mục motorbikes/ và spareparts/). Tạo bucket photos trên Supabase (Public, 5MB, image/jpeg, image/png, image/webp), đổi biến môi trường SUPABASE_BUCKET=photos, rồi cập nhật link ảnh cũ:
UPDATE vehiclephoto SET imageurl = REPLACE(imageurl, 'vehicle-photos', 'photos');
UPDATE sparepartphoto SET imageurl = REPLACE(imageurl, 'vehicle-photos', 'photos');

-- 2026-10-09: feature/vehicle-condition thêm bảng mới vehicleconditionassessment, tạo thủ công trên Supabase (không để JPA tự tạo) để có khóa ngoại ON DELETE CASCADE tới motorbike(productid), UNIQUE motorbike_id (quan hệ 1-1) và bật Row Level Security. Xe cũ chưa có dòng nào: vào Sửa xe để bổ sung.
CREATE TABLE IF NOT EXISTS vehicleconditionassessment (
                                                          assessmentid          VARCHAR(255) PRIMARY KEY,
    enginerating          VARCHAR(255) NOT NULL,
    brakerating           VARCHAR(255) NOT NULL,
    tirerating            VARCHAR(255) NOT NULL,
    chainrating           VARCHAR(255) NOT NULL,
    electricalrating      VARCHAR(255) NOT NULL,
    adjustmentcoefficient DOUBLE PRECISION NOT NULL,
    motorbike_id          VARCHAR(255) NOT NULL UNIQUE REFERENCES motorbike(productid) ON DELETE CASCADE
    );
ALTER TABLE vehicleconditionassessment ENABLE ROW LEVEL SECURITY;

-- 2026-10-09: fix/hardening bật Row Level Security cho mọi bảng trong schema public (DO block lặp qua pg_tables), ứng dụng kết nối bằng vai postgres nên không bị ảnh hưởng. Bảng JPA tạo mới sau này cần chạy lại khối này.
-- 2026-10-09: fix/hardening thêm UNIQUE (accountid, productid) cho productreview.

ALTER TABLE productreview ADD CONSTRAINT uq_productreview_account_product UNIQUE (accountid, productid);
-- 2026-10-10: feature/sales-report không đổi CSDL (chỉ đọc bảng orders, orderitem, product) - 3.24 báo cáo doanh thu cho Admin.
-- 2026-10-10: feature/compare không đổi CSDL (chỉ đọc xe, ảnh xe, đánh giá tình trạng của Nhóm 2) - 3.8 so sánh xe.
-- 2026-10-10: feature/vehicle-profile thêm bảng mới vehicleprofile (JPA tự tạo khi chạy lần đầu, không có ALTER nào trên bảng cũ) - 3.15 hồ sơ xe của khách (biệt danh, hãng, dòng xe).

-- 2026-10-11: bật lại RLS cho bảng vehicleprofile (JPA tạo mới), chạy lại khối DO block ở trên.

-- 2026-12-09: feature/body-style thêm cột body_style cho vehicle_model để trợ lý AI lọc xe theo kiểu dáng (tay ga / xe số / côn tay). Bảng lưu mỗi năm một dòng nên phần INSERT sinh 11 dòng cho Suzuki Impulse 2015-2025. Dòng xe nào để NULL thì trợ lý không gợi ý được theo kiểu dáng cho dòng đó. Chạy lại cả khối này nhiều lần vẫn an toàn.
ALTER TABLE vehicle_model ADD COLUMN IF NOT EXISTS body_style VARCHAR(20);

INSERT INTO vehicle_model (model_id, brand, model, year_from, year_to)
SELECT gen_random_uuid()::text, 'Suzuki', 'Impulse', y, y
FROM generate_series(2015, 2025) AS y
WHERE NOT EXISTS (
    SELECT 1 FROM vehicle_model
    WHERE brand = 'Suzuki' AND model = 'Impulse' AND year_from = y
);

UPDATE vehicle_model SET body_style = 'MANUAL' WHERE brand = 'Honda' AND model = 'Winner X';
UPDATE vehicle_model SET body_style = 'MANUAL' WHERE brand = 'Suzuki' AND model = 'Raider';
UPDATE vehicle_model SET body_style = 'MANUAL' WHERE brand = 'Suzuki' AND model = 'Satria';
UPDATE vehicle_model SET body_style = 'MANUAL' WHERE brand = 'Yamaha' AND model = 'Exciter';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'Air Blade';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'Lead';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'SH Mode';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'SH';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'Vario';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Honda' AND model = 'Vision';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Piaggio' AND model = 'Liberty';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Piaggio' AND model = 'Vespa Sprint';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Suzuki' AND model = 'Impulse';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'SYM' AND model = 'Attila';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'SYM' AND model = 'Elegant';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Yamaha' AND model = 'Grande';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Yamaha' AND model = 'Janus';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Yamaha' AND model = 'Latte';
UPDATE vehicle_model SET body_style = 'SCOOTER' WHERE brand = 'Yamaha' AND model = 'NVX';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Honda' AND model = 'Blade';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Honda' AND model = 'Future';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Honda' AND model = 'Wave Alpha';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Honda' AND model = 'Wave RSX';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Yamaha' AND model = 'Jupiter';
UPDATE vehicle_model SET body_style = 'UNDERBONE' WHERE brand = 'Yamaha' AND model = 'Sirius';