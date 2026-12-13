# BusGo – Hệ thống đặt vé xe khách trực tuyến

BusGo là ứng dụng web đặt vé xe khách: khách tìm chuyến, chọn ghế trên sơ đồ, thanh toán và nhận vé điện tử có mã QR; nhà xe quản lý tuyến, xe, lịch chạy, đặt chỗ và soát vé.

Đồ án môn Lập trình Web – Trường Đại học Quản lý và Công nghệ TP.HCM (UMT), học kỳ Fall 2026, nhóm TH1.1.

## Chức năng chính

| Đối tượng | Chức năng |
|---|---|
| Khách | Tìm chuyến (ô chọn điểm đi/đến gõ để lọc, lọc, sắp xếp, ghế cập nhật trực tiếp), xem lộ trình điểm dừng, chọn ghế, giữ ghế 10 phút, áp mã khuyến mãi, thanh toán, vé điện tử QR, tra cứu và hủy vé |
| Thành viên | Đăng ký, xác thực email, đăng nhập, quên mật khẩu, hồ sơ, lịch sử đặt vé |
| Nhân viên | Soát vé bằng mã vé, danh sách hành khách theo chuyến, xem danh sách đặt chỗ |
| Quản trị | Bến xe, điểm đón/trả, tuyến và điểm dừng, sơ đồ ghế, xe, lịch chạy, tin tức, khuyến mãi, FAQ, chính sách, người dùng, thống kê doanh thu, số vé bán và tỉ lệ lấp đầy theo ngày, theo tuyến |

## Công nghệ

- **Backend:** Node.js 22, Express 5, express-handlebars (render phía server), express-session, bcryptjs
- **CSDL:** PostgreSQL 16, Knex (migration, seed, transaction)
- **Giao diện:** Bootstrap 5, Tailwind CSS (trang tĩnh), Chart.js, Fetch API (AJAX)
- **Khác:** Nodemailer (email), qrcode (vé QR), Docker Compose

## Chạy bằng Docker

```bash
docker compose up --build
```

| Dịch vụ | Địa chỉ |
|---|---|
| Web | http://localhost:3000 |
| Hộp thư thử (Mailpit) | http://localhost:8025 |
| PostgreSQL | localhost:5433 |

Lần chạy đầu tự tạo bảng và dữ liệu mẫu. Xóa dữ liệu để nạp lại: `docker compose down -v`.

## Chạy trực tiếp

Yêu cầu: Node.js 22, PostgreSQL 16 và một database tên `busgo`.

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env, rồi sửa DB_PASSWORD
npm run setup               # migrate + seed
npm run dev
```

| Lệnh | Tác dụng |
|---|---|
| `npm start` | Chạy server |
| `npm run dev` | Chạy với nodemon |
| `npm run migrate` | Tạo / cập nhật bảng |
| `npm run seed` | Nạp lại dữ liệu mẫu |
| `npm test` | Kiểm thử tích hợp (cần mở web trước) |

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Kết nối PostgreSQL |
| `SESSION_SECRET` | Khóa ký cookie session |
| `BASE_URL` | Địa chỉ web, dùng để tạo link trong email |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Máy chủ gửi email. Để trống `SMTP_HOST` thì email được in ra console và tài khoản mới kích hoạt ngay |
| `GOOGLE_SCRIPT_URL`, `MAIL_SECRET` | Gửi email qua Google Apps Script khi chạy trên Render (Render chặn cổng SMTP). Mã script ở `docs/google-apps-script.gs` |

## Tài khoản thử

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị | admin@busgo.vn | Admin@123 |
| Nhân viên | staff@busgo.vn | Staff@123 |
| Khách hàng | khach@busgo.vn | Khach@123 |

Tra cứu vé: mã `DEMO26`, số điện thoại `0901234567`. Mã khuyến mãi: `CHAOBAN`, `SINHVIEN`, `TET2027`, `CUOITUAN`.

## Quy định nghiệp vụ

- Giữ ghế 10 phút, tối đa 6 ghế mỗi lần đặt.
- Hủy trước giờ khởi hành ít nhất 24 giờ được hoàn 90%; nhà xe hủy chuyến hoàn 100%.
- Soát vé trong vòng 12 giờ trước giờ khởi hành.

## Cấu trúc thư mục

```
├── server.js            Khởi tạo Express, Handlebars, session, router
├── knexfile.js          Cấu hình Knex
├── db/
│   ├── migrations/      Tạo bảng
│   └── seeds/           Dữ liệu mẫu
├── models/              Truy vấn CSDL (*.m.js)
├── controllers/         Xử lý request (*.c.js)
├── routers/             Định tuyến (*.r.js)
├── middlewares/         Xác thực, phân quyền, bảo mật, xử lý lỗi
├── utils/               Helper view, form, phân trang, email
├── views/               Layout, partial và trang Handlebars
├── public/              CSS, JavaScript phía trình duyệt, ảnh
└── tests/               Kiểm thử tích hợp (npm test)
```

## Nhóm thực hiện

| Thành viên | MSSV | Phụ trách |
|---|---|---|
| Nguyễn Tiến Bình | 2403700322 | Tài khoản, xác thực, phân quyền |
| Lương Tiểu Long | 2403700206 | Danh mục vận hành, nội dung, trang tĩnh, giao diện quản trị |
| Nguyễn Đức Thành Tài | 2403700336 | Lịch chạy, tìm chuyến, giao diện khách |
| Trần Quang Khải | 2403700213 | Đặt vé, thanh toán, tra cứu, dữ liệu mẫu |
| Cao Tài Lộc | 2403700208 | Vé điện tử, soát vé, thống kê, trợ lý ảo, Docker |

Chi tiết file và đường dẫn của từng phần: [PHAN_CONG.md](PHAN_CONG.md).

## Quy trình làm việc

Mỗi thành viên làm trên nhánh riêng (`tv1-auth`, `tv2-catalog`, `tv3-trips`, `tv4-booking`, `tv5-operations`) và mở Pull Request vào `main`; chủ repo review rồi merge.
