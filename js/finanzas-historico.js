'use strict';
// ===== FINANZAS: IMPLEMENTACIÓN HISTÓRICA
// Mantener hasta revisar migraciones y referencias de la versión actual.
/* --- Dinero: estado financiero sencillo y sincronizado --- */
const moneyDefaults = () => ({
  version: 1,
  updated: day(),
  cycle: { from: '2026-11-25', to: '2026-12-23', weekly: 134.19, floor: 300 },
  balances: { ing: 1820, revolut: 40.74, monzo: 832.92, remunerada: 5, ropa: 5, muebles: 10 },
  debt: 19000.77,
  japan: 0,
  japanGoal: 5000,
  budgets: {
    Supermercado: 200,
    Gasolina: 45,
    'Restaurantes, ocio y planes': 90,
    'Ropa, libros, juegos y caprichos': 45,
    'Belleza, farmacia y salud': 45,
    'Viajes y Dídac': 80,
    'Casa, gatos y otros': 50.92,
  },
  spent: {},
  bills: [
    ['Hipoteca', 183.44],
    ['Préstamo', 371.62],
    ['Seguro del préstamo', 26.29],
    ['Adeslas', 21.42],
    ['Seguro de vida', 9.16],
    ['Psicóloga', 65],
    ['Preply', 72.41],
    ['Synergym', 36.99],
    ['Entrenador', 65],
    ['Garaje', 65],
    ['Comunidad', 25],
    ['Digi', 15],
    ['Spotify', 22],
    ['Luz y Teaming', 26.49],
  ].map(([name, amount]) => ({ id: uid(), name, amount, status: 'pending' })),
  movements: [],
  snapshots: [],
});
function moneyState() {
  if (!s.finance || s.finance.version !== 1) s.finance = moneyDefaults();
  let f = s.finance,
    d = moneyDefaults();
  f.cycle = { ...d.cycle, ...(f.cycle || {}) };
  f.balances = { ...d.balances, ...(f.balances || {}) };
  f.budgets = { ...d.budgets, ...(f.budgets || {}) };
  f.spent = f.spent || {};
  f.bills = Array.isArray(f.bills) ? f.bills : d.bills;
  f.movements = Array.isArray(f.movements) ? f.movements : [];
  f.snapshots = Array.isArray(f.snapshots) ? f.snapshots : [];
  return f;
}
const euros = (n) =>
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0),
  moneyNum = (v) => Math.round((Number(String(v ?? 0).replace(',', '.')) || 0) * 100) / 100;
