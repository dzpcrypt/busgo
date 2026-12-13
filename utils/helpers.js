const STATUS = {
    scheduled: ['Lên lịch', 'secondary'],
    open: ['Mở bán', 'success'],
    departed: ['Đã xuất bến', 'primary'],
    completed: ['Hoàn thành', 'dark'],
    cancelled: ['Đã hủy', 'danger'],
    pending: ['Chờ thanh toán', 'warning'],
    paid: ['Đã thanh toán', 'success'],
    expired: ['Hết hạn', 'secondary'],
    held: ['Đang giữ', 'warning'],
    valid: ['Còn hiệu lực', 'success'],
    checked_in: ['Đã lên xe', 'primary'],
    customer: ['Khách hàng', 'info'],
    staff: ['Nhân viên', 'primary'],
    admin: ['Quản trị', 'danger']
};

export const statusText = (s) => (STATUS[s] ? STATUS[s][0] : s);
export const statusColor = (s) => (STATUS[s] ? STATUS[s][1] : 'secondary');

export const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
export const date = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');
export const time = (d) => (d ? new Date(d).toTimeString().slice(0, 5) : '');
export const datetime = (d) => (d ? time(d) + ' ' + date(d) : '');
export const duration = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return (h > 0 ? h + ' giờ ' : '') + (m > 0 ? m + ' phút' : '');
};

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
export const cityImg = (city) => (CITY_IMG[city] ? '/imgs/cities/' + CITY_IMG[city] + '.jpg' : '/imgs/cover.jpg');

export default {
    statusText, statusColor, money, date, time, datetime, duration, cityImg,
    eq: (a, b) => a == b,
    or: (a, b) => a || b,
    gt: (a, b) => a > b,
    concat: (...args) => args.slice(0, -1).join(''),
    json: (obj) => JSON.stringify(obj ?? null).replaceAll('<', '\\u003c'),
    inputDate: (d) => (d ? new Date(d).toLocaleDateString('en-CA') : '')
};
