// TV1 - Đăng ký, xác thực email, đăng nhập, đăng xuất, quên mật khẩu
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import userM, { checkPassword } from '../models/user.m.js';
import { sendMail, BASE_URL, MAIL_ENABLED } from '../utils/mailer.js';

const SALT_ROUNDS = 10;
const newToken = () => crypto.randomBytes(24).toString('hex');

// Lưu user vào session (đổi session id để chống tấn công session fixation)
const startSession = (req, user) => new Promise((resolve, reject) => {
    // Giữ lại danh sách đặt chỗ đã làm khi chưa đăng nhập
    const myBookings = req.session.myBookings;
    req.session.regenerate((err) => {
        if (err) return reject(err);
        req.session.user = { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
        req.session.myBookings = myBookings;
        req.session.save((err) => (err ? reject(err) : resolve()));
    });
});

// Chống dò mật khẩu: sai 5 lần liên tiếp thì khóa đăng nhập email đó 5 phút
// (lưu trong bộ nhớ: key = email, value = { count, lockUntil })
const MAX_FAILS = 5;
const LOCK_MINUTES = 5;
const failedLogins = new Map();

const isLocked = (email) => {
    const item = failedLogins.get(email);
    return item && item.lockUntil > Date.now();
};
const addFail = (email) => {
    const item = failedLogins.get(email) || { count: 0, lockUntil: 0 };
    item.count++;
    if (item.count >= MAX_FAILS) {
        item.count = 0;
        item.lockUntil = Date.now() + LOCK_MINUTES * 60 * 1000;
    }
    failedLogins.set(email, item);
};

// Chỉ cho chuyển hướng tới đường dẫn trong web (tránh chuyển ra web lạ)
const safeNext = (next) => (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : null);

export const getLogin = (req, res) => {
    res.render('auth/login', { title: 'Đăng nhập', next: req.query.next });
};

export const postLogin = async (req, res) => {
    const { email, password, next } = req.body;
    const showError = (error) => res.status(422).render('auth/login', { title: 'Đăng nhập', email, next, error });
    const cleanEmail = (email || '').trim().toLowerCase();
    if (isLocked(cleanEmail)) {
        return showError(`Bạn đã nhập sai quá ${MAX_FAILS} lần. Vui lòng thử lại sau ${LOCK_MINUTES} phút.`);
    }
    const user = await userM.oneByEmail(cleanEmail);
    if (!user || !(await bcrypt.compare(password || '', user.password))) {
        addFail(cleanEmail);
        return showError('Email hoặc mật khẩu không đúng');
    }
    failedLogins.delete(cleanEmail);
    if (user.is_locked) return showError('Tài khoản đã bị khóa, vui lòng liên hệ nhà xe');
    if (!user.is_verified) return showError('Bạn chưa xác thực email. Hãy mở email BusGo đã gửi để kích hoạt tài khoản');
    await startSession(req, user);
    // Nhân viên, quản trị vào thẳng trang quản trị
    const home = user.role === 'customer' ? '/' : '/admin';
    res.redirect(safeNext(next) || home);
};

export const getLogout = (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
};

export const getRegister = (req, res) => {
    res.render('auth/register', { title: 'Đăng ký', form: {} });
};

export const postRegister = async (req, res) => {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const phone = (req.body.phone || '').trim();
    const { password, confirmPassword } = req.body;
    const showError = (error) => res.status(422).render('auth/register', { title: 'Đăng ký', error, form: { name, email, phone } });

    if (!name || !email || !password) return showError('Vui lòng nhập đầy đủ thông tin');
    if (!/^0\d{9}$/.test(phone)) return showError('Số điện thoại phải gồm 10 số, bắt đầu bằng 0');
    if (checkPassword(password)) return showError(checkPassword(password));
    if (password !== confirmPassword) return showError('Mật khẩu xác nhận không khớp');
    if (await userM.oneByEmail(email)) return showError('Email đã được sử dụng');

    // Chưa cấu hình gửi email (SMTP_HOST trống) thì kích hoạt tài khoản luôn, không cần xác thực
    if (!MAIL_ENABLED) {
        await userM.add({ name, email, phone, password: await bcrypt.hash(password, SALT_ROUNDS), is_verified: true });
        req.session.flash = { type: 'success', message: 'Đăng ký thành công, bạn có thể đăng nhập.' };
        return res.redirect('/auth/login');
    }

    const token = newToken();
    await userM.add({ name, email, phone, password: await bcrypt.hash(password, SALT_ROUNDS), verify_token: token });
    const link = `${BASE_URL}/auth/verify?token=${token}`;
    await sendMail(email, 'Xác thực tài khoản BusGo',
        `<p>Chào ${name},</p><p>Bấm vào link sau để kích hoạt tài khoản: <a href="${link}">${link}</a></p>`);
    res.render('auth/message', {
        title: 'Kiểm tra email',
        message: `BusGo đã gửi email xác thực tới ${email}. Hãy mở email (xem cả thư mục Spam) và bấm vào link để kích hoạt tài khoản.`
    });
};

export const getVerify = async (req, res) => {
    const user = req.query.token && await userM.oneByToken('verify_token', req.query.token);
    if (!user) {
        return res.render('auth/message', { title: 'Link không hợp lệ', message: 'Link xác thực không đúng hoặc đã được dùng.' });
    }
    await userM.update(user.id, { is_verified: true, verify_token: null });
    req.session.flash = { type: 'success', message: 'Xác thực thành công, bạn có thể đăng nhập.' };
    res.redirect('/auth/login');
};

export const getForgot = (req, res) => {
    res.render('auth/forgot', { title: 'Quên mật khẩu', noMail: !MAIL_ENABLED });
};

// Chưa cấu hình gửi email: đổi mật khẩu ngay bằng email + mật khẩu cũ (không gửi link)
const forgotNoMail = async (req, res) => {
    const { oldPassword, password, confirmPassword } = req.body;
    const email = (req.body.email || '').trim().toLowerCase();
    const showError = (error) => res.status(422).render('auth/forgot', { title: 'Quên mật khẩu', noMail: true, email, error });
    if (isLocked(email)) {
        return showError(`Bạn đã nhập sai quá ${MAX_FAILS} lần. Vui lòng thử lại sau ${LOCK_MINUTES} phút.`);
    }
    const user = await userM.oneByEmail(email);
    if (!user || !(await bcrypt.compare(oldPassword || '', user.password))) {
        addFail(email);
        return showError('Email hoặc mật khẩu cũ không đúng');
    }
    const error = checkPassword(password) || (password !== confirmPassword ? 'Mật khẩu xác nhận không khớp' : null);
    if (error) return showError(error);
    failedLogins.delete(email);
    await userM.update(user.id, { password: await bcrypt.hash(password, SALT_ROUNDS) });
    req.session.flash = { type: 'success', message: 'Đã đổi mật khẩu, mời bạn đăng nhập.' };
    res.redirect('/auth/login');
};

export const postForgot = async (req, res) => {
    if (!MAIL_ENABLED) return forgotNoMail(req, res);
    const email = (req.body.email || '').trim().toLowerCase();
    const user = await userM.oneByEmail(email);
    if (user) {
        const token = newToken();
        // Link đặt lại mật khẩu có hiệu lực 1 giờ
        await userM.update(user.id, { reset_token: token, reset_expires: new Date(Date.now() + 3600000) });
        const link = `${BASE_URL}/auth/reset?token=${token}`;
        await sendMail(email, 'Đặt lại mật khẩu BusGo',
            `<p>Bấm vào link sau để đặt mật khẩu mới (hiệu lực 1 giờ): <a href="${link}">${link}</a></p>`);
    }
    // Luôn báo cùng một câu để người khác không dò được email nào đã đăng ký
    res.render('auth/message', {
        title: 'Kiểm tra email',
        message: 'Nếu email có trong hệ thống, BusGo đã gửi link đặt lại mật khẩu cho bạn.'
    });
};

// Tìm user theo token đặt lại mật khẩu còn hạn
const findResetUser = async (token) => {
    const user = token && await userM.oneByToken('reset_token', token);
    return user && new Date(user.reset_expires) > new Date() ? user : null;
};

export const getReset = async (req, res) => {
    if (!(await findResetUser(req.query.token))) {
        return res.render('auth/message', { title: 'Link hết hạn', message: 'Link đặt lại mật khẩu không đúng hoặc đã hết hạn.' });
    }
    res.render('auth/reset', { title: 'Đặt lại mật khẩu', token: req.query.token });
};

export const postReset = async (req, res) => {
    const { token, password, confirmPassword } = req.body;
    const user = await findResetUser(token);
    if (!user) {
        return res.render('auth/message', { title: 'Link hết hạn', message: 'Link đặt lại mật khẩu không đúng hoặc đã hết hạn.' });
    }
    const error = checkPassword(password) || (password !== confirmPassword ? 'Mật khẩu xác nhận không khớp' : null);
    if (error) {
        return res.status(422).render('auth/reset', { title: 'Đặt lại mật khẩu', token, error });
    }
    await userM.update(user.id, { password: await bcrypt.hash(password, SALT_ROUNDS), reset_token: null, reset_expires: null, is_verified: true });
    req.session.flash = { type: 'success', message: 'Đã đổi mật khẩu, mời bạn đăng nhập.' };
    res.redirect('/auth/login');
};
