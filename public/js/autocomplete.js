// TV3 - Ô chọn điểm đi/đến có gợi ý (autocomplete)
// Bấm vào ô: hiện đủ danh sách thành phố như ô chọn bình thường.
// Gõ chữ: danh sách chỉ còn các thành phố có chứa chữ đó (gõ không dấu vẫn ra, VD "da" -> Đà Lạt, Đà Nẵng).
// Thẻ <select> gốc vẫn giữ (ẩn đi) để gửi form như cũ.

// Bỏ dấu tiếng Việt: "Đà Lạt" -> "da lat"
const removeAccents = (s) => s.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

document.querySelectorAll('select.place-select').forEach((select) => {
    // Lấy danh sách thành phố từ các <option> (bỏ dòng "-- Chọn ... --")
    const cities = [...select.options].filter((o) => o.value).map((o) => o.value);

    // Tạo ô nhập + khung danh sách gợi ý (dùng class dropdown của Bootstrap)
    const box = document.createElement('div');
    box.className = 'position-relative';
    const input = document.createElement('input');
    input.className = 'form-select';
    input.placeholder = select.options[0].text;
    input.autocomplete = 'off';
    input.required = true;
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu w-100 shadow';
    menu.style.maxHeight = '260px';
    menu.style.overflowY = 'auto';
    box.append(input, menu);
    select.after(box);
    select.classList.add('d-none');
    select.required = false;

    // Chọn một thành phố: ghi vào ô nhập và vào <select> gốc
    const choose = (city) => {
        select.value = city;
        input.value = city;
        menu.classList.remove('show');
    };

    // Vẽ lại danh sách theo chữ đang gõ
    const showList = (text) => {
        const q = removeAccents(text.trim());
        const found = cities.filter((c) => removeAccents(c).includes(q));
        menu.innerHTML = '';
        if (found.length === 0) {
            menu.innerHTML = '<span class="dropdown-item-text text-muted small">Không có thành phố phù hợp</span>';
        }
        for (const c of found) {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'dropdown-item' + (c === select.value ? ' active' : '');
            item.textContent = c;
            // mousedown chạy trước blur của ô nhập nên bấm chọn không bị mất
            item.addEventListener('mousedown', (e) => {
                e.preventDefault();
                choose(c);
            });
            menu.appendChild(item);
        }
        menu.classList.add('show');
        return found;
    };

    input.value = select.value;
    // Bấm vào ô: hiện đủ danh sách
    input.addEventListener('focus', () => {
        input.select();
        showList('');
    });
    // Gõ chữ: lọc danh sách, chữ chưa khớp đúng tên thành phố thì chưa tính là đã chọn
    input.addEventListener('input', () => {
        showList(input.value);
        select.value = cities.includes(input.value) ? input.value : '';
    });
    // Enter: chọn thành phố đầu tiên trong danh sách gợi ý
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && menu.classList.contains('show')) {
            const found = showList(input.value);
            if (found.length > 0) {
                e.preventDefault();
                choose(found[0]);
            }
        }
    });
    // Rời ô: ẩn danh sách, nếu gõ dở thì trả lại thành phố đang chọn
    input.addEventListener('blur', () => {
        menu.classList.remove('show');
        input.value = select.value;
    });
    // Nút đổi chiều đổi giá trị <select> rồi báo "change" để ô nhập cập nhật theo
    select.addEventListener('change', () => {
        input.value = select.value;
    });
});
