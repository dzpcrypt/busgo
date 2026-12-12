// Các hàm nhỏ dùng khi xử lý form

// Có lỗi nào không? errors là object { tênÔ: 'thông báo lỗi' }
export const hasErrors = (errors) => Object.keys(errors).length > 0;

// Đọc chuỗi đã cắt khoảng trắng, rỗng thì trả về null
export const text = (value) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

// Đọc số nguyên, không hợp lệ thì trả về null
export const int = (value) => {
    const n = Number.parseInt(value, 10);
    return Number.isNaN(n) ? null : n;
};

// Xóa một bản ghi rồi chuyển về trang danh sách.
// Nếu bản ghi đang được bảng khác dùng (lỗi khóa ngoại 23503) thì báo cho người dùng.
export const deleteAndRedirect = async (req, res, deleteFn, backUrl) => {
    try {
        await deleteFn();
        req.session.flash = { type: 'success', message: 'Đã xóa' };
    } catch (err) {
        if (err.code !== '23503') throw err;
        req.session.flash = { type: 'warning', message: 'Không xóa được vì dữ liệu đang được sử dụng. Hãy chuyển sang "ngừng hoạt động".' };
    }
    res.redirect(303, backUrl);
};
