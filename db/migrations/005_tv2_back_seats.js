export async function up(knex) {
    await knex.schema.alterTable('seat_layouts', (t) => {
        t.integer('front_seats').notNullable().defaultTo(0);
        t.integer('back_seats').notNullable().defaultTo(0);
    });
}

export async function down(knex) {
    await knex.schema.alterTable('seat_layouts', (t) => {
        t.dropColumn('front_seats');
        t.dropColumn('back_seats');
    });
}
