// TV1 - Kiểm tra đăng nhập và phân quyền

// Chỉ cho đi tiếp khi đã đăng nhập, ngược lại chuyển đến trang đăng nhập
export const requireLogin = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/login?next=' + encodeURIComponent(req.originalUrl));
    }
    next();
};

// Chỉ cho các vai trò được liệt kê đi tiếp, ví dụ requireRole('admin')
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
