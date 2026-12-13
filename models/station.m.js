// TV2 - Model bến xe và điểm đón/trả
import db from './db.js';

export default {
    all: async () => await db('stations').orderBy(['city', 'id']),
    one: async (id) => await db('stations').where({ id }).first(),
    add: async (station) => await db('stations').insert(station),
    update: async (id, station) => await db('stations').where({ id }).update(station),
    delete: async (id) => await db('stations').where({ id }).del(),

    // Các thành phố là điểm đầu/cuối của tuyến đang chạy (cho ô chọn điểm đi/đến).
    // Bến chỉ làm điểm dừng dọc đường (VD: Bảo Lộc) không hiện ở đây.
    cities: async () => {
        const rows = await db('routes as r')
            .join('stations as s', (j) => j.on('s.id', 'r.from_station_id').orOn('s.id', 'r.to_station_id'))
            .where('r.is_active', true).where('s.is_active', true)
            .distinct('s.city').orderBy('s.city');
        return rows.map((r) => r.city);
    },

    // Kiểm tra dữ liệu form, trả về object lỗi ({} là hợp lệ)
    validate: (data) => {
        const errors = {};
        if (!data.name) errors.name = 'Tên bến không được trống';
        if (!data.city) errors.city = 'Thành phố không được trống';
        return errors;
    },

    // ===== Điểm đón/trả =====
    allPoints: async () => await db('pickup_points as p')
        .join('stations as s', 's.id', 'p.station_id')
        .select('p.*', 's.name as station_name')
        .orderBy(['p.station_id', 'p.id']),
    pointsOfStation: async (stationId) => await db('pickup_points').where('station_id', stationId).orderBy('id'),
    onePoint: async (id) => await db('pickup_points').where({ id }).first(),
    addPoint: async (point) => await db('pickup_points').insert(point),
    updatePoint: async (id, point) => await db('pickup_points').where({ id }).update(point),
    deletePoint: async (id) => await db('pickup_points').where({ id }).del()
};
