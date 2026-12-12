// TV2 - Trang tĩnh (Tailwind), câu hỏi thường gặp và chính sách
import pageM from '../models/page.m.js';
import { text, int, deleteAndRedirect } from '../utils/form.js';

// ===== Trang tĩnh dùng layout static (Tailwind CSS) =====
export const about = (req, res) => res.render('static/about', { layout: 'static', title: 'Giới thiệu' });
export const guide = (req, res) => res.render('static/guide', { layout: 'static', title: 'Hướng dẫn đặt vé' });
export const contact = (req, res) => res.render('static/contact', { layout: 'static', title: 'Liên hệ' });

export const sendContact = (req, res) => {
    // Đồ án chỉ hiện lời cảm ơn, không lưu tin nhắn
    res.render('static/contact', { layout: 'static', title: 'Liên hệ', sent: true, name: req.body.name });
};

export const faq = async (req, res) => {
    const faqs = await pageM.allFaqs();
    res.render('static/faq', { layout: 'static', title: 'Câu hỏi thường gặp', faqs });
};

export const policy = async (req, res, next) => {
    const item = await pageM.policyBySlug(req.params.slug);
    if (!item) return next();
    const paragraphs = (item.content || '').split('\n\n');
    res.render('static/policy', { layout: 'static', title: item.title, policy: item, paragraphs });
};

// ===== Quản trị câu hỏi thường gặp =====
export const listFaqs = async (req, res) => {
    const faqs = await pageM.allFaqs();
    res.render('admin/faqs', { layout: 'admin', title: 'Câu hỏi thường gặp', faqs });
};

export const newFaq = (req, res) => {
    res.render('admin/faq-form', { layout: 'admin', title: 'Thêm câu hỏi', values: { sort_order: 0 }, errors: {} });
};

const saveFaq = async (req, res, id) => {
    const values = { question: text(req.body.question), answer: text(req.body.answer), sort_order: int(req.body.sort_order) ?? 0 };
    const errors = {};
    if (!values.question) errors.question = 'Câu hỏi không được trống';
    if (!values.answer) errors.answer = 'Câu trả lời không được trống';
    if (errors.question || errors.answer) {
        return res.status(422).render('admin/faq-form', { layout: 'admin', title: 'Câu hỏi', values: { ...values, id }, errors });
    }
    if (id) await pageM.updateFaq(id, values);
    else await pageM.addFaq(values);
    req.session.flash = { type: 'success', message: 'Đã lưu câu hỏi' };
    res.redirect(303, '/admin/faqs');
};

export const createFaq = (req, res) => saveFaq(req, res, null);

export const editFaq = async (req, res, next) => {
    const item = await pageM.oneFaq(int(req.params.id));
    if (!item) return next();
    res.render('admin/faq-form', { layout: 'admin', title: 'Sửa câu hỏi', values: item, errors: {} });
};

export const updateFaq = (req, res) => saveFaq(req, res, int(req.params.id));

export const deleteFaq = async (req, res) => {
    await deleteAndRedirect(req, res, () => pageM.deleteFaq(int(req.params.id)), '/admin/faqs');
};

// ===== Quản trị chính sách =====
export const listPolicies = async (req, res) => {
    const policies = await pageM.allPolicies();
    res.render('admin/policies', { layout: 'admin', title: 'Chính sách', policies });
};

export const newPolicy = (req, res) => {
    res.render('admin/policy-form', { layout: 'admin', title: 'Thêm chính sách', values: {}, errors: {} });
};

const savePolicy = async (req, res, id) => {
    const values = { slug: text(req.body.slug), title: text(req.body.title), content: text(req.body.content) };
    const errors = {};
    if (!values.slug || !/^[a-z0-9-]+$/.test(values.slug)) errors.slug = 'Đường dẫn chỉ gồm chữ thường không dấu, số và dấu -';
    if (!values.title) errors.title = 'Tiêu đề không được trống';
    if (errors.slug || errors.title) {
        return res.status(422).render('admin/policy-form', { layout: 'admin', title: 'Chính sách', values: { ...values, id }, errors });
    }
    try {
        if (id) await pageM.updatePolicy(id, values);
        else await pageM.addPolicy(values);
    } catch (err) {
        if (err.code !== '23505') throw err;
        return res.status(422).render('admin/policy-form', {
            layout: 'admin', title: 'Chính sách', values: { ...values, id }, errors: { slug: 'Đường dẫn đã tồn tại' }
        });
    }
    req.session.flash = { type: 'success', message: 'Đã lưu chính sách' };
    res.redirect(303, '/admin/policies');
};

export const createPolicy = (req, res) => savePolicy(req, res, null);

export const editPolicy = async (req, res, next) => {
    const item = await pageM.onePolicy(int(req.params.id));
    if (!item) return next();
    res.render('admin/policy-form', { layout: 'admin', title: 'Sửa chính sách', values: item, errors: {} });
};

export const updatePolicy = (req, res) => savePolicy(req, res, int(req.params.id));

export const deletePolicy = async (req, res) => {
    await deleteAndRedirect(req, res, () => pageM.deletePolicy(int(req.params.id)), '/admin/policies');
};
