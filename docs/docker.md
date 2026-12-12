# Chạy BusGo bằng Docker (TV5)

## Các lệnh hay dùng

| Việc | Lệnh |
|---|---|
| Chạy lần đầu hoặc sau khi sửa code | `docker compose up --build` |
| Chạy nền (không chiếm cửa sổ) | `docker compose up -d` |
| Xem log của web | `docker compose logs -f app` |
| Tắt | `docker compose down` |
| Tắt và xóa sạch dữ liệu (nạp lại dữ liệu mẫu) | `docker compose down -v` |

Sau khi chạy: web http://localhost:3000, hộp thư giả (Mailpit) http://localhost:8025.

## 3 dịch vụ trong docker-compose.yml

- `db`: PostgreSQL 16, dữ liệu lưu trong volume `pgdata` (tắt máy không mất). Máy thật kết nối qua cổng 5433.
- `mailpit`: nhận mọi email web gửi đi (xác thực tài khoản, vé điện tử) để xem thử.
- `app`: web Node.js. Chờ `db` sẵn sàng (healthcheck) rồi mới chạy migration, seed và `node server.js`.

## Lỗi thường gặp

| Lỗi | Cách sửa |
|---|---|
| `port is already allocated` cổng 3000 | Đang chạy `npm start` ở cửa sổ khác: bấm Ctrl+C ở đó, hoặc `taskkill /F /IM node.exe` |
| `port is already allocated` cổng 5433 | Có project Docker cũ đang chạy: `docker ps` xem tên rồi `docker compose -p <tên> down` |
| `Cannot connect to the Docker daemon` | Chưa mở Docker Desktop, mở lên chờ biểu tượng cá voi đứng yên rồi chạy lại |
| Sửa code mà web không đổi | Phải chạy lại với `--build` |
| Muốn dữ liệu mẫu mới | `docker compose down -v` rồi `docker compose up --build` |
