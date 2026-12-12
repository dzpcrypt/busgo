// TV4 - Chọn ghế, giữ ghế, nhập thông tin, thanh toán giả lập, xem/hủy/tra cứu đặt chỗ
import tripM from '../models/trip.m.js';
import bookingM, { MAX_SEATS, REFUND_PERCENT } from '../models/booking.m.js';
import busM from '../models/bus.m.js';
import stationM from '../models/station.m.js';
import promotionM from '../models/promotion.m.js';
import { sendMail, BASE_URL } from '../utils/mailer.js';
import { money, datetime, statusText } from '../utils/helpers.js';
import { readPage, buildPager } from '../utils/pager.js';
import QRCode from 'qrcode';

// Tài khoản nhận tiền giả lập (không có thật), chỉ để hiện mã QR chuyển khoản
const BANK = { name: 'Ngân hàng BusGo Demo', account: '0123456789', owner: 'CONG TY BUSGO' };

// Ghi nhớ trong session các đặt chỗ người này được xem (dùng cho khách chưa đăng nhập)
const rememberBooking = (req, code) => {
    if (!req.session.myBookings) req.session.myBookings = [];
    if (!req.session.myBookings.includes(code)) req.session.myBookings.push(code);
};

// Được xem khi: đặt chỗ nằm trong session, hoặc là chủ đặt chỗ, hoặc là nhân viên/quản trị
const canView = (req, booking) => {
    const user = req.session.user;
    if (req.session.myBookings && req.session.myBookings.includes(booking.code)) return true;
    if (user && user.id === booking.user_id) return true;
    if (user && user.role !== 'customer') return true;
    return false;
};

// Lấy đặt chỗ theo mã trên URL; không có hoặc không được xem thì trả trang 404
export const loadBooking = async (req, res) => {
    const booking = await bookingM.one(req.params.code);
    if (!booking || !canView(req, booking)) {
        res.status(404).render('errors/error', {
            title: 'Không tìm thấy đặt chỗ',
            message: 'Mã đặt chỗ không đúng hoặc bạn không có quyền xem. Hãy dùng chức năng Tra cứu vé.'
        });
        return null;
    }
    return booking;
};

// Đặt chỗ còn đang chờ thanh toán (chưa hết 10 phút)?
const isPending = (booking) => booking.status === 'pending' && booking.expires_at > new Date();

// Chuyến có đặt được không: đang mở bán và chưa chạy
const isBookable = (trip) => trip && trip.status === 'open' && trip.depart_at > new Date();

// ===== Bước 1: chọn ghế =====
export const getSeats = async (req, res, next) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    if (!trip) return next();
    if (!isBookable(trip)) {
        req.session.flash = { type: 'warning', message: 'Chuyến này hiện không mở bán.' };
        return res.redirect(`/trips/${trip.id}`);
    }
    const seatLayout = await busM.layoutOfBus(trip.bus_id);
    res.render('booking/seats', {
        title: 'Chọn ghế', trip, seatLayout, seats: busM.seatsOf(seatLayout), maxSeats: MAX_SEATS, step1: true
    });
};

// API: sơ đồ ghế, điểm đón/trả của chuyến (trang tìm chuyến gọi khi bấm "Chọn chỗ")
export const apiLayout = async (req, res) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    if (!trip || !isBookable(trip)) return res.status(404).json({ error: 'Chuyến không mở bán' });
    const seatLayout = await busM.layoutOfBus(trip.bus_id);
    res.json({
        seatType: seatLayout.seat_type,
        cols: seatLayout.cols,
        seats: busM.seatsOf(seatLayout),
        pickups: await stationM.pointsOfStation(trip.from_station_id),
        dropoffs: await stationM.pointsOfStation(trip.to_station_id)
    });
};

// API: trạng thái ghế của chuyến (public/js/seat-map.js gọi mỗi 5 giây)
export const apiSeats = async (req, res) => {
    res.json(await bookingM.seatStatus(Number(req.params.id) || 0));
};

export const postSeats = async (req, res, next) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    if (!trip) return next();
    // Ô ẩn seats gửi lên dạng "A01,A02"
    const seats = String(req.body.seats || '').split(',').filter((s) => s !== '');
    const seatLayout = await busM.layoutOfBus(trip.bus_id);
    const validCodes = busM.seatsOf(seatLayout).map((s) => s.code);

    let error = null;
    if (!isBookable(trip)) error = 'Chuyến này hiện không mở bán.';
    else if (seats.length === 0 || seats.length > MAX_SEATS) error = `Hãy chọn từ 1 đến ${MAX_SEATS} ghế.`;
    else if (seats.some((s) => !validCodes.includes(s))) error = 'Ghế không hợp lệ.';
    if (!error) {
        const result = await bookingM.hold(trip, seats, req.session.user?.id);
        if (result.code) {
            rememberBooking(req, result.code);
            return res.redirect(303, `/booking/${result.code}/info`);
        }
        error = result.error;
    }
    req.session.flash = { type: 'danger', message: error };
    res.redirect(303, `/trips/${trip.id}/seats`);
};

