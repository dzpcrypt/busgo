// TV1 - Quản lý người dùng (chỉ admin)
import express from 'express';
import { getUsers, postUsers, postUserRole, postUserLock } from '../controllers/account.c.js';
import { requireRole } from '../middlewares/auth.mw.js';

const router = express.Router();
router.use(requireRole('admin'));
router.get('/', getUsers);
router.post('/', postUsers);
router.post('/:id/role', postUserRole);
router.post('/:id/lock', postUserLock);
export default router;
