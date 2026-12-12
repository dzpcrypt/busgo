// TV2 - Khuyến mãi: trang công khai và trang quản trị
import promotionM from '../models/promotion.m.js';
import { hasErrors, text, int, deleteAndRedirect } from '../utils/form.js';

export const index = async (req, res) => {
    const promotions = await promotionM.current();
    res.render('content/promotions', { title: 'Khuyến mãi', promotions });
};

const readPromotion = (body) => ({
    code: text(body.code)?.toUpperCase() ?? null,
    title: text(body.title),
    discount_percent: int(body.discount_percent),
    max_discount: int(body.max_discount),
    start_date: text(body.start_date),
    end_date: text(body.end_date),
    is_active: Boolean(body.is_active)
});

export const adminList = async (req, res) => {
    const promotions = await promotionM.all();
    res.render('admin/promotions', { layout: 'admin', title: 'Khuyến mãi', promotions });
};

export const newForm = (req, res) => {
    res.render('admin/promotion-form', { layout: 'admin', title: 'Thêm khuyến mãi', values: { is_active: true }, errors: {} });
};

// Lưu khuyến mãi (thêm khi id = null, sửa khi có id)
const save = async (req, res, id) => {
    const title = id ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi';
    const values = readPromotion(req.body);
    const errors = promotionM.validate(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/promotion-form', { layout: 'admin', title, values: { ...values, id }, errors });
    }
    try {
        if (id) await promotionM.update(id, values);
        else await promotionM.add(values);
    } catch (err) {
        // 23505: mã khuyến mãi bị trùng (cột code là UNIQUE)
        if (err.code !== '23505') throw err;
        return res.status(422).render('admin/promotion-form', {
            layout: 'admin', title, values: { ...values, id }, errors: { code: 'Mã này đã tồn tại' }
        });
    }
    req.session.flash = { type: 'success', message: 'Đã lưu khuyến mãi' };
    res.redirect(303, '/admin/promotions');
};

export const create = (req, res) => save(req, res, null);

export const edit = async (req, res, next) => {
    const promo = await promotionM.one(int(req.params.id));
    if (!promo) return next();
    // Đổi ngày sang dạng YYYY-MM-DD cho ô <input type="date">
    promo.start_date = promo.start_date.toLocaleDateString('en-CA');
    promo.end_date = promo.end_date.toLocaleDateString('en-CA');
    res.render('admin/promotion-form', { layout: 'admin', title: 'Sửa khuyến mãi', values: promo, errors: {} });
};

export const update = (req, res) => save(req, res, int(req.params.id));

export const destroy = async (req, res) => {
    await deleteAndRedirect(req, res, () => promotionM.delete(int(req.params.id)), '/admin/promotions');
};
