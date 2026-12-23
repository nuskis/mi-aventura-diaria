// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/continuation.js
'use strict';

function canRecordProgress(item) {
  return item.status === 'pending' && !item.reservationOnly &&
    s.tasks.some((task) => task.id === item.taskId);
}

function remainingProgressSteps(item, date) {
  return item.run ? item.run.steps.slice(item.run.index) : executionSteps(item, date);
}

// Reparte el tiempo restante entre los pasos pendientes conservando sus nombres y su orden.
function resizeProgressSteps(steps, minutes) {
  const total = steps.reduce((sum, step) => sum + step.mins, 0);
  let allocated = 0;
  let previous = 0;
  return steps.map((step) => {
    previous += step.mins;
    const target = Math.round(previous * (minutes - steps.length) / total);
    const mins = 1 + target - allocated;
    allocated = target;
    return { ...step, mins };
  });
}

// El intervalo original sigue ocupado y la continuación se programa por separado.
function reserveOriginalActivity(plan, item) {
  const id = 'reservation:' + item.id;
  const at = item.at ?? item.start;
  plan.items.push({
    id, taskId: id, originalTaskId: item.taskId, name: item.name, kind: 'fixed', status: 'pending', reservationOnly: true,
    at, start: at, end: at + item.duration, duration: item.duration,
  });
}
function continuationBlocker(item) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  if (!task?.continuation?.after) return null;
  const prerequisite = s.tasks.find((candidate) => candidate.id === task.continuation.after);
  return prerequisite?.done ? null : prerequisite || { name: task.continuation.afterName };
}

function continuationCandidates(plan, item) {
  return plan.items.filter((candidate) => {
    if (candidate === item || candidate.status !== 'pending' || candidate.reservationOnly) return false;
    let task = s.tasks.find((entry) => entry.id === candidate.taskId);
    const visited = new Set([item.taskId]);
    while (task?.continuation?.after) {
      if (visited.has(task.id)) return false;
      visited.add(task.id);
      task = s.tasks.find((entry) => entry.id === task.continuation.after);
      if (task?.id === item.taskId) return false;
    }
    return true;
  });
}

// Conserva las continuaciones antiguas y permite ordenar la ropa antes de terminar el dormitorio.
function isBedroomContinuation(task) {
  return ['recoger-objetos-dormitorio','dormitorio-clear-left','dormitorio-clear-right','dormitorio-clear-dresser'].includes(task?.optionalKey);
}

// Ofrece el vestidor como desbloqueo opcional cuando todavía no está en la jornada.
function missingDressingRoom(plan, item, date) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  if (!isBedroomContinuation(task) || dayPreferences(date).context !== 'Valladolid')
    return null;
  const key = 'guardar-ropa-en-el-armario';
  if (plan.items.some((candidate) =>
    s.tasks.some((entry) => entry.id === candidate.taskId && entry.optionalKey === key))) return null;
  return activityCatalog(date).find(([id]) => id === key);
}

