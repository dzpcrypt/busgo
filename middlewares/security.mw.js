// TV1 - Bảo mật chung cho toàn bộ ứng dụng

// Thêm các header bảo mật cơ bản vào mọi phản hồi
export const securityHeaders = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');   // trình duyệt không tự đoán kiểu file
    res.setHeader('X-Frame-Options', 'DENY');             // không cho trang web khác nhúng BusGo bằng iframe
    res.setHeader('Referrer-Policy', 'same-origin');      // không gửi địa chỉ trang sang web khác
    next();
};

// Chống CSRF: request gửi dữ liệu (POST) phải đến từ chính trang BusGo.
// Trình duyệt luôn gửi header Origin (hoặc Referer) khi submit form / gọi fetch,
// nếu host trong đó khác host của server thì đó là form giả từ web khác -> chặn.
const sameHost = (url, host) => {
    try {
        return new URL(url).host === host;
    } catch {
        return false;
    }
};

export const checkSameOrigin = (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next();
    const source = req.headers.origin || req.headers.referer;
    if (source && !sameHost(source, req.headers.host)) {
        return res.status(403).render('errors/error', {
            title: 'Yêu cầu bị từ chối',
            message: 'Yêu cầu không được gửi từ trang BusGo nên đã bị chặn.'
        });
    }
    next();
};
