# Phân công nhóm TH1.1 - BusGo

Mỗi người làm trọn một nhóm chức năng: **CSDL (migration) → model → controller → router → view**.
Dùng chung cả nhóm: `server.js`, `knexfile.js`, `models/db.js`, `middlewares/error.mw.js`, `utils/helpers.js`, `public/css/style.css`.

| # | Thành viên | MSSV | Nhóm chức năng |
|---|---|---|---|
| TV1 | Nguyễn Tiến Bình | 2403700322 | Tài khoản, xác thực, phân quyền |
| TV2 | Lương Tiểu Long | 2403700206 | Danh mục vận hành, nội dung, trang tĩnh Tailwind, giao diện quản trị |
| TV3 | Nguyễn Đức Thành Tài | 2403700336 | Lịch chạy, tìm chuyến, giao diện khách hàng |
| TV4 | Trần Quang Khải | 2403700213 | Chọn ghế, đặt vé, thanh toán, tra cứu, hủy vé, dữ liệu mẫu |
| TV5 | Cao Tài Lộc | 2403700208 | Vé điện tử QR, email, soát vé, thống kê, trợ lý ảo, Docker |

---

## TV1 - Nguyễn Tiến Bình: Tài khoản và phân quyền

| Phần | File |
|---|---|
| CSDL | `db/migrations/001_tv1_users.js` (bảng `users`) |
| Model | `models/user.m.js` |
| Controller | `controllers/auth.c.js`, `controllers/account.c.js` |
| Router | `routers/auth.r.js`, `routers/account.r.js`, `routers/user.r.js` |
| Middleware | `middlewares/auth.mw.js` (`requireLogin`, `requireRole`) |
| View | `views/auth/*`, `views/account/*`, `views/admin/users.hbs` |

Đường dẫn: `/auth/register`, `/auth/verify`, `/auth/login`, `/auth/logout`, `/auth/forgot`, `/auth/reset`,
`/account` (hồ sơ, đổi mật khẩu), `/account/history` (lịch sử đặt vé), `/admin/users` (tạo nhân viên, đổi vai trò, khóa tài khoản).

Ghi chú kỹ thuật: bcrypt băm mật khẩu; token ngẫu nhiên bằng `crypto.randomBytes` cho xác thực email và quên mật khẩu (hiệu lực 1 giờ);
`req.session.regenerate` khi đăng nhập; 3 vai trò customer / staff / admin và khách vãng lai (chưa đăng nhập).

Bổ sung bảo mật: `middlewares/security.mw.js` (header chống nhúng trang, chặn form POST gửi từ trang web khác bằng cách so `Origin` với `Host`);
cookie phiên `httpOnly`, `sameSite: 'lax'`; nhập sai mật khẩu 5 lần thì khóa đăng nhập 5 phút.

## TV2 - Lương Tiểu Long: Danh mục, nội dung, trang tĩnh

| Phần | File |
|---|---|
| CSDL | `db/migrations/002_tv2_catalog.js` (stations, pickup_points, routes, seat_layouts, buses, news, promotions, faqs, policies), `db/migrations/005_tv2_back_seats.js` (thêm cột `back_seats`: số chỗ băng ghế cuối xe) |
| Model | `models/station.m.js`, `route.m.js`, `bus.m.js`, `news.m.js`, `promotion.m.js`, `page.m.js` |
| Controller | `controllers/station.c.js`, `route.c.js`, `bus.c.js`, `news.c.js`, `promotion.c.js`, `page.c.js` |
| Router | `routers/catalog.r.js` (quản trị), `routers/content.r.js` (trang công khai) |
| View quản trị | `views/admin/` các cặp danh sách + form: `stations` / `station-form`, `points` / `point-form`, `routes` / `route-form`, `layouts` / `layout-form`, `buses` / `bus-form`, `news` / `news-form`, `promotions` / `promotion-form`, `faqs` / `faq-form`, `policies` / `policy-form` |
| View công khai | `views/content/*` (Bootstrap), `views/static/*` (Tailwind) |
| Giao diện quản trị | `views/layouts/admin.hbs`, `views/partials/admin-sidebar.hbs`, `admin-actions.hbs`, `field-error.hbs` |
| Trang tĩnh Tailwind | `views/layouts/static.hbs` |
| Dùng chung | `utils/form.js` (đọc form, xóa an toàn), `utils/pager.js` + `views/partials/pagination.hbs` (phân trang) |

