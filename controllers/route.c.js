// TV2 - Quản lý tuyến xe
import routeM from '../models/route.m.js';
import stationM from '../models/station.m.js';
import { hasErrors, int, deleteAndRedirect } from '../utils/form.js';

const readRoute = (body) => ({
    from_station_id: int(body.from_station_id),
    to_station_id: int(body.to_station_id),
    distance_km: int(body.distance_km),
    duration_min: int(body.duration_min),
    base_price: int(body.base_price),
    is_active: Boolean(body.is_active)
});

const renderForm = async (res, title, values, errors, status = 200) => {
    const stations = await stationM.all();
    res.status(status).render('admin/route-form', { layout: 'admin', title, values, errors, stations });
};

export const listRoutes = async (req, res) => {
    const routes = await routeM.all();
    res.render('admin/routes', { layout: 'admin', title: 'Tuyến xe', routes });
};

export const newRoute = async (req, res) => {
    await renderForm(res, 'Thêm tuyến', { is_active: true }, {});
};

export const createRoute = async (req, res) => {
    const values = readRoute(req.body);
    const errors = routeM.validate(values);
    if (hasErrors(errors)) return renderForm(res, 'Thêm tuyến', values, errors, 422);
    await routeM.add(values);
    req.session.flash = { type: 'success', message: 'Đã thêm tuyến' };
    res.redirect(303, '/admin/routes');
};

export const editRoute = async (req, res, next) => {
    const route = await routeM.one(int(req.params.id));
    if (!route) return next();
    await renderForm(res, 'Sửa tuyến', route, {});
};

export const updateRoute = async (req, res) => {
    const id = int(req.params.id);
    const values = readRoute(req.body);
    const errors = routeM.validate(values);
    if (hasErrors(errors)) return renderForm(res, 'Sửa tuyến', { ...values, id }, errors, 422);
    await routeM.update(id, values);
    req.session.flash = { type: 'success', message: 'Đã lưu tuyến' };
    res.redirect(303, '/admin/routes');
};

export const deleteRoute = async (req, res) => {
    await deleteAndRedirect(req, res, () => routeM.delete(int(req.params.id)), '/admin/routes');
};

// ===== Điểm dừng của tuyến =====
const renderStops = async (res, route, values, errors, status = 200) => {
    const stops = await routeM.stops(route.id);
    const stations = await stationM.all();
    const from = stations.find((s) => s.id === route.from_station_id);
    const to = stations.find((s) => s.id === route.to_station_id);
    res.status(status).render('admin/route-stops', {
        layout: 'admin', title: `Điểm dừng: ${from.name} → ${to.name}`, route, stops, stations, values, errors
    });
};

export const listStops = async (req, res, next) => {
    const route = await routeM.one(int(req.params.id));
    if (!route) return next();
    await renderStops(res, route, {}, {});
};

export const createStop = async (req, res, next) => {
    const route = await routeM.one(int(req.params.id));
    if (!route) return next();
    const values = { station_id: int(req.body.station_id), minutes_from_start: int(req.body.minutes_from_start) };
    const errors = routeM.validateStop(values, route, await routeM.stops(route.id));
    if (hasErrors(errors)) return renderStops(res, route, values, errors, 422);
    await routeM.addStop({ route_id: route.id, ...values });
    req.session.flash = { type: 'success', message: 'Đã thêm điểm dừng' };
    res.redirect(303, `/admin/routes/${route.id}/stops`);
};

export const deleteStop = async (req, res) => {
    const routeId = int(req.params.id);
    await routeM.deleteStop(routeId, int(req.params.stopId));
    req.session.flash = { type: 'success', message: 'Đã xóa điểm dừng' };
    res.redirect(303, `/admin/routes/${routeId}/stops`);
};
