// TV4 - Dữ liệu mẫu cho cả nhóm. Chạy: npm run seed (xóa dữ liệu cũ rồi tạo lại)
import bcrypt from 'bcryptjs';
import { randomCode } from '../../utils/codes.js';

// Số nguyên ngẫu nhiên từ min đến max
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
// Lấy ngẫu nhiên một phần tử của mảng
const pick = (arr) => arr[randInt(0, arr.length - 1)];

// Ngày giờ: cách hôm nay `days` ngày, lúc `hhmm` (ví dụ '07:30')
const dayAt = (days, hhmm) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(Number(hhmm.slice(0, 2)), Number(hhmm.slice(3, 5)), 0, 0);
    return d;
};

const LAST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Võ', 'Đặng', 'Bùi'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Thanh', 'Ngọc', 'Quốc'];
const FIRST = ['An', 'Bình', 'Châu', 'Dũng', 'Hà', 'Hải', 'Linh', 'Long', 'Mai', 'Nam', 'Phúc', 'Tâm', 'Trang', 'Vy'];
const randomName = () => `${pick(LAST)} ${pick(MIDDLE)} ${pick(FIRST)}`;
const randomPhone = () => '09' + randInt(10000000, 99999999);

export async function seed(knex) {
    // Trong Docker mỗi lần khởi động đều chạy seed: đã có dữ liệu thì giữ nguyên
    if (process.env.SEED_ONLY_IF_EMPTY) {
        const row = await knex('users').count('* as n').first();
        if (Number(row.n) > 0) return console.log('Đã có dữ liệu, bỏ qua seed.');
    }

    // Xóa dữ liệu cũ của mọi bảng và đặt lại id về 1
    await knex.raw(`TRUNCATE tickets, bookings, trips, buses, seat_layouts, route_stops, routes, pickup_points,
        stations, news, promotions, faqs, policies, users RESTART IDENTITY CASCADE`);

    // ===== TV1: tài khoản (mật khẩu được băm bằng bcrypt) =====
    await knex('users').insert([
        { email: 'admin@busgo.vn', password: bcrypt.hashSync('Admin@123', 10), name: 'Quản trị BusGo', phone: '0900000001', role: 'admin', is_verified: true },
        { email: 'staff@busgo.vn', password: bcrypt.hashSync('Staff@123', 10), name: 'Nhân viên Soát Vé', phone: '0900000002', role: 'staff', is_verified: true },
        { email: 'khach@busgo.vn', password: bcrypt.hashSync('Khach@123', 10), name: 'Nguyễn Văn Khách', phone: '0901234567', role: 'customer', is_verified: true }
    ]);
    const customerPassword = bcrypt.hashSync('Khach@123', 10);
    for (let i = 1; i <= 20; i++) {
        await knex('users').insert({ email: `khach${i}@example.com`, password: customerPassword, name: randomName(), phone: randomPhone(), role: 'customer', is_verified: true });
    }

    // ===== TV2: bến xe (id 1..11 theo thứ tự thêm) =====
    await knex('stations').insert([
        { name: 'Bến xe Miền Đông mới', city: 'TP. Hồ Chí Minh', address: '501 Hoàng Hữu Nam, TP. Thủ Đức' },  // 1
        { name: 'Bến xe Miền Tây', city: 'TP. Hồ Chí Minh', address: '395 Kinh Dương Vương, Bình Tân' },         // 2
        { name: 'Bến xe Liên tỉnh Đà Lạt', city: 'Đà Lạt', address: '1 Tô Hiến Thành, Phường 3' },              // 3
        { name: 'Bến xe phía Nam Nha Trang', city: 'Nha Trang', address: '58 Đường 23/10' },                     // 4
        { name: 'Bến xe Vũng Tàu', city: 'Vũng Tàu', address: '192 Nam Kỳ Khởi Nghĩa' },                        // 5
        { name: 'Bến xe Trung tâm Cần Thơ', city: 'Cần Thơ', address: 'QL1A, Hưng Thạnh, Cái Răng' },           // 6
        { name: 'Bến xe Giáp Bát', city: 'Hà Nội', address: 'Km6 Giải Phóng, Hoàng Mai' },                      // 7
        { name: 'Bến xe Mỹ Đình', city: 'Hà Nội', address: '20 Phạm Hùng, Nam Từ Liêm' },                       // 8
        { name: 'Bến xe Niệm Nghĩa', city: 'Hải Phòng', address: '264 Trần Nguyên Hãn, Lê Chân' },              // 9
        { name: 'Bến xe Trung tâm Đà Nẵng', city: 'Đà Nẵng', address: '201 Tôn Đức Thắng, Liên Chiểu' },        // 10
        { name: 'Bến xe phía Nam Huế', city: 'Huế', address: '97 An Dương Vương' },                             // 11
        // Các bến dọc đường, dùng làm điểm dừng của tuyến
        { name: 'Bến xe Bảo Lộc', city: 'Bảo Lộc', address: 'QL20, Phường 2' },                                // 12
        { name: 'Bến xe Phan Thiết', city: 'Phan Thiết', address: '217 Từ Văn Tư' },                           // 13
        { name: 'Bến xe Bà Rịa', city: 'Bà Rịa', address: 'QL51, Phước Trung' },                                 // 14
        { name: 'Bến xe Vĩnh Long', city: 'Vĩnh Long', address: '1E Đinh Tiên Hoàng, Phường 8' },               // 15
        { name: 'Bến xe Hải Dương', city: 'Hải Dương', address: 'Đường Thanh Niên, Hải Tân' },                  // 16
        { name: 'Bến xe Phú Lộc', city: 'Huế', address: 'QL1A, thị trấn Phú Lộc' },                             // 17
        { name: 'Bến xe Vinh', city: 'Vinh', address: '77 Lê Lợi, Hưng Bình' }                                    // 18
    ]);
    // Mỗi bến 2 điểm đón/trả
    const stations = await knex('stations').orderBy('id');
    for (const s of stations) {
        await knex('pickup_points').insert([
            { station_id: s.id, name: `Tại ${s.name}`, address: s.address },
            { station_id: s.id, name: `Văn phòng BusGo ${s.city}`, address: `Trung tâm ${s.city}` }
        ]);
    }

    // Sơ đồ ghế: 3 loại xe phổ biến ở Việt Nam
    // front_seats = ghế cạnh tài xế, back_seats = băng ghế dài cuối xe
    // 1 = xe khách ghế ngồi 28 chỗ (7 hàng, 2 + 2), 2 = limousine 9 chỗ, 3 = xe 7 chỗ (1 tài xế + 6 khách)
    const layouts = [
        { name: 'Xe khách 28 chỗ', seat_type: 'Ghế ngồi', floors: 1, rows: 7, cols: 4, front_seats: 0, back_seats: 0 },
        { name: 'Limousine 9 chỗ', seat_type: 'Limousine', floors: 1, rows: 3, cols: 3, front_seats: 0, back_seats: 0 },
        { name: 'Xe 7 chỗ', seat_type: 'Xe 7 chỗ', floors: 1, rows: 1, cols: 3, front_seats: 1, back_seats: 2 }
    ];
    await knex('seat_layouts').insert(layouts);
    // Danh sách mã ghế của từng sơ đồ (giống busM.seatsOf): A01, A02... tầng trên B01...
    const seatCodesOf = (layout) => {
        const codes = [];
        for (let floor = 1; floor <= layout.floors; floor++) {
            const front = floor === 1 ? layout.front_seats : 0;
            const count = front + layout.rows * layout.cols + layout.back_seats;
            for (let i = 1; i <= count; i++) codes.push((floor === 1 ? 'A' : 'B') + String(i).padStart(2, '0'));
        }
        return codes;
    };

    // Tuyến (cả chiều đi và chiều về) và giờ chạy mỗi ngày
    // [bến đi, bến đến, km, số phút, giá, sơ đồ ghế, các giờ chạy, điểm dừng [bến, số phút sau khi xuất bến]]
    const routeData = [
        [1, 3, 310, 420, 300000, 1, ['07:00', '13:30', '22:00'], [[12, 240]]],
        [1, 4, 430, 540, 280000, 1, ['08:00', '20:30'], [[13, 240]]],
        [1, 5, 100, 150, 180000, 2, ['06:00', '10:00', '15:00'], [[14, 110]]],
        [2, 6, 170, 210, 250000, 3, ['06:30', '12:00', '17:30'], [[15, 140]]],
        [8, 9, 120, 150, 200000, 2, ['07:30', '14:00'], [[16, 80]]],
        [10, 11, 100, 150, 220000, 3, ['08:30', '16:00'], [[17, 70]]],
        [7, 10, 770, 900, 450000, 1, ['18:00'], [[18, 360], [11, 760]]],
        [1, 7, 1700, 2100, 950000, 1, ['06:00', '12:00', '21:30'], [[13, 240], [4, 540], [10, 1080], [11, 1230], [18, 1700]]],   // TP.HCM - Hà Nội (35 tiếng)
        [1, 10, 960, 1080, 550000, 1, ['09:00', '19:00'], [[13, 240], [4, 540]]],             // TP.HCM - Đà Nẵng (18 tiếng)
        [6, 5, 210, 270, 230000, 2, ['07:00', '14:00'], [[2, 120]]],                         // Cần Thơ - Vũng Tàu (limousine)
        [11, 7, 660, 780, 420000, 1, ['17:00'], [[18, 420]]]                                 // Huế - Hà Nội (xe khách, đi đêm)
    ];
    const schedules = [];   // mỗi phần tử: một tuyến + một giờ chạy + một xe riêng
    let busNumber = 0;
    for (const [from, to, km, minutes, price, layoutId, times, stops] of routeData) {
        for (const [a, b] of [[from, to], [to, from]]) {
            const [route] = await knex('routes').insert({
                from_station_id: a, to_station_id: b, distance_km: km, duration_min: minutes, base_price: price
            }, ['id']);
            // Điểm dừng: chiều về thì số phút tính ngược lại (thời gian chạy - số phút chiều đi)
            for (const [stationId, m] of stops) {
                await knex('route_stops').insert({
                    route_id: route.id, station_id: stationId, minutes_from_start: a === from ? m : minutes - m
                });
            }
            for (const t of times) {
                // Tuyến chạy hơn 1 ngày thì cần 2 xe chạy luân phiên (ngày chẵn/ngày lẻ)
                const busCount = minutes > 1200 ? 2 : 1;
                const busIds = [];
                for (let k = 0; k < busCount; k++) {
                    busNumber++;
                    const [bus] = await knex('buses').insert({
                        plate: `51B-${String(100 + busNumber)}.${String(10 + busNumber)}`,
                        layout_id: layoutId,
                        amenities: pick(['Wifi, nước uống, khăn lạnh', 'Wifi, điều hòa, cổng sạc USB', 'Nước uống, chăn đắp'])
                    }, ['id']);
                    busIds.push(bus.id);
                }
                schedules.push({ routeId: route.id, fromStation: a, toStation: b, minutes, price, layoutId, time: t, busIds });
            }
        }
    }

    // ===== TV2: nội dung =====
    await knex('promotions').insert([
        { code: 'CHAOBAN', title: 'Giảm 10% cho lần đặt vé đầu tiên', discount_percent: 10, max_discount: 50000, start_date: dayAt(-30, '00:00'), end_date: dayAt(60, '00:00') },
        { code: 'SINHVIEN', title: 'Sinh viên giảm 15%', discount_percent: 15, max_discount: 40000, start_date: dayAt(-30, '00:00'), end_date: dayAt(90, '00:00') },
        { code: 'TET2027', title: 'Về quê ăn Tết - giảm 20%', discount_percent: 20, max_discount: 100000, start_date: dayAt(-5, '00:00'), end_date: dayAt(80, '00:00') },
        { code: 'CUOITUAN', title: 'Đi cuối tuần giảm 5%', discount_percent: 5, max_discount: 30000, start_date: dayAt(-10, '00:00'), end_date: dayAt(45, '00:00') }
    ]);
    await knex('news').insert([
        { title: 'BusGo mở thêm tuyến Hà Nội - Đà Nẵng', slug: 'busgo-mo-tuyen-ha-noi-da-nang', image: '/imgs/news-1.jpg', summary: 'BusGo chạy tuyến Hà Nội - Đà Nẵng bằng xe khách 28 chỗ.', content: 'BusGo chính thức mở tuyến Hà Nội - Đà Nẵng, khởi hành lúc 18:00 mỗi ngày.\n\nXe đời mới, ghế ngả rộng, có wifi, nước uống và chăn đắp miễn phí.', created_at: dayAt(-3, '09:00') },
        { title: 'Hướng dẫn nhận vé điện tử có mã QR', slug: 'huong-dan-ve-dien-tu-qr', image: '/imgs/news-2.jpg', summary: 'Không cần in vé, chỉ cần đưa mã QR cho nhân viên khi lên xe.', content: 'Sau khi thanh toán, BusGo gửi vé điện tử qua email. Mỗi ghế có một mã QR riêng.\n\nKhi lên xe, bạn đưa mã QR để nhân viên soát vé.', created_at: dayAt(-7, '09:00') },
        { title: 'Ưu đãi sinh viên giảm 15%', slug: 'uu-dai-sinh-vien', image: '/imgs/news-3.jpg', summary: 'Nhập mã SINHVIEN khi đặt vé để được giảm 15%, tối đa 40.000đ.', content: 'Chương trình dành cho sinh viên trên mọi tuyến của BusGo.\n\nNhập mã SINHVIEN ở bước điền thông tin hành khách.', created_at: dayAt(-12, '09:00') }
    ]);
    await knex('faqs').insert([
        { question: 'Ghế được giữ trong bao lâu?', answer: 'Ghế được giữ 10 phút. Sau 10 phút chưa thanh toán, ghế được mở bán lại.', sort_order: 1 },
        { question: 'Hủy vé có được hoàn tiền không?', answer: 'Hủy trước giờ khởi hành ít nhất 24 giờ được hoàn 90%. Nhà xe hủy chuyến thì hoàn 100%.', sort_order: 2 },
        { question: 'Không có tài khoản thì xem vé ở đâu?', answer: 'Vào mục Tra cứu vé, nhập mã đặt chỗ và số điện thoại (hoặc email) đã dùng khi đặt.', sort_order: 3 },
        { question: 'Một lần đặt được bao nhiêu ghế?', answer: 'Mỗi lần đặt được tối đa 6 ghế.', sort_order: 4 }
    ]);
    await knex('policies').insert([
        { slug: 'huy-ve', title: 'Chính sách hủy vé', content: 'Hủy trước giờ khởi hành ít nhất 24 giờ: hoàn 90% số tiền đã thanh toán.\n\nTrong vòng 24 giờ trước giờ khởi hành: không được hủy.\n\nNhà xe hủy chuyến: hoàn 100% số tiền.' },
        { slug: 'hanh-ly', title: 'Quy định hành lý', content: 'Mỗi hành khách được mang 20kg hành lý ký gửi và 7kg hành lý xách tay.\n\nKhông mang chất cháy nổ, hàng cấm lên xe.' },
        { slug: 'bao-mat', title: 'Chính sách bảo mật', content: 'BusGo chỉ dùng thông tin của bạn để đặt vé và liên hệ về chuyến đi.\n\nMật khẩu được băm bằng bcrypt, không ai đọc được mật khẩu gốc.' }
    ]);

    // ===== TV3: chuyến xe từ 7 ngày trước đến hết 30/12 (ít nhất 10 ngày sau) =====
    const now = new Date();
    const dec30 = new Date(now.getFullYear(), 11, 30);
    const lastDay = Math.max(10, Math.ceil((dec30 - now) / (24 * 60 * 60 * 1000)));
    const trips = [];
    for (let day = -7; day <= lastDay; day++) {
        for (const s of schedules) {
            const busId = s.busIds[Math.abs(day) % s.busIds.length];
            const departAt = dayAt(day, s.time);
            const arriveAt = new Date(departAt.getTime() + s.minutes * 60 * 1000);
            let status = 'open';
            if (arriveAt <= now) status = 'completed';
            else if (departAt <= now) status = 'departed';
            const [trip] = await knex('trips').insert({
                route_id: s.routeId, bus_id: busId, depart_at: departAt, arrive_at: arriveAt, price: s.price, status
            }, ['id']);
            trips.push({ ...s, id: trip.id, day, departAt, status });
        }
    }

    // ===== TV4: đặt chỗ mẫu =====
    const customers = await knex('users').where('role', 'customer').orderBy('id');
    const points = await knex('pickup_points').orderBy('id');
    const firstPoint = (stationId) => points.find((p) => p.station_id === stationId).id;

    // Thêm một đặt chỗ đã thanh toán với các ghế cho trước
    const addBooking = async (trip, seats, user, code) => {
        const total = trip.price * seats.length;
        const [booking] = await knex('bookings').insert({
            code: code || randomCode(6), trip_id: trip.id, user_id: user ? user.id : null,
            contact_name: user ? user.name : randomName(), contact_phone: user ? user.phone : randomPhone(),
            contact_email: user ? user.email : null,
            pickup_id: firstPoint(trip.fromStation), dropoff_id: firstPoint(trip.toStation),
            total, amount: total, status: 'paid',
            paid_at: new Date(trip.departAt.getTime() - randInt(1, 5) * 24 * 60 * 60 * 1000)
        }, ['id']);
        // Chuyến đã chạy thì vé coi như đã lên xe
        const ticketStatus = trip.status === 'open' ? 'valid' : 'checked_in';
        for (const seat of seats) {
            await knex('tickets').insert({
                code: randomCode(8), booking_id: booking.id, trip_id: trip.id, seat_code: seat,
                passenger_name: user ? user.name : randomName(), status: ticketStatus
            });
        }
    };

    // Đặt chỗ demo DEMO26 của tài khoản khach@busgo.vn: chuyến TP.HCM -> Đà Lạt 3 ngày sau, ghế A05, A06
    const demoTrip = trips.find((t) => t.day === 3 && t.routeId === 1);
    await addBooking(demoTrip, ['A05', 'A06'], customers[0], 'DEMO26');

    // Các chuyến khác: mỗi chuyến bán ngẫu nhiên khoảng 20% - 60% số ghế
    let count = 1;
    for (const trip of trips) {
        if (trip === demoTrip) continue;
        // Xáo trộn danh sách ghế để ghế đã bán nằm rải rác trên sơ đồ
        const codes = seatCodesOf(layouts[trip.layoutId - 1]).sort(() => Math.random() - 0.5);
        // Chuyến gần bán 20% - 60% ghế, chuyến xa (sau 10 ngày) chỉ bán 0% - 20%
        const rate = trip.day > 10 ? Math.random() * 0.2 : 0.2 + Math.random() * 0.4;
        const target = Math.floor(codes.length * rate);
        let seatIndex = 0;
        while (seatIndex < target) {
            const n = randInt(1, 3);
            const seats = [];
            for (let i = 0; i < n && seatIndex < target; i++) {
                seats.push(codes[seatIndex]);
                seatIndex++;
            }
            const user = Math.random() < 0.5 ? pick(customers) : null;
            await addBooking(trip, seats, user);
            count++;
        }
    }
    console.log(`Đã tạo ${trips.length} chuyến và ${count} đặt chỗ mẫu.`);
}
