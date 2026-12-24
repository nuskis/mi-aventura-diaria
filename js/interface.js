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
