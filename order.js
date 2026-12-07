(function () {
  const SLOTS = ['soup', 'main', 'salad', 'drink', 'desert'];
  const INPUT_ID = { soup: 'soup', main: 'maindish', salad: 'salad', drink: 'drink', desert: 'desert' };
  const EMPTY = { soup: 'Не выбран', main: 'Не выбрано', salad: 'Не выбран', drink: 'Не выбран', desert: 'Не выбран' };
  let dishes = {};

  function createCard(slot, dish) {
    const card = document.createElement('div');
    card.className = 'dish_card';
    card.setAttribute('data-dish', dish.keyword);
    card.setAttribute('data-kind', dish.kind);
    card.innerHTML = `
      <img src="https://web-basics-api-gagashaggy.msk1.amvera.tech/labs/api/${dish.image}?api_key=44c50b88-0370-37dc-a9ef-dc58f02a23ed" alt="${dish.name}">
      <p class="price">${dish.price}</p>
      <p class="name">${dish.name}</p>
      <p class="count">${dish.count}</p>
      <button type="button">Удалить</button>`;
    card.querySelector('button').addEventListener('click', () => {
      OrderStore.remove(slot);
      delete dishes[slot];
      card.remove();
      render();
    });
    return card;
  }

  function render() {
    document.getElementById('order_empty_message')
      .classList.toggle('hidden', SLOTS.some(s => dishes[s]));
    const orderEmpty = document.querySelector('.order_empty');
    if (orderEmpty) orderEmpty.classList.toggle('hidden', SLOTS.some(s => dishes[s]));
    let total = 0;
    for (const s of SLOTS) {
      const d = dishes[s];
      document.getElementById(INPUT_ID[s]).value = d ? `${d.name}` : EMPTY[s];
      if (d) total += Number(String(d.price).replace(/[^\d]/g, ''));
    }
    document.getElementById('total').textContent = total + ' ₽';
  }

  async function init() {
    const saved = OrderStore.get();
    let all = [];
    try {
      const r = await fetch(DISHES_URL);
      if (!r.ok) throw new Error('Ошибка запроса: ' + r.status);
      all = await r.json();
    } catch (e) { alert('Не удалось загрузить блюда: ' + e.message); }
    const grid = document.getElementById('order_dishes_grid');
    for (const s of SLOTS) {
      const d = all.find(x => x.id === saved[s]);
      if (!d) continue;
      dishes[s] = d;
      grid.appendChild(createCard(s, d));
    }
    render();
    document.querySelector('.order-form').addEventListener('submit', onSubmit);
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!isValidOrder(SLOTS.filter(s => dishes[s])))
      return alert('Состав заказа не соответствует ни одному комбо');

    const v = id => document.getElementById(id).value.trim();
    const radio = document.querySelector('input[name="deliv_type"]:checked');
    const body = {
      full_name: v('name'),
      email: v('email'),
      subscribe: document.getElementById('subcribe').checked ? 1 : 0,
      phone: v('phone'),
      delivery_address: v('address'),
      delivery_type: radio ? (radio.value === 'asap' ? 'now' : 'by_time') : '',
      comment: v('comment'),
      soup_id: dishes.soup?.id,
      main_course_id: dishes.main?.id,
      salad_id: dishes.salad?.id,
      drink_id: dishes.drink?.id,
      dessert_id: dishes.desert?.id
    };
    if (!body.full_name || !body.email || !body.phone || !body.delivery_address || !body.delivery_type)
      return alert('Заполните все обязательные поля');

    if (body.delivery_type === 'by_time') {
      const t = v('deliv_time_value');
      if (!t) return alert('Укажите время доставки');
      const [h, m] = t.split(':').map(Number);
      const mins = h * 60 + m, now = new Date();
      if (mins < 420 || mins > 1380 || m % 5) return alert('Доставка с 7:00 до 23:00 с шагом 5 минут');
      if (mins < now.getHours() * 60 + now.getMinutes()) return alert('Время не может быть раньше текущего');
      body.delivery_time = t;
    }

    try {
      const r = await fetch(ORDERS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Ошибка сервера: ' + r.status);
      OrderStore.clear();
      dishes = {};
      document.getElementById('order_dishes_grid').innerHTML = '';
      render();
      e.target.reset();
      alert('Заказ успешно оформлен');
    } catch (err) {
      alert('Не удалось оформить заказ: ' + err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();