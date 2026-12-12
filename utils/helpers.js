// Các helper dùng trong view Handlebars (đăng ký ở server.js)
// Múi giờ đã đặt là Asia/Ho_Chi_Minh ở server.js nên ngày giờ hiển thị đúng giờ Việt Nam

// Tên tiếng Việt và màu (Bootstrap) của các trạng thái
const STATUS = {
    // Trạng thái chuyến
    scheduled: ['Lên lịch', 'secondary'],
    open: ['Mở bán', 'success'],
    departed: ['Đã xuất bến', 'primary'],
    completed: ['Hoàn thành', 'dark'],
    cancelled: ['Đã hủy', 'danger'],
    // Trạng thái đặt chỗ
    pending: ['Chờ thanh toán', 'warning'],
    paid: ['Đã thanh toán', 'success'],
    expired: ['Hết hạn', 'secondary'],
    // Trạng thái vé
    held: ['Đang giữ', 'warning'],
    valid: ['Còn hiệu lực', 'success'],
    checked_in: ['Đã lên xe', 'primary'],
    // Vai trò
    customer: ['Khách hàng', 'info'],
    staff: ['Nhân viên', 'primary'],
    admin: ['Quản trị', 'danger']
};

export const statusText = (s) => (STATUS[s] ? STATUS[s][0] : s);
export const statusColor = (s) => (STATUS[s] ? STATUS[s][1] : 'secondary');

// 150000 -> "150.000đ"
export const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
// Ngày: "20/12/2026", giờ: "07:00"
export const date = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');
export const time = (d) => (d ? new Date(d).toTimeString().slice(0, 5) : '');
export const datetime = (d) => (d ? time(d) + ' ' + date(d) : '');
// 330 -> "5 giờ 30 phút"
export const duration = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return (h > 0 ? h + ' giờ ' : '') + (m > 0 ? m + ' phút' : '');
};

// Ảnh của từng thành phố (file trong public/imgs/cities, nguồn ghi ở public/imgs/nguon-anh.txt)
const CITY_IMG = {
    'TP. Hồ Chí Minh': 'ho-chi-minh',
    'Hà Nội': 'ha-noi',
    'Đà Nẵng': 'da-nang',
    'Cần Thơ': 'can-tho',
    'Hải Phòng': 'hai-phong',
    'Đà Lạt': 'da-lat',
    'Nha Trang': 'nha-trang',
    'Vũng Tàu': 'vung-tau',
    'Huế': 'hue'
};
// "Đà Lạt" -> "/imgs/cities/da-lat.jpg" (thành phố chưa có ảnh thì dùng ảnh bìa)
export const cityImg = (city) => (CITY_IMG[city] ? '/imgs/cities/' + CITY_IMG[city] + '.jpg' : '/imgs/cover.jpg');

export default {
    statusText, statusColor, money, date, time, datetime, duration, cityImg,
    eq: (a, b) => a == b,
    or: (a, b) => a || b,
    gt: (a, b) => a > b,
    // Nối chuỗi, ví dụ (concat "/admin/stations/" id)
    concat: (...args) => args.slice(0, -1).join(''),
    // Đưa dữ liệu từ server xuống JavaScript trong trang
    // (đổi dấu < để chuỗi "</script>" trong dữ liệu không phá vỡ thẻ script)
    json: (obj) => JSON.stringify(obj ?? null).replaceAll('<', '\\u003c'),
    // Ngày dạng YYYY-MM-DD (cho link và ô <input type="date">)
    inputDate: (d) => (d ? new Date(d).toLocaleDateString('en-CA') : '')
};