function saveContinuation(plan, item, date, minutes, after) {
  if (!canRecordProgress(item) || !Number.isInteger(minutes) || minutes < 1 || minutes > 720)
    return false;
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  const steps = remainingProgressSteps(item, date);
  if (!steps.length || minutes < steps.length) return false;
  let prerequisite = null;
  if (after === 'dressing-room') {
    const entry = missingDressingRoom(plan, item, date);
    if (!entry) return false;
    const [optionalKey, name, cat, mins] = entry;
    prerequisite = { id: uid(), name, cat, mins, kind: 'flex', date, done: false,
      priority: false, optionalKey, optionalContext: dayPreferences(date).context };
    s.tasks.push(prerequisite);
    plan.items.push(planItem(prerequisite));
  } else if (after) {
    if (!continuationCandidates(plan, item).some((candidate) => candidate.taskId === after))
      return false;
    prerequisite = s.tasks.find((candidate) => candidate.id === after);
    if (!prerequisite) return false;
  }
  if (prerequisite?.autoGap) {
    delete prerequisite.autoGap;
    prerequisite.kind = 'flex';
    plan.items.find((candidate) => candidate.taskId === prerequisite.id).kind = 'flex';
  }
  if (prerequisite?.optionalKey) prerequisite.carryContinuation = true;
  const n = nowMinutes();
  const run = item.run;
  const fixedStart = item.at ?? item.start;
  const fixedEnd = Math.min(n, fixedStart + item.duration);
  const spans = run ? netSpans(run.started, n, run.pauses) :
    item.kind === 'fixed' && isWorkMeeting(task) && fixedEnd > fixedStart ? [[fixedStart, fixedEnd]] : [];
  const elapsed = run ? spans.reduce((sum, [a, b]) => sum + b - a, 0) : null;
  const records = task.continuation?.records || [];
  const work = workTask(item);
  task.continuation = {
    records: continuationBlocker(item) ? records : [...records, {
      date, at: n, elapsed, workSpans: work ? spans : [], steps: run?.actual || [],
    }],
    steps: resizeProgressSteps(steps, minutes),
    after: prerequisite?.id || null,
    afterName: prerequisite?.name || '',
  };
  if (item.kind === 'fixed' && !item.outing) reserveOriginalActivity(plan, item);
  if (work) task.workFlexible = true;
  if (item.kind === 'fixed' || task.autoGap || work) {
    delete task.autoGap;
    task.kind = item.kind = 'flex';
  }
  task.mins = item.duration = minutes;
  delete item.run;
  item.deferUntil = n + 1;
  return true;
}

function continuationControls(item) {
  if (!canRecordProgress(item)) return '';
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  const blocker = continuationBlocker(item);
  return (task.continuation ? '<small>Avance guardado · ' + esc(durationText(item.duration)) +
    ' pendientes' + (blocker ? ' · Después de ' + esc(blocker.name) : '') + '</small> ' : '') +
    '<button data-action="progress-edit" data-id="' + esc(item.id) + '">' +
    (blocker ? 'Cambiar continuación' : 'Hecho en parte') + '</button>';
}

function openContinuationEditor(plan, item, date) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  const candidates = continuationCandidates(plan, item);
  const preferred = (candidate) => isBedroomContinuation(task) &&
    s.tasks.some((entry) => entry.id === candidate.taskId && entry.optionalKey === 'guardar-ropa-en-el-armario');
  candidates.sort((a, b) => Number(preferred(b)) - Number(preferred(a)));
  const current = task.continuation?.after;
  const option = (id, name) => '<option value="' + esc(id) + '"' +
    (current === id ? ' selected' : '') + '>' + esc(name) + '</option>';
  const special = missingDressingRoom(plan, item, date);
  recoveryDialog('continuation-editor',
    '<form data-form="activity-progress" data-id="' + esc(item.id) +
    '"><h2>' + esc(item.name) + '</h2><label>Tiempo que falta (hh:mm)' +
    durationInput('minutes', Math.min(720, item.duration)) + '</label><label>Continuar después de<select name="after">' +
    option('', 'Cuando haya hueco') + (special ? option('dressing-room', special[1]) : '') +
    candidates.map((candidate) => option(candidate.taskId, candidate.name)).join('') +
    '</select></label><div class="actions"><button type="button" data-action="progress-close">Cancelar</button>' +
    '<button class="primary">Guardar avance</button></div></form>');
}
;
// js/today-tasks.js
'use strict';

function previousDayTasks(date) {
  if (date!==day() || s.plans?.[date]?.closedAt!=null) return [];
  return pastMissionCandidates(s.plans?.[date],date,true);
}

