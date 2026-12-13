// TV1 - Bảng người dùng
export async function up(knex) {
    await knex.schema.createTable('users', (t) => {
        t.increments('id');
        t.string('email', 120).notNullable().unique();
        t.string('password', 100).notNullable();   // mật khẩu đã băm bằng bcrypt
        t.string('name', 100).notNullable();
        t.string('phone', 20);
        // 3 vai trò; khách chưa đăng nhập (guest) thì không có tài khoản
        t.string('role', 20).notNullable().defaultTo('customer');
        t.boolean('is_verified').notNullable().defaultTo(false);
        t.boolean('is_locked').notNullable().defaultTo(false);
        t.string('verify_token', 64);   // mã xác thực email
        t.string('reset_token', 64);    // mã đặt lại mật khẩu
        t.timestamp('reset_expires');
        t.timestamp('created_at').defaultTo(knex.fn.now());
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('users');
}
