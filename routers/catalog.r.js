// TV2 - Các trang quản trị danh mục và nội dung (chỉ admin), gắn ở /admin trong server.js
import express from 'express';
import * as station from '../controllers/station.c.js';
import * as route from '../controllers/route.c.js';
import * as bus from '../controllers/bus.c.js';
import * as news from '../controllers/news.c.js';
import * as promotion from '../controllers/promotion.c.js';
import * as page from '../controllers/page.c.js';

const router = express.Router();
// Phân quyền đã gắn ở server.js: app.use('/admin', requireRole('admin'), catalogRouter)

// Bến xe
router.get('/stations', station.listStations);
router.get('/stations/new', station.newStation);
router.post('/stations', station.createStation);
router.get('/stations/:id/edit', station.editStation);
router.post('/stations/:id', station.updateStation);
router.post('/stations/:id/delete', station.deleteStation);
// Điểm đón/trả
router.get('/pickup-points', station.listPoints);
router.get('/pickup-points/new', station.newPoint);
router.post('/pickup-points', station.createPoint);
router.get('/pickup-points/:id/edit', station.editPoint);
router.post('/pickup-points/:id', station.updatePoint);
router.post('/pickup-points/:id/delete', station.deletePoint);
// Tuyến
router.get('/routes', route.listRoutes);
router.get('/routes/new', route.newRoute);
router.post('/routes', route.createRoute);
router.get('/routes/:id/edit', route.editRoute);
router.post('/routes/:id', route.updateRoute);
router.post('/routes/:id/delete', route.deleteRoute);
router.get('/routes/:id/stops', route.listStops);
router.post('/routes/:id/stops', route.createStop);
router.post('/routes/:id/stops/:stopId/delete', route.deleteStop);
// Sơ đồ ghế
router.get('/layouts', bus.listLayouts);
router.get('/layouts/new', bus.newLayout);
router.post('/layouts', bus.createLayout);
router.get('/layouts/:id/edit', bus.editLayout);
router.post('/layouts/:id', bus.updateLayout);
router.post('/layouts/:id/delete', bus.deleteLayout);
// Xe
router.get('/buses', bus.listBuses);
router.get('/buses/new', bus.newBus);
router.post('/buses', bus.createBus);
router.get('/buses/:id/edit', bus.editBus);
router.post('/buses/:id', bus.updateBus);
router.post('/buses/:id/delete', bus.deleteBus);
// Tin tức
router.get('/news', news.adminList);
router.get('/news/new', news.newForm);
router.post('/news', news.create);
router.get('/news/:id/edit', news.edit);
router.post('/news/:id', news.update);
router.post('/news/:id/delete', news.destroy);
// Khuyến mãi
router.get('/promotions', promotion.adminList);
router.get('/promotions/new', promotion.newForm);
router.post('/promotions', promotion.create);
router.get('/promotions/:id/edit', promotion.edit);
router.post('/promotions/:id', promotion.update);
router.post('/promotions/:id/delete', promotion.destroy);
// Câu hỏi thường gặp
router.get('/faqs', page.listFaqs);
router.get('/faqs/new', page.newFaq);
router.post('/faqs', page.createFaq);
router.get('/faqs/:id/edit', page.editFaq);
router.post('/faqs/:id', page.updateFaq);
router.post('/faqs/:id/delete', page.deleteFaq);
// Chính sách
router.get('/policies', page.listPolicies);
router.get('/policies/new', page.newPolicy);
router.post('/policies', page.createPolicy);
router.get('/policies/:id/edit', page.editPolicy);
router.post('/policies/:id', page.updatePolicy);
router.post('/policies/:id/delete', page.deletePolicy);

export default router;
