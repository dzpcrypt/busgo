import express from 'express';
import { getProfile, postProfile, postPassword, getHistory } from '../controllers/account.c.js';
import { requireLogin } from '../middlewares/auth.mw.js';

const router = express.Router();
router.use(requireLogin);   // mọi trang trong /account đều phải đăng nhập
router.get('/', getProfile);
router.post('/', postProfile);
router.post('/password', postPassword);
router.get('/history', getHistory);
export default router;