// ===== Bước 2: thông tin hành khách =====
const renderInfo = async (req, res, booking, values, error) => {
    const tickets = await bookingM.tickets(booking.id);
    const pickups = await stationM.pointsOfStation(booking.from_station_id);
    const dropoffs = await stationM.pointsOfStation(booking.to_station_id);
    res.status(error ? 422 : 200).render('booking/info', {
        title: 'Thông tin hành khách', booking, tickets, pickups, dropoffs, values, error, step2: true
    });
};

export const getInfo = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    if (!isPending(booking)) return res.redirect(`/booking/${booking.code}`);
    // Điền sẵn thông tin đã lưu, hoặc thông tin của người đang đăng nhập
    const user = req.session.user || {};
    const values = {
        contact_name: booking.contact_name || user.name,
        contact_phone: booking.contact_phone || user.phone,
        contact_email: booking.contact_email || user.email,
        pickup_id: booking.pickup_id, dropoff_id: booking.dropoff_id, promo_code: booking.promo_code
    };
    await renderInfo(req, res, booking, values, null);
};

export const postInfo = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    if (!isPending(booking)) return res.redirect(303, `/booking/${booking.code}`);
    const b = req.body;
    const values = {
        contact_name: (b.contact_name || '').trim(),
        contact_phone: (b.contact_phone || '').trim(),
        contact_email: (b.contact_email || '').trim().toLowerCase(),
        pickup_id: Number(b.pickup_id) || null,
        dropoff_id: Number(b.dropoff_id) || null,
        promo_code: (b.promo_code || '').trim()
    };
    let error = null;
    if (!values.contact_name || !/^0\d{9}$/.test(values.contact_phone) || !values.contact_email.includes('@')) {
        error = 'Vui lòng nhập họ tên, số điện thoại 10 số và email hợp lệ';
    } else if (!values.pickup_id || !values.dropoff_id) {
        error = 'Vui lòng chọn điểm đón và điểm trả';
    }
    let promo = null;
    if (!error && values.promo_code) {
        promo = await promotionM.findValidCode(values.promo_code);
        if (!promo) error = 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn';
    }
    if (error) return renderInfo(req, res, booking, values, error);

    // Tên từng hành khách: các ô name="passenger_<id vé>", bỏ trống thì lấy tên người liên hệ
    const names = {};
    for (const t of await bookingM.tickets(booking.id)) {
        names[t.id] = (b['passenger_' + t.id] || '').trim() || values.contact_name;
    }
    const discount = promo ? promotionM.discountFor(promo, booking.total) : 0;
    const { promo_code, ...info } = values;
    await bookingM.saveInfo(booking, info, names, promo, discount);
    res.redirect(303, `/booking/${booking.code}/payment`);
};

// API: kiểm tra mã khuyến mãi (gọi bằng fetch ở trang thông tin)
export const apiCheckPromo = async (req, res) => {
    const promo = await promotionM.findValidCode(req.body.code || '');
    if (!promo) return res.json({ ok: false, message: 'Mã không hợp lệ hoặc đã hết hạn' });
    const discount = promotionM.discountFor(promo, Number(req.body.total) || 0);
    res.json({ ok: true, discount, message: `${promo.title}: giảm ${money(discount)}` });
};

// ===== Bước 3: thanh toán giả lập =====
export const getPayment = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    if (!isPending(booking)) return res.redirect(`/booking/${booking.code}`);
    if (!booking.contact_phone) return res.redirect(`/booking/${booking.code}/info`);
    const tickets = await bookingM.tickets(booking.id);
    // Nội dung mã QR: ngân hàng, số tài khoản, số tiền, nội dung chuyển khoản = mã đặt chỗ
    const qrText = `${BANK.name}|${BANK.account}|${booking.amount}|BUSGO ${booking.code}`;
    const qr = await QRCode.toDataURL(qrText, { width: 240, margin: 1 });
    res.render('booking/payment', { title: 'Thanh toán', booking, tickets, step3: true, qr, bank: BANK });
};

