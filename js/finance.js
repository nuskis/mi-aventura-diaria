'use strict';
// ===== FINANZAS: IMPLEMENTACIÓN ACTUAL
// Mes natural, movimientos, saldos, presupuestos, conciliación y escenarios.
/* --- Finanzas v2: mes natural, escenarios, conciliación y panel completo --- */
const FIN_CATEGORIES = [
  'Supermercado',
  'Gasolina',
  'Restaurantes, ocio y planes',
  'Ropa, libros, juegos y caprichos',
  'Belleza, farmacia y salud',
  'Gimnasio y entrenamiento',
  'Viajes y Dídac',
  'Casa, gatos y otros',
];
const FIN_ACCOUNTS = {
  ING: 'ing',
  Revolut: 'revolut',
  Monzo: 'monzo',
  'Revolut remunerada': 'remunerada',
  'Hucha ropa': 'ropa',
  'Hucha muebles': 'muebles',
};
let finView = 'summary',
  finTimer = 0,
  finRecovery = false;
const finMonth = () => day().slice(0, 7);
const finMonthLabel = (m) =>
  new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(
    new Date(m + '-01T12:00:00')
  );
const finDaysLeft = () => {
  let n = new Date(),
    end = new Date(n.getFullYear(), n.getMonth() + 1, 0);
  return Math.max(1, end.getDate() - n.getDate() + 1);
};
const finAccountName = (k) => Object.entries(FIN_ACCOUNTS).find(([, v]) => v === k)?.[0] || k;
function moneyDefaults2() {
  let month = finMonth();
  return {
    version: 2,
    updated: day(),
    month,
    balances: Object.fromEntries(Object.values(FIN_ACCOUNTS).map((key) => [key, 0])),
    budgets: Object.fromEntries(FIN_CATEGORIES.map((category) => [category, 0])),
    movements: [],
    bills: [],
    incomes: [],
    debts: {
      loan: {
        name: 'Préstamo personal',
        balance: 0,
        payment: 0,
        insurance: 0,
        rate: null,
      },
      mortgage: { name: 'Hipoteca', balance: 0, payment: 0, insurance: 0, rate: null },
    },
    goals: {
      japan: { name: 'Japón', target: 0, saved: 0, due: '' },
      cushion: { name: 'Colchón', target: 0 },
    },
    reconciliations: [],
    closes: [],
    lastReconcile: '',
    pin: null,
    sheet: null,
  };
}
function finMigrate(old) {
  let f = moneyDefaults2();
  if (!old) return f;
  f.balances = { ...f.balances, ...(old.balances || {}) };
  f.budgets = { ...f.budgets, ...(old.budgets || {}) };
  f.movements = Array.isArray(old.movements)
    ? old.movements.map((m) => ({
        ...m,
        budgetAmount:
          m.budgetAmount ??
          (m.type === 'expense'
            ? m.amount
            : m.type === 'income'
              ? 0
              : m.type === 'refund'
                ? -m.amount
                : 0),
      }))
    : [];
  if (Array.isArray(old.bills))
    f.bills = old.bills.map((b) => ({
      id: b.id || uid(),
      name: b.name,
      amount: moneyNum(b.amount),
      group: b.group || 'Otros',
      chargedMonths: b.status === 'paid' ? [finMonth()] : b.chargedMonths || [],
    }));
  f.debts.loan.balance = moneyNum(old.debt ?? f.debts.loan.balance);
  f.goals.japan.saved = moneyNum(old.japan);
  f.goals.japan.target = moneyNum(old.japanGoal ?? f.goals.japan.target);
  f.reconciliations = old.reconciliations || [];
  f.closes = old.closes || old.snapshots || [];
  f.lastReconcile = old.lastReconcile || '';
  f.pin = old.pin || null;
  return f;
}
function moneyState() {
  const secured = !!s.financeVault;
  if (secured && !financeAccessGranted()) throw Error('Dinero está bloqueado');
  let f = secured ? financeVaultSession.finance : s.finance;
  if (!f || f.version !== 2) {
    f = finMigrate(f);
    if (secured) financeVaultSession.finance = f;
    else s.finance = f;
  }
  let d = moneyDefaults2();
  f.balances = { ...d.balances, ...(f.balances || {}) };
  f.budgets = { ...d.budgets, ...(f.budgets || {}) };
  f.debts = {
    loan: { ...d.debts.loan, ...(f.debts?.loan || {}) },
    mortgage: { ...d.debts.mortgage, ...(f.debts?.mortgage || {}) },
  };
  f.goals = {
    japan: { ...d.goals.japan, ...(f.goals?.japan || {}) },
    cushion: { ...d.goals.cushion, ...(f.goals?.cushion || {}) },
  };
  f.movements = Array.isArray(f.movements) ? f.movements : [];
  f.bills = Array.isArray(f.bills) ? f.bills : d.bills;
  f.incomes = Array.isArray(f.incomes) ? f.incomes : d.incomes;
  f.reconciliations = Array.isArray(f.reconciliations) ? f.reconciliations : [];
  f.closes = Array.isArray(f.closes) ? f.closes : [];
  if (!secured && !f.pin && account) {
    try {
      let local = JSON.parse(localStorage.getItem(KEY + '-money-pin-' + account) || 'null');
      if (local?.hash) f.pin = local;
    } catch {}
  }
  return f;
};
function finMoves(month = finMonth()) {
  return moneyState().movements.filter((m) => (m.date || '').slice(0, 7) === month);
}
function finSpentByCategory(month = finMonth()) {
  let out = Object.fromEntries(FIN_CATEGORIES.map((c) => [c, 0]));
  for (let m of finMoves(month)) {
    if (m.category in out) out[m.category] = moneyNum(out[m.category]) + moneyNum(m.budgetAmount);
  }
  return out;
}
function finBillPending(month = finMonth()) {
  return moneyState().bills.filter((b) => !b.chargedMonths?.includes(month));
}
function finIncomePending(month = finMonth()) {
  return moneyState().incomes.filter(
    (i) =>
      !i.confirmedMonths?.includes(month) &&
      (i.months !== 'extra' || ['06', '12'].includes(month.slice(5)))
  );
}
function finCalc() {
  let f = moneyState(),
    spentBy = finSpentByCategory(),
    spent = Object.values(spentBy).reduce((a, v) => a + v, 0),
    budget = Object.values(f.budgets).reduce((a, v) => a + moneyNum(v), 0),
    remaining = Math.max(0, budget - spent),
    operating = ['ing', 'revolut', 'remunerada', 'ropa', 'muebles'].reduce(
      (a, k) => a + moneyNum(f.balances[k]),
      0
    ),
    protectedTotal = moneyNum(f.balances.monzo),
    pendingBills = finBillPending().reduce((a, b) => a + moneyNum(b.amount), 0),
    pendingIncome = finIncomePending().reduce((a, i) => a + moneyNum(i.amount), 0),
    days = finDaysLeft(),
    daily = remaining / days,
    cushions = {
      prudent: Math.max(150, daily * 10),
      real: Math.max(75, daily * 5),
      max: Math.max(25, daily * 2),
    },
    room = Math.max(0, operating - pendingBills),
    scenarios = {
      prudent: Math.max(0, Math.min(remaining * 0.85, room - cushions.prudent)),
      real: Math.max(0, Math.min(remaining, room - cushions.real)),
      max: Math.max(0, Math.min(remaining * 1.15, room - cushions.max)),
    },
    dow = new Date().getDay() || 7,
    weekDays = Math.min(8 - dow, days),
    weekly = (scenarios.real * weekDays) / days,
    receivable = f.movements
      .filter((m) => m.type === 'shared' && !m.repaid)
      .reduce((a, m) => a + moneyNum(m.receivable), 0),
    closing = operating - pendingBills - remaining + pendingIncome,
    total = operating + protectedTotal;
  return {
    f,
    spentBy,
    spent,
    budget,
    remaining,
    operating,
    protectedTotal,
    pendingBills,
    pendingIncome,
    cushions,
    scenarios,
    weekly,
    receivable,
    closing,
    total,
    days,
  };
}

