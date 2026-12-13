// TV5 - Model vé điện tử, soát vé và thống kê
import db from './db.js';

// Chuyến + tuyến + xe, kèm tổng số ghế (theo sơ đồ ghế), số vé đã bán và số vé đã soát
const tripStats = () => db('trips as t')
    .join('routes as r', 'r.id', 't.route_id')
    .join('stations as a', 'a.id', 'r.from_station_id')
    .join('stations as b', 'b.id', 'r.to_station_id')
    .leftJoin('buses as bus', 'bus.id', 't.bus_id')
    .leftJoin('seat_layouts as l', 'l.id', 'bus.layout_id')
    .select('t.id', 't.depart_at', 't.status', 'r.id as route_id', 'a.city as from_city', 'b.city as to_city', 'bus.plate',
        db.raw('coalesce(l.front_seats + l.floors * (l.rows * l.cols + l.back_seats), 0)::int as seats'),
        db.raw(`(select count(*) from tickets k where k.trip_id = t.id and k.status in ('valid', 'checked_in'))::int as sold`),
        db.raw(`(select count(*) from tickets k where k.trip_id = t.id and k.status = 'checked_in')::int as checked`));

export default {
    // Thông tin một vé kèm chuyến (dùng khi soát vé)
    oneByCode: async (code) => await db('tickets as k')
        .join('bookings as bk', 'bk.id', 'k.booking_id')
        .join('trips as t', 't.id', 'k.trip_id')
        .join('routes as r', 'r.id', 't.route_id')
        .join('stations as a', 'a.id', 'r.from_station_id')
        .join('stations as b', 'b.id', 'r.to_station_id')
        .leftJoin('buses as bus', 'bus.id', 't.bus_id')
        .where('k.code', String(code).trim().toUpperCase())
        .select('k.*', 'bk.code as booking_code', 'bk.contact_phone', 't.depart_at', 't.status as trip_status',
            'bus.plate', 'a.city as from_city', 'b.city as to_city')
        .first(),

    // Các vé đã soát hôm nay (mới nhất lên đầu) để nhân viên xem lại
    checkedInToday: async () => {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        return await db('tickets as k')
            .join('trips as t', 't.id', 'k.trip_id')
            .join('routes as r', 'r.id', 't.route_id')
            .join('stations as a', 'a.id', 'r.from_station_id')
            .join('stations as b', 'b.id', 'r.to_station_id')
            .where('k.status', 'checked_in').where('k.checked_in_at', '>=', start)
            .select('k.code', 'k.seat_code', 'k.passenger_name', 'k.checked_in_at', 'a.city as from_city', 'b.city as to_city')
            .orderBy('k.checked_in_at', 'desc').limit(50);
    },

    checkIn: async (id) => await db('tickets').where({ id, status: 'valid' })
        .update({ status: 'checked_in', checked_in_at: new Date() }),

    // ===== Thống kê cho trang tổng quan =====
    // Đếm số dòng của một câu truy vấn
    count: async (query) => Number((await query.count('* as n').first()).n),

    revenue: async () => {
        const row = await db('bookings').where('status', 'paid').sum('amount as total').first();
        return Number(row.total || 0);
    },

    // Các đặt chỗ đã thanh toán từ ngày since (controller tự cộng theo ngày)
    // (kèm số vé của từng đặt chỗ để đếm số vé bán theo ngày)
    paidSince: async (since) => await db('bookings as bk').where('bk.status', 'paid')
        .where('bk.paid_at', '>=', since)
        .select('bk.paid_at', 'bk.amount',
            db.raw(`(select count(*) from tickets k where k.booking_id = bk.id and k.status in ('valid', 'checked_in'))::int as tickets`)),

    // Các chuyến (không tính chuyến hủy) khởi hành trong khoảng [from, to), kèm tổng số ghế và số vé đã bán
    // -> controller tính tỉ lệ lấp đầy theo ngày và theo tuyến
    tripsBetween: async (from, to) => await tripStats()
        .whereNot('t.status', 'cancelled')
        .where('t.depart_at', '>=', from).where('t.depart_at', '<', to),

    // ===== Danh sách hành khách cho nhân viên =====
    // Các chuyến chạy trong một ngày ("YYYY-MM-DD")
    tripsOfDay: async (date) => {
        const start = new Date(`${date}T00:00:00`);
        const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
        return await tripStats().whereNot('t.status', 'cancelled')
            .where('t.depart_at', '>=', start).where('t.depart_at', '<', end)
            .orderBy('t.depart_at');
    },
    oneTrip: async (tripId) => await tripStats().where('t.id', tripId).first(),

    // Hành khách của một chuyến: mỗi vé còn hiệu lực hoặc đã lên xe là một dòng
    passengersOfTrip: async (tripId) => await db('tickets as k')
        .join('bookings as bk', 'bk.id', 'k.booking_id')
        .leftJoin('pickup_points as pu', 'pu.id', 'bk.pickup_id')
        .where('k.trip_id', tripId).whereIn('k.status', ['valid', 'checked_in'])
        .select('k.code', 'k.seat_code', 'k.passenger_name', 'k.status', 'k.checked_in_at',
            'bk.code as booking_code', 'bk.contact_phone', 'pu.name as pickup_name')
        .orderBy('k.seat_code'),

    // Doanh thu theo tuyến
    revenueByRoute: async () => await db('bookings as bk')
        .join('trips as t', 't.id', 'bk.trip_id')
        .join('routes as r', 'r.id', 't.route_id')
        .join('stations as a', 'a.id', 'r.from_station_id')
        .join('stations as b', 'b.id', 'r.to_station_id')
        .where('bk.status', 'paid')
        .groupBy('r.id', 'a.city', 'b.city')
        .select('a.city as from_city', 'b.city as to_city')
        .count('bk.id as bookings').sum('bk.amount as revenue')
        .orderBy('revenue', 'desc').limit(10)
};
