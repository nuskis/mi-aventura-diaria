// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/interface.js
'use strict';

// Configuración y renderizado de pantallas.
function settings() {
  return (
    panel(
      'Configuración',
      `<p class="muted">${s.googleAgenda ? 'Calendario importado · ' + esc(dateTimeText(s.googleAgenda.fetched)) : 'Calendario sin importar'}</p><button data-action="logout-proxy">Cerrar sesión</button>`
    ) +
    fold('Avisos sonoros', alarmOptions()) +
    fold('Google Calendar', googleSettings()) +
    fold('Rutina y jornada laboral', routinePanel()) +
    fold('Actividades opcionales', optionalPanel()) +
    financeSettings() +
    fold(
      'Tu contexto',
      `<form data-form="context"><label>Ubicación actual<select name="context">${opts(['Valladolid', 'Mataró', 'Viaje', 'Otro'], s.context)}</select></label><button class="primary">Guardar</button></form><p class="muted">La ubicación adapta la rutina cuando generas o regeneras el horario.</p>`
    ) +
    fold(
      'Datos y copias de seguridad',
      `<p>Los datos se sincronizan con tu cuenta. El historial local no sustituye una copia independiente. Exporta una copia cifrada, guárdala en un lugar privado fuera del navegador y comprueba que puedes abrirla. Conserva su contraseña por separado.</p><div class="actions"><button data-action="export">Exportar JSON sin cifrar</button><button data-action="export-encrypted">Exportar copia cifrada</button><button data-action="verify-backup">Comprobar copia cifrada</button><button data-action="import">Importar JSON</button></div><input id="file" type="file" accept="application/json,.json" hidden><input id="verify-backup-file" type="file" accept="application/json,.json" hidden>${recoveryPanel()}`
    ) +
    fold(
      'Zona de peligro',
      `<p>Elimina el progreso de esta cuenta.</p><button class="danger" data-action="reset">Borrar todo</button>`
    )
  );
}
const morningBriefEnd = 12 * 60;

