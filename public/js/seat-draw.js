// TV4 - Vẽ sơ đồ ghế dạng icon chiếc ghế (dùng chung cho trang chọn ghế và trang tìm chuyến)

// Icon ghế ngồi: lưng ghế, mặt ghế và 2 tay vịn
const SEAT_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true">
    <rect x="9" y="3" width="22" height="20" rx="5"/><rect x="6" y="22" width="28" height="12" rx="4"/>
    <rect x="2" y="17" width="5" height="17" rx="2.5"/><rect x="33" y="17" width="5" height="17" rx="2.5"/></svg>`;
const WHEEL_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M3.5 10.5h6M14.5 10.5h6M12 14.5v6"/></svg>`;

// Có lối đi sau cột col không?
// Xe 7 chỗ: không có lối đi. Loại khác chia đôi: 4 cột là 2 + 2, 3 cột (limousine) là 1 + 2.
function hasAisleAfter(col, cols, seatType) {
    if (seatType === 'Xe 7 chỗ') return false;
    return col === Math.floor(cols / 2);
}

function seatButton(seat, icon, status, selected) {
    const state = status[seat.code] || (selected.has(seat.code) ? 'selected' : '');
    const names = { sold: 'đã bán', held: 'đang giữ', selected: 'đang chọn', '': 'còn trống' };
    return `<button type="button" class="seat ${state} ${seat.back ? 'back' : ''}" data-code="${seat.code}"
        ${status[seat.code] ? 'disabled' : ''} aria-label="Chỗ ${seat.code} ${names[state]}">${icon}<span>${seat.code}</span></button>`;
}

// Vẽ sơ đồ vào thẻ box
// data = { seatType, cols, seats: [{ code, floor, row, col, back }] }
// status = { A01: 'sold', A02: 'held' }, selected = Set các ghế đang chọn
function drawSeatMap(box, data, status, selected) {
    const icon = SEAT_ICON;
    const floors = [...new Set(data.seats.map((s) => s.floor))];
    box.innerHTML = floors.map((floor) => {
        const seats = data.seats.filter((s) => s.floor === floor);
        const frontSeats = seats.filter((s) => s.front);   // ghế cạnh tài xế (xe 7 chỗ)
        const rows = [...new Set(seats.filter((s) => !s.front).map((s) => s.row))];
        let front = '<div class="bus-front">Đầu xe</div>';
        if (floor === 1 && frontSeats.length > 0) {
            front = `<div class="bus-front"><span>${WHEEL_ICON} Tài xế</span>${frontSeats.map((s) => seatButton(s, icon, status, selected)).join('')}</div>`;
        } else if (floor === 1) {
            front = `<div class="bus-front"><span>${WHEEL_ICON} Tài xế</span><span>Cửa lên <i class="bi bi-door-open"></i></span></div>`;
        }
        const rowsHtml = rows.map((row) => {
            const cells = seats.filter((s) => !s.front && s.row === row).map((s) => {
                const aisle = !s.back && hasAisleAfter(s.col, data.cols, data.seatType) ? '<span class="aisle"></span>' : '';
                return seatButton(s, icon, status, selected) + aisle;
            });
            return `<div class="bus-row">${cells.join('')}</div>`;
        }).join('');
        const title = floors.length > 1 ? `<div class="fw-semibold small mb-2">Tầng ${floor === 1 ? 'dưới' : 'trên'}</div>` : '';
        return `<div class="text-center">${title}<div class="bus-body">${front}${rowsHtml}</div></div>`;
    }).join('');
}
