// TV5 - Vé điện tử QR, soát vé, trang tổng quan (thống kê), trợ lý ảo
import QRCode from 'qrcode';
import db from '../models/db.js';
import bookingM from '../models/booking.m.js';
import ticketM from '../models/ticket.m.js';
import promotionM from '../models/promotion.m.js';
import tripM from '../models/trip.m.js';
import stationM from '../models/station.m.js';
import { loadBooking } from './booking.c.js';
import { datetime, time, date, money, statusText } from '../utils/helpers.js';

// ===== Vé điện tử =====
export const getTicket = async (req, res) => {
    const booking = await loadBooking(req, res);
    if (!booking) return;
    if (booking.status !== 'paid') return res.redirect(`/booking/${booking.code}`);
    const tickets = await bookingM.tickets(booking.id);
    // Mỗi vé một mã QR: thư viện qrcode trả về ảnh dạng chuỗi data URL để gắn vào <img src="...">
    for (const t of tickets) {
        t.qr = await QRCode.toDataURL(t.code);
    }
    // Nhắc khách còn bao lâu nữa xe chạy (chỉ hiện khi chuyến chưa chạy)
    const minutesLeft = Math.floor((booking.depart_at - new Date()) / 60000);
    let countdown = null;
    if (minutesLeft > 0) {
        const daysLeft = Math.floor(minutesLeft / 1440);
        const hours = Math.floor((minutesLeft % 1440) / 60);
        countdown = daysLeft > 0 ? `${daysLeft} ngày ${hours} giờ` : `${hours} giờ ${minutesLeft % 60} phút`;
    }
    res.render('operation/ticket', { title: `Vé ${booking.code}`, booking, tickets, countdown });
};

// ===== Soát vé (nhân viên) =====
export const getCheckin = async (req, res) => {
    const checkedIn = await ticketM.checkedInToday();
    res.render('admin/checkin', { layout: 'admin', title: 'Soát vé', checkedIn });
};

// Kiểm tra vé có được lên xe không. Trả về lý do nếu không được, null nếu được.
const checkTicket = (ticket) => {
    if (!ticket) return 'Không tìm thấy vé';
    if (ticket.status === 'checked_in') return 'Vé đã được soát trước đó';
    if (ticket.status !== 'valid') return 'Vé không còn hiệu lực';
    if (ticket.trip_status === 'cancelled') return 'Chuyến đã bị hủy';
    const hoursLeft = (ticket.depart_at - new Date()) / (60 * 60 * 1000);
    if (hoursLeft > 12) return 'Chỉ soát vé trong vòng 12 giờ trước giờ khởi hành';
    return null;
};

// API: tra vé theo mã
export const apiFindTicket = async (req, res) => {
    const ticket = await ticketM.oneByCode(req.query.code || '');
    if (!ticket) return res.json({ ok: false, message: 'Không tìm thấy vé' });
    const reason = checkTicket(ticket);
    res.json({
        ok: true,
        canBoard: reason === null,
        message: reason || 'Vé hợp lệ, có thể lên xe',
        ticket: {
            code: ticket.code, seat: ticket.seat_code, passenger: ticket.passenger_name,
            booking: ticket.booking_code, phone: ticket.contact_phone, plate: ticket.plate,
            route: `${ticket.from_city} → ${ticket.to_city}`, depart: datetime(ticket.depart_at)
        }
    });
};

// API: xác nhận cho hành khách lên xe
export const apiCheckin = async (req, res) => {
    const ticket = await ticketM.oneByCode(req.body.code || '');
    const reason = checkTicket(ticket);
    if (reason) return res.json({ ok: false, message: reason });
    await ticketM.checkIn(ticket.id);
    res.json({ ok: true, message: `Đã soát vé ghế ${ticket.seat_code} - ${ticket.passenger_name}` });
};

// ===== Danh sách hành khách theo chuyến (nhân viên) =====
// Ngày "YYYY-MM-DD" theo giờ máy chủ
const today = () => new Date().toLocaleDateString('en-CA');

export const getPassengers = async (req, res) => {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(req.query.day || '') ? req.query.day : today();
    const trips = await ticketM.tripsOfDay(day);
    res.render('admin/passengers', { layout: 'admin', title: 'Hành khách theo chuyến', trips, day });
};

