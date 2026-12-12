FROM node:22-alpine
# Đặt múi giờ Việt Nam
RUN apk add --no-cache tzdata
ENV TZ=Asia/Ho_Chi_Minh
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
# Tạo bảng, thêm dữ liệu mẫu (nếu chưa có) rồi chạy web
CMD ["sh", "-c", "npx knex migrate:latest && npx knex seed:run && node server.js"]
