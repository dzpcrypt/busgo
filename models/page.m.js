// TV2 - Model câu hỏi thường gặp (faqs) và chính sách (policies)
import db from './db.js';

export default {
    allFaqs: async () => await db('faqs').orderBy(['sort_order', 'id']),
    oneFaq: async (id) => await db('faqs').where({ id }).first(),
    addFaq: async (faq) => await db('faqs').insert(faq),
    updateFaq: async (id, faq) => await db('faqs').where({ id }).update(faq),
    deleteFaq: async (id) => await db('faqs').where({ id }).del(),

    allPolicies: async () => await db('policies').orderBy('id'),
    onePolicy: async (id) => await db('policies').where({ id }).first(),
    policyBySlug: async (slug) => await db('policies').where({ slug }).first(),
    addPolicy: async (policy) => await db('policies').insert(policy),
    updatePolicy: async (id, policy) => await db('policies').where({ id }).update(policy),
    deletePolicy: async (id) => await db('policies').where({ id }).del()
};
