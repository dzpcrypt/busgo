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

process.env.TZ = 'Asia/Ho_Chi_Minh';

const app = express();
const port = process.env.PORT || 3000;
app.disable('x-powered-by');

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

app.use(express.static('public'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(securityHeaders);
app.use(checkSameOrigin);

app.use(session({
    secret: process.env.SESSION_SECRET || 'busgo-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax' }
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.flash = req.session.flash;
    delete req.session.flash;
    next();
});

import authRouter from './routers/auth.r.js';
import accountRouter from './routers/account.r.js';
import userRouter from './routers/user.r.js';
import contentRouter from './routers/content.r.js';
import catalogRouter from './routers/catalog.r.js';
import homeRouter from './routers/home.r.js';
import tripRouter from './routers/trip.r.js';
import bookingRouter from './routers/booking.r.js';
import operationRouter from './routers/operation.r.js';

app.use('/auth', authRouter);
app.use('/account', accountRouter);
app.use('/admin/users', userRouter);
app.use('/', homeRouter);
app.use('/', contentRouter);
app.use('/', tripRouter);
app.use('/', bookingRouter);
app.use('/', operationRouter);
app.use('/admin', requireRole('admin'), catalogRouter);

app.use(notFound);
app.use(errorHandler);

setInterval(async () => {
    try {
        await bookingM.expireOld();
        await tripM.autoUpdateStatus();
    } catch (err) {
        console.error('Lỗi cập nhật tự động:', err.message);
    }
}, 60 * 1000);

app.listen(port, () => console.log(`BusGo đang chạy tại http://localhost:${port}`));
