export const requireLogin = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/login?next=' + encodeURIComponent(req.originalUrl));
    }
    next();
};

export const requireRole = (...roles) => (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/login?next=' + encodeURIComponent(req.originalUrl));
    }
    if (!roles.includes(req.session.user.role)) {
        return res.status(403).render('errors/error', {
            title: 'Không có quyền', message: 'Bạn không có quyền vào trang này.'
        });
    }
    next();
};
