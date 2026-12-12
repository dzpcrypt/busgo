// TV3 - Chuyến xe
export async function up(knex) {
    await knex.schema.createTable('trips', (t) => {
        t.increments('id');
        t.integer('route_id').notNullable().references('id').inTable('routes');
        t.integer('bus_id').references('id').inTable('buses');
        t.timestamp('depart_at', { useTz: true }).notNullable();
        t.timestamp('arrive_at', { useTz: true }).notNullable();
        t.integer('price').notNullable();
        // scheduled -> open -> departed -> completed; scheduled/open -> cancelled
        t.string('status', 20).notNullable().defaultTo('scheduled');
        t.timestamp('created_at').defaultTo(knex.fn.now());
        t.index(['depart_at']);
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('trips');
}
