// TV3 - Tìm chuyến, chi tiết chuyến, quản lý chuyến và lập lịch
import tripM from '../models/trip.m.js';
import stationM from '../models/station.m.js';
import routeM from '../models/route.m.js';
import busM from '../models/bus.m.js';
import bookingM, { MAX_SEATS } from '../models/booking.m.js';
import db from '../models/db.js';

// Ngày dạng "YYYY-MM-DD"
const toYmd = (d) => d.toLocaleDateString('en-CA');
const addDays = (ymd, n) => {
    const d = new Date(`${ymd}T12:00:00`);
    d.setDate(d.getDate() + n);
    return toYmd(d);
};

// ===== Phía khách hàng =====

// Trang kết quả: chỉ vẽ khung trang, danh sách chuyến do public/js/search.js tải bằng fetch
export const getSearch = async (req, res) => {
    const from = req.query.from || '';
    const to = req.query.to || '';
    const today = toYmd(new Date());
    const date = req.query.date && req.query.date >= today ? req.query.date : today;
    // 7 nút chọn nhanh ngày
    const days = [];
    for (let i = 0; i < 7; i++) {
        const value = addDays(date, i - 3);
        const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(value + 'T00:00:00').getDay()];
        if (value >= today) days.push({ value, dow, label: value.slice(8, 10) + '/' + value.slice(5, 7), active: value === date });
    }
    const cities = await stationM.cities();
    // Không đặt tên biến là date vì trùng helper date
    res.render('trips/search', { title: 'Tìm chuyến', cities, from, to, date, searchDate: date, days, maxSeats: MAX_SEATS });
};

// API trả về JSON danh sách chuyến
export const apiSearch = async (req, res) => {
    let trips = await tripM.search({
        from: req.query.from, to: req.query.to, date: req.query.date,
        seatType: req.query.seatType, sort: req.query.sort
    });
    // Lọc theo buổi: sáng 0-12h, chiều 12-18h, tối 18-24h
    if (req.query.timeSlot === 'morning') trips = trips.filter((t) => t.depart_at.getHours() < 12);
    if (req.query.timeSlot === 'afternoon') trips = trips.filter((t) => t.depart_at.getHours() >= 12 && t.depart_at.getHours() < 18);
    if (req.query.timeSlot === 'evening') trips = trips.filter((t) => t.depart_at.getHours() >= 18);
    res.json(trips);
};

export const getTripDetail = async (req, res, next) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    if (!trip) return next();
    const pickups = await stationM.pointsOfStation(trip.from_station_id);
    const dropoffs = await stationM.pointsOfStation(trip.to_station_id);
    const canBook = trip.status === 'open' && trip.depart_at > new Date() && trip.seats_left > 0;
    const otherTrips = await tripM.sameDay(trip);
    // Lộ trình: giờ dự kiến tới từng điểm dừng = giờ xuất bến + số phút của điểm dừng
    const stops = (await routeM.stops(trip.route_id)).map((s) => ({
        ...s, arrive_at: new Date(trip.depart_at.getTime() + s.minutes_from_start * 60000)
    }));
    // Phần trăm ghế đã đặt (vẽ thanh tiến độ), còn từ 5 chỗ trở xuống thì báo "Sắp hết chỗ"
    trip.percent = trip.total_seats ? Math.round(trip.booked_seats * 100 / trip.total_seats) : 0;
    trip.almostFull = trip.seats_left > 0 && trip.seats_left <= 5;
    res.render('trips/detail', { title: `${trip.from_city} → ${trip.to_city}`, trip, pickups, dropoffs, canBook, otherTrips, stops });
};

// ===== Phía quản trị =====

export const getAdminTrips = async (req, res) => {
    const filters = {
        date: req.query.date ?? toYmd(new Date()),
        status: req.query.status || '',
        routeId: Number(req.query.routeId) || ''
    };
    const trips = await tripM.adminList(filters);
    const routes = await routeM.all();
    // Tổng kết các chuyến đang hiển thị: số chuyến, số ghế đã đặt, doanh thu dự kiến (ghế đã đặt x giá vé)
    const summary = { count: trips.length, booked: 0, seats: 0, revenue: 0 };
    for (const t of trips) {
        summary.booked += t.booked_seats;
        summary.seats += t.total_seats;
        if (t.status !== 'cancelled') summary.revenue += t.booked_seats * t.price;
    }
    res.render('admin/trips', { layout: 'admin', title: 'Chuyến xe', trips, routes, filters, summary });
};

const renderTripForm = async (res, title, values, error) => {
    const routes = await routeM.all();
    const buses = await busM.all();
    res.status(error ? 422 : 200).render('admin/trip-form', { layout: 'admin', title, values, routes, buses, error });
};

export const getNewTrip = async (req, res) => {
    await renderTripForm(res, 'Thêm chuyến', {});
};

export const getEditTrip = async (req, res, next) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    if (!trip) return next();
    // Giá trị cho ô <input type="datetime-local">: "2026-12-20T07:00"
    trip.depart_input = toYmd(trip.depart_at) + 'T' + trip.depart_at.toTimeString().slice(0, 5);
    await renderTripForm(res, `Sửa chuyến #${trip.id}`, trip);
};

