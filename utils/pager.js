export const readPage = (value) => {
    const page = Number(value);
    return Number.isInteger(page) && page >= 1 ? page : 1;
};

export function buildPager({ page, totalPages, query = {} }) {
    const href = (p) => '?' + new URLSearchParams(
        [...Object.entries(query).filter(([, v]) => v), ['page', p]]);
    const pages = [];
    for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) {
        pages.push({ number: p, href: href(p), current: p === page });
    }
    return {
        pages, totalPages,
        prev: page > 1 ? href(page - 1) : null,
        next: page < totalPages ? href(page + 1) : null
    };
}