export const getPassengerList = async (req, res) => {
    const trip = await ticketM.oneTrip(Number(req.params.id) || 0);
    if (!trip) return res.status(404).render('errors/error', { title: 'Không tìm thấy chuyến', message: 'Chuyến xe không tồn tại.' });
    const passengers = await ticketM.passengersOfTrip(trip.id);
    res.render('admin/passenger-list', {
        layout: 'admin', title: `Hành khách: ${trip.from_city} → ${trip.to_city}`, trip, passengers,
        backDay: trip.depart_at.toLocaleDateString('en-CA')
    });
};

// ===== Trang tổng quan =====
// Nhãn ngày cho biểu đồ: "05/12"
const dayLabel = (d) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');

export const getDashboard = async (req, res) => {
    const summary = {
        revenue: await ticketM.revenue(),
        tickets: await ticketM.count(db('tickets').whereIn('status', ['valid', 'checked_in'])),
        openTrips: await ticketM.count(db('trips').where('status', 'open')),
        customers: await ticketM.count(db('users').where('role', 'customer'))
    };

    // Số ngày của biểu đồ: chỉ cho chọn 7, 14 hoặc 30 ngày (mặc định 14)
    const days = [7, 14, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 14;
    // Doanh thu N ngày gần nhất: tạo sẵn N ngày = 0đ rồi cộng tiền từng đặt chỗ vào đúng ngày
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));
    const byDay = [];
    for (let i = 0; i < days; i++) {
        const d = new Date(since);
        d.setDate(d.getDate() + i);
        byDay.push({ day: dayLabel(d), revenue: 0, tickets: 0, seats: 0, sold: 0 });
    }
    for (const b of await ticketM.paidSince(since)) {
        const item = byDay.find((x) => x.day === dayLabel(b.paid_at));
        if (item) {
            item.revenue += b.amount;
            item.tickets += b.tickets;
        }
    }

    // Tỉ lệ lấp đầy = vé đã bán / tổng số ghế của các chuyến đã chạy trong N ngày (tính đến hôm nay)
    const end = new Date(since);
    end.setDate(end.getDate() + days);
    const trips = await ticketM.tripsBetween(since, end);
    const routes = [];
    let allSeats = 0, allSold = 0;
    for (const t of trips) {
        allSeats += t.seats;
        allSold += t.sold;
        const item = byDay.find((x) => x.day === dayLabel(t.depart_at));
        if (item) {
            item.seats += t.seats;
            item.sold += t.sold;
        }
        let r = routes.find((x) => x.route_id === t.route_id);
        if (!r) {
            r = { route_id: t.route_id, name: `${t.from_city} → ${t.to_city}`, trips: 0, seats: 0, sold: 0 };
            routes.push(r);
        }
        r.trips++;
        r.seats += t.seats;
        r.sold += t.sold;
    }
    const percent = (sold, seats) => (seats > 0 ? Math.round((sold * 100) / seats) : 0);
    for (const d of byDay) d.occupancy = percent(d.sold, d.seats);
    for (const r of routes) r.occupancy = percent(r.sold, r.seats);
    routes.sort((a, b) => b.occupancy - a.occupancy);
    summary.occupancy = percent(allSold, allSeats);

    const byRoute = await ticketM.revenueByRoute();
    const dayOptions = [7, 14, 30].map((n) => ({ n, active: n === days }));
    res.render('admin/dashboard', {
        layout: 'admin', title: 'Tổng quan', summary, byDay, byRoute, routes, days, dayOptions
    });
};

// ===== Trợ lý ảo: trả lời theo từ khóa, không dùng AI =====

// Số tổng đài và Zalo hỗ trợ (đổi ở đây nếu cần)
const HOTLINE = '1800 1234';
const ZALO = '0909 123 456';
const CONTACT = `Vui lòng liên hệ tổng đài ${HOTLINE} hoặc Zalo ${ZALO} để được hỗ trợ nhanh nhất. Xin cảm ơn!`;

// Bỏ dấu tiếng Việt để so sánh: "Hủy vé" -> "huy ve"
const removeAccents = (s) => s.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

