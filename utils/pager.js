// Phân trang: chuẩn hóa số trang và tạo các link cho partial pagination.hbs

// Đọc ?page=, sai thì về trang 1
export const readPage = (value) => {
    const page = Number(value);
    return Number.isInteger(page) && page >= 1 ? page : 1;
};

// query: các điều kiện lọc cần giữ lại trên link (ví dụ { q, status })
export function buildPager({ page, totalPages, query = {} }) {
    const href = (p) => '?' + new URLSearchParams(
        [...Object.entries(query).filter(([, v]) => v), ['page', p]]);
    const pages = [];
    // Chỉ hiện các trang từ page - 2 đến page + 2
    for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) {
        pages.push({ number: p, href: href(p), current: p === page });
    }
    return {
        pages, totalPages,
        prev: page > 1 ? href(page - 1) : null,
        next: page < totalPages ? href(page + 1) : null
    };
}
