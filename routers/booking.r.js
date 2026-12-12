import express from 'express';
import {
    getSeats, apiSeats, apiLayout, postSeats, getInfo, postInfo, apiCheckPromo, getPayment, postPayment,
    getBooking, postCancel, getLookup, postLookup, getAdminBookings, getExportBookings
} from '../controllers/booking.c.js';
import { requireRole } from '../middlewares/auth.mw.js';

const router = express.Router();
router.get('/trips/:id/seats', getSeats);
router.post('/trips/:id/seats', postSeats);
router.get('/api/trips/:id/seats', apiSeats);
router.get('/api/trips/:id/layout', apiLayout);
router.post('/api/promotions/check', apiCheckPromo);
router.get('/booking/:code', getBooking);
router.get('/booking/:code/info', getInfo);
router.post('/booking/:code/info', postInfo);
router.get('/booking/:code/payment', getPayment);
router.post('/booking/:code/payment', postPayment);
router.post('/booking/:code/cancel', postCancel);
router.get('/lookup', getLookup);
router.post('/lookup', postLookup);
router.get('/admin/bookings', requireRole('staff', 'admin'), getAdminBookings);
router.get('/admin/bookings/export', requireRole('staff', 'admin'), getExportBookings);
export default router;
