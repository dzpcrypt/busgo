import express from 'express';
import {
    getSearch, apiSearch, getTripDetail, getAdminTrips, getNewTrip, getEditTrip,
    postSaveTrip, postTripStatus, getSchedule, postSchedule
} from '../controllers/trip.c.js';
import { requireRole } from '../middlewares/auth.mw.js';

const router = express.Router();
// Khách hàng
router.get('/trips/search', getSearch);
router.get('/api/trips', apiSearch);
router.get('/trips/:id', getTripDetail);
// Quản trị (nhân viên và admin)
const staff = requireRole('staff', 'admin');
router.get('/admin/trips', staff, getAdminTrips);
router.get('/admin/trips/new', staff, getNewTrip);
router.post('/admin/trips/new', staff, postSaveTrip);
router.get('/admin/trips/schedule', staff, getSchedule);
router.post('/admin/trips/schedule', staff, postSchedule);
router.get('/admin/trips/:id/edit', staff, getEditTrip);
router.post('/admin/trips/:id/edit', staff, postSaveTrip);
router.post('/admin/trips/:id/status', staff, postTripStatus);
export default router;
