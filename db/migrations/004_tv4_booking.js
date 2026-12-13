export async function up(knex) {
    await knex.schema.createTable('bookings', (t) => {
        t.increments('id');
        t.string('code', 10).notNullable().unique();
        t.integer('trip_id').notNullable().references('id').inTable('trips');
        t.integer('user_id').references('id').inTable('users');
        t.string('contact_name', 100);
        t.string('contact_phone', 20);
        t.string('contact_email', 120);
        t.integer('pickup_id').references('id').inTable('pickup_points');
        t.integer('dropoff_id').references('id').inTable('pickup_points');
        t.integer('promotion_id').references('id').inTable('promotions');
        t.integer('total').notNullable();
        t.integer('discount').notNullable().defaultTo(0);
        t.integer('amount').notNullable();
        t.string('status', 20).notNullable().defaultTo('pending');
        t.timestamp('expires_at', { useTz: true });
        t.timestamp('paid_at', { useTz: true });
        t.timestamp('cancelled_at', { useTz: true });
        t.integer('refund_amount');
        t.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    });
    await knex.schema.createTable('tickets', (t) => {
        t.increments('id');
        t.string('code', 12).notNullable().unique();
        t.integer('booking_id').notNullable().references('id').inTable('bookings').onDelete('CASCADE');
        t.integer('trip_id').notNullable().references('id').inTable('trips');
        t.string('seat_code', 5).notNullable();
        t.string('passenger_name', 100);
        t.string('status', 20).notNullable().defaultTo('held');
        t.timestamp('checked_in_at', { useTz: true });
    });
    await knex.raw(`CREATE UNIQUE INDEX tickets_seat_unique ON tickets (trip_id, seat_code)
        WHERE status IN ('held', 'valid', 'checked_in')`);
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('tickets');
    await knex.schema.dropTableIfExists('bookings');
}
