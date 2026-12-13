export const hasErrors = (errors) => Object.keys(errors).length > 0;

export const text = (value) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

export const int = (value) => {
    const n = Number.parseInt(value, 10);
    return Number.isNaN(n) ? null : n;
};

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
