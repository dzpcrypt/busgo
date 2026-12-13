// TV1 - Hồ sơ, đổi mật khẩu, lịch sử đặt vé, quản lý người dùng (admin)
import bcrypt from 'bcryptjs';
import userM, { checkPassword } from '../models/user.m.js';
import bookingM from '../models/booking.m.js';
import { readPage, buildPager } from '../utils/pager.js';

export const getProfile = async (req, res) => {
    const profile = await userM.oneById(req.session.user.id);
    // Thống kê nhanh: số lần đặt vé đã thanh toán và tổng tiền đã chi
    const paid = (await bookingM.byUser(req.session.user.id)).filter((b) => b.status === 'paid');
    const stats = { count: paid.length, total: paid.reduce((sum, b) => sum + Number(b.amount), 0) };
    res.render('account/profile', { title: 'Hồ sơ của tôi', profile, stats });
};

export const postProfile = async (req, res) => {
    const name = (req.body.name || '').trim();
    const phone = (req.body.phone || '').trim();
    if (!name || !/^0\d{9}$/.test(phone)) {
        req.session.flash = { type: 'danger', message: 'Họ tên không được trống, số điện thoại gồm 10 số' };
        return res.redirect(303, '/account');
    }
    await userM.update(req.session.user.id, { name, phone });
    Object.assign(req.session.user, { name, phone });
    req.session.flash = { type: 'success', message: 'Đã lưu thông tin' };
    res.redirect(303, '/account');
};

export const postPassword = async (req, res) => {
    const { oldPassword, password, confirmPassword } = req.body;
    const user = await userM.oneById(req.session.user.id);
    let error = null;
    if (!(await bcrypt.compare(oldPassword || '', user.password))) error = 'Mật khẩu hiện tại không đúng';
    else if (checkPassword(password)) error = checkPassword(password);
    else if (password !== confirmPassword) error = 'Mật khẩu xác nhận không khớp';
    if (error) {
        req.session.flash = { type: 'danger', message: error };
    } else {
        await userM.update(user.id, { password: await bcrypt.hash(password, 10) });
        req.session.flash = { type: 'success', message: 'Đã đổi mật khẩu' };
    }
    res.redirect(303, '/account');
};

// Các tab lọc ở trang lịch sử đặt vé
const HISTORY_TABS = [
    { status: '', text: 'Tất cả' },
    { status: 'paid', text: 'Đã thanh toán' },
    { status: 'pending', text: 'Chờ thanh toán' },
    { status: 'cancelled', text: 'Đã hủy' }
];

export const getHistory = async (req, res) => {
    const status = req.query.status || '';
    let bookings = await bookingM.byUser(req.session.user.id);
    if (status) bookings = bookings.filter((b) => b.status === status);
    const tabs = HISTORY_TABS.map((t) => ({ ...t, active: t.status === status }));
    res.render('account/history', { title: 'Lịch sử đặt vé', bookings, tabs });
};

// ===== Quản lý người dùng (chỉ admin) =====
export const getUsers = async (req, res) => {
    const q = (req.query.q || '').trim();
    const role = ['customer', 'staff', 'admin'].includes(req.query.role) ? req.query.role : '';
    const page = readPage(req.query.page);
    const { users, total } = await userM.search(q, role, page, 15);
    const totalPages = Math.max(1, Math.ceil(total / 15));
    res.render('admin/users', {
        layout: 'admin', title: 'Người dùng', users, q, role, total,
        pager: buildPager({ page, totalPages, query: { q, role } })
    });
};

// Tạo tài khoản nhân viên
export const postUsers = async (req, res) => {
    const { name, email, phone, password, role } = req.body;
    if (!name || !email || !password || await userM.oneByEmail(email.toLowerCase())) {
        req.session.flash = { type: 'danger', message: 'Thiếu thông tin hoặc email đã tồn tại' };
    } else {
        await userM.add({
            name, email: email.toLowerCase(), phone, role: role === 'admin' ? 'admin' : 'staff',
            password: await bcrypt.hash(password, 10), is_verified: true
        });
        req.session.flash = { type: 'success', message: 'Đã tạo tài khoản ' + email };
    }
    res.redirect(303, '/admin/users');
};

export const postUserRole = async (req, res) => {
    const id = Number(req.params.id);
    if (id !== req.session.user.id && ['customer', 'staff', 'admin'].includes(req.body.role)) {
        await userM.update(id, { role: req.body.role });
    }
    res.redirect(303, '/admin/users');
};

export const postUserLock = async (req, res) => {
    const id = Number(req.params.id);
    const user = await userM.oneById(id);
    if (user && id !== req.session.user.id) {
        await userM.update(id, { is_locked: !user.is_locked });
    }
    res.redirect(303, '/admin/users');
};
