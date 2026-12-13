// TV5 - Gửi email bằng nodemailer.
// - Có SMTP_USER + SMTP_PASS (ví dụ Gmail + Mật khẩu ứng dụng): gửi thư thật.
// - Chỉ có SMTP_HOST (ví dụ Mailpit trong Docker): gửi vào Mailpit, xem ở http://localhost:8025.
// - Có BREVO_API_KEY (dùng khi đưa lên Render bản miễn phí, vì Render chặn cổng SMTP):
//   gửi qua API của Brevo bằng fetch, người gửi là MAIL_FROM (email đã xác minh trên Brevo).
// - Không có SMTP_HOST và BREVO_API_KEY: chỉ in nội dung email ra console.
import nodemailer from 'nodemailer';

const BREVO_API_KEY = process.env.BREVO_API_KEY;
export const MAIL_ENABLED = Boolean(process.env.SMTP_HOST || BREVO_API_KEY);

const transporter = MAIL_ENABLED
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 1025),
        secure: Number(process.env.SMTP_PORT) === 465,   // cổng 465 dùng SSL
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    })
    : nodemailer.createTransport({ jsonTransport: true });

const FROM = process.env.SMTP_USER ? `BusGo <${process.env.SMTP_USER}>` : 'BusGo <no-reply@busgo.vn>';

// Gửi qua API Brevo (HTTPS) thay cho SMTP
const sendByBrevo = async (to, subject, html) => {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
            sender: { name: 'BusGo', email: process.env.MAIL_FROM },
            to: [{ email: to }],
            subject,
            htmlContent: html
        })
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
};

export const sendMail = async (to, subject, html) => {
    try {
        if (BREVO_API_KEY) return await sendByBrevo(to, subject, html);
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
