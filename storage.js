const DISHES_URL = 'https://web-basics-api-gagashaggy.msk1.amvera.tech/labs/api/dishes/default?api_key=44c50b88-0370-37dc-a9ef-dc58f02a23ed';  // тот же URL, что в loadDishes
const ORDERS_URL = 'https://web-basics-api-gagashaggy.msk1.amvera.tech/labs/api/orders?api_key=44c50b88-0370-37dc-a9ef-dc58f02a23ed';  // POST-адрес заказов: .../labs/api/orders (+ api_key, если нужен)
const STORE_KEY = 'lunchOrder';

function slotOf(category) {
  return { soup: 'soup', main: 'main', 'main-course': 'main', drink: 'drink',
           salad: 'salad', dessert: 'desert', desert: 'desert' }[category];
}

const OrderStore = {
  get() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } },
  set(slot, id) { const o = this.get(); o[slot] = id; localStorage.setItem(STORE_KEY, JSON.stringify(o)); },
  remove(slot) { const o = this.get(); delete o[slot]; localStorage.setItem(STORE_KEY, JSON.stringify(o)); },
  clear() { localStorage.removeItem(STORE_KEY); }
};

const COMBOS = [
  ['soup', 'main', 'salad', 'drink'], ['soup', 'main', 'drink'],
  ['soup', 'salad', 'drink'], ['main', 'salad', 'drink'], ['main', 'drink']
];
function isValidOrder(slots) {
  const key = slots.filter(s => s !== 'desert').sort().join(',');
  return COMBOS.some(c => [...c].sort().join(',') === key);
}