function previousDayPanel(date) {
  const entries=previousDayTasks(date);
  if (!entries.length) return '';
  const resumable=entry=>!entry.waiting && Boolean(entry.task.continuation || entry.task.carryContinuation);
  const ordered=[...entries].sort((a,b)=>Number(resumable(b))-Number(resumable(a)));
  const rows=ordered.map(({task,previous:{item,source},waiting})=>{
    const details=[spanishDate(item.movedFrom||source),durationText(item.duration)];
    if (task.continuation || task.carryContinuation) details.push('Continuación pendiente');
    if (waiting) details.push(waiting);
    else if (task.keepDate) details.push('Fecha protegida');
    return '<div class="row"><div class="grow"><strong>'+esc(task.name)+'</strong><br><small>'+
      esc(details.join(' · '))+'</small></div>'+(waiting?'':'<button data-action="recover-today" data-id="'+
      esc(task.id)+'">Programar hoy</button>')+'</div>';
  });
  const title='Pendientes de días anteriores · '+entries.length;
  if(ordered.some(resumable)) return '<details class="fold" open><summary>'+title+'</summary><div class="fold-body">'+rows.join('')+'</div></details>';
  return fold(title,rows.join(''));
}

function todayTaskChoices(date = day()) {
  const assigned = new Set(Object.entries(s.plans || {}).flatMap(([planDay, plan]) =>
    plan.items.filter((item) => item.status !== 'skipped' || planDay >= date).map((item) => item.taskId)
  ));
  const pending = s.tasks.filter((task) => eligibleTask(task, date) && !assigned.has(task.id))
    .map((task) => ({ value: 'task:' + task.id, name: task.name, mins: task.mins, task }));
  for (const {task,previous,waiting} of previousDayTasks(date)) {
    if (!waiting) pending.push({value:'task:'+task.id,name:task.name,mins:previous.item.duration,task,previous});
  }
  const suggestions = optionalChoices(date, null, 1440, nowMinutes(), true)
    .filter((entry) => entry[4] !== 'conditional')
    .map(([key, name, category, mins]) => ({ value: 'catalog:' + key, key, name, category, mins }));
  return { pending, suggestions };
}

function todayTaskResults({ pending, suggestions }, query) {
  const words = libraryNormalize(query).split(/\s+/).filter(Boolean);
  const group = (title, choices) => {
    const matches = choices.filter((choice) =>
      words.every((word) => libraryNormalize(choice.name).includes(word)));
    if (!matches.length) return '';
    return '<fieldset><legend>' + title + '</legend>' + matches.map((choice) =>
      '<button class="today-task-result" name="choice" value="' + esc(choice.value) + '">' +
      '<span>' + esc(choice.name) + '</span><small>' + esc(durationText(choice.mins)) +
      '</small></button>').join('') + '</fieldset>';
  };
  return group('Misiones pendientes', pending) + group('Sugerencias', suggestions) ||
    '<p role="status">No hay tareas que coincidan.</p>';
}

function openTodayTaskPicker() {
  const choices = todayTaskChoices();
  const dialog = recoveryDialog('today-task-picker',
    '<form data-form="today-add-task"><h2>Añadir tarea a hoy</h2>' +
    '<label>Buscar tarea<input type="search" autocomplete="off" autofocus></label>' +
    '<label class="wish-check"><input type="checkbox" name="priority"><span>Marcar la tarea elegida como prioritaria</span></label>' +
    '<div class="today-task-results"></div>' +
    '<div class="actions"><button type="button" data-action="today-task-close">Cancelar</button></div></form>');
  const search = dialog.querySelector('input');
  const results = dialog.querySelector('.today-task-results');
  const refreshResults = () => { results.innerHTML = todayTaskResults(choices, search.value); };
  search.addEventListener('input', refreshResults);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });
  refreshResults();
}

