// TV5 - Soát vé: tra mã vé và xác nhận lên xe bằng AJAX
const result = document.getElementById('result');
const codeInput = document.getElementById('codeInput');

function escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

async function findTicket(code) {
    const res = await fetch('/api/checkin?code=' + encodeURIComponent(code));
    const data = await res.json();
    if (!data.ok) {
        result.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.message)}</div>`;
        return;
    }
    const t = data.ticket;
    result.innerHTML = `
        <div class="card shadow-sm border-${data.canBoard ? 'success' : 'danger'}">
            <div class="card-body">
                <div class="alert alert-${data.canBoard ? 'success' : 'warning'}">${escapeHtml(data.message)}</div>
                <table class="table table-sm">
                    <tr><th>Mã vé</th><td>${escapeHtml(t.code)}</td></tr>
                    <tr><th>Hành khách</th><td>${escapeHtml(t.passenger)} - ${escapeHtml(t.phone)}</td></tr>
                    <tr><th>Chuyến</th><td>${escapeHtml(t.route)}, ${escapeHtml(t.depart)}</td></tr>
                    <tr><th>Xe / Ghế</th><td>${escapeHtml(t.plate)} / <b>${escapeHtml(t.seat)}</b></td></tr>
                    <tr><th>Mã đặt chỗ</th><td>${escapeHtml(t.booking)}</td></tr>
                </table>
                ${data.canBoard ? `<button class="btn btn-success w-100" id="confirmBtn">Xác nhận lên xe</button>` : ''}
            </div>
        </div>`;
    const btn = document.getElementById('confirmBtn');
    if (btn) btn.addEventListener('click', () => confirmCheckin(t.code));
}

async function confirmCheckin(code) {
    const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
    });
    const data = await res.json();
    result.innerHTML = `<div class="alert alert-${data.ok ? 'success' : 'danger'}">${escapeHtml(data.message)}</div>`;
    codeInput.value = '';
    codeInput.focus();
}

document.getElementById('findForm').addEventListener('submit', (e) => {
    e.preventDefault();
    findTicket(codeInput.value.trim());
});
