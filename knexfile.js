// Cấu hình knex: chạy migration (tạo bảng) và seed (dữ liệu mẫu)
import 'dotenv/config';

// Dùng giờ Việt Nam khi chạy migrate/seed
process.env.TZ = 'Asia/Ho_Chi_Minh';

const common = {
    client: 'postgresql',
    pool: { min: 0, max: 10 },
    migrations: { directory: './db/migrations', tableName: 'knex_migrations' },
    seeds: { directory: './db/seeds' }
};

export default {
    // Chạy trên máy (PostgreSQL cài trực tiếp) hoặc trong Docker
    development: {
        ...common,
        connection: {
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'busgo'
        }
    }
};