function addTaskToToday(value, priority = false) {
  const date = day();
  const { pending, suggestions } = todayTaskChoices(date);
  const choice = [...pending, ...suggestions].find((entry) => entry.value === value);
  if (!choice || s.plans?.[date]?.closedAt!=null) return null;
  const preferences = dayPreferences(date);
  const now = nowMinutes();
  const plan = getOrCreateDayPlan(date);
  const task = choice.task || {
    id: uid(), name: choice.name, cat: choice.category, mins: choice.mins, date,
    optionalKey: choice.key, optionalContext: preferences.context,
    kind: 'flex', priority: false, done: false,
  };
  if (!choice.task) s.tasks.push(task);
  if (priority) task.priority = true;
  task.keepDate = true;
  const item = choice.previous?.item || planItem(task);
  if (choice.previous) {
    const {old,source}=choice.previous;
    old.items=old.items.filter(entry=>entry!==item);
    item.movedFrom??=source;
    delete item.deferUntil;
  }
  task.date=date;
  if (task.cat==='Casa') task.optionalContext??=preferences.context;
  plan.items.push(item);
  reschedule(plan, now, date);
  return item;
}

function homeProjectGroups(context) {
  const groups=new Map();
  for(const task of s.tasks) {
    if(task.cat!=='Casa'||!task.homeProject||task.optionalContext!==context)continue;
    if(!groups.has(task.homeProject))groups.set(task.homeProject,[]);
    groups.get(task.homeProject).push(task);
  }
  return groups;
}
function homeProjectPanel(date) {
  const context=dayPreferences(date).context;
  if(!['Valladolid','Mataró'].includes(context))return '';
  const groups=homeProjectGroups(context);
  const rows=[...groups].map(([name,tasks])=>{
    const pending=tasks.filter(t=>!t.done);
    return '<div class="row"><div class="grow"><strong>'+esc(name)+'</strong><br><small>'+
      tasks.filter(t=>t.done).length+' pasos realizados · '+(pending.length?'Siguiente: '+esc(pending[0].name):'Sin pasos pendientes')+'</small></div></div>';
  }).join('');
  return fold('Proyectos de casa · '+esc(context),rows+
    '<form data-form="home-project-step"><label>Proyecto<input name="project" maxlength="100" required list="home-project-names"></label>'+
    '<datalist id="home-project-names">'+[...groups.keys()].map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'+
    '<label>Siguiente paso<input name="name" maxlength="160" required></label>'+
    '<label>Minutos<input name="mins" type="number" min="5" max="60" value="15" required></label>'+
    '<button class="primary">Añadir paso</button></form>');
}
function addHomeProjectStep(date,project,name,mins) {
  const context=dayPreferences(date).context;
  project=String(project||'').trim();name=String(name||'').trim();
  if(!['Valladolid','Mataró'].includes(context)||!project||project.length>100||!name||name.length>160||
     !Number.isInteger(mins)||mins<5||mins>60||s.plans?.[date]?.closedAt!=null)return false;
  if(homeProjectGroups(context).get(project)?.some(t=>!t.done))return false;
  s.tasks.push({id:uid(),name,homeProject:project,cat:'Casa',optionalContext:context,mins,date,kind:'flex',done:false,priority:false});
  return true;
}
;
// js/shopping.js
'use strict';

// Tiempos iniciales editables. El estado guarda productos y salidas en la cuenta.
const shoppingStores = {
  froiz: { name: 'Froiz', address: 'Luna, 7–9', walk: 5, shop: 25, target: 2, opens: '09:00', closes: '21:30' },
  corte: { name: 'El Corte Inglés', address: 'Paseo de Zorrilla, 130', walk: 8, shop: 30, target: 1, opens: '10:00', closes: '22:00' },
  other: { name: 'Otro comercio', walk: 10, shop: 25, opens: '09:00', closes: '22:00' },
};

