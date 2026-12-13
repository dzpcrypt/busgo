export function notFound(req, res) {
    res.status(404).render('errors/error', { title: 'Không tìm thấy trang', message: 'Trang bạn tìm không tồn tại.' });
}

export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    console.error(err);
    res.status(500).render('errors/error', { title: 'Có lỗi xảy ra', message: 'Hệ thống gặp lỗi, vui lòng thử lại sau.' });
}
