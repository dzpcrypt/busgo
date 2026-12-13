// TV5 - Kiểm thử tích hợp: gọi thẳng vào web đang chạy bằng fetch (node:test có sẵn trong Node 18+)
// Cách chạy: mở web trước (npm start hoặc docker compose up), rồi chạy: npm test
// Đổi địa chỉ web: BASE_URL=http://localhost:3000 npm test
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

// Gửi form giống trình duyệt (application/x-www-form-urlencoded), không tự đi theo redirect
const postForm = (path, data, headers = {}) => fetch(BASE + path, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: new URLSearchParams(data)
});

// Đăng nhập rồi lấy cookie phiên để dùng cho các request sau
const login = async (email, password) => {
    const res = await postForm('/auth/login', { email, password });
    assert.equal(res.status, 302);
    return res.headers.get('set-cookie').split(';')[0];
};

test('Trang chủ mở được', async () => {
    const res = await fetch(BASE + '/');
    assert.equal(res.status, 200);
    assert.match(await res.text(), /BusGo/);
});

test('API tìm chuyến trả về danh sách', async () => {
    const res = await fetch(BASE + '/api/trips?from=' + encodeURIComponent('TP. Hồ Chí Minh'));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.trips ?? data));
});

test('Đăng nhập sai mật khẩu bị từ chối (422)', async () => {
    const res = await postForm('/auth/login', { email: `khongco${Date.now()}@busgo.vn`, password: 'sai' });
    assert.equal(res.status, 422);
});

test('Chưa đăng nhập thì không vào được trang quản trị', async () => {
    const res = await fetch(BASE + '/admin', { redirect: 'manual' });
    assert.equal(res.status, 302);
    assert.match(res.headers.get('location'), /\/auth\/login/);
});

test('Nhân viên xem được tổng quan và danh sách hành khách', async () => {
    const cookie = await login('staff@busgo.vn', 'Staff@123');
    const dash = await fetch(BASE + '/admin', { headers: { cookie } });
    assert.equal(dash.status, 200);
    assert.match(await dash.text(), /lấp đầy/);
    const list = await fetch(BASE + '/admin/passengers', { headers: { cookie } });
    assert.equal(list.status, 200);
});

test('Tra cứu vé demo đúng mã và số điện thoại', async () => {
    const res = await postForm('/lookup', { code: 'DEMO26', contact: '0901234567' });
    assert.equal(res.status, 303);
    assert.match(res.headers.get('location'), /\/booking\/DEMO26/);
});

test('Trợ lý ảo tra được vé và tìm được chuyến', async () => {
    const ask = async (message) => {
        const res = await fetch(BASE + '/api/chatbot', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message })
        });
        return (await res.json()).reply;
    };
    assert.match(await ask('DEMO26 0901234567'), /DEMO26/);
    assert.match(await ask('sài gòn đi đà lạt ngày mai'), /Hồ Chí Minh → Đà Lạt/);
});

test('Form gửi từ trang web khác bị chặn (403)', async () => {
    const res = await postForm('/lookup', { code: 'DEMO26', contact: '0901234567' }, { Origin: 'http://evil.example' });
    assert.equal(res.status, 403);
});
