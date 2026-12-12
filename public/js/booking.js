// TV4 - Đếm ngược thời gian giữ ghế và kiểm tra mã khuyến mãi bằng AJAX
const timerEl = document.getElementById('holdTimer');

function tick() {
    const left = Math.max(0, Math.floor((new Date(EXPIRES_AT) - Date.now()) / 1000));
    timerEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    if (left === 0) {
        alert('Hết thời gian giữ ghế, vui lòng chọn lại.');
        location.href = '/';
    }
}
if (timerEl && typeof EXPIRES_AT !== 'undefined') {
    tick();
    setInterval(tick, 1000);
}

const promoBtn = document.getElementById('promoBtn');
if (promoBtn) {
    promoBtn.addEventListener('click', async () => {
        const code = document.getElementById('promoInput').value.trim();
        const msg = document.getElementById('promoMsg');
        const amount = document.getElementById('amountText');
        if (!code) return;
        const res = await fetch('/api/promotions/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, total: TOTAL })
        });
        const data = await res.json();
        msg.textContent = data.message;
        msg.className = 'small mt-1 ' + (data.ok ? 'text-success' : 'text-danger');
        const discount = data.ok ? data.discount : 0;
        amount.textContent = (TOTAL - discount).toLocaleString('vi-VN') + 'đ';
    });
}
