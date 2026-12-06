'use strict';

// Tiempos iniciales editables. El estado guarda productos y salidas en la cuenta.
const shoppingStores = {
  froiz: { name: 'Froiz', address: 'Luna, 7–9', walk: 5, shop: 25, target: 2, opens: '09:00', closes: '21:30' },
  corte: { name: 'El Corte Inglés', address: 'Paseo de Zorrilla, 130', walk: 8, shop: 30, target: 1, opens: '10:00', closes: '22:00' },
  other: { name: 'Otro comercio', walk: 10, shop: 25, opens: '09:00', closes: '22:00' },
};

function shoppingSuggestion(date) {
  if (dayPreferences(date).context !== 'Valladolid' || !s.shoppingList?.some((item) => !item.checked)) return '';
  const weekday = new Date(date + 'T12:00:00').getDay();
  if (!weekday || s.tasks.some((task) => task.shoppingStore && task.date === date)) return '';
  const monday = datePlus(date, 1 - weekday);
  const completedOrPlanned = (key) => s.tasks.filter((task) => task.shoppingStore === key &&
    (task.doneDate || task.date) >= monday && (task.doneDate || task.date) <= date &&
    (task.done || !s.plans?.[task.date]?.items.some((item) => item.taskId === task.id && item.status === 'skipped')));
  const froiz = completedOrPlanned('froiz');
  if ((weekday === 6 || (weekday >= 4 && froiz.length >= shoppingStores.froiz.target)) &&
      completedOrPlanned('corte').length < shoppingStores.corte.target) return 'corte';
  if (froiz.length < shoppingStores.froiz.target &&
      !froiz.some((task) => (task.doneDate || task.date) >= datePlus(date, -1))) return 'froiz';
  return '';
}

function shoppingSuggestionLink(date) {
  const suggested = shoppingSuggestion(date);
  if (!suggested) return '';
  return '<button data-tab="Compra">Compra sugerida en ' + esc(shoppingStores[suggested].name) + '</button>';
}

function shoppingProductTile(item) {
  const id = esc(item.id);
  const name = esc(item.name);
  return '<li class="shopping-tile"><label><input type="checkbox" data-action="shopping-check" data-id="' +
    id + '"' + (item.checked ? ' checked' : '') + '><span>' + name +
    '</span></label><button data-action="shopping-remove" data-id="' + id + '" aria-label="Quitar ' +
    name + '">×</button></li>';
}

function shoppingPanel(date) {
  const suggested = shoppingSuggestion(date);
  const products = s.shoppingList || [];
  const pending = products.filter((item) => !item.checked);
  const bought = products.filter((item) => item.checked);
  const tiles = (items) => '<ul class="shopping-grid">' + items.map(shoppingProductTile).join('') + '</ul>';
  return '<section class="panel shopping-page"><header class="shopping-heading"><h2>Lista de la compra</h2>' +
    '<button data-action="shopping-open">Hacer la compra hoy</button></header>' +
    '<form class="shopping-add" data-form="shopping-product"><label>Producto' +
    '<input name="name" maxlength="120" autocomplete="off" required></label>' +
    '<button class="primary">Añadir producto</button></form>' +
    (suggested ? '<p class="muted">Compra sugerida en ' + esc(shoppingStores[suggested].name) + '.</p>' : '') +
    (pending.length ? tiles(pending) : '<p class="muted">No hay productos pendientes.</p>') +
    (bought.length ? fold('Comprados', tiles(bought)) : '') + '</section>';
}

function openShoppingEditor(date, key = shoppingSuggestion(date)) {
  const sunday = new Date(date + 'T12:00:00').getDay() === 0;
  if (!Object.hasOwn(shoppingStores, key)) key = sunday || dayPreferences(date).context !== 'Valladolid' ? 'other' : 'froiz';
  const store = shoppingStores[key];
  recoveryDialog('shopping-editor',
    '<form data-form="shopping-plan"><h2>Hacer la compra hoy</h2><label>Comercio<select name="store" data-shopping-store>' +
    Object.entries(shoppingStores).map(([id, entry]) => '<option value="' + id + '"' +
      (id === key ? ' selected' : '') + '>' + esc(entry.name + (entry.address ? ' · ' + entry.address : '')) + '</option>').join('') +
    '</select></label><label>Tiempo de ida (hh:mm)' + durationInput('out', store.walk) +
    '</label><label>Tiempo en tienda (hh:mm)' + durationInput('shop', store.shop) +
    '</label><label>Tiempo de vuelta (hh:mm)' + durationInput('back', store.walk) +
    '</label><label>Desde las (apertura)<input type="time" name="opens" value="' + store.opens +
    '" required></label><label>Hasta las (cierre)<input type="time" name="closes" value="' + store.closes +
    '" required></label><small>Revisa el horario en festivos.</small>' +
    '<div class="actions"><button type="button" data-action="shopping-close">Cancelar</button>' +
    '<button class="primary">Buscar hueco</button></div></form>');
}

function scheduleShopping(date, values) {
  if (!Object.hasOwn(shoppingStores, values.store)) return null;
  const [out, shop, back] = ['out', 'shop', 'back'].map((key) => parseMissionDuration(values[key]));
  const opens = parseClock(values.opens), closes = parseClock(values.closes);
  if (![out, shop, back, opens, closes].every(Number.isFinite) ||
      out > 180 || back > 180 || shop < 1 || shop > 360 || opens + shop > closes) return null;
  const plan = getOrCreateDayPlan(date);
  const task = { id: uid(), name: 'Hacer la compra · ' + shoppingStores[values.store].name,
    shoppingStore: values.store, shoppingMinutes: { out, shop, back }, date, cat: 'Casa', kind: 'window', mins: out + shop + back,
    from: Math.max(0, opens - out), to: Math.min(1440, closes + back),
    priority: true, keepDate: true, done: false };
  s.tasks.push(task);
  const item = planItem(task);
  plan.items.push(item);
  reschedule(plan, nowMinutes(), date);
  return item;
}
