export const securityHeaders = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
};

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
