// TV2 - Tin tức: trang công khai và trang quản trị
import newsM from '../models/news.m.js';
import { hasErrors, text, int, deleteAndRedirect } from '../utils/form.js';
import { readPage, buildPager } from '../utils/pager.js';

const PAGE_SIZE = 6;

// Tách nội dung thành các đoạn văn (các đoạn cách nhau một dòng trống)
const paragraphs = (content) => (content || '').split('\n\n').map((p) => p.trim()).filter((p) => p !== '');

// Đổi tiêu đề thành slug: "Tin Tức Mới" -> "tin-tuc-moi"
const slugify = (title) => title.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ===== Trang công khai =====
export const index = async (req, res) => {
    const page = readPage(req.query.page);
    const { news, total } = await newsM.published(page, PAGE_SIZE);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    res.render('content/news', { title: 'Tin tức', news, pager: buildPager({ page, totalPages }) });
};

export const show = async (req, res, next) => {
    const item = await newsM.oneBySlug(req.params.slug);
    if (!item) return next();
    res.render('content/news-detail', { title: item.title, item, paragraphs: paragraphs(item.content) });
};

// ===== Quản trị =====
const readNews = (body) => ({
    title: text(body.title),
    summary: text(body.summary),
    content: text(body.content),
    image: text(body.image),
    is_published: Boolean(body.is_published)
});

export const adminList = async (req, res) => {
    const news = await newsM.all();
    res.render('admin/news', { layout: 'admin', title: 'Tin tức', news });
};

export const newForm = (req, res) => {
    res.render('admin/news-form', { layout: 'admin', title: 'Thêm tin', values: { is_published: true }, errors: {} });
};

export const create = async (req, res) => {
    const values = readNews(req.body);
    const errors = newsM.validate(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/news-form', { layout: 'admin', title: 'Thêm tin', values, errors });
    }
    // Thêm thời gian vào cuối slug để không bị trùng
    values.slug = slugify(values.title) + '-' + Date.now();
    await newsM.add(values);
    req.session.flash = { type: 'success', message: 'Đã đăng tin' };
    res.redirect(303, '/admin/news');
};

export const edit = async (req, res, next) => {
    const item = await newsM.one(int(req.params.id));
    if (!item) return next();
    res.render('admin/news-form', { layout: 'admin', title: 'Sửa tin', values: item, errors: {} });
};

export const update = async (req, res) => {
    const id = int(req.params.id);
    const values = readNews(req.body);
    const errors = newsM.validate(values);
    if (hasErrors(errors)) {
        return res.status(422).render('admin/news-form', { layout: 'admin', title: 'Sửa tin', values: { ...values, id }, errors });
    }
    await newsM.update(id, values);
    req.session.flash = { type: 'success', message: 'Đã lưu tin' };
    res.redirect(303, '/admin/news');
};

export const destroy = async (req, res) => {
    await deleteAndRedirect(req, res, () => newsM.delete(int(req.params.id)), '/admin/news');
};
