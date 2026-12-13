const removeAccents = (s) => s.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

document.querySelectorAll('select.place-select').forEach((select) => {
    const cities = [...select.options].filter((o) => o.value).map((o) => o.value);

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

    const choose = (city) => {
        select.value = city;
        input.value = city;
        menu.classList.remove('show');
    };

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
    input.addEventListener('focus', () => {
        input.select();
        showList('');
    });
    input.addEventListener('input', () => {
        showList(input.value);
        select.value = cities.includes(input.value) ? input.value : '';
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && menu.classList.contains('show')) {
            const found = showList(input.value);
            if (found.length > 0) {
                e.preventDefault();
                choose(found[0]);
            }
        }
    });
    input.addEventListener('blur', () => {
        menu.classList.remove('show');
        input.value = select.value;
    });
    select.addEventListener('change', () => {
        input.value = select.value;
    });
});
