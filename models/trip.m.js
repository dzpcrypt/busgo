// TV3 - Model chuyến xe
import db from './db.js';

// Câu truy vấn chung: chuyến + tuyến + bến đi/đến + xe + sơ đồ ghế
const tripQuery = () => db('trips as t')
    .join('routes as r', 'r.id', 't.route_id')
    .join('stations as a', 'a.id', 'r.from_station_id')
    .join('stations as b', 'b.id', 'r.to_station_id')
    .leftJoin('buses as bus', 'bus.id', 't.bus_id')
    .leftJoin('seat_layouts as l', 'l.id', 'bus.layout_id')
    .select('t.*', 'r.distance_km', 'r.duration_min',
        'a.id as from_station_id', 'a.name as from_name', 'a.city as from_city',
        'b.id as to_station_id', 'b.name as to_name', 'b.city as to_city',
        'bus.plate', 'bus.amenities', 'l.seat_type', 'l.name as layout_name',
        'l.floors', 'l.rows', 'l.cols', 'l.front_seats', 'l.back_seats');

// Đếm số ghế đã bán hoặc đang giữ của từng chuyến, gắn vào thuộc tính seats_left
const addSeatsLeft = async (trips) => {
    if (trips.length === 0) return trips;
    const rows = await db('tickets').whereIn('trip_id', trips.map((t) => t.id))
        .whereIn('status', ['held', 'valid', 'checked_in'])
        .groupBy('trip_id').select('trip_id').count('id as booked');
    for (const t of trips) {
        const row = rows.find((r) => r.trip_id === t.id);
        t.total_seats = t.floors ? t.front_seats + t.floors * (t.rows * t.cols + t.back_seats) : 0;
        t.booked_seats = row ? Number(row.booked) : 0;
        t.seats_left = t.total_seats - t.booked_seats;
    }
    return trips;
};

// Khoảng thời gian của một ngày "YYYY-MM-DD": từ 0h hôm đó đến 0h hôm sau
const dayRange = (date) => {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return [start, end];
};

export default {
    // Tìm chuyến cho khách: chỉ lấy chuyến đang mở bán và chưa chạy
    search: async ({ from, to, date, seatType, sort }) => {
        const query = tripQuery().where('t.status', 'open').where('t.depart_at', '>', new Date());
        if (from) query.where('a.city', from);
        if (to) query.where('b.city', to);
        if (date) query.whereBetween('t.depart_at', dayRange(date));
        if (seatType) query.where('l.seat_type', seatType);
        if (sort === 'price_asc') query.orderBy('t.price', 'asc');
        else if (sort === 'price_desc') query.orderBy('t.price', 'desc');
        query.orderBy('t.depart_at');
        return addSeatsLeft(await query);
    },

    one: async (id) => {
        const trip = await tripQuery().where('t.id', id).first();
        if (trip) await addSeatsLeft([trip]);
        return trip;
    },

    // Danh sách cho trang quản trị
    adminList: async ({ date, status, routeId }) => {
        const query = tripQuery().orderBy('t.depart_at');
        if (date) query.whereBetween('t.depart_at', dayRange(date));
        if (status) query.where('t.status', status);
        if (routeId) query.where('t.route_id', routeId);
        return addSeatsLeft(await query.limit(200));
    },

    // Các chuyến khác cùng tuyến, cùng ngày, còn mở bán (gợi ý ở trang chi tiết chuyến)
    sameDay: async (trip) => {
        const date = trip.depart_at.toLocaleDateString('en-CA');
        const trips = await tripQuery().where('t.route_id', trip.route_id).whereNot('t.id', trip.id)
            .where('t.status', 'open').where('t.depart_at', '>', new Date())
            .whereBetween('t.depart_at', dayRange(date)).orderBy('t.depart_at');
        return addSeatsLeft(trips);
    },

    add: async (trip) => await db('trips').insert(trip),
    update: async (id, data) => await db('trips').where({ id }).update(data),

    // Xe đã có chuyến khác chạy chồng giờ chưa? (hai khoảng thời gian giao nhau)
    busIsBusy: async (busId, departAt, arriveAt, exceptTripId = 0) => {
        const trip = await db('trips').where('bus_id', busId).whereNot('id', exceptTripId)
            .whereNot('status', 'cancelled')
            .where('depart_at', '<', arriveAt).where('arrive_at', '>', departAt).first();
        return trip !== undefined;
    },

    // Tự động cập nhật trạng thái theo giờ (server.js gọi mỗi phút)
    autoUpdateStatus: async () => {
        const now = new Date();
        await db('trips').where('status', 'open').where('depart_at', '<=', now).update({ status: 'departed' });
        await db('trips').where('status', 'departed').where('arrive_at', '<=', now).update({ status: 'completed' });
        await db('trips').where('status', 'scheduled').where('depart_at', '<=', now).update({ status: 'cancelled' });
    },

    // Tuyến phổ biến cho trang chủ: 6 tuyến bán được nhiều vé nhất
    // (đếm vé đã thanh toán hoặc đã lên xe của mọi chuyến thuộc tuyến)
    homeRoutes: async () => await db('routes as r')
        .join('stations as a', 'a.id', 'r.from_station_id')
        .join('stations as b', 'b.id', 'r.to_station_id')
        .leftJoin('trips as t', 't.route_id', 'r.id')
        .leftJoin('tickets as tk', function () {
            this.on('tk.trip_id', 't.id').onIn('tk.status', ['valid', 'checked_in']);
        })
        .where('r.is_active', true)
        .groupBy('r.id', 'a.city', 'b.city')
        .select('r.*', 'a.city as from_city', 'b.city as to_city')
        .count('tk.id as sold')
        .orderBy('sold', 'desc').orderBy('r.id').limit(6)
};