Đường dẫn quản trị (mỗi danh mục đủ 6 action: danh sách, form thêm, thêm, form sửa, sửa, xóa):
`/admin/stations`, `/admin/pickup-points`, `/admin/routes`, `/admin/layouts`, `/admin/buses`,
`/admin/news`, `/admin/promotions`, `/admin/faqs`, `/admin/policies`.
Trang khách: `/news` (có phân trang), `/news/:slug`, `/promotions`. Trang tĩnh (Tailwind): `/about`, `/guide`, `/faq`, `/contact`, `/policies/:slug`.

Ghi chú kỹ thuật: model có hàm `validate` trả về object lỗi, sai thì render lại form với status 422 và giữ giá trị đã nhập,
đúng thì lưu, gán flash rồi `redirect(303)` (mẫu PRG); xóa bản ghi đang được dùng sẽ bị lỗi khóa ngoại `23503` nên báo người dùng;
sơ đồ ghế = số tầng × số hàng × số cột, ghế mã A01... (tầng dưới), B01... (tầng trên).

Bổ sung: bảng `route_stops` (`db/migrations/006_tv2_route_stops.js`), trang `/admin/routes/:id/stops` thêm/xóa điểm dừng của tuyến
(điểm dừng khác bến đầu/cuối, không trùng, số phút phải nằm trong thời gian chạy của tuyến);
ô chọn điểm đi/đến chỉ liệt kê thành phố là đầu/cuối của tuyến đang chạy (bến dừng dọc đường không hiện).

## TV3 - Nguyễn Đức Thành Tài: Lịch chạy và tìm chuyến

| Phần | File |
|---|---|
| CSDL | `db/migrations/003_tv3_trips.js` (bảng `trips`) |
| Model | `models/trip.m.js` |
| Controller | `controllers/home.c.js`, `controllers/trip.c.js` |
| Router | `routers/home.r.js`, `routers/trip.r.js` |
| View | `views/home/index.hbs`, `views/trips/*`, `views/admin/trips.hbs`, `trip-form.hbs`, `schedule.hbs` |
| Giao diện khách | `views/layouts/main.hbs`, `views/partials/header.hbs`, `footer.hbs`, `search-form.hbs` |
| JavaScript | `public/js/search.js` (lọc, sắp xếp bằng AJAX) |

Đường dẫn: `/` (trang chủ), `/trips/search` (kết quả), `/api/trips` (API JSON), `/trips/:id` (chi tiết),
`/admin/trips` (danh sách, thêm, sửa), `/admin/trips/schedule` (lập lịch hàng loạt), `POST /admin/trips/:id/status` (đổi trạng thái).

Ghi chú kỹ thuật: vòng đời chuyến Lên lịch → Mở bán → Đã xuất bến → Hoàn thành, hoặc Hủy; hủy chuyến thì hủy luôn đặt chỗ trong cùng transaction;
một xe không chạy 2 chuyến chồng giờ (`busIsBusy`); `server.js` mỗi phút tự chuyển trạng thái chuyến đến giờ.

Bổ sung: ô chọn điểm đi/đến có gợi ý (`public/js/autocomplete.js`: bấm vào hiện đủ danh sách, gõ thì lọc, gõ không dấu vẫn ra); trang chi tiết chuyến hiện lộ trình điểm dừng;
chỉ mở bán chuyến khi đã có xe và tuyến có điểm dừng; sơ đồ ghế mở trong trang tìm chuyến tự cập nhật mỗi 5 giây.

