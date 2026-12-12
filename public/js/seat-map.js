// TV4 - Trang chọn ghế: vẽ sơ đồ (seat-draw.js), chọn ghế và cập nhật trạng thái ghế bằng AJAX
const seatMap = document.getElementById('seatMap');
const selected = new Set();
let status = {};   // { A01: 'sold', A02: 'held' }

function render() {
    drawSeatMap(seatMap, { seatType: SEAT_TYPE, cols: COLS, seats: SEATS }, status, selected);
    const list = [...selected];
    document.getElementById('selectedText').textContent = list.length ? list.join(', ') : 'chưa chọn';
    document.getElementById('totalText').textContent = (list.length * PRICE).toLocaleString('vi-VN') + 'đ';
    document.getElementById('seatsInput').value = list.join(',');
    document.getElementById('continueBtn').disabled = list.length === 0;
}

// Bấm vào ghế: chọn hoặc bỏ chọn
seatMap.addEventListener('click', (e) => {
    const btn = e.target.closest('.seat');
    if (!btn || btn.disabled) return;
    const code = btn.dataset.code;
    if (selected.has(code)) selected.delete(code);
    else if (selected.size >= MAX_SEATS) return alert(`Chỉ được chọn tối đa ${MAX_SEATS} chỗ`);
    else selected.add(code);
    render();
});

// Lấy trạng thái ghế mới nhất từ server
async function loadStatus() {
    const res = await fetch(`/api/trips/${TRIP_ID}/seats`);
    if (!res.ok) return;
    status = await res.json();
    // Ghế mình đang chọn mà người khác vừa giữ thì bỏ chọn
    for (const code of selected) {
        if (status[code]) selected.delete(code);
    }
    render();
}

loadStatus();
setInterval(loadStatus, 5000);