function finAdjust(accountKey, delta) {
  const financeState = moneyState();
  if (accountKey in financeState.balances)
    financeState.balances[accountKey] =
      (Math.round(moneyNum(financeState.balances[accountKey]) * 100) + Math.round(moneyNum(delta) * 100)) / 100;
}
function finApply(movement, direction = 1) {
  if (movement.statementKey) return;
  const amount = moneyNum(movement.amount) * direction;
  if (['expense', 'shared', 'bill'].includes(movement.type)) finAdjust(movement.from, -amount);
  else if (['income', 'refund', 'repayment'].includes(movement.type)) finAdjust(movement.from, amount);
  else if (['transfer', 'saving'].includes(movement.type)) {
    finAdjust(movement.from, -amount);
    finAdjust(movement.to, amount);
  }
}
function finAlerts(c) {
  let a = [];
  if (c.f.lastReconcile !== day())
    a.push([
      'Revisión pendiente',
      'Concilia los saldos de hoy antes de fiarte de las previsiones.',
    ]);
  for (let [cat, used] of Object.entries(c.spentBy)) {
    let limit = moneyNum(c.f.budgets[cat]);
    if (used > limit)
      a.push([
        cat + ' por encima',
        `Has gastado ${euros(used - limit)} más que el límite mensual.`,
      ]);
    else if (used > limit * 0.8)
      a.push([
        cat + ' al ' + Math.round((used / limit) * 100) + ' %',
        'Queda poco margen en esta categoría.',
      ]);
  }
  if (c.scenarios.real < 50)
    a.push([
      'Margen realista bajo',
      `Solo quedan ${euros(c.scenarios.real)} de gasto variable realista.`,
    ]);
  if (c.receivable > 0)
    a.push([
      'Dinero pendiente de cobrar',
      `Tienes ${euros(c.receivable)} adelantados por otras personas.`,
    ]);
  if (!a.length)
    a.push(['Todo bajo control', 'No hay desvíos relevantes con los datos registrados.', 'good']);
  return a;
}
function finScenarioCard(label, value, key, c) {
  let hint =
    key === 'prudent'
      ? 'Más reserva y gasto estimado alto'
      : key === 'real'
        ? 'Tu referencia principal'
        : 'Techo, no objetivo de gasto';
  return `<div class="money-scenario ${key === 'real' ? 'real' : ''}"><small>${label}</small><strong>${euros(value)}</strong><small>${hint}</small><small>Colchón calculado: ${euros(c.cushions[key])}</small></div>`;
}
function finReconcilePanel() {
  const f = moneyState();
  return `<section class="panel money-reconcile" hidden id="fin-reconcile"><div class="money-section-head"><div><span class="eyebrow">REVISIÓN DIARIA</span><h2>¿Cuadran tus cuentas?</h2></div><button data-fin="reconcile-skip">Ahora no</button></div><p>Introduce los saldos reales. La app conservará la diferencia como ajuste de conciliación, no como gasto.</p><form class="money-form" data-fin-form="reconcile">${[
    ['ing', 'ING'],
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
    .join('')}<button class="primary">Conciliar hoy</button></form></section>`;
}
function finQuickForm() {
  let accounts = Object.keys(FIN_ACCOUNTS);
  return `<section class="panel money-entry"><div class="money-section-head"><div><span class="eyebrow">NUEVO MOVIMIENTO</span><h2>¿Qué ha pasado?</h2></div><small>Solo te pediré lo necesario</small></div><form class="money-form money-entry-form" data-fin-form="movement"><label class="wide">Tipo de movimiento<select name="type" data-fin-type><option value="expense">He pagado algo</option><option value="shared">He adelantado un gasto compartido</option><option value="income">He recibido dinero</option><option value="refund">Me han devuelto un pago</option><option value="transfer">He movido dinero entre cuentas</option><option value="saving">He pasado dinero a Monzo</option></select></label><p class="money-entry-hint wide" data-fin-hint>Se descontará de la cuenta y de la categoría elegida.</p><label class="money-amount wide">Importe<input name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0,00" required><span>€</span></label><label class="wide">¿En qué fue?<input name="concept" maxlength="120" placeholder="Por ejemplo: compra en Froiz" required></label><label data-fin-field="from"><span data-fin-account-label>Lo pagué con</span><select name="from">${accounts.map((x) => `<option value="${FIN_ACCOUNTS[x]}">${x}</option>`).join('')}</select></label><label data-fin-field="category">Categoría<select name="category">${FIN_CATEGORIES.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label><label data-fin-field="to" hidden>Cuenta de destino<select name="to">${accounts.map((x) => `<option value="${FIN_ACCOUNTS[x]}">${x}</option>`).join('')}</select></label><label data-fin-field="share" hidden>¿Cuánto te corresponde a ti?<input name="myShare" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Si no lo indicas, contará todo"></label><details class="money-entry-more wide"><summary>Fecha y opciones</summary><div class="money-entry-details"><label>Fecha<input name="date" type="date" value="${day()}" required></label><label class="wish-check" data-fin-field="extraordinary"><input name="extraordinary" type="checkbox"><span>Es un gasto extraordinario</span></label></div></details><button class="primary money-entry-submit" data-fin-submit>Guardar gasto</button></form></section>`;
}
function finUpdateMovementForm(form) {
  if (!form) return;
  let type = form.elements.type.value,
    isTransfer = ['transfer', 'saving'].includes(type),
    isShared = type === 'shared',
    hasCategory = ['expense', 'shared', 'refund'].includes(type),
    labels = {
      expense: [
        'Lo pagué con',
        'Se descontará de la cuenta y de la categoría elegida.',
        'Guardar gasto',
      ],
      shared: [
        'Lo pagué con',
        'Solo tu parte consumirá presupuesto; el resto quedará pendiente de cobro.',
        'Guardar gasto compartido',
      ],
      income: ['Lo recibí en', 'Aumentará el saldo de la cuenta elegida.', 'Guardar ingreso'],
      refund: [
        'Me lo devolvieron en',
        'Recuperará saldo y reducirá el gasto de esa categoría.',
        'Guardar devolución',
      ],
      transfer: [
        'Sale de',
        'No contará como gasto: solo cambiará el dinero de cuenta.',
        'Guardar traspaso',
      ],
      saving: ['Sale de', 'Se moverá a Monzo y quedará como ahorro protegido.', 'Guardar ahorro'],
    }[type];
  form.querySelector('[data-fin-field="to"]').hidden = !isTransfer;
  form.querySelector('[data-fin-field="share"]').hidden = !isShared;
  form.querySelector('[data-fin-field="category"]').hidden = !hasCategory;
  form.querySelector('[data-fin-field="extraordinary"]').hidden = !['expense', 'shared'].includes(
    type
  );
  form.querySelector('[data-fin-account-label]').textContent = labels[0];
  form.querySelector('[data-fin-hint]').textContent = labels[1];
  form.querySelector('[data-fin-submit]').textContent = labels[2];
  form.elements.to.required = isTransfer;
  form.elements.category.required = hasCategory;
}
function finAccountsPanel(c) {
  let f = c.f;
  return `<section class="panel"><div class="money-section-head"><h2>Cuentas</h2><button data-fin="show-reconcile">Actualizar saldos</button></div>${[
    ['ing', 'ING', 'Operativo'],
    ['revolut', 'Revolut', 'Operativo'],
    ['remunerada', 'Revolut · remunerada', 'Utilizable'],
    ['ropa', 'Revolut · ropa', 'Utilizable'],
    ['muebles', 'Revolut · muebles', 'Utilizable'],
    ['monzo', 'Monzo', 'Ahorro protegido'],
  ]
    .map(
      ([k, note, type]) =>
        `<div class="money-account"><span>${note}</span><strong>${euros(f.balances[k])}</strong><small>${type}</small></div>`
    )
    .join(
      ''
    )}<div class="money-mini-grid"><div class="money-mini"><small>Operativo</small><strong>${euros(c.operating)}</strong></div><div class="money-mini"><small>Protegido</small><strong>${euros(c.protectedTotal)}</strong></div><div class="money-mini"><small>Patrimonio líquido</small><strong>${euros(c.total)}</strong></div><div class="money-mini"><small>Pendiente de cobrar</small><strong>${euros(c.receivable)}</strong></div></div></section>`;
}
function finBudgetPanel(c) {
  return `<section class="panel"><div class="money-section-head"><h2>Presupuesto · ${esc(finMonthLabel(finMonth()))}</h2><strong>${euros(c.remaining)} restantes</strong></div><div class="money-chart">${FIN_CATEGORIES.map(
    (cat) => {
      let used = moneyNum(c.spentBy[cat]),
        limit = moneyNum(c.f.budgets[cat]),
        pct = Math.min(100, limit ? (used / limit) * 100 : 0);
      return `<div class="money-chart-row"><span>${esc(cat)}</span><div class="money-progress"><i style="width:${pct}%"></i></div><small>${euros(used)} / ${euros(limit)}</small></div>`;
    }
  ).join(
    ''
  )}</div><small>Los límites se adaptarán al cerrar el mes con una media ponderada de hasta tres meses, excluyendo movimientos extraordinarios.</small></section>`;
}
function finReceiptRows(rows) {
  return rows.map((entry) => {
    const payment = entry.type === 'payment';
    const status = entry.done ? (payment ? 'Pagado' : 'Ingreso confirmado') :
      (payment ? 'Pago pendiente' : 'Ingreso previsto');
    const detail = payment && entry.group ? ' · ' + esc(entry.group) : '';
    const button = entry.done ? '' : '<button data-fin="' + (payment ? 'bill-charge' : 'income-confirm') +
      '" data-id="' + esc(entry.id) + '">' + (payment ? 'Confirmar pago' : 'Confirmar ingreso') + '</button>';
    return '<div class="row' + (entry.done ? ' money-bill-recorded' : '') + '"><div class="grow">' +
      '<strong>' + esc(entry.name) + '</strong><br><small>' + status + detail + ' · ' +
      euros(entry.amount) + '</small></div>' + button + '</div>';
  }).join('');
}
function finBillsPanel(c) {
  const month = finMonth();
  const payments = c.f.bills.map((bill) => ({
    ...bill, done: Boolean(bill.chargedMonths?.includes(month)), type: 'payment',
  }));
  const incomes = c.f.incomes.map((income) => ({
    ...income, done: Boolean(income.confirmedMonths?.includes(month)), type: 'income',
  }));
  const rows = [...payments, ...incomes].sort((a, b) => Number(a.done) - Number(b.done));
  return '<section class="panel money-bills"><div class="money-section-head"><h2>Recibos e ingresos previstos</h2>' +
    '<strong>' + euros(c.pendingBills) + ' reservados para pagos</strong></div>' +
    (finReceiptRows(rows) || empty('No hay recibos ni ingresos previstos.')) + '</section>';
}
function finPendingReceipts(c) {
  const pending = finBillPending().map((bill) => ({ ...bill, type: 'payment' }));
  const preview = pending.slice(0, 3);
  return '<section class="panel money-pending"><div class="money-section-head"><h2>Recibos pendientes</h2>' +
    (pending.length ? '<strong>' + pending.length + ' · ' + euros(c.pendingBills) + '</strong>' : '') + '</div>' +
    (finReceiptRows(preview) || empty('No quedan recibos pendientes este mes.')) +
    '<button data-fin="view" data-view="budget">' +
    (pending.length > preview.length ? 'Ver todos los recibos e ingresos' : 'Ver recibos e ingresos') +
    '</button></section>';
}
function finMovementRows(c) {
  let rows = c.f.movements
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 40);
  return `<section class="panel"><div class="money-section-head"><h2>Movimientos</h2><small>${rows.length} mostrados</small></div>${rows.map((m) => `<div class="row ${m.receivable && !m.repaid ? 'money-receivable' : ''}"><div class="grow"><strong>${esc(m.concept)}</strong><br><small>${esc(m.date)} · ${esc(m.typeLabel || m.type)} · ${esc(m.category || 'Sin categoría')} · ${esc(finAccountName(m.from))}${m.extraordinary ? ' · extraordinario' : ''}${m.statementKey ? ' · Extracto' : ''}</small>${m.receivable ? `<br><small>${m.repaid ? 'Cobrado' : 'Pendiente de cobro'}: ${euros(m.receivable)}</small>` : ''}</div><span class="${['expense', 'shared', 'bill'].includes(m.type) ? 'money-negative' : 'money-positive'}">${m.statementKey ? (m.statementCents < 0 ? '-' : '+') : ['expense', 'shared', 'bill'].includes(m.type) ? '-' : ['income', 'refund', 'repayment'].includes(m.type) ? '+' : ''}${euros(m.amount)}</span>${m.receivable && !m.repaid ? `<button data-fin="repay" data-id="${esc(m.id)}">Cobrado</button>` : ''}<button data-fin="move-edit" data-id="${esc(m.id)}">Editar</button><button data-fin="move-delete" data-id="${esc(m.id)}">×</button></div>`).join('') || empty('Aún no hay movimientos.')}</section>`;
}
function finGoalsDebt(c) {
  let f = c.f,
    j = f.goals.japan,
    pct = Math.min(100, j.target ? (j.saved / j.target) * 100 : 0),
    months = Math.max(1, (2027 - new Date().getFullYear()) * 12 + 10 - (new Date().getMonth() + 1)),
    jNeed = Math.max(0, (j.target - j.saved) / months),
    cushionGap = Math.max(0, f.goals.cushion.target - f.balances.monzo),
    proposal = Math.max(0, c.scenarios.real - jNeed - cushionGap),
    rates = [f.debts.loan.rate, f.debts.mortgage.rate],
    choice = rates.every(Number.isFinite)
      ? rates[0] >= rates[1]
        ? 'préstamo personal'
        : 'hipoteca'
      : 'la deuda con mayor tipo, cuando completes las TAE';
  return `<div class="money-split"><section class="panel"><h2>Objetivos</h2><h3>${esc(j.name)}</h3><div class="money-progress"><i style="width:${pct}%"></i></div><p><strong>${euros(j.saved)}</strong> de ${euros(j.target)} · referencia mensual ${euros(jNeed)}</p><form data-fin-form="japan"><label>Reservar dentro de Monzo<input name="amount" type="number" min="0.01" step="0.01" required></label><button class="primary">Reservar</button></form><h3>Colchón protegido</h3><p>${euros(f.balances.monzo)} de ${euros(f.goals.cushion.target)}</p></section><section class="panel"><h2>Deuda y amortización</h2>${Object.entries(
    f.debts
  )
    .map(
      ([k, d]) =>
        `<div class="money-account"><span>${esc(d.name)}</span><strong>${euros(d.balance)}</strong><small>Cuota ${euros(d.payment)}${d.insurance ? ' + seguro ' + euros(d.insurance) : ''} · TAE ${Number.isFinite(d.rate) ? d.rate + ' %' : 'pendiente'}</small></div>`
    )
    .join(
      ''
    )}<p><strong>Propuesta actual:</strong> primero Japón, después completar el colchón y, si sobra margen, valorar hasta ${euros(proposal)} para ${choice}.</p><button data-fin="debt-edit">Actualizar deudas y TAE</button></section></div>`;
}
// Explica el margen sin alterar el cálculo financiero ni los saldos registrados.
function finMarginBreakdown(c) {
  const rows = [
    ['Saldo operativo actual', c.operating, 'Incluye las huchas operativas; excluye Monzo protegido.'],
    ['Ingresos pendientes', c.pendingIncome, 'Previstos, todavía no disponibles para gastar.'],
    ['Gastos fijos pendientes', c.pendingBills, 'Reservados para los recibos del mes.'],
    ['Presupuesto variable restante', c.remaining, 'Límite mensual menos gasto variable registrado.'],
  ];
  return '<div class="money-summary-grid" aria-label="Resumen de disponibilidad">' +
    rows.map(([label, amount, hint]) => '<div class="money-summary-kpi"><small>' + esc(label) +
      '</small><strong>' + euros(amount) + '</strong><small>' + esc(hint) + '</small></div>').join('') +
    '</div><details class="slot-more money-margin-breakdown"><summary>¿Cómo se calcula el margen?</summary>' +
    '<dl><div><dt>Saldo operativo actual</dt><dd>' + euros(c.operating) + '</dd></div>' +
    '<div><dt>Menos recibos pendientes</dt><dd>' + euros(c.pendingBills) + '</dd></div>' +
    '<div><dt>Menos colchón realista</dt><dd>' + euros(c.cushions.real) + '</dd></div>' +
    '<div><dt>Disponible tras reservas</dt><dd>' + euros(Math.max(0, c.operating - c.pendingBills - c.cushions.real)) + '</dd></div>' +
    '<div><dt>Límite: presupuesto variable restante</dt><dd>' + euros(c.remaining) + '</dd></div>' +
    '<div><dt>Margen realista del mes</dt><dd>' + euros(c.scenarios.real) + '</dd></div></dl>' +
    '<small>El margen es el menor entre el disponible tras reservas y el presupuesto restante, nunca inferior a cero. No anticipa ingresos pendientes. La cifra semanal reparte el margen entre los días restantes del mes.</small></details>';
}
function finDashboard(c) {
  const alerts = finAlerts(c);
  const commitment = c.f.lastReconcile !== day() ? 'Conciliar hoy' : 'Actualizar saldos';
  const scenarios = '<div class="money-scenarios">' +
    finScenarioCard('Realista', c.scenarios.real, 'real', c) +
    finScenarioCard('Prudente', c.scenarios.prudent, 'prudent', c) +
    finScenarioCard('Máximo', c.scenarios.max, 'max', c) + '</div>';
  return `<section class="panel money-margin">
    <small>${esc(finMonthLabel(finMonth()))}</small>
    <div class="money-section-head">
      <div><h2>Margen realista del mes</h2><strong class="money-main-amount">${euros(c.scenarios.real)}</strong></div>
      <button class="primary" data-fin="view" data-view="moves" data-fin-new-movement>Registrar movimiento</button>
    </div>
    <small>Margen para esta semana · ${euros(c.weekly)}</small>
    ${finMarginBreakdown(c)}
    </section>` +
    finPendingReceipts(c) +
    '<div class="money-toolbar"><button data-fin="show-reconcile">' + commitment + '</button></div>' +
    finReconcilePanel() +
    fold('Avisos', alerts.map(([title, detail, style]) =>
      '<div class="money-alert ' + (style || '') + '"><strong>' + esc(title) +
      '</strong><br><small>' + esc(detail) + '</small></div>').join('')) +
    fold('Escenarios de gasto', scenarios +
      '<p class="muted">Saldo operativo previsto al cierre · ' + euros(c.closing) + '</p>') +
    fold('Cuentas y saldos', finAccountsPanel(c));
}
function finClosePanel(c) {
  let closed = c.f.closes.some((x) => x.month === finMonth()),
    early = new Date().getDate() < 25;
  return `<section class="panel"><div class="money-section-head"><h2>Cierre mensual guiado</h2><strong>${closed ? 'Cerrado' : 'Pendiente'}</strong></div><p>1. Concilia saldos. 2. Revisa recibos e ingresos. 3. Comprueba extraordinarios. 4. Guarda la fotografía y adapta presupuestos.</p>${early ? '<div class="money-alert"><strong>Aún queda bastante mes.</strong><br><small>Puedes consultar la previsión, pero conviene cerrar a partir del día 25.</small></div>' : ''}<div class="money-mini-grid"><div class="money-mini"><small>Gasto variable</small><strong>${euros(c.spent)}</strong></div><div class="money-mini"><small>Cierre operativo previsto</small><strong>${euros(c.closing)}</strong></div><div class="money-mini"><small>Japón</small><strong>${euros(c.f.goals.japan.saved)}</strong></div><div class="money-mini"><small>Deuda total</small><strong>${euros(c.f.debts.loan.balance + c.f.debts.mortgage.balance)}</strong></div></div><button data-fin="month-close" ${closed ? 'disabled' : ''}>${closed ? 'Mes cerrado' : 'Cerrar ' + esc(finMonthLabel(finMonth()))}</button></section>`;
}
function finFullPanel(c) {
  let current = {
      month: finMonth(),
      total: c.total,
      protected: c.protectedTotal,
      debt: c.f.debts.loan.balance + c.f.debts.mortgage.balance,
      spent: c.spent,
    },
    history = [...c.f.closes, current].slice(-6);
  return `<section class="panel"><h2>Panel completo</h2><h3>Evolución mensual</h3><div class="money-chart">${history.map((x) => `<div class="money-chart-row"><span>${esc(x.month)}</span><div class="money-progress"><i style="width:${Math.min(100, (moneyNum(x.total) / Math.max(1, ...history.map((h) => moneyNum(h.total)))) * 100)}%"></i></div><small>${euros(x.total)}</small></div>`).join('')}</div><div class="money-mini-grid" style="margin-top:12px"><div class="money-mini"><small>Gasto variable del mes</small><strong>${euros(c.spent)}</strong></div><div class="money-mini"><small>Ahorro protegido</small><strong>${euros(c.protectedTotal)}</strong></div><div class="money-mini"><small>Deuda total</small><strong>${euros(c.f.debts.loan.balance + c.f.debts.mortgage.balance)}</strong></div><div class="money-mini"><small>Patrimonio líquido</small><strong>${euros(c.total)}</strong></div></div></section>`;
}
function money() {
  let c = finCalc(),
    views = {
      summary: () => finDashboard(c),
      moves: () => financeStatementPanel() + finQuickForm() + finMovementRows(c),
      budget: () => finBudgetPanel(c) + finBillsPanel(c),
      goals: () => finGoalsDebt(c) + finFullPanel(c) + finClosePanel(c),
    };
  const security = '<section class="panel money-security"><details class="slot-more"><summary>Seguridad</summary>' +
    '<div class="actions">' + (s.financeVault
      ? '<button data-fin-pin-action="download-vault">Copia cifrada</button>'
      : '<button data-fin-pin-action="activate-vault">Cifrar Dinero</button><button data-fin-pin-action="change">Cambiar PIN</button>') +
    '</div></details><button data-fin-pin-action="lock">Bloquear</button></section>';
  return `<section class="panel"><h2>Dinero</h2><div class="money-view-tabs">${[
    ['summary', 'Resumen'],
    ['moves', 'Movimientos'],
    ['budget', 'Presupuesto'],
    ['goals', 'Objetivos y panel'],
  ]
    .map(
      ([k, l]) =>
        `<button data-fin="view" data-view="${k}" class="${finView === k ? 'active' : ''}">${l}</button>`
    )
    .join('')}</div></section>${views[finView]?.() || views.summary()}${security}`;
};
function pinRecord() {
  return moneyState().pin || null;
};
function moneyPinScreen() {
  if (s.financeVault) return financeVaultScreen();
  const canRestore = canRecoverEmptyFinance();
  let setup = !pinRecord();
  return `<section class="panel pinbox"><span class="eyebrow">✦ ZONA PRIVADA</span><h2>${setup ? 'Crea el PIN de Dinero' : 'Dinero está protegido'}</h2><p>${setup ? 'Elige entre 4 y 6 cifras. Será el mismo en todos tus dispositivos.' : 'Introduce tu PIN para consultar cuentas, presupuestos y movimientos.'}</p><form data-fin-pin="unlock"><label>PIN<input name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,6}" minlength="4" maxlength="6" required autofocus></label><label ${setup ? '' : 'hidden'}>Repite el PIN<input name="confirmPin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,6}" minlength="4" maxlength="6" ${setup ? 'required' : ''}></label><p id="pin-error" class="pin-error" role="alert"></p><div class="actions"><button class="primary">${setup ? 'Guardar y entrar' : 'Entrar en Dinero'}</button><button type="button" data-fin-pin-action="back">Volver</button></div></form>${canRestore ? '<button type="button" data-fin-pin-action="restore-vault">Recuperar copia de Dinero</button>' : ''}${setup ? '' : `<button type="button" data-fin-pin-action="recover">He olvidado el PIN</button>`}${finRecovery ? `<form data-fin-pin="recover"><label>Contraseña de Mi aventura diaria<input name="password" type="password" required autocomplete="current-password"></label><button class="primary">Verificar y crear otro PIN</button></form>` : ''}<p class="pin-note">La agenda, hábitos y el resto de la app no están bloqueados.</p></section>`;
};
function finLock() {
  clearFinanceVaultSession();
  moneyUnlocked = false;
  clearTimeout(finTimer);
  if (tab === 'Dinero') render();
}
function finTouch() {
  clearTimeout(finTimer);
  if (tab === 'Dinero' && financeAccessGranted()) finTimer = setTimeout(finLock, 5 * 60 * 1000);
}
function financeSettings() {
  return fold(
      'PIN del apartado Dinero',
      `<p>El mismo PIN protege Dinero en todos tus dispositivos y se bloquea tras 00:05 de inactividad.</p><button data-fin-pin-action="manage">Gestionar PIN</button><p class="muted">No se muestra ninguna cifra financiera fuera del apartado protegido.</p>`
    );
}
document.addEventListener('pointerdown', finTouch, { passive: true });
document.addEventListener('keydown', finTouch);
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-fin-type]')) finUpdateMovementForm(e.target.form);
});
document.addEventListener(
  'submit',
  async (e) => {
    let form = e.target;
    if (form.dataset.finForm) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!financeAccessGranted() || financeVaultSaving) return;
      let f = moneyState(),
        v = Object.fromEntries(new FormData(form));
      if (form.dataset.finForm === 'reconcile') {
        let diffs = {};
        for (let k of Object.keys(f.balances)) {
          let next = moneyNum(v[k]),
            diff = moneyNum(next - moneyNum(f.balances[k]));
          if (diff) diffs[k] = diff;
          f.balances[k] = next;
        }
        f.lastReconcile = day();
        f.updated = day();
        f.reconciliations.unshift({ id: uid(), date: day(), diffs, balances: { ...f.balances } });
      } else if (form.dataset.finForm === 'movement') {
        let amount = moneyNum(v.amount),
          share = v.type === 'shared' ? (v.myShare === '' ? amount : moneyNum(v.myShare)) : amount;
        if (amount <= 0 || share < 0 || (share > amount && v.type === 'shared')) {
          alert('Revisa el importe total y tu parte.');
          return;
        }
        if (['transfer', 'saving'].includes(v.type) && v.from === v.to) {
          alert('Elige dos cuentas diferentes.');
          return;
        }
        let labels = {
            expense: 'Gasto',
            income: 'Ingreso',
            transfer: 'Traspaso',
            saving: 'Ahorro protegido',
            shared: 'Gasto compartido',
            refund: 'Devolución',
          },
          m = {
            id: uid(),
            date: v.date,
            type: v.type,
            typeLabel: labels[v.type],
            concept: v.concept.trim(),
            amount,
            from: v.from,
            to: v.type === 'saving' ? 'monzo' : v.to,
            category: v.category,
            extraordinary: !!v.extraordinary,
            budgetAmount:
              v.type === 'expense'
                ? amount
                : v.type === 'shared'
                  ? share
                  : v.type === 'refund'
                    ? -amount
                    : 0,
            receivable: v.type === 'shared' ? amount - share : 0,
            repaid: false,
          };
        finApply(m);
        f.movements.unshift(m);
      } else if (form.dataset.finForm === 'japan') {
        let amount = moneyNum(v.amount);
        if (amount <= 0 || f.goals.japan.saved + amount > f.balances.monzo) {
          alert('La reserva de Japón no puede superar el saldo de Monzo.');
          return;
        }
        f.goals.japan.saved = moneyNum(f.goals.japan.saved) + amount;
      } else if (form.dataset.finForm === 'debt') {
        for (let k of ['loan', 'mortgage']) {
          f.debts[k].balance = moneyNum(v[k + 'Balance']);
          f.debts[k].rate = v[k + 'Rate'] === '' ? null : moneyNum(v[k + 'Rate']);
        }
      }
      await saveFinance();
      finTouch();
      return;
    }
    if (form.dataset.finPin) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (s.financeVault) {
        if (form.dataset.finPin === 'vault') await unlockFinanceVault(form, form.elements.password.value);
        return;
      }
      let f = moneyState(),
        v = Object.fromEntries(new FormData(form));
      if (form.dataset.finPin === 'recover') {
        let { data } = await client.auth.getUser(),
          email = data?.user?.email;
        if (!email) return;
        let { error } = await client.auth.signInWithPassword({ email, password: v.password });
        if (error) {
          $('pin-error').textContent = 'La contraseña no es correcta.';
          return;
        }
        localStorage.removeItem(pinKey());
        f.pin = null;
        finRecovery = false;
        await saveFinance();
        return;
      }
      let pin = v.pin,
        record = pinRecord(),
        now = Date.now();
      if (now < pinBlockedUntil) {
        $('pin-error').textContent =
          'Espera ' + Math.ceil((pinBlockedUntil - now) / 1000) + ' segundos.';
        return;
      }
      if (!/^\d{4,6}$/.test(pin)) {
        $('pin-error').textContent = 'El PIN debe tener entre 4 y 6 cifras.';
        return;
      }
      if (!record) {
        if (pin !== v.confirmPin) {
          $('pin-error').textContent = 'Los dos PIN no coinciden.';
          return;
        }
        let salt = pinBytes();
        f.pin = { salt, hash: await pinHash(pin, salt), created: new Date().toISOString() };
        moneyUnlocked = true;
        await saveFinance();
        finTouch();
        return;
      }
      if ((await pinHash(pin, record.salt)) === record.hash) {
        pinFailures = 0;
        moneyUnlocked = true;
        if (f.lastReconcile !== day()) finView = 'summary';
        await saveFinance();
        finTouch();
        return;
      }
      pinFailures++;
      if (pinFailures >= 5) {
        pinBlockedUntil = Date.now() + 30000;
        pinFailures = 0;
        $('pin-error').textContent = 'Demasiados intentos. Espera 30 segundos.';
      } else
        $('pin-error').textContent =
          'PIN incorrecto. Te quedan ' + (5 - pinFailures) + ' intentos.';
    }
  },
  true
);
document.addEventListener(
  'click',
  async (e) => {
    let b = e.target.closest('[data-fin],[data-fin-pin-action]');
    if (!b) return;
    e.stopImmediatePropagation();
    if (b.dataset.finPinAction === 'manage' || b.dataset.finPinAction === 'back' || b.dataset.finPinAction === 'lock') {
      const action = b.dataset.finPinAction;
      moneyUnlocked = false;
      clearFinanceVaultSession();
      clearTimeout(finTimer);
      if (action !== 'lock') tab = action === 'manage' ? 'Dinero' : 'Hoy';
      render();
      if (action !== 'lock') window.scrollTo(0, 0);
      return;
    }
    if (b.dataset.finPinAction === 'restore-vault') {
      openFinanceRestore();
      return;
    }
    if (b.dataset.finPinAction === 'activate-vault') {
      openFinanceActivation();
      return;
    }
    if (b.dataset.finPinAction === 'download-vault') {
      if (s.financeVault && financeAccessGranted() && !financeVaultSaving) downloadFinanceVault(s.financeVault);
      return;
    }
    if (s.financeVault && (!financeAccessGranted() || financeVaultSaving || b.dataset.finPinAction)) return;
    if (b.dataset.fin && (!financeAccessGranted() || financeVaultSaving)) return;
    let f = moneyState(),
      a = b.dataset.fin,
      id = b.dataset.id;
    if (b.dataset.finPinAction) {
      let p = b.dataset.finPinAction;
      if (p === 'recover') {
        finRecovery = true;
        render();
      } else if (p === 'change' && moneyUnlocked) {
        if (!confirm('¿Crear un PIN nuevo para Dinero en todos tus dispositivos?')) return;
        localStorage.removeItem(pinKey());
        f.pin = null;
        moneyUnlocked = false;
        await saveFinance();
      }
      return;
    }
    if (a === 'view') {
      finView = b.dataset.view;
      render();
      finTouch();
      if (b.hasAttribute('data-fin-new-movement'))
        document.querySelector('[data-fin-form="movement"] [name="amount"]')?.focus();
      return;
    }
    if (a === 'show-reconcile') {
      $('fin-reconcile').hidden = false;
      $('fin-reconcile').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (a === 'reconcile-skip') {
      f.lastReconcile = day();
      await saveFinance();
      return;
    }
    if (a === 'bill-charge') {
      let bill = f.bills.find((x) => x.id === id);
      if (!bill || bill.chargedMonths?.includes(finMonth())) return;
      let account = prompt('Cuenta del cargo: ING o Revolut', 'ING');
      if (account === null) return;
      let key = /revolut/i.test(account || '') ? 'revolut' : 'ing',
        m = {
          id: uid(),
          date: day(),
          type: 'bill',
          typeLabel: 'Recibo',
          concept: bill.name,
          amount: bill.amount,
          from: key,
          category: 'Gastos fijos',
          budgetAmount: 0,
        };
      finApply(m);
      f.movements.unshift(m);
      (bill.chargedMonths ??= []).push(finMonth());
      await saveFinance();
      return;
    }
    if (a === 'income-confirm') {
      let inc = f.incomes.find((x) => x.id === id);
      if (!inc) return;
      let account = prompt('Cuenta del ingreso: ING o Revolut', 'ING');
      let key = /revolut/i.test(account || '') ? 'revolut' : 'ing',
        m = {
          id: uid(),
          date: day(),
          type: 'income',
          typeLabel: 'Ingreso',
          concept: inc.name,
          amount: inc.amount,
          from: key,
          category: 'Ingresos',
          budgetAmount: 0,
        };
      finApply(m);
      f.movements.unshift(m);
      (inc.confirmedMonths ??= []).push(finMonth());
      await saveFinance();
      return;
    }
    if (a === 'repay') {
      let m = f.movements.find((x) => x.id === id);
      if (!m || m.repaid) return;
      let r = {
        id: uid(),
        date: day(),
        type: 'repayment',
        typeLabel: 'Cobro compartido',
        concept: 'Devolución · ' + m.concept,
        amount: m.receivable,
        from: m.from,
        category: m.category,
        budgetAmount: 0,
        sourceId: m.id,
      };
      finApply(r);
      f.movements.unshift(r);
      m.repaid = true;
      await saveFinance();
      return;
    }
    if (a === 'move-delete') {
      let m = f.movements.find((x) => x.id === id);
      if (!m || !confirm(m.statementKey ? '¿Eliminar este movimiento del extracto registrado? El saldo se conserva.'
        : '¿Eliminar este movimiento y deshacer su efecto en el saldo?')) return;
      finApply(m, -1);
      f.movements = f.movements.filter((x) => x.id !== id && x.sourceId !== id);
      await saveFinance();
      return;
    }
    if (a === 'move-edit') {
      let m = f.movements.find((x) => x.id === id);
      if (!m) return;
      let raw = prompt('Importe corregido', String(m.amount));
      if (raw === null) return;
      let amount = moneyNum(raw),
        concept = prompt('Concepto', m.concept);
      if (amount <= 0 || concept === null || !concept.trim()) return;
      if (m.statementKey && ['expense', 'refund'].includes(m.type)) {
        const categories = FIN_CATEGORIES.map((category, index) => (index + 1) + '. ' + category).join('\n');
        const selected = prompt('Categoría de presupuesto\n' + categories, String(FIN_CATEGORIES.indexOf(m.category) + 1));
        if (selected === null || !FIN_CATEGORIES[Number(selected) - 1]) return;
        m.category = FIN_CATEGORIES[Number(selected) - 1];
      }
      finApply(m, -1);
      let ratio = m.type === 'shared' && m.amount ? m.budgetAmount / m.amount : 1;
      m.amount = amount;
      m.concept = concept.trim();
      if (m.type === 'expense') m.budgetAmount = amount;
      if (m.type === 'shared') {
        m.budgetAmount = moneyNum(amount * ratio);
        m.receivable = amount - m.budgetAmount;
      }
      if (m.type === 'refund') m.budgetAmount = -amount;
      finApply(m, 1);
      await saveFinance();
      return;
    }
    if (a === 'month-close') {
      if (f.closes.some((x) => x.month === finMonth())) return;
      if (
        new Date().getDate() < 25 &&
        !confirm('Todavía queda bastante mes. ¿Quieres cerrarlo igualmente?')
      )
        return;
      let actuals = finSpentByCategory(),
        entry = {
          id: uid(),
          month: finMonth(),
          date: day(),
          total: finCalc().total,
          operating: finCalc().operating,
          protected: finCalc().protectedTotal,
          spent: finCalc().spent,
          categoryActuals: actuals,
          debt: f.debts.loan.balance + f.debts.mortgage.balance,
          balances: { ...f.balances },
          goals: JSON.parse(JSON.stringify(f.goals)),
        };
      f.closes.push(entry);
      let history = f.closes.filter((x) => x.categoryActuals).slice(-3),
        weights = [1, 2, 3].slice(-history.length),
        sum = weights.reduce((a, x) => a + x, 0);
      for (let cat of FIN_CATEGORIES) {
        let value =
          history.reduce((a, x, i) => a + moneyNum(x.categoryActuals[cat]) * weights[i], 0) / sum;
        if (value > 0) f.budgets[cat] = moneyNum(value);
      }
      await saveFinance();
      return;
    }
    if (a === 'debt-edit') {
      let loan = f.debts.loan,
        mort = f.debts.mortgage;
      let lb = prompt('Saldo pendiente del préstamo', String(loan.balance)),
        lr = prompt('TAE del préstamo (vacío si no la sabes)', loan.rate ?? ''),
        mb = prompt('Saldo pendiente de la hipoteca', String(mort.balance)),
        mr = prompt('TAE de la hipoteca (vacío si no la sabes)', mort.rate ?? '');
      if ([lb, mb].some((x) => x === null)) return;
      loan.balance = moneyNum(lb);
      loan.rate = lr === '' ? null : moneyNum(lr);
      mort.balance = moneyNum(mb);
      mort.rate = mr === '' ? null : moneyNum(mr);
      await saveFinance();
      return;
    }
  },
  true
);
