import nodemailer from 'nodemailer';

const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL;
export const MAIL_ENABLED = Boolean(process.env.SMTP_HOST || GOOGLE_SCRIPT_URL);

const transporter = MAIL_ENABLED
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 1025),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    })
    : nodemailer.createTransport({ jsonTransport: true });

const FROM = process.env.SMTP_USER ? `BusGo <${process.env.SMTP_USER}>` : 'BusGo <no-reply@busgo.vn>';

const sendByGoogleScript = async (to, subject, html) => {
    const res = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ secret: process.env.MAIL_SECRET, to, subject, html })
    });
    const text = await res.text();
    if (text.trim() !== 'ok') throw new Error(`Apps Script: ${text.slice(0, 200)}`);
};

export const sendMail = async (to, subject, html) => {
    try {
        if (GOOGLE_SCRIPT_URL) return await sendByGoogleScript(to, subject, html);
        await transporter.sendMail({ from: FROM, to, subject, html });
        if (!MAIL_ENABLED) {
            console.log(`[EMAIL] Tới: ${to} | ${subject}\n${html.replace(/<[^>]+>/g, ' ')}\n`);
        }
    } catch (err) {
        console.error('Không gửi được email:', err.message);
    }
};

export const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
