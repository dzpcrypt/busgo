// TV1 - Model người dùng
import db from './db.js';
const TABLE_NAME = 'users';

// Kiểm tra mật khẩu: ít nhất 8 ký tự, có cả chữ và số. Trả về câu báo lỗi, hợp lệ thì trả về null
export const checkPassword = (password) => {
    if (!password || password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return 'Mật khẩu phải có cả chữ và số';
    return null;
};

export default {
    oneById: async (id) => await db(TABLE_NAME).where({ id }).first(),
    oneByEmail: async (email) => await db(TABLE_NAME).where({ email }).first(),
    oneByToken: async (column, token) => await db(TABLE_NAME).where(column, token).first(),
    add: async (user) => {
        const [row] = await db(TABLE_NAME).insert(user, ['id']);
        return row.id;
    },
    update: async (id, data) => await db(TABLE_NAME).where({ id }).update(data),
    // Danh sách người dùng cho trang quản trị: tìm theo tên/email, lọc theo vai trò, có phân trang
    search: async (q, role, page, pageSize) => {
        const query = db(TABLE_NAME);
        if (q) query.where((w) => w.whereILike('name', `%${q}%`).orWhereILike('email', `%${q}%`));
        if (role) query.where({ role });
        const totalRow = await query.clone().count('id as total').first();
        const users = await query.clone().select('*').orderBy('id').limit(pageSize).offset((page - 1) * pageSize);
        return { users, total: Number(totalRow.total) };
    }
};