function prepareVisibleMorning() {
  const date = day();
  if (!ready || conflict || s.plans?.[date] || !routineConfig().enabled ||
      nowMinutes() >= morningBriefEnd) return;
  const preferences = dayPreferences(date);
  const start = Math.max(nowMinutes(), parseClock(preferences.wake));
  const end = parseClock(preferences.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
  buildDay(date, start, end, preferences);
  queueSync();
}

// Mantener los nodos del menú mientras su contenido no cambie.
const renderedNavigation = new WeakMap();
function renderNavigation(nav, activeTab, group) {
  const markup = tabs
    .map(
      (t) =>
        `<button data-tab="${t}" class="${activeTab === t || group === t ? 'active' : ''}" ${activeTab === t || group === t ? 'aria-current="page"' : ''}><span aria-hidden="true">${navIcons[t]}</span>${t}</button>`
    )
    .join('');
  if (renderedNavigation.get(nav) === markup) return;
  nav.innerHTML = markup;
  renderedNavigation.set(nav,markup);
}

// Comparar la fecha local, también al recuperar una pestaña suspendida.
let renderedTodayDate=null;
function refreshTodayAtMidnight() {
  if (tab!=='Hoy' || !renderedTodayDate || renderedTodayDate===day() || !canUpdateVisibleState()) return false;
  render();
  return true;
}

// Cambiar la tarjeta al entrar o salir de un trayecto sin esperar a una sincronización.
let renderedTravelKey='', lastTravelRefreshMinute=null;
function todayTravelKey(date,now) {
  const plan=s.plans?.[date];
  if (!plan) return '';
  const active=plan.items.find(i=>i.run);
  if(active){
    if(!active.run.travel)return '';
    const slot=runTravelSlot(plan,date,active.run);
    // Actualizar los avisos al agotar el tiempo o alcanzar el margen, sin repintar cada minuto.
    return JSON.stringify([active.id,now>runDeadline(active.run),slot?now>=slot.until:null]);
  }
  const slot=currentTravelSlot(plan,date,now);
  return slot ? JSON.stringify([slot.start,slot.end,slot.name,Math.floor((slot.until-now)/5)]) : '';
}
function refreshTodayTravel() {
  if(tab!=='Hoy' || !canUpdateVisibleState())return false;
  const date=day(),now=nowMinutes(),minute=date+':'+now;
  if(lastTravelRefreshMinute===minute)return false;
  lastTravelRefreshMinute=minute;
  if(todayTravelKey(date,now)===renderedTravelKey)return false;
  render();
  return true;
}

// Actualizar también los horarios guardados antes de introducir las reservas de viaje.
function refreshSavedTravelDay(date) {
  const plan=s.plans?.[date];
  if(!plan || plan.closedAt!=null || date!==day() || plan.travelScheduleVersion===1 ||
     typeof outingSources!=='function' || !outingSources(plan,date).some(e=>travelType(e.name)))return;
  const before=structuredClone(s);
  try {
    reschedule(plan,Math.max(plan.start,nowMinutes()),date,false);
    plan.travelScheduleVersion=1;
    queueSync();
  } catch(error) {
    s=before;
    console.error('No se pudo actualizar el día de viaje',error);
  }
}
function populateTodayPlan(details) {
  const d = day();
  const minute = d + ':' + nowMinutes();
  if (details.dataset.planMinute === minute) return;
  details.querySelector('.fold-body').innerHTML = (s.plans?.[d] ? '' : googleDay(d)) + planner();
  details.dataset.planMinute = minute;
}

function render() {
  if (tab === 'Hoy') prepareVisibleMorning();
  if (ready && !conflict && (tab==='Hoy'||tab==='Agenda')) refreshSavedTravelDay(day());
  if (!conflict && (tab === 'Hoy' || tab === 'Agenda')) refreshVisibleMealSchedule(planDate());
  if (ready && !conflict && ['Hoy','Agenda','Alimentación','Compra'].includes(tab) && typeof rememberMealPlan === 'function' &&
      rememberMealPlan(proposedMealPlan())) queueSync();
  let oldTab = $('app').dataset.screen,
    open =
      oldTab === tab
        ? new Set(
            [...$('app').querySelectorAll('details.fold[open]')].map(
              (e) => e.firstElementChild.textContent
            )
          )
        : new Set();
  $('app').dataset.screen = tab;
  document.querySelector('main').dataset.screen = tab;
  $('date').textContent = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full' }).format(
    new Date()
  );
  $('location').textContent = '⌖ ' + s.context;
  let group = Object.keys(navGroups).find((k) => navGroups[k].includes(tab));
  renderNavigation($('nav'),tab,group);
  let renderRemaining=null;
  $('app').innerHTML =
    alarmBanner() +
    (group
      ? `<div class="subnav">${navGroups[group].map((t) => `<button data-tab="${t}" ${tab===t ? 'aria-current="page"' : ''} class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>`
      : '') +
    {
      Hoy: () => today(callback=>{renderRemaining=callback;}),
      Agenda: agenda,
      Objetivos: goals,
      Hábitos: habits,
      Historial: history,
      Recompensas: rewards,
      Mundo: world,
      Personaje: character,
      Ajustes: settings,
      Alimentación: () => foodPanel(day()),
      Compra: () => shoppingPanel(day()),
      Dinero: () => financeAccessGranted() ? money() : moneyPinScreen(),
    }[tab]();
  // Preparar acciones e ingredientes de las filas adicionales solo al abrir el listado.
  const remaining=renderRemaining && $('app').querySelector('.next-preview > details.fold');
  if (remaining) {
    const body=remaining.querySelector('.fold-body');
    const expand=()=>{
      if (remaining.isConnected && !body.childElementCount) body.innerHTML=renderRemaining();
    };
    if (open.has(remaining.firstElementChild.textContent)) expand();
    remaining.addEventListener('toggle',()=>{if (remaining.open) expand();});
  }
  const timeline = tab === 'Hoy' && $('today-plan');
  if (timeline) {
    // Restaurar también los desplegables interiores si el horario ya estaba abierto.
    if (open.has(timeline.firstElementChild.textContent)) populateTodayPlan(timeline);
    timeline.addEventListener('toggle', () => {
      if (timeline.open && timeline.isConnected) populateTodayPlan(timeline);
    });
  }
  for (const e of $('app').querySelectorAll('details.fold'))
    if (
      open.has(e.firstElementChild.textContent) &&
      !/^Completadas \(/.test(e.firstElementChild.textContent)
    )
      e.open = true;
  renderedTodayDate=tab==='Hoy' ? day() : null;
  renderedTravelKey=tab==='Hoy' ? todayTravelKey(day(),nowMinutes()) : '';
  if (tab === 'Hoy' || tab === 'Agenda') loadWeather(planDate());
  if (tab === 'Dinero' && financeAccessGranted()) finTouch();
}
;
// js/state-validation.js
'use strict';

// Reparación y validación de datos persistidos.
function repairState(v) {
  if (!v || !Array.isArray(v.tasks)) return v;
  for (const t of v.tasks) {
    if (
      t &&
      t.priority === undefined &&
      (t.workFlexible ||
        t.optionalKey ||
        (typeof t.routineKey === 'string' && /:work\d+$/.test(t.routineKey)))
    )
      t.priority = false;
  }
  return v;
}
function validFinanceVault(vault) {
  const bytes = (value, length) => Array.isArray(value) &&
    (length === undefined || value.length === length) &&
    value.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255);
  return vault?.format === 'adventure-encrypted' && vault.version === 1 &&
    bytes(vault.salt, 16) && bytes(vault.iv, 12) &&
    bytes(vault.ciphertext) && vault.ciphertext.length >= 16;
}

function validFoodInventory(inventory) {
  if(!inventory||typeof inventory!=='object'||Array.isArray(inventory))return false;
  return Object.entries(inventory).every(([home,entries])=>
    ['Valladolid','Mataró'].includes(home)&&Array.isArray(entries)&&
    entries.every(entry=>entry&&typeof entry.id==='string'&&entry.id.length>0&&typeof entry.name==='string'&&
      ['quantity','basic','shared'].includes(entry.tracking)&&['unknown','available','low','unavailable'].includes(entry.availability)&&
      (!Object.hasOwn(entry,'quantityConfirmed')||typeof entry.quantityConfirmed==='boolean')&&
      (!Object.hasOwn(entry,'menuReview')||(entry.menuReview&&['enough','buy'].includes(entry.menuReview.decision)&&typeof entry.menuReview.signature==='string'))&&
      Array.isArray(entry.lots)&&entry.lots.every(lot=>lot&&typeof lot.id==='string'&&Number.isFinite(lot.quantity)&&lot.quantity>0&&
        (!Object.hasOwn(lot,'opened')||typeof lot.opened==='boolean')&&
        (!Object.hasOwn(lot,'packaged')||typeof lot.packaged==='boolean')&&
        ['g','ml','unidad','pieza'].includes(lot.unit)&&['pantry','fridge','freezer'].includes(lot.storage)&&
        ['','dry','raw','cooked','drained','cooked,drained','frozen','cleaned'].includes(lot.state)&&typeof lot.expiry==='string'&&
        (!lot.expiry||/^\d{4}-\d{2}-\d{2}$/.test(lot.expiry)))&&
      new Set(entry.lots.map(lot=>lot.id)).size===entry.lots.length)&&
    new Set(entries.map(entry=>entry.id)).size===entries.length);
}

function validFoodPurchaseFormats(formats) {
  return formats&&typeof formats==='object'&&!Array.isArray(formats)&&
    Object.entries(formats).every(([home,entries])=>['Valladolid','Mataró'].includes(home)&&Array.isArray(entries)&&
      entries.every(entry=>entry&&typeof entry.product==='string'&&entry.product.length>0&&Number.isFinite(entry.quantity)&&entry.quantity>0&&
        (!Object.hasOwn(entry,'sizes')||(Array.isArray(entry.sizes)&&entry.sizes.length<=2&&
          entry.sizes.every(size=>Number.isFinite(size)&&size>0)))&&
        ['g','ml','unidad','pieza'].includes(entry.unit)&&['','dry','raw','cooked','drained','cooked,drained','frozen','cleaned'].includes(entry.state))&&
      new Set(entries.map(entry=>entry.product)).size===entries.length);
}
function valid(v) {
  v = repairState(v);
  const str = (x) => typeof x === 'string',
    num = (x) => Number.isFinite(x),
    base = (x) => x && str(x.id) && str(x.name),
    date = (x) => str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x),
    bool = (x) => typeof x === 'boolean';
  return (
    v &&
    (!Object.hasOwn(v,'alarmSoundEnabled')||bool(v.alarmSoundEnabled)) &&
    (!Object.hasOwn(v,'weeklyWorkEnabled')||bool(v.weeklyWorkEnabled)) &&
    (!Object.hasOwn(v,'workDayCorrections')||(v.workDayCorrections&&typeof v.workDayCorrections==='object'&&
      !Array.isArray(v.workDayCorrections)&&Object.entries(v.workDayCorrections).every(([d,c])=>date(d)&&c&&
        Number.isInteger(c.manual)&&Math.abs(c.manual)<=1440&&Number.isInteger(c.waived)&&c.waived>=0&&c.waived<=1440&&bool(c.zeroed)))) &&
    (!Object.hasOwn(v,'workWeekCorrections')||(v.workWeekCorrections&&typeof v.workWeekCorrections==='object'&&
      !Array.isArray(v.workWeekCorrections)&&Object.entries(v.workWeekCorrections).every(([d,m])=>date(d)&&Number.isInteger(m)&&m>=0&&m<=2400))) &&
    (!Object.hasOwn(v, 'foodInventory') || validFoodInventory(v.foodInventory)) &&
    (!Object.hasOwn(v, 'foodPurchaseFormats') || validFoodPurchaseFormats(v.foodPurchaseFormats)) &&
    (!Object.hasOwn(v, 'financeVault') || (!Object.hasOwn(v, 'finance') && validFinanceVault(v.financeVault))) &&
    (!v.plans ||
      (typeof v.plans === 'object' &&
        Object.values(v.plans).every(
          (p) =>
            p &&
            num(p.start) &&
            num(p.end) &&
            (!Object.hasOwn(p, 'closedAt') || (num(p.closedAt) && p.closedAt >= 0 && p.closedAt < 1440)) &&
            (!Object.hasOwn(p, 'openEnded') || bool(p.openEnded)) &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i &&
                str(i.id) &&
                str(i.name) &&
                (!Object.hasOwn(i, 'needsDecision') || bool(i.needsDecision)) &&
                num(i.duration) &&
                i.duration > 0 &&
                num(i.start) &&
                num(i.end) &&
                ['pending', 'done', 'skipped'].includes(i.status)
            )
        ))) &&
    v.version === 1 &&
    str(v.context) &&
    ['tasks', 'habits', 'goals', 'rewards', 'redemptions'].every((k) => Array.isArray(v[k])) &&
    v.tasks.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        num(x.mins) &&
        x.mins > 0 &&
        bool(x.done) &&
        bool(x.priority) &&
        (!Object.hasOwn(x,'conflictOmittedThrough') || date(x.conflictOmittedThrough)) &&
        (!x.done || date(x.doneDate))
    ) &&
    v.habits.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        num(x.target) &&
        x.target >= 1 &&
        x.target <= 7 &&
        Array.isArray(x.days) &&
        x.days.every(date)
    ) &&
    v.goals.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        bool(x.done) &&
        (!x.done || date(x.doneDate)) &&
        Array.isArray(x.steps) &&
        x.steps.every((m) => base(m) && bool(m.done))
    ) &&
    v.rewards.every((x) => base(x) && num(x.cost) && x.cost > 0) &&
    v.redemptions.every((x) => x && str(x.name) && num(x.cost) && x.cost > 0 && date(x.date)) &&
    v.logs &&
    typeof v.logs === 'object' &&
    !Array.isArray(v.logs) &&
    Object.entries(v.logs).every(
      ([d, l]) =>
        date(d) &&
        l &&
        typeof l === 'object' &&
        Object.values(l).every(
          (q) =>
            q &&
            str(q.energy) &&
            str(q.mood) &&
            (q.time === undefined || num(q.time)) &&
            str(q.note)
        )
    )
  );
}
;
// js/backup-crypto.js
'use strict';
// Copias portátiles cifradas. La contraseña nunca se almacena.
const backupIterations = 600000;
const backupEncoder = new TextEncoder();
const backupDecoder = new TextDecoder();
async function deriveBackupKey(password, salt) {
  const material = await crypto.subtle.importKey('raw', backupEncoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:backupIterations, hash:'SHA-256'}, material, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
}
async function encryptAdventureBackup(data, password) {
  if (typeof password !== 'string' || password.length < 12) throw Error('Usa una contraseña de al menos 12 caracteres');
  const snapshot = backupEncoder.encode(JSON.stringify(data));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveBackupKey(password, salt);
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, snapshot);
  return {format:'adventure-encrypted',version:1,salt:Array.from(salt),iv:Array.from(iv),ciphertext:Array.from(new Uint8Array(ciphertext))};
}
async function decryptAdventureBackup(envelope,password) {
  const bytes = (value,length) => Array.isArray(value) && (length === undefined || value.length === length) && value.every(n => Number.isInteger(n) && n >= 0 && n <= 255);
  if (envelope?.format !== 'adventure-encrypted' || envelope.version !== 1 || !bytes(envelope.salt,16) || !bytes(envelope.iv,12) || !bytes(envelope.ciphertext) || envelope.ciphertext.length < 16) throw Error('Copia cifrada incompatible');
  const key = await deriveBackupKey(password,Uint8Array.from(envelope.salt));
  const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(envelope.iv)},key,Uint8Array.from(envelope.ciphertext));
  return JSON.parse(backupDecoder.decode(plaintext));
}
