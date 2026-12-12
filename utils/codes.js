// Sinh mã ngẫu nhiên gồm chữ in hoa và số (bỏ các ký tự dễ nhầm O/0, I/1)
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const randomCode = (length) => {
    let code = '';
    for (let i = 0; i < length; i++) {
        code += CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    return code;
};