export const postPayment = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    if (!isPending(booking)) return res.redirect(303, `/booking/${booking.code}`);
    if (req.body.result !== 'success') {
        req.session.flash = { type: 'danger', message: 'Thanh toán thất bại. Ghế vẫn được giữ, bạn có thể thử lại.' };
        return res.redirect(303, `/booking/${booking.code}/payment`);
    }
    await bookingM.markPaid(booking);

    // Gửi email xác nhận kèm link vé điện tử
    const tickets = await bookingM.tickets(booking.id);
    const seatList = tickets.map((t) => `${t.seat_code} (mã vé ${t.code})`).join(', ');
    const link = `${BASE_URL}/booking/${booking.code}/ticket`;
    await sendMail(booking.contact_email, `Vé BusGo ${booking.code}`, `
        <h2>Đặt vé thành công!</h2>
        <p>Mã đặt chỗ: <b>${booking.code}</b></p>
        <p>Chuyến: ${booking.from_name} → ${booking.to_name}, khởi hành ${datetime(booking.depart_at)}</p>
        <p>Ghế: ${seatList}</p>
        <p>Số tiền: ${money(booking.amount)}</p>
        <p>Xem vé điện tử có mã QR: <a href="${link}">${link}</a></p>`);
    req.session.flash = { type: 'success', message: 'Thanh toán thành công! Vé điện tử đã được gửi qua email.' };
    res.redirect(303, `/booking/${booking.code}/ticket`);
};

// ===== Xem, hủy, tra cứu =====
export const getBooking = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    const tickets = await bookingM.tickets(booking.id);
    const hoursLeft = (booking.depart_at - new Date()) / (60 * 60 * 1000);
    const canCancel = booking.status === 'pending' || (booking.status === 'paid' && hoursLeft >= 24);
    // Số tiền sẽ được hoàn nếu hủy bây giờ: đã thanh toán thì hoàn 90%, chưa thanh toán thì không có tiền hoàn
    const refundPreview = booking.status === 'paid' ? Math.round(booking.amount * REFUND_PERCENT / 100) : 0;
    res.render('booking/detail', { title: `Đặt chỗ ${booking.code}`, booking, tickets, canCancel, refundPreview });
};

export const postCancel = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    const result = await bookingM.cancel(booking);
    if (result.error) {
        req.session.flash = { type: 'danger', message: result.error };
    } else if (result.refund > 0) {
        req.session.flash = { type: 'success', message: `Đã hủy đặt chỗ, số tiền hoàn lại: ${money(result.refund)}` };
    } else {
        req.session.flash = { type: 'success', message: 'Đã hủy đặt chỗ' };
    }
    res.redirect(303, `/booking/${booking.code}`);
};

export const getLookup = (req, res) => {
    // Các mã đặt chỗ đã xem trong phiên này, hiện ra để bấm xem lại nhanh
    res.render('booking/lookup', { title: 'Tra cứu vé', recent: req.session.myBookings || [] });
};

export const postLookup = async (req, res) => {
    const code = (req.body.code || '').trim();
    const contact = (req.body.contact || '').trim();
    const booking = code && contact ? await bookingM.lookup(code, contact) : null;
    if (!booking) {
        return res.status(422).render('booking/lookup', {
            title: 'Tra cứu vé', code, contact, recent: req.session.myBookings || [],
            error: 'Không tìm thấy đặt chỗ. Kiểm tra lại mã và số điện thoại/email.'
        });
    }
    rememberBooking(req, booking.code);
    res.redirect(303, `/booking/${booking.code}`);
};

// ===== Quản trị: danh sách đặt chỗ (có phân trang) =====
const PAGE_SIZE = 20;

export const getAdminBookings = async (req, res) => {
    const q = (req.query.q || '').trim();
    const status = req.query.status || '';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : '';
    const page = readPage(req.query.page);
    const { bookings, total } = await bookingM.adminList({ q, status, date, page, pageSize: PAGE_SIZE });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    res.render('admin/bookings', {
        layout: 'admin', title: 'Đặt chỗ', bookings, total, filters: { q, status, date },
        pager: buildPager({ page, totalPages, query: { q, status, date } })
    });
};

// Xuất danh sách đặt chỗ (theo bộ lọc đang chọn) ra file CSV, mở được bằng Excel
export const getExportBookings = async (req, res) => {
    const q = (req.query.q || '').trim();
    const status = req.query.status || '';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : '';
    const { bookings } = await bookingM.adminList({ q, status, date, page: 1, pageSize: 5000 });
    // Bọc mỗi ô trong dấu ", dấu " bên trong thì nhân đôi (quy tắc của CSV)
    const cell = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
    const lines = [['Mã', 'Ngày đặt', 'Khách', 'Số điện thoại', 'Chuyến', 'Khởi hành', 'Số tiền', 'Trạng thái'].map(cell).join(',')];
    for (const b of bookings) {
        lines.push([b.code, datetime(b.created_at), b.contact_name, b.contact_phone,
            `${b.from_city} - ${b.to_city}`, datetime(b.depart_at), b.amount, statusText(b.status)].map(cell).join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dat-cho.csv"');
    // \uFEFF (BOM) giúp Excel đọc đúng tiếng Việt
    res.send('\uFEFF' + lines.join('\r\n'));
};