// Catálogo inicial reutilizable. Solo se sincronizan los productos elegidos.
const shoppingCatalog = {
  'Fruta y verdura': ['Plátano', 'Fresas', 'Piña', 'Melón', 'Sandía', 'Manzana', 'Limón',
    'Tomate', 'Tomates cherry', 'Lechuga', 'Espinacas', 'Brotes tiernos', 'Cebolla', 'Ajo',
    'Patatas', 'Espárragos verdes', 'Champiñones', 'Setas', 'Brócoli', 'Judías verdes', 'Zanahoria'],
  'Carne, pescado y huevos': ['Huevos', 'Pechuga de pollo', 'Pechuga de pavo', 'Filete de ternera',
    'Carne picada de ternera', 'Lomo de cerdo', 'Jamón serrano', 'Jamón cocido', 'Salmón ahumado',
    'Lubina', 'Dorada'],
  'Lácteos y refrigerados': ['Leche semidesnatada', 'Yogur bífidus', 'Yogur natural desnatado',
    'Yogur de proteínas', 'Queso fresco de Burgos', 'Queso de cabra', 'Queso semicurado',
    'Mozzarella', 'Queso en lonchas', 'Mantequilla'],
  'Pan, cereales y pasta': ['Pan blanco', 'Pan de molde', 'Pan de molde integral', 'Tortillas de trigo',
    'Tortillas integrales', 'Arroz blanco', 'Arroz basmati', 'Vasitos de arroz', 'Pasta integral',
    'Pasta tricolor', 'Copos de avena', 'Harina de avena con sabor'],
  'Despensa': ['Café', 'Canela', 'Aceite de oliva virgen extra', 'Vinagre', 'Crema de cacahuete',
    'Tomate triturado', 'Tomate frito', 'Aceitunas negras', 'Atún al natural', 'Bonito al natural',
    'Espárragos en conserva', 'Sal', 'Pimienta negra', 'Perejil', 'Orégano', 'Albahaca',
    'Pimentón', 'Hierbas provenzales', 'Garbanzos', 'Lentejas', 'Frutos secos'],
  'Congelados': ['Salteado de verduras', 'Fruta congelada'],
  'Hogar y animales': ['Papel higiénico', 'Papel de cocina', 'Bolsas de basura', 'Detergente',
    'Lavavajillas', 'Comida seca para gatos', 'Comida húmeda para gatos', 'Arena para gatos'],
};

function shoppingProductKey(name) {
  return name.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g,' ');
}

function addShoppingProduct(name) {
  name = name.trim();
  if (!name || name.length > 120) return false;
  const products = s.shoppingList ??= [];
  const home=typeof shoppingHome==='function'?shoppingHome(day()):null;
  const matches=products.filter(item=>(item.home||null)===home&&shoppingProductKey(item.name)===shoppingProductKey(name));
  if(matches.some(item=>!item.checked))return false;
  if(matches.length){
    const item=matches[0];
    if(item.origin==='automatic'){
      // Una adición manual no desmarca un producto que ya está en el carrito.
      item.origin='manual';return true;
    }
    item.checked=false;
  }else products.push({id:uid(),name,checked:false,...(home?{home}:{}),origin:'manual'});
  return true;
}

function renderShoppingCatalog(products) {
  const pending = new Set(products.filter((item) => !item.checked).map((item) => shoppingProductKey(item.name)));
  return Object.entries(shoppingCatalog).map(([category, names]) =>
    '<section data-shopping-category><h4>' + esc(category) + '</h4><div class="shopping-grid">' +
    names.map((name) => {
      const selected = pending.has(shoppingProductKey(name));
      return '<button type="button" class="shopping-catalog-tile" data-action="shopping-catalog-add" data-name="' +
        esc(name) + '"' + (selected ? ' disabled' : '') + '>' + esc(name) +
        (selected ? ' ✓' : '') + '</button>';
    }).join('') + '</div></section>').join('');
}

function filterShoppingCatalog(input) {
  const words = shoppingProductKey(input.value).split(/\s+/);
  const catalog = input.closest('.shopping-page').querySelector('[data-shopping-catalog]');
  if (input.value.trim()) catalog.open = true;
  let found = false;
  for (const category of catalog.querySelectorAll('[data-shopping-category]')) {
    const buttons = [...category.querySelectorAll('[data-name]')];
    for (const button of buttons) {
      button.hidden = !words.every((word) => shoppingProductKey(button.dataset.name).includes(word));
    }
    category.hidden = buttons.every((button) => button.hidden);
    found ||= !category.hidden;
  }
  catalog.querySelector('[data-shopping-empty]').hidden = found;
}

