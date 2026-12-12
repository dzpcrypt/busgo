// TV2 - Model tuyến xe
import db from './db.js';

export default {
    // Kèm tên bến đi, bến đến
    all: async () => await db('routes as r')
        .join('stations as a', 'a.id', 'r.from_station_id')
        .join('stations as b', 'b.id', 'r.to_station_id')
        .select('r.*', 'a.name as from_name', 'a.city as from_city', 'b.name as to_name', 'b.city as to_city')
        .orderBy('r.id'),
    one: async (id) => await db('routes').where({ id }).first(),
    add: async (route) => await db('routes').insert(route),
    update: async (id, route) => await db('routes').where({ id }).update(route),
    delete: async (id) => await db('routes').where({ id }).del(),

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
