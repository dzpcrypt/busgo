// TV2 - Model tuyến xe
import db from './db.js';

export default {
    // Kèm tên bến đi, bến đến
    all: async () => await db('routes as r')
        .join('stations as a', 'a.id', 'r.from_station_id')
        .join('stations as b', 'b.id', 'r.to_station_id')
        .select('r.*', 'a.name as from_name', 'a.city as from_city', 'b.name as to_name', 'b.city as to_city')
        // Đếm số điểm dừng của tuyến
        .select(db.raw('(select count(*) from route_stops s where s.route_id = r.id)::int as stop_count'))
        .orderBy('r.id'),
    one: async (id) => await db('routes').where({ id }).first(),
    add: async (route) => await db('routes').insert(route),
    update: async (id, route) => await db('routes').where({ id }).update(route),
    delete: async (id) => await db('routes').where({ id }).del(),

    // ===== Điểm dừng của tuyến =====
    // Danh sách điểm dừng theo thứ tự thời gian
    stops: async (routeId) => await db('route_stops as s')
        .join('stations as st', 'st.id', 's.station_id')
        .where('s.route_id', routeId)
        .select('s.*', 'st.name as station_name', 'st.city', 'st.address')
        .orderBy('s.minutes_from_start'),
    addStop: async (stop) => await db('route_stops').insert(stop),
    deleteStop: async (routeId, stopId) => await db('route_stops').where({ id: stopId, route_id: routeId }).del(),

    validateStop: (data, route, stops) => {
        const errors = {};
        if (!data.station_id) errors.station_id = 'Chọn bến dừng';
        else if (data.station_id === route.from_station_id || data.station_id === route.to_station_id) {
            errors.station_id = 'Điểm dừng phải khác bến đi và bến đến';
        } else if (stops.some((s) => s.station_id === data.station_id)) {
            errors.station_id = 'Bến này đã có trong tuyến';
        }
        if (!(data.minutes_from_start > 0 && data.minutes_from_start < route.duration_min)) {
            errors.minutes_from_start = `Số phút phải lớn hơn 0 và nhỏ hơn thời gian chạy (${route.duration_min} phút)`;
        }
        return errors;
    },

    validate: (data) => {
        const errors = {};
        if (!data.from_station_id) errors.from_station_id = 'Chọn bến đi';
        if (!data.to_station_id) errors.to_station_id = 'Chọn bến đến';
        if (data.from_station_id && data.from_station_id === data.to_station_id) {
            errors.to_station_id = 'Bến đến phải khác bến đi';
        }
        if (!(data.distance_km > 0)) errors.distance_km = 'Quãng đường phải > 0';
        if (!(data.duration_min > 0)) errors.duration_min = 'Thời gian chạy phải > 0';
        if (!(data.base_price > 0)) errors.base_price = 'Giá vé phải > 0';
        return errors;
    }
};
