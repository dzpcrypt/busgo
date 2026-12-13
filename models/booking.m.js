import db from './db.js';
import { randomCode } from '../utils/codes.js';

export const HOLD_MINUTES = 10;
export const MAX_SEATS = 6;
export const REFUND_PERCENT = 90;

const bookingQuery = () => db('bookings as bk')
    .join('trips as t', 't.id', 'bk.trip_id')
    .join('routes as r', 'r.id', 't.route_id')
    .join('stations as a', 'a.id', 'r.from_station_id')
    .join('stations as b', 'b.id', 'r.to_station_id')
    .leftJoin('buses as bus', 'bus.id', 't.bus_id')
    .leftJoin('pickup_points as pu', 'pu.id', 'bk.pickup_id')
    .leftJoin('pickup_points as dr', 'dr.id', 'bk.dropoff_id')
    .leftJoin('promotions as pr', 'pr.id', 'bk.promotion_id')
    .select('bk.*', 't.depart_at', 't.arrive_at', 't.price',
        'a.id as from_station_id', 'a.name as from_name', 'a.city as from_city',
        'b.id as to_station_id', 'b.name as to_name', 'b.city as to_city',
        'bus.plate', 'pu.name as pickup_name', 'dr.name as dropoff_name', 'pr.code as promo_code');

const bookingM = {
    one: async (code) => await bookingQuery().where('bk.code', String(code).toUpperCase()).first(),
    tickets: async (bookingId) => await db('tickets').where('booking_id', bookingId).orderBy('seat_code'),

    seatStatus: async (tripId) => {
        await bookingM.expireOld();
        const rows = await db('tickets').where('trip_id', tripId)
            .whereIn('status', ['held', 'valid', 'checked_in']).select('seat_code', 'status');
        const result = {};
        for (const row of rows) {
            result[row.seat_code] = row.status === 'held' ? 'held' : 'sold';
        }
        return result;
    },

    hold: async (trip, seatCodes, userId) => {
        const code = randomCode(6);
        try {
            await db.transaction(async (trx) => {
                const [booking] = await trx('bookings').insert({
                    code,
                    trip_id: trip.id,
                    user_id: userId || null,
                    total: trip.price * seatCodes.length,
                    amount: trip.price * seatCodes.length,
                    status: 'pending',
                    expires_at: new Date(Date.now() + HOLD_MINUTES * 60 * 1000)
                }, ['id']);
                for (const seat of seatCodes) {
                    await trx('tickets').insert({
                        code: randomCode(8), booking_id: booking.id, trip_id: trip.id, seat_code: seat, status: 'held'
                    });
                }
            });
        } catch (err) {
            if (err.code === '23505') return { error: 'Có ghế vừa được người khác chọn, vui lòng chọn ghế khác.' };
            throw err;
        }
        return { code };
    },

    saveInfo: async (booking, info, names, promo, discount) => {
        await db.transaction(async (trx) => {
            await trx('bookings').where('id', booking.id).update({
                ...info,
                promotion_id: promo ? promo.id : null,
                discount,
                amount: booking.total - discount
            });
            for (const ticketId in names) {
                await trx('tickets').where({ id: ticketId, booking_id: booking.id })
                    .update({ passenger_name: names[ticketId] });
            }
        });
    },

    markPaid: async (booking) => {
        await db.transaction(async (trx) => {
            await trx('bookings').where('id', booking.id).update({ status: 'paid', paid_at: new Date() });
            await trx('tickets').where('booking_id', booking.id).update({ status: 'valid' });
        });
    },

    cancel: async (booking) => {
        if (booking.status !== 'pending' && booking.status !== 'paid') {
            return { error: 'Đặt chỗ này không thể hủy.' };
        }
        let refund = 0;
        if (booking.status === 'paid') {
            const hoursLeft = (booking.depart_at - new Date()) / (60 * 60 * 1000);
            if (hoursLeft < 24) return { error: 'Chỉ được hủy vé trước giờ khởi hành ít nhất 24 giờ.' };
            refund = Math.round(booking.amount * REFUND_PERCENT / 100);
        }
        await db.transaction(async (trx) => {
            await trx('bookings').where('id', booking.id)
                .update({ status: 'cancelled', cancelled_at: new Date(), refund_amount: refund });
            await trx('tickets').where('booking_id', booking.id).update({ status: 'cancelled' });
        });
        return { refund };
    },

    cancelByTrip: async (trx, tripId) => {
        await trx('bookings').where({ trip_id: tripId, status: 'paid' })
            .update({ status: 'cancelled', cancelled_at: new Date(), refund_amount: trx.ref('amount') });
        await trx('bookings').where({ trip_id: tripId, status: 'pending' })
            .update({ status: 'cancelled', cancelled_at: new Date(), refund_amount: 0 });
        await trx('tickets').where('trip_id', tripId).whereIn('status', ['held', 'valid'])
            .update({ status: 'cancelled' });
    },

    expireOld: async () => {
        const ids = await db('bookings').where('status', 'pending').where('expires_at', '<', new Date()).pluck('id');
        if (ids.length === 0) return;
        await db('bookings').whereIn('id', ids).update({ status: 'expired' });
        await db('tickets').whereIn('booking_id', ids).update({ status: 'expired' });
    },

    lookup: async (code, contact) => await bookingQuery()
        .where('bk.code', String(code).toUpperCase())
        .where((w) => w.where('bk.contact_phone', contact).orWhere('bk.contact_email', String(contact).toLowerCase()))
        .first(),

    byUser: async (userId) => await bookingQuery().where('bk.user_id', userId).orderBy('bk.created_at', 'desc'),

    adminList: async ({ q, status, date, page, pageSize }) => {
        const query = bookingQuery();
        if (q) {
            query.where((w) => w.whereILike('bk.code', `%${q}%`)
                .orWhereILike('bk.contact_phone', `%${q}%`).orWhereILike('bk.contact_name', `%${q}%`));
        }
        if (status) query.where('bk.status', status);
        if (date) {
            const start = new Date(`${date}T00:00:00`);
            const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
            query.where('bk.created_at', '>=', start).where('bk.created_at', '<', end);
        }
        const totalRow = await query.clone().clearSelect().count('bk.id as total').first();
        const bookings = await query.clone().orderBy('bk.id', 'desc').limit(pageSize).offset((page - 1) * pageSize);
        return { bookings, total: Number(totalRow.total) };
    }
};

export default bookingM;
