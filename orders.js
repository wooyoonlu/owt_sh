(function () {
  const [BASE, QS_RAW] = ORDERS_URL.split('?');
  const QS = QS_RAW ? '?' + QS_RAW : '';
  const orderUrl = id => `${BASE.replace(/\/$/, '')}/${id}${QS}`;

  let orders = [];
  let dishMap = {};

  function toast(text, isError) {
    const t = document.createElement('div');
    t.className = 'toast' + (isError ? ' error' : '');
    t.textContent = text;
    document.getElementById('toast_box').appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  async function api(url, options) {
    const r = await fetch(url, options);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Ошибка сервера: ' + r.status);
    return data;
  }

  const parseDate = s => new Date(String(s).replace(' ', 'T'));
  const fmtDate = s => parseDate(s).toLocaleString('ru-RU',
    { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' });
  const priceOf = d => Number(String(d.price).replace(/[^\d]/g, '')) || 0;

  const FIELDS = [['soup_id', 'Суп'], 
                ['main_course_id', 'Главное блюдо'],
                ['salad_id', 'Салат/стартер'], 
                ['drink_id', 'Напиток'], 
                ['dessert_id', 'Десерт']];

  function orderDishes(o) {
    return FIELDS.map(([f]) => dishMap[o[f]]).filter(Boolean);
  }
  const orderTotal = o => orderDishes(o).reduce((s, d) => s + priceOf(d), 0);
  const deliveryText = o => o.delivery_type === 'by_time' && o.delivery_time
    ? o.delivery_time.slice(0, 5) : 'Как можно скорее (с 7:00 до 23:00)';

  function renderList() {
    const body = document.getElementById('orders_body');
    body.innerHTML = '';
    document.getElementById('orders_empty').classList.toggle('hidden', orders.length > 0);
    orders.forEach((o, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${fmtDate(o.created_at)}</td>
        <td>${orderDishes(o).map(d => d.name).join(', ')}</td>
        <td>${orderTotal(o)} ₽</td>
        <td>${deliveryText(o)}</td>
        <td>
            <button title="Подробнее" data-act="view"><i class="bi bi-eye"></i> Подробнее</button>
            <button title="Редактирование" data-act="edit"><i class="bi bi-pencil"></i> Изменить</button>
            <button title="Удаление" data-act="delete"><i class="bi bi-trash"></i> Удалить</button>
        </td>`;
      tr.querySelector('[data-act=view]').onclick = () => openView(o);
      tr.querySelector('[data-act=edit]').onclick = () => openEdit(o);
      tr.querySelector('[data-act=delete]').onclick = () => openDelete(o);
      body.appendChild(tr);
    });
  }

  async function loadOrders() {
    try {
      const data = await api(ORDERS_URL);
      orders = data.sort((a, b) => parseDate(b.created_at) - parseDate(a.created_at));
      renderList();
    } catch (e) { toast('Не удалось загрузить заказы: ' + e.message, true); }
  }

  function openModal(title, html) {
    const ov = document.getElementById('modal_overlay');
    ov.innerHTML = `<div class="modal">
      <button class="modal_close" type="button" title="Закрыть">&times;</button>
      <h3>${title}</h3>${html}</div>`;
    ov.classList.remove('hidden');
    ov.querySelector('.modal_close').onclick = closeModal;
    return ov.querySelector('.modal');
  }
  function closeModal() {
    const ov = document.getElementById('modal_overlay');
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }
  document.getElementById('modal_overlay').addEventListener('mousedown', e => {
    if (e.target.id === 'modal_overlay') closeModal();
  });

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function openView(o) {
    const dishesHtml = FIELDS.map(([f, label]) => {
      const d = dishMap[o[f]];
      return `<p><b>${label}:</b> ${d ? `${esc(d.name)} (${priceOf(d)} ₽)` : 'Не выбрано'}</p>`;
    }).join('');
    const m = openModal('Просмотр заказа', `
      <p><b>Дата оформления:</b> ${fmtDate(o.created_at)}</p>
      <h4>Доставка</h4>
      <p><b>Имя получателя:</b> ${esc(o.full_name)}</p>
      <p><b>Адрес доставки:</b> ${esc(o.delivery_address)}</p>
      <p><b>Время доставки:</b> ${deliveryText(o)}</p>
      <p><b>Телефон:</b> ${esc(o.phone)}</p>
      <p><b>Email:</b> ${esc(o.email)}</p>
      <h4>Комментарий</h4><p>${esc(o.comment) || '—'}</p>
      <h4>Состав заказа</h4>${dishesHtml}
      <p><b>Стоимость:</b> ${orderTotal(o)} ₽</p>
      <div class="modal_buttons"><button type="button" id="m_ok">Ок</button></div>`);
    m.querySelector('#m_ok').onclick = closeModal;
  }

  function openEdit(o) {
    const isTime = o.delivery_type === 'by_time';
    const m = openModal('Редактирование заказа', `
      <form id="edit_form" novalidate>
        <p><b>Дата оформления:</b> ${fmtDate(o.created_at)}</p>
        <label>Имя <input type="text" name="full_name" value="${esc(o.full_name)}"></label>
        <label>Email <input type="email" name="email" value="${esc(o.email)}"></label>
        <label>Телефон <input type="tel" name="phone" value="${esc(o.phone)}"></label>
        <label>Адрес доставки <input type="text" name="delivery_address" value="${esc(o.delivery_address)}"></label>
        <label><input type="radio" name="delivery_type" value="now" ${isTime ? '' : 'checked'}> Как можно скорее</label>
        <label><input type="radio" name="delivery_type" value="by_time" ${isTime ? 'checked' : ''}> Выбрать время</label>
        <label>Время доставки
          <input type="time" name="delivery_time" min="07:00" max="23:00" step="300"
                 value="${isTime && o.delivery_time ? o.delivery_time.slice(0, 5) : ''}"></label>
        <label>Комментарий <textarea name="comment" rows="3">${esc(o.comment)}</textarea></label>
        <div class="modal_buttons">
          <button type="submit">Сохранить</button>
          <button type="button" id="m_cancel">Отмена</button>
        </div>
      </form>`);
    m.querySelector('#m_cancel').onclick = closeModal;
    m.querySelector('#edit_form').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const v = n => (f.get(n) || '').trim();
      const next = {
        full_name: v('full_name'), email: v('email'), phone: v('phone'),
        delivery_address: v('delivery_address'), delivery_type: f.get('delivery_type'),
        comment: v('comment')
      };
      if (!next.full_name || !next.email || !next.phone || !next.delivery_address)
        return toast('Заполните все обязательные поля', true);
      if (next.delivery_type === 'by_time') {
        const t = v('delivery_time');
        if (!t) return toast('Укажите время доставки', true);
        const [h, mi] = t.split(':').map(Number);
        const mins = h * 60 + mi, now = new Date();
        if (mins < 420 || mins > 1380 || mi % 5) return toast('Доставка с 7:00 до 23:00 с шагом 5 минут', true);
        if (mins < now.getHours() * 60 + now.getMinutes()) return toast('Время не может быть раньше текущего', true);
        next.delivery_time = t;
      }
      const changes = {};
      for (const k in next) {
        const old = k === 'delivery_time' ? (o.delivery_time || '').slice(0, 5) : (o[k] ?? '');
        if (next[k] !== old) changes[k] = next[k];
      }
      if (!Object.keys(changes).length) { closeModal(); return; }
      try {
        const updated = await api(orderUrl(o.id), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changes)
        });
        Object.assign(o, updated && updated.id ? updated : changes);
        closeModal();
        renderList();
        toast('Заказ успешно изменён');
      } catch (err) { toast('Не удалось изменить заказ: ' + err.message, true); }
    };
  }

  function openDelete(o) {
    const m = openModal('Удаление заказа', `
      <p>Вы уверены, что хотите удалить заказ от ${fmtDate(o.created_at)}?</p>
      <div class="modal_buttons">
        <button type="button" id="m_yes">Да</button>
        <button type="button" id="m_cancel">Отмена</button>
      </div>`);
    m.querySelector('#m_cancel').onclick = closeModal;
    m.querySelector('#m_yes').onclick = async () => {
      try {
        await api(orderUrl(o.id), { method: 'DELETE' });
        orders = orders.filter(x => x.id !== o.id);
        closeModal();
        renderList();
        toast('Заказ успешно удалён');
      } catch (err) { toast('Не удалось удалить заказ: ' + err.message, true); }
    };
  }

  async function init() {
    try {
      const dishes = await api(DISHES_URL);
      dishes.forEach(d => { dishMap[d.id] = d; });
    } catch (e) { toast('Не удалось загрузить блюда: ' + e.message, true); }
    loadOrders();
  }
  document.addEventListener('DOMContentLoaded', init);
})();