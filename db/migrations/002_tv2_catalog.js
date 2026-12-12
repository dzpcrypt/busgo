// TV2 - Danh mục vận hành (bến, điểm đón/trả, tuyến, sơ đồ ghế, xe) và nội dung
export async function up(knex) {
    await knex.schema.createTable('stations', (t) => {
        t.increments('id');
        t.string('name', 120).notNullable();   // Bến xe Miền Đông
        t.string('city', 60).notNullable();    // TP. Hồ Chí Minh
        t.string('address', 255);
        t.boolean('is_active').notNullable().defaultTo(true);
    });
    // Mỗi bến có nhiều điểm đón/trả khách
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
        t.integer('duration_min').notNullable();   // thời gian chạy dự kiến
        t.integer('base_price').notNullable();     // giá vé mặc định
        t.boolean('is_active').notNullable().defaultTo(true);
    });
    // Sơ đồ ghế: số tầng x số hàng x số cột, ghế đặt mã A01, A02... (tầng dưới), B01... (tầng trên)
    await knex.schema.createTable('seat_layouts', (t) => {
        t.increments('id');
        t.string('name', 80).notNullable();
        t.string('seat_type', 30).notNullable();   // Ghế ngồi / Limousine / Xe 7 chỗ
        t.integer('floors').notNullable().defaultTo(1);
        t.integer('rows').notNullable();
        t.integer('cols').notNullable();
    });
    await knex.schema.createTable('buses', (t) => {
        t.increments('id');
        t.string('plate', 20).notNullable().unique();   // biển số
        t.integer('layout_id').notNullable().references('id').inTable('seat_layouts');
        t.string('amenities', 255);                       // wifi, nước uống, ...
        t.boolean('is_active').notNullable().defaultTo(true);
    });

    // Nội dung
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
        t.integer('discount_percent').notNullable();   // giảm bao nhiêu %
        t.integer('max_discount').notNullable();       // giảm tối đa (đồng)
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
