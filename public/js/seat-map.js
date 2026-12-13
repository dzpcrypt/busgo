const seatMap = document.getElementById('seatMap');
const selected = new Set();
let status = {};

function render() {
    drawSeatMap(seatMap, { seatType: SEAT_TYPE, cols: COLS, seats: SEATS }, status, selected);
    const list = [...selected];
    document.getElementById('selectedText').textContent = list.length ? list.join(', ') : 'chưa chọn';
    document.getElementById('totalText').textContent = (list.length * PRICE).toLocaleString('vi-VN') + 'đ';
    document.getElementById('seatsInput').value = list.join(',');
    document.getElementById('continueBtn').disabled = list.length === 0;
}

seatMap.addEventListener('click', (e) => {
    const btn = e.target.closest('.seat');
    if (!btn || btn.disabled) return;
    const code = btn.dataset.code;
    if (selected.has(code)) selected.delete(code);
    else if (selected.size >= MAX_SEATS) return alert(`Chỉ được chọn tối đa ${MAX_SEATS} chỗ`);
    else selected.add(code);
    render();
});

async function loadStatus() {
    const res = await fetch(`/api/trips/${TRIP_ID}/seats`);
    if (!res.ok) return;
    status = await res.json();
    for (const code of selected) {
        if (status[code]) selected.delete(code);
    }
    render();
}

loadStatus();
setInterval(loadStatus, 5000);
