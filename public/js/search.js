// TV3 - Trang tìm chuyến: tải chuyến bằng AJAX, lọc và sắp xếp bằng JavaScript,
// bấm "Chọn chỗ" thì mở sơ đồ ghế ngay trong thẻ chuyến
const filtersForm = document.getElementById('filters');
const results = document.getElementById('results');
const resultCount = document.getElementById('resultCount');
let allTrips = [];        // các chuyến trong ngày lấy từ server
let sortBy = 'time';
let openTrip = null;      // chuyến đang mở phần chọn chỗ: { id, data, status, selected }

// Đổi ký tự đặc biệt trước khi chèn vào innerHTML (chống XSS)
function escapeHtml(value) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value ?? '').replace(/[&<>"']/g, (c) => map[c]);
}
const money = (n) => Number(n).toLocaleString('vi-VN') + 'đ';
const time = (d) => new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
const duration = (min) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
const hourOf = (d) => Number(new Date(d).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Ho_Chi_Minh' })) % 24;
// Số ngày chênh giữa giờ đến và giờ đi (để ghi "+1 ngày")
const ymd = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
const dayDiff = (a, b) => Math.round((new Date(ymd(b)) - new Date(ymd(a))) / 86400000);

// ===== Lọc và sắp xếp =====
function getFilters() {
    const data = new FormData(filtersForm);
    return {
        slots: data.getAll('slot'),
        types: data.getAll('type'),
        minPrice: Number(data.get('minPrice')) || 0,
        maxPrice: Number(data.get('maxPrice')) || Infinity,
        minSeats: Number(data.get('minSeats')) || 0
    };
}

function slotOf(trip) {
    const h = hourOf(trip.depart_at);
    if (h < 6) return 'early';
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
}

function filteredTrips() {
    const f = getFilters();
    const list = allTrips.filter((t) =>
        (f.slots.length === 0 || f.slots.includes(slotOf(t))) &&
        (f.types.length === 0 || f.types.includes(t.seat_type)) &&
        t.price >= f.minPrice && t.price <= f.maxPrice &&
        t.seats_left >= f.minSeats);
    if (sortBy === 'time') list.sort((a, b) => new Date(a.depart_at) - new Date(b.depart_at));
    if (sortBy === 'price') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'seats') list.sort((a, b) => b.seats_left - a.seats_left);
    if (sortBy === 'arrive') list.sort((a, b) => new Date(a.arrive_at) - new Date(b.arrive_at));
    return list;
}

// ===== Vẽ danh sách =====
function tripCard(t) {
    const full = t.seats_left <= 0;
    const isOpen = openTrip && openTrip.id === t.id;
    const plusDay = dayDiff(t.depart_at, t.arrive_at);
    return `
    <div class="card shadow-sm mb-3 trip-card ${isOpen ? 'border-brand' : ''}" data-id="${t.id}">
        <div class="card-body">
            <div class="row align-items-center g-3">
                <div class="col-md-5">
                    <div class="d-flex align-items-center gap-3">
                        <div>
                            <div class="fs-4 fw-bold">${time(t.depart_at)}</div>
                            <div class="small text-muted">${escapeHtml(t.from_name)}</div>
                        </div>
                        <div class="text-muted small text-center flex-grow-1">${duration(t.duration_min)}<hr class="my-1"></div>
                        <div class="text-end">
                            <div class="fs-4 fw-bold">${time(t.arrive_at)}
                                ${plusDay > 0 ? `<small class="text-brand fs-6">+${plusDay} ngày</small>` : ''}</div>
                            <div class="small text-muted">${escapeHtml(t.to_name)}</div>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <span class="badge text-bg-light border">${escapeHtml(t.layout_name)}</span>
                    <span class="badge text-bg-success bg-opacity-75">Hủy miễn phí trước 24h</span>
                    <div class="small text-muted mt-1">${escapeHtml(t.amenities)}</div>
                    <div class="small mt-1 ${t.seats_left < 5 ? 'text-danger' : 'text-success'}">Còn ${t.seats_left} chỗ trống</div>
                </div>
                <div class="col-md-3 text-md-end">
                    <div class="fs-5 fw-bold text-brand">${money(t.price)}</div>
                    <a href="/trips/${t.id}" class="btn btn-sm btn-outline-secondary mt-1">Chi tiết</a>
                    ${full ? '<button class="btn btn-sm btn-secondary mt-1" disabled>Hết chỗ</button>'
                           : `<button type="button" class="btn btn-sm ${isOpen ? 'btn-secondary' : 'btn-brand'} mt-1 open-btn">${isOpen ? 'Đóng' : 'Chọn chỗ'}</button>`}
                </div>
            </div>
        </div>
        ${isOpen ? bookingPanel(t) : ''}
    </div>`;
}

// Phần mở rộng trong thẻ chuyến: 4 tab
function bookingPanel(t) {
    const data = openTrip.data;
    if (!data) return '<div class="card-footer text-center py-4"><div class="spinner-border text-warning"></div></div>';
    const points = (list) => list.map((p) => `<li>${escapeHtml(p.name)} - ${escapeHtml(p.address)}</li>`).join('');
    return `
    <div class="card-footer bg-body p-0">
        <ul class="nav nav-tabs px-3 pt-2">
            <li class="nav-item"><button type="button" class="nav-link active" data-tab="seat">Chọn chỗ</button></li>
            <li class="nav-item"><button type="button" class="nav-link" data-tab="points">Điểm đón, trả</button></li>
            <li class="nav-item"><button type="button" class="nav-link" data-tab="policy">Chính sách</button></li>
            <li class="nav-item"><button type="button" class="nav-link" data-tab="amenity">Tiện ích</button></li>
        </ul>
        <div class="p-3" data-pane="seat">
            <div class="row g-4">
                <div class="col-xl-8">
                    <div class="seat-legend small d-flex flex-wrap gap-3 mb-3">
                        <span><span class="legend-box"></span> Còn trống</span>
                        <span><span class="legend-box selected"></span> Đang chọn</span>
                        <span><span class="legend-box held"></span> Đang giữ</span>
                        <span><span class="legend-box sold"></span> Đã bán</span>
                    </div>
                    <div class="seat-map" id="inlineSeatMap"></div>
                </div>
                <div class="col-xl-4">
                    <form method="post" action="/trips/${t.id}/seats">
                        <div class="d-flex justify-content-between"><span class="text-muted">Chỗ đã chọn</span><b id="inlineSelected">chưa chọn</b></div>
                        <div class="d-flex justify-content-between fs-5 mt-2"><span>Tổng tiền</span><b class="text-brand" id="inlineTotal">0đ</b></div>
                        <input type="hidden" name="seats" id="inlineSeats">
                        <button class="btn btn-brand w-100 mt-3" id="inlineContinue" disabled>Tiếp tục</button>
                        <div class="small text-muted mt-2">Tối đa ${MAX_SEATS} chỗ. Ghế được giữ 10 phút, điểm đón và trả chọn ở bước sau.</div>
                    </form>
                </div>
            </div>
        </div>
        <div class="p-3 d-none" data-pane="points">
            <div class="row small">
                <div class="col-md-6"><b>Điểm đón</b><ul class="mb-0">${points(data.pickups)}</ul></div>
                <div class="col-md-6"><b>Điểm trả</b><ul class="mb-0">${points(data.dropoffs)}</ul></div>
            </div>
        </div>
        <div class="p-3 d-none small" data-pane="policy">
            <ul class="mb-0">
                <li>Hủy trước giờ khởi hành ít nhất 24 giờ: hoàn 90% tiền vé.</li>
                <li>Trong vòng 24 giờ trước giờ khởi hành: không hủy được.</li>
                <li>Nhà xe hủy chuyến: hoàn 100% tiền vé.</li>
                <li>Mỗi khách mang tối đa 20kg hành lý ký gửi và 7kg xách tay.</li>
            </ul>
        </div>
        <div class="p-3 d-none small" data-pane="amenity">${escapeHtml(t.amenities) || 'Chưa có thông tin.'}</div>
    </div>`;
}

// Vẽ lại sơ đồ ghế và phần tổng tiền của chuyến đang mở
function renderSeats() {
    const box = document.getElementById('inlineSeatMap');
    if (!box || !openTrip.data) return;
    drawSeatMap(box, openTrip.data, openTrip.status, openTrip.selected);
    const list = [...openTrip.selected];
    const trip = allTrips.find((t) => t.id === openTrip.id);
    document.getElementById('inlineSelected').textContent = list.length ? list.join(', ') : 'chưa chọn';
    document.getElementById('inlineTotal').textContent = money(list.length * trip.price);
    document.getElementById('inlineSeats').value = list.join(',');
    document.getElementById('inlineContinue').disabled = list.length === 0;
}

// Link sang ngày hôm sau, dùng khi không còn chuyến nào trong ngày đang xem
function nextDayLink() {
    const d = new Date(SEARCH.date + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    const ymd = d.toLocaleDateString('en-CA');
    const params = new URLSearchParams({ from: SEARCH.from, to: SEARCH.to, date: ymd });
    return `<a href="/trips/search?${params}" class="btn btn-sm btn-brand ms-2">Xem ngày ${d.toLocaleDateString('vi-VN')}</a>`;
}

function render() {
    const trips = filteredTrips();
    resultCount.textContent = `Tìm thấy ${trips.length} chuyến`;
    let empty = '<div class="alert alert-light border">Không có chuyến phù hợp. Hãy thử ngày khác hoặc bỏ bớt bộ lọc.</div>';
    if (allTrips.length === 0) {
        // Cả ngày không còn chuyến nào (không phải do bộ lọc) thì gợi ý xem ngày hôm sau
        empty = `<div class="alert alert-light border">Ngày này đã hết chuyến.${nextDayLink()}</div>`;
    }
    results.innerHTML = trips.length ? trips.map(tripCard).join('') : empty;
    if (openTrip) renderSeats();
}

// Tóm tắt tuyến: giá thấp nhất - cao nhất, số chuyến, quãng đường, thời gian
function renderSummary() {
    const box = document.getElementById('routeSummary');
    if (allTrips.length === 0) return box.classList.add('d-none');
    const prices = allTrips.map((t) => t.price);
    const min = Math.min(...prices), max = Math.max(...prices);
    document.getElementById('sumPrice').textContent = min === max ? money(min) : `${money(min)} - ${money(max)}`;
    document.getElementById('sumCount').textContent = `${allTrips.length} chuyến`;
    document.getElementById('sumDistance').textContent = `${allTrips[0].distance_km} km`;
    document.getElementById('sumDuration').textContent = duration(allTrips[0].duration_min);
    box.classList.remove('d-none');
}

// ===== Tải dữ liệu =====
async function loadTrips() {
    results.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-warning"></div></div>';
    const res = await fetch('/api/trips?' + new URLSearchParams(SEARCH));
    if (!res.ok) {
        results.innerHTML = '<div class="alert alert-danger">Không tải được danh sách chuyến.</div>';
        return;
    }
    allTrips = await res.json();
    renderSummary();
    render();
}

// Mở phần chọn chỗ: tải sơ đồ ghế và trạng thái ghế của chuyến
async function openBooking(id) {
    openTrip = { id, data: null, status: {}, selected: new Set() };
    render();
    const [layoutRes, statusRes] = await Promise.all([fetch(`/api/trips/${id}/layout`), fetch(`/api/trips/${id}/seats`)]);
    if (!layoutRes.ok || !statusRes.ok) {
        openTrip = null;
        render();
        return alert('Chuyến này hiện không mở bán.');
    }
    openTrip.data = await layoutRes.json();
    openTrip.status = await statusRes.json();
    render();
}

// Cập nhật trạng thái ghế liên tục: mỗi 5 giây tải lại ghế của chuyến đang mở.
// Ghế mình đang chọn mà vừa bị người khác giữ thì bỏ chọn và báo cho khách.
async function refreshSeats() {
    if (!openTrip || !openTrip.data) return;
    const id = openTrip.id;
    const res = await fetch(`/api/trips/${id}/seats`);
    if (!res.ok || !openTrip || openTrip.id !== id) return;
    openTrip.status = await res.json();
    const taken = [...openTrip.selected].filter((code) => openTrip.status[code]);
    taken.forEach((code) => openTrip.selected.delete(code));
    renderSeats();
    if (taken.length) alert(`Ghế ${taken.join(', ')} vừa có người khác chọn, bạn hãy chọn ghế khác.`);
}
setInterval(refreshSeats, 5000);

// ===== Sự kiện =====
results.addEventListener('click', (e) => {
    const card = e.target.closest('.trip-card');
    if (!card) return;
    const id = Number(card.dataset.id);

    if (e.target.closest('.open-btn')) {
        if (openTrip && openTrip.id === id) { openTrip = null; render(); }
        else openBooking(id);
        return;
    }
    // Chuyển tab
    const tab = e.target.closest('[data-tab]');
    if (tab) {
        card.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b === tab));
        card.querySelectorAll('[data-pane]').forEach((p) => p.classList.toggle('d-none', p.dataset.pane !== tab.dataset.tab));
        return;
    }
    // Chọn / bỏ chọn ghế
    const seat = e.target.closest('.seat');
    if (seat && !seat.disabled && openTrip) {
        const code = seat.dataset.code;
        if (openTrip.selected.has(code)) openTrip.selected.delete(code);
        else if (openTrip.selected.size >= MAX_SEATS) return alert(`Chỉ được chọn tối đa ${MAX_SEATS} chỗ`);
        else openTrip.selected.add(code);
        renderSeats();
    }
});

// Bấm nút sắp xếp
document.getElementById('sortBar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sort]');
    if (!btn) return;
    sortBy = btn.dataset.sort;
    document.querySelectorAll('#sortBar [data-sort]').forEach((b) => {
        b.classList.toggle('btn-brand', b === btn);
        b.classList.toggle('btn-outline-secondary', b !== btn);
    });
    render();
});

// Đổi bộ lọc là lọc lại ngay; nút "Xóa lọc" (reset) cũng vậy
filtersForm.addEventListener('input', render);
filtersForm.addEventListener('reset', () => setTimeout(render, 0));

if (SEARCH.from && SEARCH.to) loadTrips();
else resultCount.textContent = 'Chọn nơi xuất phát, nơi đến rồi bấm "Tìm kiếm".';
