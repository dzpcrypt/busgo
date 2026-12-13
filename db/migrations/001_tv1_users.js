export async function up(knex) {
    await knex.schema.createTable('users', (t) => {
        t.increments('id');
        t.string('email', 120).notNullable().unique();
        t.string('password', 100).notNullable();
        t.string('name', 100).notNullable();
        t.string('phone', 20);
        t.string('role', 20).notNullable().defaultTo('customer');
        t.boolean('is_verified').notNullable().defaultTo(false);
        t.boolean('is_locked').notNullable().defaultTo(false);
        t.string('verify_token', 64);
        t.string('reset_token', 64);
        t.timestamp('reset_expires');
        t.timestamp('created_at').defaultTo(knex.fn.now());
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('users');
}