// Tìm chuyến khi khách gõ kiểu "Sài Gòn đi Đà Lạt ngày mai" hoặc "từ Hà Nội đến Huế"
const findTrips = async (text) => {
    const cities = await stationM.cities();
    // Ghép tên viết tắt hay gặp về đúng tên thành phố trong CSDL
    const HCM = 'TP. Hồ Chí Minh';
    const alias = { 'sai gon': HCM, 'tphcm': HCM, 'tp.hcm': HCM, 'hcm': HCM, 'ho chi minh': HCM };
    // Tìm vị trí mỗi thành phố trong câu, thành phố đứng trước là nơi đi
    const found = [];
    for (const c of cities) {
        const i = text.indexOf(removeAccents(c));
        if (i >= 0) found.push({ city: c, i });
    }
    for (const [key, c] of Object.entries(alias)) {
        const i = text.indexOf(key);
        if (i >= 0 && cities.includes(c) && !found.some((f) => f.city === c)) found.push({ city: c, i });
    }
    if (found.length < 2) return null;
    found.sort((a, b) => a.i - b.i);
    const from = found[0].city, to = found[1].city;

    const day = new Date();
    if (text.includes('ngay mai')) day.setDate(day.getDate() + 1);
    const trips = await tripM.search({ from, to, date: day.toLocaleDateString('en-CA') });
    if (trips.length === 0) {
        return `Không còn chuyến ${from} → ${to} ngày ${date(day)}. Bạn thử chọn ngày khác ở ô Tìm chuyến trên trang chủ.`;
    }
    const lines = trips.slice(0, 3).map((t) => `• ${time(t.depart_at)} - ${money(t.price)} - còn ${t.seats_left} chỗ`);
    return `Chuyến ${from} → ${to} ngày ${date(day)}:\n${lines.join('\n')}\nBạn tìm chuyến trên trang chủ để chọn ghế và đặt vé.`;
};

// Tra cứu vé khi khách gõ mã đặt chỗ + số điện thoại, VD: "DEMO26 0901234567"
const findBooking = async (message) => {
    const phone = message.match(/0\d{9}/);
    const code = message.toUpperCase().match(/\b[A-Z0-9]{6}\b/g);
    if (!phone || !code) return null;
    for (const c of code) {
        if (/^\d+$/.test(c)) continue;
        const b = await bookingM.lookup(c, phone[0]);
        if (b) {
            return `Đặt chỗ ${b.code}: ${b.from_city} → ${b.to_city}, khởi hành ${datetime(b.depart_at)}, ` +
                `trạng thái: ${statusText(b.status)}. Xem vé chi tiết ở mục "Tra cứu vé".`;
        }
    }
    return 'Không tìm thấy đặt chỗ với mã và số điện thoại này. Bạn kiểm tra lại giúp mình nhé.';
};

// Trả lời vài câu hỏi cơ bản theo từ khóa, còn lại hướng dẫn gọi tổng đài
const answer = async (message) => {
    const text = removeAccents(message);
    const booking = await findBooking(message);
    if (booking) return booking;
    const trips = await findTrips(text);
    if (trips) return trips;
    if (text.includes('khuyen mai') || text.includes('giam gia')) {
        const promos = await promotionM.current();
        return 'Mã khuyến mãi đang có:\n' + promos.map((p) => `• ${p.code}: ${p.title}`).join('\n');
    }
    if (text.includes('huy ve') || text.includes('hoan tien')) {
        return 'Hủy vé trước giờ khởi hành ít nhất 24 giờ được hoàn 90%. Nếu nhà xe hủy chuyến, bạn được hoàn 100%.';
    }
    if (text.includes('giu ghe')) return 'Ghế được giữ 10 phút để bạn thanh toán. Mỗi lần đặt tối đa 6 ghế.';
    if (text.includes('hanh ly')) return 'Mỗi khách được mang 20kg hành lý ký gửi và 7kg xách tay.';
    if (text.includes('tra cuu') || text.includes('xem ve')) {
        return 'Bạn gõ mã đặt chỗ và số điện thoại vào đây (VD: DEMO26 0901234567), hoặc vào mục "Tra cứu vé".';
    }
    if (text.includes('thanh toan') || text.includes('chuyen khoan')) {
        return 'BusGo nhận thanh toán bằng chuyển khoản qua mã QR ở bước Thanh toán. Thanh toán xong vé điện tử được gửi qua email.';
    }
    if (text.includes('gio chay') || text.includes('lich chay') || text.includes('may gio')) {
        return 'Bạn gõ nơi đi và nơi đến (VD: "TP.HCM đi Đà Lạt ngày mai"), mình sẽ báo giờ chạy và giá vé.';
    }
    if (text.includes('doi ve') || text.includes('doi chuyen')) {
        return 'Hiện BusGo chưa hỗ trợ đổi vé. Bạn có thể hủy vé (trước 24 giờ, hoàn 90%) rồi đặt chuyến mới.';
    }
    return CONTACT;
};

export const apiChatbot = async (req, res) => {
    const message = String(req.body.message || '').slice(0, 300);
    res.json({ reply: await answer(message) });
};
