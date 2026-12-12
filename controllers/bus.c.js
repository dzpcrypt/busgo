// TV2 - Quản lý sơ đồ ghế và xe
import busM from '../models/bus.m.js';
import { hasErrors, text, int, deleteAndRedirect } from '../utils/form.js';

// ===== Sơ đồ ghế =====
const readLayout = (body) => ({
    name: text(body.name),
    seat_type: text(body.seat_type),
    floors: int(body.floors),
    rows: int(body.rows),
    cols: int(body.cols),
    front_seats: int(body.front_seats) || 0,
    back_seats: int(body.back_seats) || 0
});

export const listLayouts = async (req, res) => {
    const layouts = await busM.allLayouts();
    layouts.forEach((l) => { l.seat_count = busM.seatCount(l); });
    res.render('admin/layouts', { layout: 'admin', title: 'Sơ đồ ghế', layouts });
};

export const newLayout = (req, res) => {
    res.render('admin/layout-form', { layout: 'admin', title: 'Thêm sơ đồ ghế', values: { floors: 1, front_seats: 0, back_seats: 0 }, errors: {} });
};

export const createLayout = async (req, res) => {
    const values = readLayout(req.body);
    const errors = busM.validateLayout(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/layout-form', { layout: 'admin', title: 'Thêm sơ đồ ghế', values, errors });
    }
    await busM.addLayout(values);
    req.session.flash = { type: 'success', message: 'Đã thêm sơ đồ ghế' };
    res.redirect(303, '/admin/layouts');
};

export const editLayout = async (req, res, next) => {
    const item = await busM.oneLayout(int(req.params.id));
    if (!item) return next();
    res.render('admin/layout-form', { layout: 'admin', title: 'Sửa sơ đồ ghế', values: item, errors: {} });
};

export const updateLayout = async (req, res) => {
    const id = int(req.params.id);
    const values = readLayout(req.body);
    const errors = busM.validateLayout(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/layout-form', { layout: 'admin', title: 'Sửa sơ đồ ghế', values: { ...values, id }, errors });
    }
    await busM.updateLayout(id, values);
    req.session.flash = { type: 'success', message: 'Đã lưu sơ đồ ghế' };
    res.redirect(303, '/admin/layouts');
};

export const deleteLayout = async (req, res) => {
    await deleteAndRedirect(req, res, () => busM.deleteLayout(int(req.params.id)), '/admin/layouts');
};

// ===== Xe =====
const readBus = (body) => ({
    plate: text(body.plate),
    layout_id: int(body.layout_id),
    amenities: text(body.amenities),
    is_active: Boolean(body.is_active)
});

const renderBusForm = async (res, title, values, errors, status = 200) => {
    const layouts = await busM.allLayouts();
    res.status(status).render('admin/bus-form', { layout: 'admin', title, values, errors, layouts });
};

export const listBuses = async (req, res) => {
    const buses = await busM.all();
    buses.forEach((b) => { b.seat_count = busM.seatCount(b); });
    res.render('admin/buses', { layout: 'admin', title: 'Xe', buses });
};

export const newBus = async (req, res) => {
    await renderBusForm(res, 'Thêm xe', { is_active: true }, {});
};

// Lưu xe; biển số trùng (lỗi UNIQUE 23505) thì báo lỗi ở ô biển số
const saveBus = async (req, res, id) => {
    const title = id ? 'Sửa xe' : 'Thêm xe';
    const values = readBus(req.body);
    const errors = busM.validate(values);
    if (hasErrors(errors)) return renderBusForm(res, title, { ...values, id }, errors, 422);
    try {
        if (id) await busM.update(id, values);
        else await busM.add(values);
    } catch (err) {
        if (err.code !== '23505') throw err;
        return renderBusForm(res, title, { ...values, id }, { plate: 'Biển số đã tồn tại' }, 422);
    }
    req.session.flash = { type: 'success', message: 'Đã lưu xe' };
    res.redirect(303, '/admin/buses');
};

export const createBus = async (req, res) => saveBus(req, res, null);

export const editBus = async (req, res, next) => {
    const bus = await busM.one(int(req.params.id));
    if (!bus) return next();
    await renderBusForm(res, 'Sửa xe', bus, {});
};

export const updateBus = async (req, res) => saveBus(req, res, int(req.params.id));

export const deleteBus = async (req, res) => {
    await deleteAndRedirect(req, res, () => busM.delete(int(req.params.id)), '/admin/buses');
};
