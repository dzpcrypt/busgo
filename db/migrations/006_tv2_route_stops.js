export async function up(knex) {
    await knex.schema.createTable('route_stops', (t) => {
        t.increments('id');
        t.integer('route_id').notNullable().references('id').inTable('routes').onDelete('CASCADE');
        t.integer('station_id').notNullable().references('id').inTable('stations');
        t.integer('minutes_from_start').notNullable();
        t.unique(['route_id', 'station_id']);
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('route_stops');
}
