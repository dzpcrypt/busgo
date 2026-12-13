import express from 'express';
import {
    getLogin, postLogin, getLogout, getRegister, postRegister,
    getVerify, getForgot, postForgot, getReset, postReset
} from '../controllers/auth.c.js';

const router = express.Router();
router.get('/login', getLogin);
router.post('/login', postLogin);
router.get('/logout', getLogout);
router.get('/register', getRegister);
router.post('/register', postRegister);
router.get('/verify', getVerify);
router.get('/forgot', getForgot);
router.post('/forgot', postForgot);
router.get('/reset', getReset);
router.post('/reset', postReset);
export default router;
