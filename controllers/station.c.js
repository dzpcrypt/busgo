// TV2 - Quản lý bến xe và điểm đón/trả
import stationM from '../models/station.m.js';
import { hasErrors, text, int, deleteAndRedirect } from '../utils/form.js';

// Đọc dữ liệu form bến xe
const readStation = (body) => ({
    name: text(body.name),
    city: text(body.city),
    address: text(body.address),
    is_active: Boolean(body.is_active)
});

export const listStations = async (req, res) => {
    const stations = await stationM.all();
    res.render('admin/stations', { layout: 'admin', title: 'Bến xe', stations });
};

export const newStation = (req, res) => {
    res.render('admin/station-form', { layout: 'admin', title: 'Thêm bến xe', values: { is_active: true }, errors: {} });
};

export const createStation = async (req, res) => {
    const values = readStation(req.body);
    const errors = stationM.validate(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/station-form', { layout: 'admin', title: 'Thêm bến xe', values, errors });
    }
    await stationM.add(values);
    req.session.flash = { type: 'success', message: 'Đã thêm bến xe' };
    res.redirect(303, '/admin/stations');
};

export const editStation = async (req, res, next) => {
    const station = await stationM.one(int(req.params.id));
    if (!station) return next();   // không có -> trang 404
    res.render('admin/station-form', { layout: 'admin', title: 'Sửa bến xe', values: station, errors: {} });
};

export const updateStation = async (req, res) => {
    const id = int(req.params.id);
    const values = readStation(req.body);
    const errors = stationM.validate(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/station-form', { layout: 'admin', title: 'Sửa bến xe', values: { ...values, id }, errors });
    }
    await stationM.update(id, values);
    req.session.flash = { type: 'success', message: 'Đã lưu bến xe' };
    res.redirect(303, '/admin/stations');
};

export const deleteStation = async (req, res) => {
    await deleteAndRedirect(req, res, () => stationM.delete(int(req.params.id)), '/admin/stations');
};

// ===== Điểm đón/trả =====
const readPoint = (body) => ({
    station_id: int(body.station_id),
    name: text(body.name),
    address: text(body.address)
});

const renderPointForm = async (res, title, values, errors, status = 200) => {
    const stations = await stationM.all();
    res.status(status).render('admin/point-form', { layout: 'admin', title, values, errors, stations });
};

export const listPoints = async (req, res) => {
    const points = await stationM.allPoints();
    res.render('admin/points', { layout: 'admin', title: 'Điểm đón/trả', points });
};

export const newPoint = async (req, res) => {
    await renderPointForm(res, 'Thêm điểm đón/trả', {}, {});
};

export const createPoint = async (req, res) => {
    const values = readPoint(req.body);
    const errors = {};
    if (!values.station_id) errors.station_id = 'Chọn bến';
    if (!values.name) errors.name = 'Tên điểm không được trống';
    if (hasErrors(errors)) return renderPointForm(res, 'Thêm điểm đón/trả', values, errors, 422);
    await stationM.addPoint(values);
    req.session.flash = { type: 'success', message: 'Đã thêm điểm đón/trả' };
    res.redirect(303, '/admin/pickup-points');
};

export const editPoint = async (req, res, next) => {
    const point = await stationM.onePoint(int(req.params.id));
    if (!point) return next();
    await renderPointForm(res, 'Sửa điểm đón/trả', point, {});
};

export const updatePoint = async (req, res) => {
    const id = int(req.params.id);
    const values = readPoint(req.body);
    const errors = {};
    if (!values.station_id) errors.station_id = 'Chọn bến';
    if (!values.name) errors.name = 'Tên điểm không được trống';
    if (hasErrors(errors)) return renderPointForm(res, 'Sửa điểm đón/trả', { ...values, id }, errors, 422);
    await stationM.updatePoint(id, values);
    req.session.flash = { type: 'success', message: 'Đã lưu điểm đón/trả' };
    res.redirect(303, '/admin/pickup-points');
};

export const deletePoint = async (req, res) => {
    await deleteAndRedirect(req, res, () => stationM.deletePoint(int(req.params.id)), '/admin/pickup-points');
};
