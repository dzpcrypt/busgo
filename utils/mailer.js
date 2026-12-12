// TV5 - Gửi email bằng nodemailer.
// - Có SMTP_USER + SMTP_PASS (ví dụ Gmail + Mật khẩu ứng dụng): gửi thư thật.
// - Chỉ có SMTP_HOST (ví dụ Mailpit trong Docker): gửi vào Mailpit, xem ở http://localhost:8025.
// - Không có SMTP_HOST: chỉ in nội dung email ra console.
import nodemailer from 'nodemailer';

export const MAIL_ENABLED = Boolean(process.env.SMTP_HOST);

const transporter = MAIL_ENABLED
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 1025),
        secure: Number(process.env.SMTP_PORT) === 465,   // cổng 465 dùng SSL
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    })
    : nodemailer.createTransport({ jsonTransport: true });

const FROM = process.env.SMTP_USER ? `BusGo <${process.env.SMTP_USER}>` : 'BusGo <no-reply@busgo.vn>';

export const sendMail = async (to, subject, html) => {
    try {
        await transporter.sendMail({ from: FROM, to, subject, html });
        if (!MAIL_ENABLED) {
            console.log(`[EMAIL] Tới: ${to} | ${subject}\n${html.replace(/<[^>]+>/g, ' ')}\n`);
        }
    } catch (err) {
        // Lỗi gửi email không được làm hỏng chức năng chính
        console.error('Không gửi được email:', err.message);
    }
};

export const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
