// TV5 - Vé điện tử QR, soát vé, trang tổng quan (thống kê), trợ lý ảo
import QRCode from 'qrcode';
import db from '../models/db.js';
import bookingM from '../models/booking.m.js';
import ticketM from '../models/ticket.m.js';
import promotionM from '../models/promotion.m.js';
import { loadBooking } from './booking.c.js';
import { datetime } from '../utils/helpers.js';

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
        byDay.push({ day: dayLabel(d), revenue: 0 });
    }
    for (const b of await ticketM.paidSince(since)) {
        const item = byDay.find((x) => x.day === dayLabel(b.paid_at));
        if (item) item.revenue += b.amount;
    }

    const byRoute = await ticketM.revenueByRoute();
    const dayOptions = [7, 14, 30].map((n) => ({ n, active: n === days }));
    res.render('admin/dashboard', { layout: 'admin', title: 'Tổng quan', summary, byDay, byRoute, days, dayOptions });
};

// ===== Trợ lý ảo: trả lời theo từ khóa, không dùng AI =====

// Số tổng đài và Zalo hỗ trợ (đổi ở đây nếu cần)
const HOTLINE = '1800 1234';
const ZALO = '0909 123 456';
const CONTACT = `Vui lòng liên hệ tổng đài ${HOTLINE} hoặc Zalo ${ZALO} để được hỗ trợ nhanh nhất. Xin cảm ơn!`;

// Bỏ dấu tiếng Việt để so sánh: "Hủy vé" -> "huy ve"
const removeAccents = (s) => s.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

// Trả lời vài câu hỏi cơ bản theo từ khóa, còn lại hướng dẫn gọi tổng đài
const answer = async (message) => {
    const text = removeAccents(message);
    if (text.includes('khuyen mai') || text.includes('giam gia')) {
        const promos = await promotionM.current();
        return 'Mã khuyến mãi đang có:\n' + promos.map((p) => `• ${p.code}: ${p.title}`).join('\n');
    }
    if (text.includes('huy ve') || text.includes('hoan tien')) {
        return 'Hủy vé trước giờ khởi hành ít nhất 24 giờ được hoàn 90%. Nếu nhà xe hủy chuyến, bạn được hoàn 100%.';
    }
    if (text.includes('giu ghe')) return 'Ghế được giữ 10 phút để bạn thanh toán. Mỗi lần đặt tối đa 6 ghế.';
    if (text.includes('hanh ly')) return 'Mỗi khách được mang 20kg hành lý ký gửi và 7kg xách tay.';
    if (text.includes('tra cuu') || text.includes('xem ve')) return 'Vào mục "Tra cứu vé", nhập mã đặt chỗ và số điện thoại đã đặt.';
    if (text.includes('thanh toan') || text.includes('chuyen khoan')) {
        return 'BusGo nhận thanh toán bằng chuyển khoản qua mã QR ở bước Thanh toán. Thanh toán xong vé điện tử được gửi qua email.';
    }
    if (text.includes('gio chay') || text.includes('lich chay') || text.includes('may gio')) {
        return 'Bạn chọn nơi đi, nơi đến và ngày đi ở ô Tìm chuyến trên trang chủ để xem đầy đủ giờ chạy và số chỗ còn trống.';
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