## TV4 - Trần Quang Khải: Đặt vé và thanh toán

| Phần | File |
|---|---|
| CSDL | `db/migrations/004_tv4_booking.js` (bookings, tickets) |
| Dữ liệu mẫu | `db/seeds/001_data.js` |
| Model | `models/booking.m.js` |
| Controller | `controllers/booking.c.js` |
| Router | `routers/booking.r.js` |
| View | `views/booking/*`, `views/admin/bookings.hbs`, `views/partials/booking-steps.hbs`, `trip-summary.hbs`, `hold-timer.hbs` |
| JavaScript | `public/js/seat-draw.js` (vẽ sơ đồ ghế bằng icon chiếc ghế, tự chia lối đi), `public/js/seat-map.js` (trang chọn ghế, cập nhật mỗi 5 giây), `public/js/booking.js` (đếm ngược, kiểm tra mã khuyến mãi) |

Đường dẫn: `/trips/:id/seats` (chọn ghế), `/api/trips/:id/seats`, `/booking/:code/info`, `/api/promotions/check`,
`/booking/:code/payment` (thanh toán giả lập), `/booking/:code` (chi tiết, hủy), `/lookup` (tra cứu), `/admin/bookings` (có tìm kiếm, phân trang).

Ghi chú kỹ thuật: vòng đời đặt chỗ Chờ thanh toán → Đã thanh toán / Hết hạn / Đã hủy; giữ ghế dùng transaction của Knex; chống bán trùng ghế bằng UNIQUE index
`(trip_id, seat_code)` chỉ tính vé còn hiệu lực (lỗi `23505`); hết 10 phút thì `expireOld()` nhả ghế; hủy trước 24 giờ hoàn 90%.

Bổ sung: dữ liệu mẫu thêm 7 bến dọc đường và điểm dừng cho mọi tuyến (chiều về tự tính ngược số phút).

## TV5 - Cao Tài Lộc: Vé điện tử, vận hành, báo cáo, trợ lý ảo

| Phần | File |
|---|---|
| Model | `models/ticket.m.js` (tra vé, soát vé, thống kê) |
| Controller | `controllers/operation.c.js` |
| Router | `routers/operation.r.js` |
| Email | `utils/mailer.js` (nodemailer, Mailpit) |
| View | `views/operation/ticket.hbs`, `views/admin/dashboard.hbs`, `views/admin/checkin.hbs`, `views/partials/chatbot.hbs` |
| JavaScript | `public/js/checkin.js`, `public/js/chatbot.js` |
| Docker | `Dockerfile`, `docker-compose.yml`, `.dockerignore` |

Đường dẫn: `/booking/:code/ticket` (vé QR, in vé), `/admin` (tổng quan + biểu đồ Chart.js), `/admin/checkin` (soát vé),
`/api/checkin`, `/api/chatbot`.

Ghi chú kỹ thuật: mã QR tạo bằng thư viện `qrcode` (ảnh data URL); soát vé chỉ nhận vé còn hiệu lực, trong 12 giờ trước giờ chạy;
trợ lý ảo trả lời theo từ khóa bằng `if (text.includes(...))` (chính sách hủy vé, hành lý, giữ ghế, khuyến mãi), câu khác thì hướng dẫn gọi tổng đài hoặc Zalo;
biểu đồ doanh thu: controller cộng tiền theo từng ngày rồi truyền mảng cho Chart.js vẽ;
docker compose gồm 3 dịch vụ: app, db (PostgreSQL 16), mailpit.

Bổ sung: `/admin/passengers` (chọn ngày → các chuyến → danh sách hành khách, in được); tổng quan thêm biểu đồ số vé bán, tỉ lệ lấp đầy theo ngày và theo tuyến;
trợ lý ảo tìm chuyến ("Sài Gòn đi Đà Lạt ngày mai") và tra vé (gõ mã đặt chỗ + số điện thoại); kiểm thử tích hợp `tests/integration.test.js` chạy bằng `npm test`.
