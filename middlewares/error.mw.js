// Middleware xử lý trang không tồn tại và lỗi (theo slide Tuần 06)

// 404: đặt sau mọi route, chỉ chạy khi không route nào trả lời
export function notFound(req, res) {
    res.status(404).render('errors/error', { title: 'Không tìm thấy trang', message: 'Trang bạn tìm không tồn tại.' });
}

// Lỗi: đủ 4 tham số thì Express mới hiểu là middleware xử lý lỗi
export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    console.error(err);
    res.status(500).render('errors/error', { title: 'Có lỗi xảy ra', message: 'Hệ thống gặp lỗi, vui lòng thử lại sau.' });
}
