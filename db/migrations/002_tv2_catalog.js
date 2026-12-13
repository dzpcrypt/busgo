export async function up(knex) {
    await knex.schema.createTable('stations', (t) => {
        t.increments('id');
        t.string('name', 120).notNullable();
        t.string('city', 60).notNullable();
        t.string('address', 255);
        t.boolean('is_active').notNullable().defaultTo(true);
    });
    await knex.schema.createTable('pickup_points', (t) => {
        t.increments('id');
        t.integer('station_id').notNullable().references('id').inTable('stations').onDelete('RESTRICT');
        t.string('name', 120).notNullable();
        t.string('address', 255);
    });
    await knex.schema.createTable('routes', (t) => {
        t.increments('id');
        t.integer('from_station_id').notNullable().references('id').inTable('stations');
        t.integer('to_station_id').notNullable().references('id').inTable('stations');
        t.integer('distance_km').notNullable();
        t.integer('duration_min').notNullable();
        t.integer('base_price').notNullable();
        t.boolean('is_active').notNullable().defaultTo(true);
    });
    await knex.schema.createTable('seat_layouts', (t) => {
        t.increments('id');
        t.string('name', 80).notNullable();
        t.string('seat_type', 30).notNullable();
        t.integer('floors').notNullable().defaultTo(1);
        t.integer('rows').notNullable();
        t.integer('cols').notNullable();
    });
    await knex.schema.createTable('buses', (t) => {
        t.increments('id');
        t.string('plate', 20).notNullable().unique();
        t.integer('layout_id').notNullable().references('id').inTable('seat_layouts');
        t.string('amenities', 255);
        t.boolean('is_active').notNullable().defaultTo(true);
    });

    await knex.schema.createTable('news', (t) => {
        t.increments('id');
        t.string('title', 200).notNullable();
        t.string('slug', 220).notNullable().unique();
        t.string('summary', 400);
        t.text('content');
        t.string('image', 255);
        t.boolean('is_published').notNullable().defaultTo(true);
        t.timestamp('created_at').defaultTo(knex.fn.now());
    });
    await knex.schema.createTable('promotions', (t) => {
        t.increments('id');
        t.string('code', 30).notNullable().unique();
        t.string('title', 200).notNullable();
        t.integer('discount_percent').notNullable();
        t.integer('max_discount').notNullable();
        t.date('start_date').notNullable();
        t.date('end_date').notNullable();
        t.boolean('is_active').notNullable().defaultTo(true);
    });
    await knex.schema.createTable('faqs', (t) => {
        t.increments('id');
        t.string('question', 255).notNullable();
        t.text('answer').notNullable();
        t.integer('sort_order').defaultTo(0);
    });
    await knex.schema.createTable('policies', (t) => {
        t.increments('id');
        t.string('slug', 80).notNullable().unique();
        t.string('title', 200).notNullable();
        t.text('content');
    });
}

export async function down(knex) {
    for (const table of ['policies', 'faqs', 'promotions', 'news', 'buses',
        'seat_layouts', 'routes', 'pickup_points', 'stations']) {
        await knex.schema.dropTableIfExists(table);
    }
}
