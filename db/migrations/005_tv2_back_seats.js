// TV2 - Thêm ghế cạnh tài xế và hàng ghế cuối (băng ghế dài cuối xe) cho sơ đồ ghế
export async function up(knex) {
    await knex.schema.alterTable('seat_layouts', (t) => {
        t.integer('front_seats').notNullable().defaultTo(0);  // số ghế cạnh tài xế (xe 7 chỗ), 0 = không có
        t.integer('back_seats').notNullable().defaultTo(0);   // số chỗ ở hàng cuối, 0 = không có
    });
}

export async function down(knex) {
    await knex.schema.alterTable('seat_layouts', (t) => {
        t.dropColumn('front_seats');
        t.dropColumn('back_seats');
    });
}