function shoppingSuggestion(date) {
  const products=typeof shoppingProductsAt==='function'?shoppingProductsAt(date):s.shoppingList||[];
  if (dayPreferences(date).context !== 'Valladolid' || !products.some(item=>!item.checked)) return '';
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
  const automatic=item.origin==='automatic';
  const action=automatic?'shopping-auto-check':'shopping-check';
  const product=automatic?' data-product="'+esc(foodProductId(item.name))+'" data-home="'+esc(item.home)+'"':'';
  return '<li class="shopping-tile"><label><input type="checkbox" data-action="'+action+'" data-id="'+id+'"'+product+
    (item.checked?' checked':'')+'><span>'+name+'</span></label>'+
    (item.needText?'<small>Necesidad: '+esc(item.needText)+'</small>':'')+
    (item.packPlan&&typeof foodPackText==='function'?'<small>Comprar: '+esc(foodPackText(item.packPlan))+'</small>':'')+
    (typeof foodFormatButton==='function'?foodFormatButton(day(),item):'')+
    (item.automaticNeed&&!automatic?'<small>También necesario para el menú o reposición</small>':'')+
    (automatic?'':'<button data-action="shopping-remove" data-id="'+id+'" aria-label="Quitar '+name+'">×</button>')+'</li>';
}

function shoppingPanel(date) {
  const suggested = shoppingSuggestion(date);
  const dynamic=typeof dynamicShoppingRows==='function';
  const needs=dynamic?calculateFoodNeeds(proposedMealPlan()):[];
  const products=dynamic?dynamicShoppingRows(date,needs):s.shoppingList||[];
  const home=dynamic?shoppingHome(date):null;
  const pending = products.filter((item) => !item.checked);
  const bought = products.filter((item) => item.checked);
  const tiles = (items) => '<ul class="shopping-grid">' + items.map(shoppingProductTile).join('') + '</ul>';
  return '<section class="panel shopping-page"><header class="shopping-heading"><h2>Lista de la compra</h2>' +
    '<button data-action="shopping-open">Hacer la compra hoy</button></header>' +
    (home?'<p class="muted">'+esc(home)+'</p>':'')+
    (suggested ? '<p class="muted">Compra sugerida en ' + esc(shoppingStores[suggested].name) + '.</p>' : '') +
    (pending.length ? tiles(pending) : '<p class="muted">No hay productos pendientes.</p>') +
    (bought.length ? fold('Comprados', tiles(bought)) : '') +
    (home&&bought.length?'<button type="button" class="primary" data-action="checkout-open">Finalizar compra</button>':'')+
    (dynamic?legacyShoppingPanel(date):'')+
    (typeof foodReviewPanel==='function'?foodReviewPanel(date,needs):'')+
    (typeof foodNeedsPanel === 'function' ? foodNeedsPanel(date,needs) : '') +
    '<form class="shopping-add" data-form="shopping-product"><label>Producto' +
    '<input name="name" type="search" data-shopping-search maxlength="120" autocomplete="off" required></label>' +
    '<button class="primary">Añadir producto</button></form>' +
    '<details class="fold" data-shopping-catalog><summary>Catálogo de productos</summary><div class="fold-body">' +
    renderShoppingCatalog(products.filter(item=>!item.virtual)) +
    '<p class="muted" data-shopping-empty hidden>Sin resultados. Puedes añadir el producto que has escrito.</p></div></details>' +
    '<p class="muted">Consulta las recetas y las necesidades del menú en <button type="button" data-tab="Alimentación">Alimentación</button>.</p></section>';
}

const shoppingReviewMinutes = 5;
const shoppingReviewName = 'Revisar la lista de la compra';

