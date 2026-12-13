import db from './db.js';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

export default {
    all: async () => await db('promotions').orderBy('id'),
    one: async (id) => await db('promotions').where({ id }).first(),
    current: async () => await db('promotions').where('is_active', true)
        .where('start_date', '<=', today()).where('end_date', '>=', today()).orderBy('end_date'),
    findValidCode: async (code) => await db('promotions')
        .where('code', String(code).trim().toUpperCase()).where('is_active', true)
        .where('start_date', '<=', today()).where('end_date', '>=', today()).first(),
    discountFor: (promo, total) => Math.min(Math.round(total * promo.discount_percent / 100), promo.max_discount),
    add: async (promo) => await db('promotions').insert(promo),
    update: async (id, promo) => await db('promotions').where({ id }).update(promo),
    delete: async (id) => await db('promotions').where({ id }).del(),
    validate: (data) => {
        const errors = {};
        if (!data.code) errors.code = 'Mã không được trống';
        if (!data.title) errors.title = 'Tên chương trình không được trống';
        if (!(data.discount_percent >= 1 && data.discount_percent <= 100)) errors.discount_percent = 'Giảm từ 1 đến 100%';
        if (!(data.max_discount > 0)) errors.max_discount = 'Giảm tối đa phải > 0';
        if (!data.start_date || !data.end_date || data.start_date > data.end_date) errors.end_date = 'Ngày kết thúc phải sau ngày bắt đầu';
        return errors;
    }
};