// Thêm (id = 0) hoặc sửa một chuyến
export const postSaveTrip = async (req, res) => {
    const id = Number(req.params.id) || 0;
    const title = id ? `Sửa chuyến #${id}` : 'Thêm chuyến';
    const values = {
        id, route_id: Number(req.body.route_id), bus_id: Number(req.body.bus_id) || null,
        depart_input: req.body.depart_at, price: req.body.price
    };
    const route = await routeM.one(values.route_id || 0);
    const departAt = new Date(req.body.depart_at);
    if (!route || Number.isNaN(departAt.getTime())) {
        return renderTripForm(res, title, values, 'Vui lòng chọn tuyến và giờ khởi hành');
    }
    if (id) {
        const old = await tripM.one(id);
        if (old.status !== 'scheduled' && old.status !== 'open') {
            return renderTripForm(res, title, values, 'Chỉ sửa được chuyến chưa chạy');
        }
        if (old.booked_seats > 0 && old.bus_id !== values.bus_id) {
            return renderTripForm(res, title, values, 'Chuyến đã có người đặt, không đổi xe được');
        }
    }
    // Giờ đến = giờ đi + thời gian chạy của tuyến
    const arriveAt = new Date(departAt.getTime() + route.duration_min * 60 * 1000);
    if (values.bus_id && await tripM.busIsBusy(values.bus_id, departAt, arriveAt, id)) {
        return renderTripForm(res, title, values, 'Xe này đã có chuyến khác trong khoảng thời gian đó');
    }
    const data = {
        route_id: route.id, bus_id: values.bus_id, depart_at: departAt, arrive_at: arriveAt,
        price: Number(req.body.price) || route.base_price
    };
    if (id) await tripM.update(id, data);
    else await tripM.add(data);
    req.session.flash = { type: 'success', message: 'Đã lưu chuyến' };
    res.redirect(303, '/admin/trips?date=' + toYmd(departAt));
};

// Đổi trạng thái chuyến theo vòng đời: Lên lịch -> Mở bán -> Đã xuất bến -> Hoàn thành (hoặc Hủy)
export const postTripStatus = async (req, res) => {
    const trip = await tripM.one(Number(req.params.id) || 0);
    const next = req.body.status;
    // Trạng thái hiện tại -> các trạng thái được phép chuyển sang
    const allowed = {
        scheduled: ['open', 'cancelled'],
        open: ['departed', 'cancelled'],
        departed: ['completed']
    };
    let error = null;
    if (!trip || !allowed[trip.status] || !allowed[trip.status].includes(next)) {
        error = 'Không thể chuyển sang trạng thái này';
    } else if (next === 'open' && (!trip.bus_id || trip.depart_at <= new Date())) {
        error = 'Chỉ mở bán chuyến đã có xe và chưa tới giờ chạy';
    } else if (next === 'open' && (await routeM.stops(trip.route_id)).length === 0) {
        // Theo vòng đời chuyến: phải có xe và điểm dừng thì mới mở bán
        error = 'Tuyến chưa có điểm dừng, hãy thêm điểm dừng cho tuyến trước khi mở bán';
    }
    if (error) {
        req.session.flash = { type: 'danger', message: error };
    } else {
        // Hủy chuyến thì hủy luôn các đặt chỗ (hoàn 100%), làm chung một transaction
        await db.transaction(async (trx) => {
            await trx('trips').where('id', trip.id).update({ status: next });
            if (next === 'cancelled') await bookingM.cancelByTrip(trx, trip.id);
        });
        req.session.flash = { type: 'success', message: `Đã cập nhật trạng thái chuyến #${trip.id}` };
    }
    res.redirect(303, '/admin/trips?date=' + (trip ? toYmd(trip.depart_at) : ''));
};

// Lập lịch hàng loạt: một tuyến, một xe, nhiều ngày, nhiều giờ chạy
export const getSchedule = async (req, res) => {
    const routes = await routeM.all();
    const buses = await busM.all();
    res.render('admin/schedule', { layout: 'admin', title: 'Lập lịch chạy', routes, buses, today: toYmd(new Date()) });
};

export const postSchedule = async (req, res) => {
    const { from_date, to_date } = req.body;
    const route = await routeM.one(Number(req.body.route_id) || 0);
    const busId = Number(req.body.bus_id) || null;
    // "07:00, 13:30" -> ['07:00', '13:30']
    const times = (req.body.times || '').split(',').map((t) => t.trim()).filter((t) => t.length === 5);
    if (!route || !from_date || !to_date || from_date > to_date || times.length === 0) {
        req.session.flash = { type: 'danger', message: 'Thông tin chưa đúng (giờ chạy viết dạng 07:00, 13:30)' };
        return res.redirect(303, '/admin/trips/schedule');
    }
    // Chỉ mở bán ngay khi đã chọn xe và tuyến đã có điểm dừng
    const canOpen = req.body.open && busId && (await routeM.stops(route.id)).length > 0;
    let created = 0;
    let skipped = 0;
    for (let day = from_date; day <= to_date; day = addDays(day, 1)) {
        for (const time of times) {
            const departAt = new Date(`${day}T${time}:00`);
            const arriveAt = new Date(departAt.getTime() + route.duration_min * 60 * 1000);
            if (departAt <= new Date() || (busId && await tripM.busIsBusy(busId, departAt, arriveAt))) {
                skipped++;
                continue;
            }
            await tripM.add({
                route_id: route.id, bus_id: busId, depart_at: departAt, arrive_at: arriveAt,
                price: route.base_price, status: canOpen ? 'open' : 'scheduled'
            });
            created++;
        }
    }
    req.session.flash = { type: 'success', message: `Đã tạo ${created} chuyến, bỏ qua ${skipped} chuyến (đã qua giờ hoặc xe bận)` };
    res.redirect(303, `/admin/trips?date=${from_date}&routeId=${route.id}`);
};