function syncShoppingReview(plan) {
  for (const item of plan.items) {
    if (item.status !== 'pending' || item.run || item.kind !== 'window') continue;
    const task = s.tasks.find((entry) => entry.id === item.taskId);
    const times = task?.shoppingMinutes;
    if (!times || times.review || task.done || task.continuation ||
        ![times.out, times.shop, times.back].every(Number.isFinite) ||
        times.out + times.shop + times.back !== item.duration || item.duration !== task.mins) continue;
    times.review = shoppingReviewMinutes;
    task.mins += times.review;
    item.duration = task.mins;
    // Amplía el inicio posible para conservar la primera hora de entrada en tienda.
    const from = Math.max(0, item.from - times.review);
    task.from = item.from = from;
  }
}

function openShoppingEditor(date, key = shoppingSuggestion(date), hours = {}) {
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
    '" required></label><small>El plan reserva 00:05 para revisar la lista antes de salir. Revisa el horario en festivos.</small>' +
    '<label>Si es imprescindible para cocinar, volver antes de<input type="time" name="mealDeadline" value="' + esc(hours.mealDeadline || '') + '"></label>' +
    '<label>Inicio fijo de la revisión antes de salir<input type="time" name="fixedStart" value="' + esc(hours.fixedStart || '') + '"></label>' +
    '<small>Sin estas horas se dará prioridad al trabajo.</small><p role="alert" data-shopping-error hidden></p>' +
    '<div class="actions"><button type="button" data-action="shopping-close">Cancelar</button>' +
    '<button class="primary">Buscar hueco</button></div></form>');
}

function scheduleShopping(date, values, report = () => {}) {
  if (!Object.hasOwn(shoppingStores, values.store)) return null;
  const [out, shop, back] = ['out', 'shop', 'back'].map((key) => parseMissionDuration(values[key]));
  const opens = parseClock(values.opens), closes = parseClock(values.closes);
  if (![out, shop, back, opens, closes].every(Number.isFinite) ||
      out > 180 || back > 180 || shop < 1 || shop > 360 || opens + shop > closes) return null;
  const from = Math.max(0, opens - out - shoppingReviewMinutes);
  const to = Math.min(1440, closes + back, values.mealDeadline ? parseClock(values.mealDeadline) : 1440);
  const at = values.fixedStart ? parseClock(values.fixedStart) : undefined;
  const mins = shoppingReviewMinutes + out + shop + back;
  const earliest = Math.max(from, date === day() ? nowMinutes() : 0);
  if (!Number.isFinite(to) || (at != null && !Number.isFinite(at))) return null;
  if (at != null && at < earliest) {
    report('Elige un inicio a partir de las ' + clock(earliest) + ' o deja la hora fija en blanco.');
    return null;
  }
  const finish = (at ?? earliest) + mins;
  if (finish > to) {
    if (finish > closes + back || finish > 1440)
      report('Con estos tiempos no cabe la compra antes del cierre y el regreso dentro de hoy. Revisa el inicio o cambia de comercio.');
    else
      report('Incluso sin otros compromisos, volverías como pronto a las ' + clock(finish) +
        '. El límite indicado es ' + clock(to) + '. Revisa los tiempos o cambia de comercio.');
    return null;
  }
  if (at != null && fixedConflict(date, at, mins)) {
    report('La compra coincide con un compromiso. Cambia el inicio o déjalo en blanco para buscar otro hueco.');
    return null;
  }
  const plan = getOrCreateDayPlan(date);
  const task = { id: uid(), name: 'Hacer la compra · ' + shoppingStores[values.store].name,
    shoppingStore: values.store, shoppingMinutes: { review: shoppingReviewMinutes, out, shop, back }, date, cat: 'Casa',
    kind: at == null ? 'window' : 'fixed', at, mins, from, to,
    shoppingEssential: !!values.mealDeadline, priority: !!values.mealDeadline || at != null, keepDate: true, done: false };
  s.tasks.push(task);
  const item = planItem(task);
  plan.items.push(item);
  reschedule(plan, nowMinutes(), date);
  return item;
}
