import express from 'express';
import {
    getTicket, getCheckin, apiFindTicket, apiCheckin, getDashboard, apiChatbot,
    getPassengers, getPassengerList
} from '../controllers/operation.c.js';
import { requireRole } from '../middlewares/auth.mw.js';

const router = express.Router();
const staff = requireRole('staff', 'admin');
router.get('/booking/:code/ticket', getTicket);
router.get('/admin', staff, getDashboard);
router.get('/admin/checkin', staff, getCheckin);
router.get('/admin/passengers', staff, getPassengers);
router.get('/admin/passengers/:id', staff, getPassengerList);
router.get('/api/checkin', staff, apiFindTicket);
router.post('/api/checkin', staff, apiCheckin);
router.post('/api/chatbot', apiChatbot);
export default router;