function moneyCalc() {
  let f = moneyState(),
    b = f.balances,
    operating = moneyNum(b.ing) + moneyNum(b.revolut),
    protectedTotal =
      moneyNum(b.monzo) + moneyNum(b.remunerada) + moneyNum(b.ropa) + moneyNum(b.muebles),
    fixedPending = f.bills
      .filter((x) => x.status === 'pending')
      .reduce((a, x) => a + moneyNum(x.amount), 0),
    budgetTotal = Object.values(f.budgets).reduce((a, x) => a + moneyNum(x), 0),
    spent = Object.values(f.spent).reduce((a, x) => a + moneyNum(x), 0),
    variableRemaining = Math.max(0, budgetTotal - spent),
    cycleRoom = Math.max(0, operating - fixedPending - moneyNum(f.cycle.floor)),
    cycleRemaining = Math.min(variableRemaining, cycleRoom),
    weekly = Math.min(moneyNum(f.cycle.weekly), cycleRemaining);
  return {
    operating,
    protectedTotal,
    fixedPending,
    budgetTotal,
    spent,
    variableRemaining,
    cycleRemaining,
    weekly,
    total: operating + protectedTotal,
  };
}
function moneyKpi(label, value, cls = '', hint = '') {
  return `<div class="money-kpi ${cls}"><small>${label}</small><strong>${value}</strong>${hint ? `<small>${hint}</small>` : ''}</div>`;
}
function money() {
  let f = moneyState(),
    c = moneyCalc(),
    pct = Math.min(100, Math.max(0, (moneyNum(f.japan) / moneyNum(f.japanGoal)) * 100)),
    accountOpts = [
      'ING',
      'Revolut',
      'Monzo protegido',
      'Revolut remunerada',
      'Hucha ropa',
      'Hucha muebles',
    ],
    categories = Object.keys(f.budgets);
  return `<section class="panel"><span class="eyebrow">✦ TU MAPA FINANCIERO</span><h2>Dinero</h2><p class="muted">Lo que puedes utilizar y lo que estás protegiendo. Los traspasos entre tus cuentas nunca cuentan como gasto.</p><div class="money-kpis">${moneyKpi('Puedes gastar esta semana', euros(c.weekly), c.weekly < 50 ? 'alert' : '', 'Lunes a domingo')}${moneyKpi('Resto del ciclo', euros(c.cycleRemaining), '', `${esc(f.cycle.from)} → ${esc(f.cycle.to)}`)}${moneyKpi('Disponible operativo', euros(c.operating))}${moneyKpi('Ahorro protegido', euros(c.protectedTotal), 'protected')}${moneyKpi('Objetivo Japón', `${euros(f.japan)} / ${euros(f.japanGoal)}`, 'protected')}${moneyKpi('Deuda pendiente', euros(f.debt), 'alert')}</div></section><div class="money-split"><section class="panel"><h2>Estado de tus cuentas</h2><table class="money-table"><tbody><tr><td>ING · disponible</td><td>${euros(f.balances.ing)}</td></tr><tr><td>Revolut · disponible</td><td>${euros(f.balances.revolut)}</td></tr><tr><td>Monzo · protegido</td><td>${euros(f.balances.monzo)}</td></tr><tr><td>Revolut · remunerada</td><td>${euros(f.balances.remunerada)}</td></tr><tr><td>Huchas · ropa y muebles</td><td>${euros(moneyNum(f.balances.ropa) + moneyNum(f.balances.muebles))}</td></tr><tr><th>Patrimonio total</th><th>${euros(c.total)}</th></tr></tbody></table><button data-money="edit-balances">Actualizar saldos</button></section><section class="panel"><h2>Japón · octubre 2027</h2><div class="big">${Math.round(pct)} %</div><div class="money-progress"><i style="width:${pct}%"></i></div><p>${euros(f.japan)} reservados de ${euros(f.japanGoal)}.</p><form data-money-form="japan"><label>Añadir al objetivo<input name="amount" type="number" min="0" step="0.01" required></label><button class="primary">Registrar</button></form></section></div><section class="panel" id="money-balances" hidden><h2>Actualizar mi dinero</h2><form class="money-form" data-money-form="balances">${[
    ['ing', 'ING disponible'],
    ['revolut', 'Revolut disponible'],
    ['monzo', 'Monzo protegido'],
    ['remunerada', 'Revolut remunerada'],
    ['ropa', 'Hucha ropa'],
    ['muebles', 'Hucha muebles'],
  ]
    .map(
      ([k, l]) =>
        `<label>${l}<input name="${k}" type="number" step="0.01" value="${moneyNum(f.balances[k])}" required></label>`
    )
    .join(
      ''
    )}<label>Deuda pendiente<input name="debt" type="number" step="0.01" min="0" value="${moneyNum(f.debt)}" required></label><label>Fecha del saldo<input name="date" type="date" value="${esc(f.updated || day())}" required></label><button class="primary">Guardar fotografía</button></form></section><section class="panel"><h2>Registrar un movimiento</h2><form class="money-form" data-money-form="movement"><label>Tipo<select name="type"><option value="expense">Gasto</option><option value="income">Ingreso o devolución</option><option value="transfer">Traspaso entre cuentas</option><option value="saving">Mover a ahorro protegido</option></select></label><label>Importe<input name="amount" type="number" min="0.01" step="0.01" required></label><label>Desde / cuenta utilizada<select name="from">${accountOpts.map((x) => `<option>${x}</option>`).join('')}</select></label><label>Hacia (solo traspasos/ahorro)<select name="to">${accountOpts.map((x) => `<option>${x}</option>`).join('')}</select></label><label>Categoría<select name="category">${categories.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label><label>Fecha<input name="date" type="date" value="${day()}" required></label><label class="wide">Concepto<input name="concept" maxlength="120" placeholder="Supermercado, vuelo, recibo…" required></label><button class="primary">Registrar movimiento</button></form></section><div class="money-split"><section class="panel"><h2>Presupuesto variable</h2><table class="money-table"><thead><tr><th>Categoría</th><th>Usado / límite</th></tr></thead><tbody>${Object.entries(
    f.budgets
  )
    .map(([k, v]) => {
      let used = moneyNum(f.spent[k]),
        p = Math.min(100, (used / moneyNum(v)) * 100);
      return `<tr><td>${esc(k)}<div class="money-progress"><i style="width:${p}%"></i></div></td><td>${euros(used)} / ${euros(v)}</td></tr>`;
    })
    .join(
      ''
    )}</tbody></table><p><strong>Queda por categoría: ${euros(c.variableRemaining)}</strong></p></section><section class="panel"><h2>Pagos del ciclo</h2><p class="muted">Marca lo que ya haya pasado. Pendiente ahora: <strong>${euros(c.fixedPending)}</strong>.</p>${f.bills.map((x) => `<div class="row ${x.status === 'paid' ? 'bill-paid' : ''}"><input type="checkbox" data-money="bill" data-id="${esc(x.id)}" ${x.status === 'paid' ? 'checked' : ''}><div class="grow">${esc(x.name)}<br><small>${euros(x.amount)}</small></div></div>`).join('')}</section></div>${panel(
    'Últimos movimientos',
    f.movements
      .slice(0, 12)
      .map(
        (x) =>
          `<div class="row"><div class="grow"><strong>${esc(x.concept)}</strong><br><small>${esc(x.date)} · ${esc(x.typeLabel)}${x.category ? ' · ' + esc(x.category) : ''}</small></div><span class="${x.type === 'expense' ? 'money-negative' : 'money-positive'}">${x.type === 'expense' ? '-' : x.type === 'income' ? '+' : ''}${euros(x.amount)}</span></div>`
      )
      .join('') || empty('Aún no has registrado movimientos desde la app.')
  )}`;
}
const moneyAccounts = {
  ING: 'ing',
  Revolut: 'revolut',
  'Monzo protegido': 'monzo',
  'Revolut remunerada': 'remunerada',
  'Hucha ropa': 'ropa',
  'Hucha muebles': 'muebles',
};
function adjustMoney(account, amount) {
  let f = moneyState(),
    k = moneyAccounts[account];
  if (k)
    f.balances[k] =
      (Math.round(moneyNum(f.balances[k]) * 100) + Math.round(moneyNum(amount) * 100)) / 100;
}
navGroups.Más = ['Dinero', 'Ajustes'];
const renderWithoutMoney = render;
render = function () {
  if (tab !== 'Dinero') {
    renderWithoutMoney();
    if (tab === 'Ajustes')
      $('app').insertAdjacentHTML(
        'afterbegin',
        `<div class="subnav">${navGroups.Más.map((t) => `<button data-tab="${t}" class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>`
      );
    document.querySelector('footer small').textContent = 'Versión 0.16.58 · Sincronización privada';
    return;
  }
  $('app').dataset.screen = tab;
  document.querySelector('main').dataset.screen = tab;
  $('date').textContent = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full' }).format(
    new Date()
  );
  $('location').textContent = '⌖ ' + s.context;
  $('nav').innerHTML = tabs
    .map(
      (t) =>
        `<button data-tab="${t}" class="${t === 'Más' ? 'active' : ''}" ${t === 'Más' ? 'aria-current="page"' : ''}><span aria-hidden="true">${navIcons[t]}</span>${t}</button>`
    )
    .join('');
  $('app').innerHTML =
    alarmBanner() +
    `<div class="subnav">${navGroups.Más.map((t) => `<button data-tab="${t}" class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>` +
    money();
  document.querySelector('footer small').textContent = 'Versión 0.16.58 · Sincronización privada';
};
document.addEventListener(
  'submit',
  (e) => {
    let form = e.target;
    if (!form.dataset.moneyForm) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    let f = moneyState(),
      v = Object.fromEntries(new FormData(form)),
      amount = moneyNum(v.amount);
    if (form.dataset.moneyForm === 'balances') {
      for (let k of Object.keys(f.balances)) f.balances[k] = moneyNum(v[k]);
      f.debt = moneyNum(v.debt);
      f.updated = v.date;
      f.snapshots.unshift({ id: uid(), date: v.date, balances: { ...f.balances }, debt: f.debt });
    } else if (form.dataset.moneyForm === 'japan') {
      if (amount <= 0) return;
      f.japan = moneyNum(f.japan) + amount;
      f.movements.unshift({
        id: uid(),
        date: day(),
        type: 'saving',
        typeLabel: 'Ahorro',
        concept: 'Reserva Japón',
        amount,
      });
    } else if (form.dataset.moneyForm === 'movement') {
      if (amount <= 0) return;
      let labels = {
          expense: 'Gasto',
          income: 'Ingreso / devolución',
          transfer: 'Traspaso',
          saving: 'Ahorro protegido',
        },
        m = {
          id: uid(),
          date: v.date,
          type: v.type,
          typeLabel: labels[v.type],
          concept: v.concept,
          amount,
          from: v.from,
          to: v.to,
          category: v.type === 'expense' ? v.category : '',
        };
      if (v.type === 'expense') {
        adjustMoney(v.from, -amount);
        f.spent[v.category] = moneyNum(f.spent[v.category]) + amount;
      } else if (v.type === 'income') adjustMoney(v.from, amount);
      else {
        if (v.from === v.to) {
          alert('Elige dos cuentas distintas.');
          return;
        }
        adjustMoney(v.from, -amount);
        adjustMoney(v.to, amount);
      }
      f.movements.unshift(m);
      f.updated = v.date;
    }
    save();
  },
  true
);
document.addEventListener(
  'click',
  (e) => {
    let b = e.target.closest('[data-money]');
    if (!b) return;
    e.stopImmediatePropagation();
    if (b.dataset.money === 'edit-balances') {
      $('money-balances').hidden = false;
      $('money-balances').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (b.dataset.money === 'bill') {
      let x = moneyState().bills.find((x) => x.id === b.dataset.id);
      if (x) x.status = b.checked ? 'paid' : 'pending';
      save();
    }
  },
  true
);
