// TV2 - Model tin tức
import db from './db.js';

export default {
    all: async () => await db('news').orderBy('created_at', 'desc'),
    one: async (id) => await db('news').where({ id }).first(),
    oneBySlug: async (slug) => await db('news').where({ slug, is_published: true }).first(),
    // Tin đã đăng, có phân trang
    published: async (page, pageSize) => {
        const query = db('news').where('is_published', true);
        const totalRow = await query.clone().count('id as total').first();
        const news = await query.clone().orderBy([{ column: 'created_at', order: 'desc' }, 'id'])
            .limit(pageSize).offset((page - 1) * pageSize);
        return { news, total: Number(totalRow.total) };
    },
    latest: async (n) => await db('news').where('is_published', true).orderBy('created_at', 'desc').limit(n),
    add: async (item) => await db('news').insert(item),
    update: async (id, item) => await db('news').where({ id }).update(item),
    delete: async (id) => await db('news').where({ id }).del(),
    validate: (data) => {
        const errors = {};
        if (!data.title) errors.title = 'Tiêu đề không được trống';
        if (!data.content) errors.content = 'Nội dung không được trống';
        return errors;
    }
};
