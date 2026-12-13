import db from './db.js';

export default {
    allLayouts: async () => await db('seat_layouts').orderBy('id'),
    oneLayout: async (id) => await db('seat_layouts').where({ id }).first(),
    addLayout: async (layout) => await db('seat_layouts').insert(layout),
    updateLayout: async (id, layout) => await db('seat_layouts').where({ id }).update(layout),
    deleteLayout: async (id) => await db('seat_layouts').where({ id }).del(),
    validateLayout: (data) => {
        const errors = {};
        if (!data.name) errors.name = 'Tên sơ đồ không được trống';
        if (data.floors !== 1 && data.floors !== 2) errors.floors = 'Số tầng là 1 hoặc 2';
        if (!(data.rows >= 1 && data.rows <= 15)) errors.rows = 'Số hàng từ 1 đến 15';
        if (!(data.cols >= 1 && data.cols <= 5)) errors.cols = 'Số cột từ 1 đến 5';
        if (!(data.front_seats >= 0 && data.front_seats <= 2)) errors.front_seats = 'Ghế cạnh tài xế từ 0 đến 2';
        if (!(data.back_seats >= 0 && data.back_seats <= 6)) errors.back_seats = 'Hàng cuối từ 0 đến 6 chỗ';
        return errors;
    },

    seatCount: (layout) => (layout.front_seats || 0) + layout.floors * (layout.rows * layout.cols + (layout.back_seats || 0)),

    seatsOf: (layout) => {
        const seats = [];
        for (let floor = 1; floor <= layout.floors; floor++) {
            const letter = floor === 1 ? 'A' : 'B';
            let number = 1;
            for (let col = 1; floor === 1 && col <= (layout.front_seats || 0); col++) {
                seats.push({ code: letter + String(number).padStart(2, '0'), floor, row: 0, col, front: true, back: false });
                number++;
            }
            for (let row = 1; row <= layout.rows; row++) {
                for (let col = 1; col <= layout.cols; col++) {
                    seats.push({ code: letter + String(number).padStart(2, '0'), floor, row, col, front: false, back: false });
                    number++;
                }
            }
            for (let col = 1; col <= (layout.back_seats || 0); col++) {
                seats.push({ code: letter + String(number).padStart(2, '0'), floor, row: layout.rows + 1, col, front: false, back: true });
                number++;
            }
        }
        return seats;
    },

    all: async () => await db('buses as b')
        .join('seat_layouts as l', 'l.id', 'b.layout_id')
        .select('b.*', 'l.name as layout_name', 'l.floors', 'l.rows', 'l.cols', 'l.front_seats', 'l.back_seats')
        .orderBy('b.id'),
    one: async (id) => await db('buses').where({ id }).first(),
    layoutOfBus: async (busId) => await db('seat_layouts as l')
        .join('buses as b', 'b.layout_id', 'l.id')
        .where('b.id', busId).select('l.*').first(),
    add: async (bus) => await db('buses').insert(bus),
    update: async (id, bus) => await db('buses').where({ id }).update(bus),
    delete: async (id) => await db('buses').where({ id }).del(),
    validate: (data) => {
        const errors = {};
        if (!data.plate) errors.plate = 'Biển số không được trống';
        if (!data.layout_id) errors.layout_id = 'Chọn sơ đồ ghế';
        return errors;
    }
};
