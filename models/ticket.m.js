// TV5 - Model vé điện tử, soát vé và thống kê
import db from './db.js';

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
    paidSince: async (since) => await db('bookings').where('status', 'paid')
        .where('paid_at', '>=', since).select('paid_at', 'amount'),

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
