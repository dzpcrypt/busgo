// TV4 - Đặt chỗ và vé (mỗi ghế là một vé)
export async function up(knex) {
    await knex.schema.createTable('bookings', (t) => {
        t.increments('id');
        t.string('code', 10).notNullable().unique();   // mã đặt chỗ, ví dụ DEMO26
        t.integer('trip_id').notNullable().references('id').inTable('trips');
        t.integer('user_id').references('id').inTable('users');   // null = khách vãng lai
        t.string('contact_name', 100);
        t.string('contact_phone', 20);
        t.string('contact_email', 120);
        t.integer('pickup_id').references('id').inTable('pickup_points');
        t.integer('dropoff_id').references('id').inTable('pickup_points');
        t.integer('promotion_id').references('id').inTable('promotions');
        t.integer('total').notNullable();          // tiền vé
        t.integer('discount').notNullable().defaultTo(0);
        t.integer('amount').notNullable();         // số tiền phải trả
        // pending -> paid / expired / cancelled; paid -> cancelled
        t.string('status', 20).notNullable().defaultTo('pending');
        t.timestamp('expires_at', { useTz: true });   // hết hạn giữ ghế
        t.timestamp('paid_at', { useTz: true });
        t.timestamp('cancelled_at', { useTz: true });
        t.integer('refund_amount');
        t.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    });
    await knex.schema.createTable('tickets', (t) => {
        t.increments('id');
        t.string('code', 12).notNullable().unique();   // mã vé in trên QR
        t.integer('booking_id').notNullable().references('id').inTable('bookings').onDelete('CASCADE');
        t.integer('trip_id').notNullable().references('id').inTable('trips');
        t.string('seat_code', 5).notNullable();
        t.string('passenger_name', 100);
        // held -> valid -> checked_in; held -> expired; held/valid -> cancelled
        t.string('status', 20).notNullable().defaultTo('held');
        t.timestamp('checked_in_at', { useTz: true });
    });
    // Chống bán trùng ghế: trong một chuyến, mỗi ghế chỉ có 1 vé còn hiệu lực
    await knex.raw(`CREATE UNIQUE INDEX tickets_seat_unique ON tickets (trip_id, seat_code)
        WHERE status IN ('held', 'valid', 'checked_in')`);
}

export async function down(knex) {
    await knex.schema.dropTableIfExists('tickets');
    await knex.schema.dropTableIfExists('bookings');
}
