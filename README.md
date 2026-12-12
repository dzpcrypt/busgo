# BusGo - Hệ thống đặt vé xe khách

Đồ án môn Lập trình Web, UMT Fall 2026, nhóm TH1.1.

Code viết theo đúng cấu trúc bài thực hành tuần 09:
**Express 5 + Handlebars (express-handlebars) + knex + PostgreSQL**, chia thư mục
`controllers / models / routers / middlewares / views`, Bootstrap 5 (CDN) cho trang chính,
Tailwind CSS (CDN) cho trang tĩnh, AJAX bằng `fetch`.

## Cách 1: chạy bằng Docker (đúng yêu cầu đề)

Cần cài Docker Desktop. Trong thư mục dự án chạy:

```bash
docker compose up --build
```

- Web: http://localhost:3000
- Xem email (xác thực tài khoản, vé điện tử): http://localhost:8025
- Lần đầu chạy sẽ tự tạo bảng và dữ liệu mẫu. Muốn xóa sạch làm lại: `docker compose down -v`

## Cách 2: chạy trực tiếp (giống các bài tuần)

Cần Node.js 22 và PostgreSQL.

```bash
npm install
copy .env.example .env      # Windows (macOS/Linux: cp .env.example .env)
# sửa DB_PASSWORD trong .env cho đúng mật khẩu PostgreSQL của máy
# tạo database tên busgo (bằng pgAdmin hoặc: createdb -U postgres busgo)
npm run setup               # tạo bảng (migrate) + dữ liệu mẫu (seed)
npm run dev                 # chạy bằng nodemon
```

Không cấu hình email (`SMTP_HOST` trống) thì email được in ra cửa sổ terminal và tài khoản đăng ký xong dùng được ngay, không cần xác thực.

Muốn gửi email thật bằng Gmail:
1. Bật Xác minh 2 bước cho tài khoản Google.
2. Vào https://myaccount.google.com/apppasswords, tạo một Mật khẩu ứng dụng (16 ký tự).
3. Sửa file `.env`: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=gmail của bạn`, `SMTP_PASS=mật khẩu ứng dụng` (viết liền, bỏ dấu cách), rồi chạy lại `npm start`.

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị | admin@busgo.vn | Admin@123 |
| Nhân viên | staff@busgo.vn | Staff@123 |
| Khách hàng | khach@busgo.vn | Khach@123 |

- Tra cứu vé không cần đăng nhập: mã **DEMO26**, số điện thoại **0901234567**
- Mã khuyến mãi: **CHAOBAN**, **SINHVIEN**, **TET2027**

## Quy định nghiệp vụ nhóm tự chọn

- Giữ ghế 10 phút, mỗi lần đặt tối đa 6 ghế.
- Hủy trước giờ khởi hành ít nhất 24 giờ được hoàn 90%. Nhà xe hủy chuyến thì hoàn 100%.
- Nhân viên chỉ soát vé trong vòng 12 giờ trước giờ khởi hành.

## Cấu trúc thư mục

```
server.js            cấu hình Express, Handlebars, session, gắn các router, middleware lỗi
knexfile.js          cấu hình kết nối PostgreSQL cho knex
db/migrations/       tạo bảng (mỗi thành viên 1 file)
db/seeds/            dữ liệu mẫu
models/              truy vấn CSDL bằng knex (*.m.js)
controllers/         xử lý yêu cầu (*.c.js)
routers/             khai báo đường dẫn (*.r.js)
middlewares/         kiểm tra đăng nhập, phân quyền (auth.mw.js), trang 404 và lỗi (error.mw.js)
utils/               helper cho view, đọc form, phân trang, gửi email, sinh mã
views/               giao diện Handlebars (layouts, partials, các trang)
public/              css, js chạy trên trình duyệt (AJAX), ảnh
```

## Đối chiếu với bài học trên lớp

| Kiến thức | Học ở | Dùng trong BusGo |
|---|---|---|
| HTML, CSS, Bootstrap, responsive | Tuần 02, 03 | Mọi trang (lưới `row`/`col`, `navbar`, `card`), Tailwind cho trang tĩnh |
| JavaScript, DOM, `fetch` | Tuần 04 | `public/js/*`: lọc chuyến, sơ đồ ghế, mã khuyến mãi, soát vé, chatbot |
| Node.js, npm, ES module | Tuần 05 | `package.json`, `import/export` |
| Express, middleware, MVC, Handlebars, helper, partial, layout | Tuần 06 | `controllers / models / routers / views`, `middlewares/*.mw.js`, `utils/helpers.js` |
| Form: validate → 422, PRG → 303 | Tuần 06 | Toàn bộ form quản trị, đặt vé |
| PostgreSQL, knex, migration, seed, transaction | Tuần 07 | `db/migrations`, `db/seeds`, giữ ghế / thanh toán / hủy chuyến dùng `db.transaction` |
| Session, bcrypt, regenerate, flash, phân quyền | Tuần 08 | `controllers/auth.c.js`, `middlewares/auth.mw.js`, `req.session.flash` |
| Phân trang LIMIT/OFFSET, `buildPager` | Tuần 08 | `utils/pager.js`, tin tức, quản lý đặt chỗ, người dùng |
| Git, Docker, docker compose | Tuần 09 | `Dockerfile`, `docker-compose.yml`, `.gitignore` |

Phần đề bài yêu cầu nhưng lớp chưa dạy, nhóm dùng thư viện cho đơn giản: gửi email (`nodemailer`), tạo mã QR (`qrcode`), biểu đồ (`Chart.js` qua CDN).

Phân công chi tiết: xem [PHAN_CONG.md](PHAN_CONG.md).

## Làm việc nhóm với Git

Repo: https://github.com/dzpcrypt/busgo (mỗi thành viên được mời làm collaborator).

```bash
# lần đầu
git clone https://github.com/dzpcrypt/busgo.git

# tạo nhánh riêng (1 lần): tv1-auth, tv2-catalog, tv3-trips, tv4-booking, tv5-operations
git checkout main
git pull
git checkout -b tvX-ten-phan

# mỗi việc nhỏ
git add .
git commit -m "TVx: mô tả ngắn"
git push -u origin tvX-ten-phan   # lần sau chỉ cần git push
```

Xong phần mình thì mở Pull Request vào `main` trên GitHub, chủ repo duyệt rồi Merge. Mỗi người chỉ sửa file của phần mình (xem `PHAN_CONG.md`); sửa file dùng chung thì báo nhóm trước.

Việc của từng thành viên và kịch bản demo 10 bước: xem `docs/viec-nhom-va-kich-ban-demo.md`.
