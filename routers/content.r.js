// TV2 - Trang nội dung công khai
import express from 'express';
import * as news from '../controllers/news.c.js';
import * as promotion from '../controllers/promotion.c.js';
import * as page from '../controllers/page.c.js';

const router = express.Router();
router.get('/news', news.index);
router.get('/news/:slug', news.show);
router.get('/promotions', promotion.index);
router.get('/about', page.about);
router.get('/guide', page.guide);
router.get('/contact', page.contact);
router.post('/contact', page.sendContact);
router.get('/faq', page.faq);
router.get('/policies/:slug', page.policy);
export default router;
