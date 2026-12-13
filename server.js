import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import { create } from 'express-handlebars';
import helpers from './utils/helpers.js';
import { requireRole } from './middlewares/auth.mw.js';
import { notFound, errorHandler } from './middlewares/error.mw.js';
import { securityHeaders, checkSameOrigin } from './middlewares/security.mw.js';
import tripM from './models/trip.m.js';
import bookingM from './models/booking.m.js';

// Dùng giờ Việt Nam cho mọi ngày giờ trong chương trình
process.env.TZ = 'Asia/Ho_Chi_Minh';

const app = express();
const port = process.env.PORT || 3000;
app.disable('x-powered-by');   // không lộ ra server dùng Express

// Cấu hình Handlebars
const hbs = create({
    extname: '.hbs',
    layoutsDir: 'views/layouts/',
    partialsDir: 'views/partials/',
    defaultLayout: 'main',
    helpers
});
app.engine('hbs', hbs.engine);
app.set('view engine', 'hbs');
app.set('views', './views');

// File tĩnh: /css/style.css -> public/css/style.css
app.use(express.static('public'));

// Đọc dữ liệu form và JSON (do fetch gửi lên)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Bảo mật: header bảo mật cho mọi trang, chặn form giả gửi từ web khác (CSRF)
app.use(securityHeaders);
app.use(checkSameOrigin);

// Session: lưu người đang đăng nhập và các đặt chỗ của khách chưa đăng nhập
app.use(session({
    secret: process.env.SESSION_SECRET || 'busgo-secret',
    resave: false,
    saveUninitialized: false,
    // httpOnly: JavaScript không đọc được cookie; sameSite lax: không gửi cookie khi web khác submit form sang
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax' }   // 7 ngày
}));

// Đưa user đang đăng nhập và thông báo flash vào mọi view
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.flash = req.session.flash;
    delete req.session.flash;   // flash chỉ hiện một lần
    next();
});

// Các router (mỗi thành viên một nhóm)
import authRouter from './routers/auth.r.js';           // TV1
import accountRouter from './routers/account.r.js';     // TV1
import userRouter from './routers/user.r.js';           // TV1
import contentRouter from './routers/content.r.js';     // TV2
import catalogRouter from './routers/catalog.r.js';     // TV2
import homeRouter from './routers/home.r.js';           // TV3
import tripRouter from './routers/trip.r.js';           // TV3
import bookingRouter from './routers/booking.r.js';     // TV4
import operationRouter from './routers/operation.r.js'; // TV5

app.use('/auth', authRouter);
app.use('/account', accountRouter);
app.use('/admin/users', userRouter);
app.use('/', homeRouter);
app.use('/', contentRouter);
app.use('/', tripRouter);
app.use('/', bookingRouter);
app.use('/', operationRouter);
// Danh mục chỉ admin được vào; đặt sau cùng để không chặn /admin/trips, /admin/checkin của nhân viên
app.use('/admin', requireRole('admin'), catalogRouter);

// Trang 404 và xử lý lỗi: luôn đặt cuối cùng
app.use(notFound);
app.use(errorHandler);

// Mỗi phút: hủy đặt chỗ quá 10 phút chưa thanh toán (TV4)
// và tự chuyển trạng thái các chuyến đã tới giờ chạy, giờ đến (TV3)
setInterval(async () => {
    try {
        await bookingM.expireOld();
        await tripM.autoUpdateStatus();
    } catch (err) {
        console.error('Lỗi cập nhật tự động:', err.message);
    }
}, 60 * 1000);

app.listen(port, () => console.log(`BusGo đang chạy tại http://localhost:${port}`));
