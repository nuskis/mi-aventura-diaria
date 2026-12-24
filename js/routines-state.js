// ===== ESTADO GENERAL Y UTILIDADES
// s contiene los datos de usuario. KEY identifica el almacenamiento local. No cambiar sin migración.
'use strict';
const KEY = 'mi-aventura-diaria-v1';
const cats = ['Salud', 'Finanzas', 'Casa', 'Organización', 'Hobbies'];
const tabs = ['Hoy', 'Agenda', 'Progreso', 'Aventura', 'Comidas', 'Más'];
const navGroups = {
  Progreso: ['Hábitos', 'Objetivos', 'Historial'],
  Aventura: ['Mundo', 'Personaje', 'Recompensas'],
  Comidas: ['Alimentación', 'Compra'],
  Más: ['Ajustes', 'Dinero'],
};
const navIcons = { Hoy: '⌂', Agenda: '▦', Progreso: '◈', Aventura: '✧', Comidas: '🍴', Más: '☰' };
const $ = (id) => document.getElementById(id);
const day = () => {
  let d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  Date.now().toString(36) + Math.random().toString(36).slice(2);
const fresh = () => ({
  version: 1,
  tasks: [],
  habits: [],
  goals: [],
  rewards: [],
  redemptions: [],
  logs: {},
  context: 'Valladolid',
});
let s = fresh(),
  tab = 'Hoy',
  available = 30;
try {
  let raw = localStorage.getItem(KEY);
  if (raw) s = JSON.parse(raw);
} catch (e) {
  alert('No se pudieron leer los datos guardados.');
}
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
function save() {
  render();
  queueSync();
}
const xp = () =>
  s.tasks.filter((t) => t.done && !t.noReward).length * 10 +
  s.habits.reduce((a, h) => a + habitRewardDays(h).length * 5, 0) +
  s.goals.filter((g) => g.done).length * 25;
const coins = () =>
  s.tasks.filter((t) => t.done && !t.noReward).length * 2 +
  s.habits.reduce((a, h) => a + habitRewardDays(h).length, 0) +
  s.goals.filter((g) => g.done).length * 5 -
  s.redemptions.reduce((a, r) => a + r.cost, 0);
const opts = (a, v) =>
  a.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
const empty = (t) => `<div class="empty">${t}</div>`;
const panel = (title, body) => `<section class="panel"><h2>${title}</h2>${body}</section>`;
function week() {
  let d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const durationText = (minutes) => clock(Math.round(minutes));

function durationInput(name, minutes, enabled = true) {
  return '<input type="text" name="' + esc(name) + '" maxlength="5" ' +
    'pattern="[0-9]{2}:[0-5][0-9]" placeholder="00:00" value="' +
    (Number.isFinite(minutes) ? durationText(minutes) : '') + '"' + (enabled ? ' required' : ' disabled') + '>';
}
function dateTimeText(value) {
  const date = new Date(value);
  return date.toLocaleDateString('es-ES') + ' · ' + clock(date.getHours() * 60 + date.getMinutes());
}
const durations = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480, 600];
function durationOptions(v, extra = []) {
  return [...new Set([...durations, ...extra, Number(v)])]
    .filter((m) => Number.isFinite(m) && m >= 0)
    .sort((a, b) => a - b)
    .map(
      (m) =>
        `<option value="${m}" ${m === Number(v) ? 'selected' : ''}>${m === 0 ? 'Sin tiempo disponible' : durationText(m)}</option>`
    )
    .join('');
}
function addTaskForm() {
  return `<details class="creation"><summary>＋ Nueva misión</summary><form data-form="task"><input name="name" placeholder="Nueva misión" required maxlength="160"><label>Área<select name="cat">${opts([...cats, 'Trabajo'])}</select></label><label>Duración estimada<select name="mins" data-duration>${durationOptions(15)}<option value="custom">Otra duración…</option></select></label><label class="custom-duration" hidden>Duración (hh:mm)${durationInput('customDuration', 0, false)}</label>${timingFields()}<button class="primary">Añadir</button></form></details>`;
}
function taskRow(t) {
  return `<div class="row" data-mission-id="${esc(t.id)}"><input aria-label="Completar misión" type="checkbox" data-action="task-toggle" data-id="${esc(t.id)}" ${t.done ? 'checked' : ''}><div class="grow"><div class="${t.done ? 'done' : ''}">${esc(t.name)}</div><small>${esc(t.cat)} · ${durationText(t.mins)} · ${timingName(t)}${t.date && tab !== 'Agenda' ? ' · ' + esc(t.date) : ''}${t.noReward ? ' · Sin XP' : ' · +10 XP'}${t.habitId ? ' · Vinculada a hábito' : ''}</small></div><button data-action="task-edit" data-id="${esc(t.id)}">Editar</button><button data-action="priority" data-id="${esc(t.id)}" title="Prioridad" aria-label="Cambiar prioridad">${t.priority ? '★' : '☆'}</button>${retirementButton(t)}</div>`;
}
let ritualStep = 0,
  ritualEditing = false;
// Compatibilidad con los rituales guardados antes del cambio de interfaz.
function ritualCompleted(date) {
  const morning = s.logs?.[date]?.morning;
  return !!(morning?.ritualCompleted || morning?.sleep);
}

function ritual() {
  const date = day(), l = dayPreferences(date);
  if (ritualCompleted(date) && !ritualEditing)
    return `<div class="notice"><strong>✓ Jornada preparada</strong><p>${esc(l.context || s.context)} · Energía: ${esc(l.energy)} · Entreno: ${esc(l.training)}</p>${usesWeeklyGym(l.context) ? weeklyGymSummary(date) : ''}<button type="button" data-action="ritual-edit">Revisar decisiones</button></div>`;
  const choices = (key, values, selected) =>
    `<div class="ritual-options">${values.map(x => `<label class="ritual-choice"><input type="radio" name="${key}" value="${esc(x)}" ${x === selected ? 'checked' : ''} required><span>${esc(x)}</span></label>`).join('')}</div>`;
  const inferred = typeof travelLocationInference === 'function' ? travelLocationInference(date, true) : null;
  const context = inferred?.uncertain ? '' : inferred?.context || l.context || s.context;
  const location = choices('context', ['Valladolid', 'Mataró', 'De viaje', 'Otro'], context);
  const reviewLocation = inferred?.uncertain || (inferred?.context && inferred.context !== s.context);
  const start = ritualCompleted(date) ? l.wake : clock(nowMinutes());
  const steps = [
    ['¿Cómo está tu energía hoy?', choices('energy', ['Agotada', 'Baja', 'Media', 'Alta'], l.energy || 'Media') +
      (reviewLocation ? `<p>${inferred?.uncertain ? '⚠️ Confirma tu ubicación' : 'Ubicación sugerida: ' + esc(context)}</p>${location}` :
        `<details><summary>Ubicación: ${esc(context)}</summary>${location}</details>`)],
    ['Organiza tu jornada', `<label>¿A qué hora empiezas?<input type="time" name="start" value="${esc(start)}" required></label>
      ${usesWeeklyGym(context) ? weeklyGymSummary(date) : ''}
      <p>¿Quieres entrenar hoy?</p>${choices('training', ['Sí', 'Si encuentro tiempo', 'Hoy descanso'], l.training || 'Si encuentro tiempo')}
      <details><summary>Ajustar jornada laboral (opcional)</summary><label class="wish-check"><input type="checkbox" name="workToday" ${l.workToday ? 'checked' : ''}><span>Hoy trabajo</span></label><label>Inicio laboral<input type="time" name="workStart" value="${esc(l.workStart)}"></label><label>Fin laboral<input type="time" name="workEnd" value="${esc(l.workEnd)}"></label></details>`]
  ];
  return `<form data-form="ritual" id="ritual-form"><div class="ritual-progress" aria-live="polite">Paso ${ritualStep + 1} de ${steps.length}</div><progress max="${steps.length}" value="${ritualStep + 1}"></progress>${steps.map(([q,body],i)=>`<section class="ritual-step" ${i !== ritualStep ? 'hidden' : ''}><h3>${q}</h3>${body}</section>`).join('')}<div class="actions"><button type="button" data-action="ritual-back" ${ritualStep===0?'disabled':''}>Anterior</button><button type="button" class="primary" data-action="ritual-next" ${ritualStep===steps.length-1?'hidden':''}>Siguiente →</button><button type="submit" class="primary" ${ritualStep!==steps.length-1?'hidden':''}>Guardar y organizar mi día</button></div></form>`;
}

function showRitualStep() {
  const f = $('ritual-form');
  if (!f) return;
  const steps = f.querySelectorAll('.ritual-step'), last = steps.length - 1;
  steps.forEach((el,i)=>(el.hidden=i!==ritualStep));
  f.querySelector('.ritual-progress').textContent = `Paso ${ritualStep+1} de ${steps.length}`;
  f.querySelector('progress').value=ritualStep+1;
  f.querySelector('[data-action="ritual-back"]').disabled=ritualStep===0;
  f.querySelector('[data-action="ritual-next"]').hidden=ritualStep===last;
  f.querySelector('[type="submit"]').hidden=ritualStep!==last;
}

function ritualRank(t, l) {
  let score = (t.priority ? 100 : 0) + (l?.priorities?.includes(t.cat) ? 30 : 0);
  if (l?.training === 'Sí' && /gimnasio|entren|powerlifting/i.test(t.name || '')) score += 25;
  if (l?.training === 'Hoy descanso' && /gimnasio|entren|powerlifting/i.test(t.name || ''))
    score -= 50;
  if (
    ['Agotada', 'Baja'].includes(l?.energy) ||
    ['Fatal', 'Regular'].includes(l?.sleep) ||
    ['Nula', 'Baja'].includes(l?.motivation)
  )
    score -= Math.min(20, (t.mins || 0) / 5);
  return score;
}

// ===== CONFIGURACIÓN Y RUTINAS
// Las rutinas generan actividades según contexto, entrenamiento y preferencias del día.
function routineConfig() {
  return {
    enabled: true,
    work: false,
    microbreaks: true,
    focusMins: 30,
    breakMins: 5,
    workTarget: 420,
    wake: '05:00',
    sleep: '22:00',
    workStart: '09:00',
    workEnd: '17:00',
    ...s.routineConfig,
    ...(!s.routineConfig?.workTarget ? { workTarget: 420, breakMins: 5 } : {}),
  };
}
function routinePanel() {
  let c = routineConfig();
  return panel(
    'Rutina recurrente',
    '<form data-form="routine-config"><label class="wish-check"><input type="checkbox" name="enabled" ' +
      (c.enabled ? 'checked' : '') +
      '><span>Generar rutina al planificar</span></label><label class="wish-check"><input type="checkbox" name="work" ' +
      (c.work ? 'checked' : '') +
      '><span>Proponer jornada laboral de lunes a viernes</span></label><label class="wish-check"><input type="checkbox" name="microbreaks" ' +
      (c.microbreaks ? 'checked' : '') +
      '><span>Reservar pausas breves durante el trabajo</span></label><label class="wish-check"><input type="checkbox" name="petMeals" ' +
      (c.petMeals ? 'checked' : '') +
      '><span>Programar alimentación de animales a las 09:00, 14:00 y 21:00 (en casa)</span></label><label>Bloque de concentración (hh:mm)' + durationInput('focusMins', c.focusMins) +
      '</label><label>Pausa (hh:mm)' + durationInput('breakMins', c.breakMins) +
      '</label><label>Inicio laboral<input type="time" name="workStart" value="' +
      esc(c.workStart) +
      '" required></label><label>Fin laboral<input type="time" name="workEnd" value="' +
      esc(c.workEnd) +
      '" required></label><label>Inicio del día<input name="wake" type="text" inputmode="numeric" value="' +
      esc(c.wake) +
      '" required placeholder="05:00"></label><label>Fin del día<input name="sleep" type="text" inputmode="numeric" value="' +
      esc(c.sleep) +
      '" required placeholder="22:00"></label><button class="primary">Guardar preferencias</button></form><small>La rutina se crea una vez por fecha al guardar el ritual o generar horario. Las tareas domésticas se adaptan al contexto; no se arrastran automáticamente a otro día.</small>'
  );
}

// ===== APRENDIZAJE DE DURACIONES
// Usa tiempos efectivos de pasos completados; conserva la duración base con pocos registros.
function learnedStepMinutes(samples, base) {
  let valid = samples
    .filter((n) => Number.isFinite(n) && n >= Math.max(1, base * 0.4) && n <= base * 2.5)
    .slice(0, 7)
    .sort((a, b) => a - b);
  if (valid.length < 3) return base;
  let mid = valid.length >> 1,
    median = valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
  return Math.max(
    1,
    Math.round(Math.max(base * 0.75, Math.min(base * 1.25, base * 0.5 + median * 0.5)))
  );
}
function routineSteps(key, d) {
  let steps = baseRoutineSteps(key, d),
    ctx = dayPreferences(d).context;
  let history = Object.entries(s.plans || {})
    .filter(([date]) => date < d &&
      (s.logs?.[date]?.morning?.context || s.dayPreferences?.[date]?.context) === ctx)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 30)
    .flatMap(([date, p]) =>
      p.items.filter(
        (i) =>
          i.status === 'done' &&
          s.tasks.some(
            (t) => t.id === i.taskId && t.routineKey === 'routine:' + date + ':' + key
          ) &&
          Array.isArray(i.actualSteps)
      )
    );
  return steps.map(([name, base]) => {
    if (/café|ventan|persianas|agua de los animales/i.test(name)) return [name, base];
    let samples = history.flatMap((i) =>
      i.actualSteps
        .filter(
          (x) =>
            x.name === name &&
            !x.outcome &&
            Number.isFinite(x.start) &&
            Number.isFinite(x.end) &&
            x.end > x.start
        )
        .map((x) =>
          netSpans(x.start, x.end, i.actualPauses || []).reduce((sum, [a, b]) => sum + b - a, 0)
        )
    );
    return [name, learnedStepMinutes(samples, base)];
  });
}
function baseRoutineSteps(key, d) {
  let l = dayPreferences(d),
    home = l.context === 'Valladolid',
    collaboration = typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(l.context),
    travel = ['Viaje', 'De viaje', 'Otro'].includes(l.context);
  const careForLocation = steps => typeof dwellingCareSteps === 'function' ? dwellingCareSteps(l.context, steps) : steps;
  if (key === 'polecare') return typeof poleCareSteps === 'undefined' ? [] : careForLocation(poleCareSteps);
  if (key === 'shower') {
    const steps = [
      ['Ducharme', 8],
      ['Crema corporal y desodorante', 3],
      ['Cuidado facial', 3],
      ['Peinarme', 3],
      ['Vestirme', 3],
    ];
    const availableSteps = careForLocation(steps);
    return typeof poleShowerSteps === 'function' ? poleShowerSteps(d, availableSteps) : availableSteps;
  }
  if (key === 'morning')
    return [
      [collaboration ? 'Abrir persianas de estancias libres' : 'Abrir persianas', 1],
      ['Beber agua', 1],
      [collaboration ? 'Abrir ventanas para ventilar estancias libres' : 'Abrir ventanas para ventilar', 3],
      ['Preparar café', 3],
      ['Tomar café tranquilamente', 15],
      ...(!collaboration ? [['Hacer la cama', 3]] : []),
      [collaboration ? 'Cerrar ventanas abiertas' : 'Cerrar ventanas', 2],
      ['Lavarme la cara', 2],
      ['Peinarme', 3],
      ['Revisar mi agenda', 3],
      ...(!travel && home
        ? [
            ['Renovar agua de los animales', 2],
            ['Retirar excrementos del arenero si hace falta', 4],
          ]
        : []),
    ];
  if (key === 'night')
    return [
      ...(home
        ? [
            ['Revisar agua de los animales', 3],
            ['Revisar el arenero', 3],
          ]
        : []),
      ['Comprobar puertas y ventanas y bajar persianas', 3],
      ['Desmaquillarme si procede', 3],
      ['Cepillarme los dientes y el pelo', 5],
      ['Ponerme el pijama', 2],
      [typeof dwellingDailyGym === 'function' && dwellingDailyGym(l.context) ? 'Revisar agenda de mañana' : 'Revisar agenda y decidir gimnasio de mañana', 5],
    ];
  return [];
}
function routineDuration(key, d) {
  return routineSteps(key, d).reduce((a, x) => a + x[1], 0);
}
function trainingMealCondition(d, l, templates) {
  let items = s.plans?.[d]?.items || [],
    gym = items.filter(
      (i) => s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':gym'
    );
  if (gym.some((i) => i.status === 'done' || i.run)) return true;
  if (l.training === 'No' || (gym.length && gym.every((i) => i.status === 'skipped'))) return false;
  return templates.some((x) => x[0] === 'gym') || gym.some((i) => i.status === 'pending');
}
function gymTrainingWindowIssue(from, to, minutes) {
  const available = parseClock(to) - parseClock(from);
  if (available <= 0) return 'Gimnasio hasta debe ser posterior a Gimnasio desde (' + from + ').';
  return '';
}

const WEEKLY_GYM_GOAL = 4;
const MAX_GYM_STREAK = 3;

// La previsión nunca crea tareas ni convierte una reserva en una sesión hecha.
function usesWeeklyGym(context) {
  return context==='Valladolid' || context==='Mataró';
}
function weeklyGymSummary(date) {
  const {done,selected}=weeklyGymPlan(date);
  const names=['dom','lun','mar','mié','jue','vie','sáb'];
  const days=[...selected].sort().map(d=>names[new Date(d+'T12:00:00').getDay()]).join(', ');
  return '<p>Gimnasio · '+done.size+' de '+WEEKLY_GYM_GOAL+' sesiones completadas esta semana'+
    (days ? ' · Previsión para '+days : '')+'</p>';
}
function weeklyGymPlan(date, overrides) {
  const monday = datePlus(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
  const dates = Array.from({length:7},(_,i)=>datePlus(monday,i));
  const habit = s.habits?.find(h=>h.name==='Gimnasio');
  // El objetivo se reinicia el lunes, la racha continúa a través del domingo.
  const adjacent = [-3,-2,-1,7,8,9].map(offset=>datePlus(monday,offset));
  const relevant = new Set([...dates,...adjacent]);
  const history = new Set((habit?.days || []).filter(d=>relevant.has(d)));
  const tasks = new Map();
  for (const t of s.tasks || []) {
    const match = /^routine:(\d{4}-\d{2}-\d{2}):gym$/.exec(t.routineKey || '');
    if (!match && !(habit && t.habitId===habit.id)) continue;
    const d = match?.[1] || t.date;
    const completed = t.doneDate || d;
    if (t.done && relevant.has(completed)) history.add(completed);
    if (!match || !relevant.has(d)) continue;
    const item = s.plans?.[d]?.items.find(i=>i.taskId===t.id);
    if (!t.done && item?.status==='done') history.add(d);
    tasks.set(d,{t,item});
  }
  const done = new Set(dates.filter(d=>history.has(d)));
  const selected = new Set(), candidates = [];
  const today = day();
  for (const [index,d] of dates.entries()) {
    if (d<today || done.has(d)) continue;
    const p = d===date && overrides ? overrides : dayPreferences(d);
    const {t,item} = tasks.get(d) || {};
    if (item?.run) { selected.add(d); continue; }
    if (item?.status==='skipped' || s.routineOmissions?.includes('routine:'+d+':gym') ||
        !['Sí','Si encuentro tiempo'].includes(p.training)) continue;
    if (!usesWeeklyGym(p.context)) continue;
    const fixed = p.training==='Sí' || t?.keepDate || t?.gymAlternative || t?.manualMinutes || t?.continuation;
    if (fixed) { selected.add(d); continue; }
    if (gymTrainingWindowIssue(p.gymFrom,p.gymTo,p.gymMins)) continue;
    const from = Math.max(parseClock(p.wake)||0,d===today ? nowMinutes() : 0);
    const to = parseClock(p.end)||1320;
    const duration = (p.gymMins||90)+(p.gymOut??20)+(p.gymBack??20)+(p.gymDress??10);
    const blocks = typeof forecastCommitments==='function' ? forecastCommitments(d) : [];
    const free = typeof forecastFreeCapacity==='function' ? forecastFreeCapacity(blocks,from,to) :
      {total:to-from,longest:to-from};
    if (free.longest<duration || free.total<duration+(p.gymAfter??15)) continue;
    // Si el motor diario ya ha descartado el hueco, dejar sitio a una alternativa.
    const unavailable = item?.unscheduled && !item.run;
    const usual = [0,1,3,4].includes(index);
    const weekdayOff = index < 5 && p.workToday === false;
    candidates.push({d,rank:(unavailable?4:0)+(weekdayOff ? -1 : usual ? 0 : 1)});
  }
  candidates.sort((a,b)=>a.rank-b.rank || a.d.localeCompare(b.d));
  const remaining = WEEKLY_GYM_GOAL - selected.size - done.size;
  if (remaining<=0 || !candidates.length) return {done,selected};
  const occupied = new Set([...history,...selected]);
  for (const d of adjacent) {
    if (d<today) continue;
    const {item,t}=tasks.get(d) || {};
    if (item?.status==='skipped' || s.routineOmissions?.includes('routine:'+d+':gym')) continue;
    const decision=s.logs?.[d]?.morning?.training ?? s.dayPreferences?.[d]?.training;
    if (item?.run || decision==='Sí' || (item && !item.unscheduled &&
        item.status==='pending' && (t.keepDate || t.gymAlternative || t.manualMinutes))) occupied.add(d);
  }
  if (today<monday && today>=datePlus(monday,-7)) {
    for (const d of weeklyGymPlan(today).selected) if (relevant.has(d)) occupied.add(d);
  }
  const neighbors=candidates.map(({d})=>[-1,1].map(sign=>
    Array.from({length:MAX_GYM_STREAK},(_,i)=>datePlus(d,sign*(i+1)))));
  // Como máximo siete fechas. Probar otras combinaciones si la primera impide llegar a cuatro.
  let best=[];
  function choose(start,chosen) {
    if (chosen.length>best.length) best=chosen.slice();
    if (best.length===remaining || chosen.length+candidates.length-start<=best.length) return;
    for (let i=start;i<candidates.length && best.length<remaining;i++) {
      let streak=1;
      for (const side of neighbors[i]) for (const other of side) {
        if (!occupied.has(other)) break;
        streak++;
      }
      if (streak>MAX_GYM_STREAK) continue;
      const d=candidates[i].d;
      occupied.add(d);
      chosen.push(d);
      choose(i+1,chosen);
      chosen.pop();
      occupied.delete(d);
    }
  }
  choose(0,[]);
  for (const d of best) selected.add(d);
  return {done,selected};
}
function trainingExpected(date, preferences) {
  if (usesWeeklyGym(preferences.context)) {
    if (preferences.training==='Sí') return true;
    if (preferences.training!=='Si encuentro tiempo') return false;
    const week=weeklyGymPlan(date,preferences);
    return week.done.has(date) || week.selected.has(date);
  }
  const weekday = new Date(date + 'T12:00:00').getDay();
  return preferences.training === 'Sí' ||
    (preferences.training === 'Si encuentro tiempo' &&
      !gymTrainingWindowIssue(preferences.gymFrom, preferences.gymTo, preferences.gymMins) &&
      !['Viaje', 'De viaje', 'Otro'].includes(preferences.context) &&
      [1, 2, 4, 5].includes(weekday));
}

function personalTimeStart(date) {
  const close=s.workClosedDays?.[date];
  if (date!==day() || !close?.automatic || !Number.isFinite(close.closedAt)) return 1020;
  const task=s.tasks.find(t=>t.routineKey==='routine:'+date+':personal');
  if (task?.keepDate || task?.priority || task?.manualMinutes || task?.continuation || task?.carryContinuation)
    return task.from ?? 1020;
  return Math.min(1020,close.closedAt);
}
function routineTemplates(d, l) {
  let home = l.context === 'Valladolid',
    travel = ['Viaje', 'De viaje', 'Otro'].includes(l.context),
    low = ['Agotada', 'Baja'].includes(l.energy);
  let a = [
    ['morning', 'Rutina de mañana', 'Organización', routineDuration('morning', d), 300, 660],
    ['breakfast', 'Desayuno', 'Salud', 20, 360, 780],
    ['teeth', 'Cepillarme los dientes', 'Salud', 3, 360, 720],
    ['lunch', 'Comer y desconectar del trabajo', 'Salud', 30, 780, 900],
    ['dinner', 'Cena', 'Salud', 30, 1170, 1260],
    [
      'night',
      'Rutina de noche',
      'Organización',
      routineDuration('night', d),
      1200,
      Math.min(1320, parseClock(l.end) || 1320),
    ],
    ['social', 'Pausa de redes sociales', 'Organización', 15, 720, 1200],
    ['read', 'Leer', 'Hobbies', low ? 15 : 30, 1200, 1320, 'Leer'],
    [
      'personal',
      'Tiempo personal sin obligaciones',
      'Salud',
      low ? 15 : 30,
      personalTimeStart(d),
      1320,
      'Tiempo personal sin obligaciones',
    ],
  ];
  if (home && s.routineConfig?.petMeals === true)
    a.push(
      ...[
        [540, 'seca'],
        [840, 'húmeda'],
        [1260, 'húmeda'],
      ].map(([m, type], j) => [
        'pet' + j,
        'Comida ' + type + ' de los animales',
        'Casa',
        5,
        m - 30,
        m + 30,
      ])
    );
  if (home)
    a.push(
      ['kitchen', 'Recoger cocina y platos', 'Casa', 10, 540, 1260],
      ['tidy', 'Recogida básica de casa', 'Casa', 10, 1080, 1320]
    );
  else if (typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(l.context))
    a.push(
      ['kitchen', 'Recoger cocina y lavavajillas si hace falta', 'Casa', 10, 540, 1260],
      ['tidy', 'Recogida básica de casa', 'Casa', 10, 1080, 1320]
    );
  else if (!travel) a.push(['tidy', 'Recogida básica de casa', 'Casa', 10, 1080, 1320]);
  const afternoon = typeof afternoonGymDay === 'function' && afternoonGymDay(d);
  const autoAfternoon = afternoon && s.plans?.[d]?.gymAfternoon === true;
  if (trainingExpected(d, l))
    a.push([
      'gym',
      'Ir al gimnasio',
      'Salud',
      (l.gymMins || 90) + (l.gymOut ?? 20) + (l.gymBack ?? 20) + (l.gymDress ?? 10),
      autoAfternoon ? (s.plans[d].gymAlternativeFrom ?? 840) : Math.max(0, parseClock(l.gymFrom || '07:00') - (l.gymOut ?? 20) - (l.gymDress ?? 10)),
      autoAfternoon ? 1440 : Math.min(1440, parseClock(l.gymTo || '09:00') + (l.gymBack ?? 20)),
      'Gimnasio',
    ]);
  const pole = typeof poleSchedule === 'function' ? poleSchedule(d) : null;
  if ((l.gymAfter ?? 15) > 0 || pole)
    a.push(['shower', 'Ducha y arreglo personal', 'Salud', routineDuration('shower', d), 0, 1440]);
  if (typeof poleCareNeeded === 'function' && poleCareNeeded(d, pole))
    a.push(['polecare', 'Cuidado de la piel antes de dormir', 'Salud', routineDuration('polecare', d), 1200, 1440]);
  if (!travel) a.push(['finance', 'Revisar saldos y movimientos', 'Finanzas', 5, 300, 1260]);
  if (travel)
    a = a.filter((x) =>
      [
        'morning',
        'breakfast',
        'teeth',
        'lunch',
        'dinner',
        'night',
        'read',
        'personal',
        'gym',
        'shower',
        'polecare',
      ].includes(x[0])
    );
  // El día de desplazamiento no añade recogida general, finanzas ni redes como obligaciones.
  if(typeof lightTravelDay==='function'&&lightTravelDay(d))
    a=a.filter(x=>!['tidy','finance','social'].includes(x[0])||
      travelProtectedRoutine(s.tasks.find(t=>t.routineKey==='routine:'+d+':'+x[0]),d));
  if (trainingMealCondition(d, l, a)) {
    let b = a.find((x) => x[0] === 'breakfast');
    b[0] = 'postbreakfast';
    b[1] = afternoon ? 'Desayuno' : 'Desayuno completo después del gimnasio';
    b[5] = afternoon ? 780 : 1440;
    if (!afternoon) a.push(['prebreakfast', 'Desayuno ligero antes del gimnasio', 'Salud', 10, 300, 1440]);
  }
  if (!trainingMealCondition(d, l, a)) a = a.filter((x) => x[0] !== 'gym');
  let meals = [
    ...googleBlocks(d),
    ...s.tasks
      .filter((t) => t.kind === 'fixed' && (t.date || day()) === d && !isAutoWork(t))
      .map((t) => ({ name: t.name, start: t.at, end: t.at + t.mins })),
  ];
  a = a.filter((x) => {
    if (!['lunch', 'dinner'].includes(x[0])) return true;
    return !meals.some((e) => {
      let name = String(e.name || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      return (
        e.end - e.start >= 20 &&
        e.start < x[5] &&
        e.end > x[4] &&
        (x[0] === 'lunch' ? /^(?:comida|almuerzo)(?:$|\s|:)/ : /^cena(?:$|\s|:)/).test(name) &&
        !/\b(?:animales|gatos|perros|mascotas)\b/.test(name)
      );
    });
  });
  return a;
}
function isAutoWork(t) {
  return !t?.continuation && !!t?.routineKey && /:work\d+$/.test(t.routineKey);
}
function fixedConflict(d, at, mins, exclude) {
  return (
    s.tasks.some(
      (t) =>
        t.id !== exclude &&
        !t.outing &&
        !t.done &&
        !isAutoWork(t) &&
        t.kind === 'fixed' &&
        (t.date || day()) === d &&
        at < t.at + t.mins &&
        at + mins > t.at
    ) || s.plans?.[d]?.items.some((item) => item.reservationOnly && at < item.end && item.start < at + mins) || googleBlocks(d).some((e) => at < e.end && at + mins > e.start)
  );
}
function workObstacles(d) {
  return [
    ...googleBlocks(d),
    ...s.tasks
      .filter((t) => t.kind === 'fixed' && !isAutoWork(t) && (t.date || day()) === d)
      .map((t) => ({ start: t.at, end: t.at + t.mins })),
  ];
}
function splitWork(f, t, focus = 45, pause = 20, events = [], continuous = false) {
  focus = Math.min(59, Math.max(15, Number(focus) || 45));
  pause = Math.min(29, Math.max(5, Number(pause) || 20));
  let spans = [[f, t]];
  for (let e of events) {
    spans = spans.flatMap(([a, b]) =>
      e.end <= a || e.start >= b
        ? [[a, b]]
        : [
            [a, Math.max(a, e.start)],
            [Math.min(b, e.end), b],
          ].filter(([x, y]) => y > x)
    );
  }
  if (continuous) return spans;
  let out = [];
  for (let [a, b] of spans) {
    for (let x = a; x < b; x += focus + pause) {
      out.push([x, Math.min(x + focus, b)]);
    }
  }
  return out;
}
function plannedBedtime(date) {
  const end=parseClock(dayPreferences(date).end);
  return Number.isFinite(end) && end>0 ? end : 1440;
}
function afterPlannedBedtime(date) {
  return date===day() && nowMinutes()>=plannedBedtime(date);
}
function ensureRoutine(d, l, work) {
  if (afterPlannedBedtime(d)) return;
  let c = routineConfig();
  const pole = typeof poleSchedule === 'function' ? poleSchedule(d) : null;
  const includeGym = l.training === 'Sí' || (trainingExpected(d,l) &&
    [s.dayPreferences?.[d],s.logs?.[d]?.morning].some(saved =>
      saved?.context === l.context && saved.training === 'Si encuentro tiempo'));
  const pendingPoleCare = typeof poleCareNeeded === 'function' && poleCareNeeded(d, pole);
  if (
    d < day() ||
    (!c.enabled && !pole && !pendingPoleCare &&
      !includeGym &&
      !(l.context === 'Valladolid' && s.routineConfig?.petMeals === true))
  )
    return;
  let existing = new Map(
    s.tasks.filter((t) => (t.date || day()) === d).map((t) => [t.name.toLowerCase(), t])
  );
  let templates = routineTemplates(d, l);
  if (!c.enabled)
    templates = templates.filter(
      (x) => x[0].startsWith('pet') || (includeGym && ['gym', 'shower'].includes(x[0])) ||
        (pole && x[0] === 'shower') || (pendingPoleCare && x[0] === 'polecare')
    );
  if (d === day())
    templates = templates.filter(
      (x) =>
        x[0].startsWith('pet') ||
        (x[0] === 'gym' && trainingExpected(d,l)) ||
        (pole && x[0] === 'shower') || x[0] === 'polecare' ||
        Math.max(nowMinutes(), x[4]) + (['read','personal'].includes(x[0]) ? Math.min(5,x[3]) : x[3]) <= x[5] ||
        s.plans?.[d]?.items.some(
          (i) =>
            i.run &&
            s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':' + x[0]
        )
    );
  // Las tomas completas iniciadas, preparadas o terminadas mantienen su identidad.
  const breakfastAnchor = typeof protectedBreakfast === 'function' ? protectedBreakfast(d) : null;
  const breakfastKeys = {before:'prebreakfast',after:'postbreakfast',breakfast:'breakfast'};
  if (breakfastAnchor && typeof breakfastMoments === 'function') {
    const training = templates.some(x => x[0] === 'prebreakfast');
    const wanted = new Set(breakfastMoments(d,training).map(moment => breakfastKeys[moment]));
    templates = templates.filter(x => !Object.values(breakfastKeys).includes(x[0]) || wanted.has(x[0]));
  }
  if (templates.some(x => x[0] === 'postbreakfast') && !breakfastAnchor) {
    const old = s.tasks.find(t => t.routineKey === 'routine:' + d + ':breakfast' && !t.done &&
      !s.plans?.[d]?.items.some(i => i.taskId === t.id && (i.run || i.status !== 'pending')));
    if (old && !s.tasks.some(t => t.routineKey === 'routine:' + d + ':postbreakfast'))
      old.routineKey = 'routine:' + d + ':postbreakfast';
  }
  existing = new Map(
    s.tasks.filter(t => (t.date || day()) === d).map(t => [t.name.toLowerCase(), t])
  );
  let expected = new Set(templates.map((x) => x[0]));
  let add = (key, name, cat, mins, from, to, habit) => {
    let rid = 'routine:' + d + ':' + key,
      old =
        s.tasks.find((t) => t.routineKey === rid) ||
        (key.startsWith('pet') ? null : existing.get(name.toLowerCase()));
    let h = s.habits.find((h) => h.name === habit);
    if (old) {
      old.routineKey = rid;
      if (h) old.habitId = h.id;
      if (Object.values(breakfastKeys).includes(key) && typeof mealPlanProgress === 'function' &&
          mealPlanProgress(d,Object.keys(breakfastKeys).find(moment => breakfastKeys[moment] === key)).locked) return;
      if ((key === 'personal' && old.keepDate) || old.continuation || (key === 'gym' && (old.gymAlternative || old.manualMinutes)) || (key.startsWith('pet') && old.petTimeOverride))
        return;
      if (
        ([
          'gym',
          'shower',
          'polecare',
          'morning',
          'night',
          'read',
          'personal',
          'finance',
          'breakfast',
          'postbreakfast',
          'prebreakfast',
          'teeth',
          'lunch',
          'dinner',
          'kitchen',
        ].includes(key) ||
          key.startsWith('pet')) &&
        !old.done &&
        !s.plans?.[d]?.items.some((i) => i.taskId === old.id && i.run)
      ) {
        // Conserva la actividad elegida para el bloque personal al reajustar.
        if (key === 'personal' && old.leisureKey) name = old.name;
        Object.assign(old, { name, mins, from, to, kind: 'window' });
        if (key === 'shower') {
          if (pendingPoleCare) old.poleCareDeferred = true;
          else delete old.poleCareDeferred;
        }
        for (let p of Object.values(s.plans || {}))
          for (let i of p.items)
            if (i.taskId === old.id && i.status === 'pending')
              Object.assign(i, { name, duration: mins, from, to, kind: 'window' });
      }
      return;
    }
    if (
      !key.startsWith('pet') &&
      s.routineOmissions?.includes(rid) &&
      !(key === 'breakfast' && name.includes('gimnasio'))
    )
      return;
    if (h && habitDays(h).includes(d)) return;
    let t = {
      id: uid(),
      name,
      cat,
      mins,
      done: false,
      priority: false,
      date: d,
      kind: 'window',
      from,
      to,
      routineKey: rid,
      ...(key === 'shower' && pendingPoleCare ? {poleCareDeferred: true} : {}),
      ...(h ? { habitId: h.id } : {}),
    };
    s.tasks.push(t);
  };
  for (const x of templates) add(...x);
  let drop = new Set(
    s.tasks
      .filter(
        (t) =>
          !t.done &&
          t.routineKey?.startsWith('routine:' + d + ':') &&
          !isAutoWork(t) &&
          !t.continuation &&
          !expected.has(t.routineKey.split(':').at(-1)) &&
          !(typeof mealPlanProgress === 'function' && Object.entries(breakfastKeys).some(([moment,key]) =>
            t.routineKey === 'routine:' + d + ':' + key && mealPlanProgress(d,moment).locked)) &&
          !(typeof lightTravelDay==='function'&&['tidy','finance','social'].includes(t.routineKey.split(':').at(-1))&&lightTravelDay(d)&&
            travelProtectedRoutine(t,d)) &&
          !s.plans?.[d]?.items.some((i) => i.taskId === t.id && (i.run || i.status === 'skipped'))
      )
      .map((t) => t.id)
  );
  // No recrear todos los arrays históricos si no hay ninguna rutina que retirar.
  if (!drop.size) return;
  s.tasks = s.tasks.filter((t) => !drop.has(t.id));
  for (let p of Object.values(s.plans || {})) p.items = p.items.filter((i) => !drop.has(i.taskId));
}
function habitDays(h) {
  return [
    ...new Set([
      ...h.days,
      ...s.tasks
        .filter((t) => t.done && t.habitId === h.id)
        .map((t) => t.doneDate)
        .filter(Boolean),
    ]),
  ];
}
function habitRewardDays(h) {
  let done = new Set(
    s.tasks.filter((t) => t.done && t.habitId === h.id && !t.noReward).map((t) => t.doneDate)
  );
  return habitDays(h).filter((d) => !done.has(d));
}
function eligibleTask(t, d) {
  return (
    !t.done &&
    (!t.conflictOmittedThrough || t.conflictOmittedThrough < d) &&
    !t.treadmillSession &&
    !optionalActivityHidden(t) &&
    (!(typeof domesticLocationMismatch==='function'&&domesticLocationMismatch(t,d))||t.date===d) &&
    (!t.ventilationSource || t.optionalContext === (d === day() ? s.context : dayPreferences(d).context)) &&
    !t.outing &&
    (!t.autoGap || t.date === d) &&
    // La colada pendiente de fechas anteriores se recupera exclusivamente desde su ciclo activo.
    (!t.optionalKey || t.date === d ||
      ((t.continuation || t.carryContinuation) && (!t.optionalContext || t.optionalContext === dayPreferences(d).context))) &&
    (!(t.routineKey || t.mealMoment || t.mealPreparationFor) || t.date === d) &&
    (!t.date || t.date <= d) &&
    (t.kind !== 'fixed' || (t.date || day()) === d)
  );
}
function routineWork(d) {
  let c = routineConfig(),
    wd = new Date(d + 'T12:00:00').getDay();
  return { enabled: c.work && wd >= 1 && wd <= 5, start: c.workStart, end: c.workEnd };
}

// ===== GENERACIÓN DE LA JORNADA
// Combina las preferencias del ritual con las misiones existentes y recalcula el horario.
function saveRitual(f, v) {
  const d = day(), requested = parseClock(v.start), end = 1440;
  const start = Math.max(nowMinutes(), requested);
  if (!Number.isFinite(requested) || start >= end || !v.context ||
      !['Agotada','Baja','Media','Alta'].includes(v.energy) ||
      !['Sí','Si encuentro tiempo','Hoy descanso'].includes(v.training)) {
    alert('⚠️ Revisa la hora de inicio, ubicación, energía y entrenamiento.');
    return false;
  }
  if (s.plans?.[d]?.closedAt != null) return false;
  if (v.workToday && (!v.workStart || !v.workEnd || parseClock(v.workEnd) <= parseClock(v.workStart))) {
    alert('Revisa el horario laboral');
    return false;
  }
  const old = dayPreferences(d);
  const gymSettings = old.context !== v.context && typeof dwellingGymSettings === 'function'
    ? dwellingGymSettings(v.context, s.dayPreferences?.[d], null) : {};
  const l = {
    ...old, ...gymSettings, gymSettingsContext: v.context, gymDecisionRecorded: true,
    ritualCompleted: true, wake: v.start, context: v.context,
    energy: v.energy, training: v.training, mood: old.mood || 'Normal', note: old.note || '',
    workToday: !!v.workToday, workStart: v.workStart, workEnd: v.workEnd,
    priorities: old.priorities || [],
  };
  (s.logs[d] ??= {}).morning = l;
  s.context = v.context;
  (s.dayPreferences ??= {})[d] = {...s.dayPreferences[d], context:v.context, contextConfirmed:true};
  ensureRoutine(d, l, { enabled: l.workToday, start: l.workStart, end: l.workEnd });
  normalizePlans();
  let p = s.plans?.[d],
    kept = p?.items.filter((i) => i.status !== 'pending') || [],
    pending =
      p?.items.filter(
        (i) => i.status === 'pending' && (i.reservationOnly || s.tasks.some((t) => t.id === i.taskId && !t.done))
      ) || [],
    ids = new Set([...kept, ...pending].map((i) => i.taskId)),
    elsewhere = new Set(
      Object.entries(s.plans || {})
        .filter(([date]) => date !== d)
        .flatMap(([date, p]) => p.items.filter((i) => i.status === 'pending' || (i.status === 'skipped' && date >= d)).map((i) => i.taskId))
    );
  let added = afterPlannedBedtime(d) ? [] : s.tasks
    .filter((t) => automaticDayCandidate(t, d) && !ids.has(t.id) && !elsewhere.has(t.id))
    .map(planItem);
  let all = [...pending, ...added];
  all.sort(
    (a, b) =>
      ritualRank(s.tasks.find((t) => t.id === b.taskId) || {}, l) -
      ritualRank(s.tasks.find((t) => t.id === a.taskId) || {}, l)
  );
  const hasProgress = p?.items.some(i => i.status !== 'pending' || i.run || i.actualSteps?.length);
  let plan = { ...p, start: hasProgress ? p.start : start, end, openEnded: true, items: [...kept, ...all] };
  (s.plans ??= {})[d] = plan;
  reschedule(plan, start, d);
  ritualStep = 0;
  ritualEditing = false;
  return true;
}
// Cerrar no equivale a completar ni a omitir ninguna actividad.
function dayClosureBlocked(plan) {
  return plan.items.some(i => i.run && i.status === 'pending') ||
    (typeof treadmillOpen === 'function' && !!treadmillOpen());
}
function closeDailyPlan(plan, minute) {
  if (!plan || plan.closedAt != null || dayClosureBlocked(plan)) return false;
  plan.closedAt = minute;
  return true;
}
function reopenDailyPlan(plan, minute, date) {
  if (!plan || date !== day() || plan.closedAt == null) return false;
  delete plan.closedAt;
  if (plan.openEnded) plan.end = 1440;
  reschedule(plan, minute, date);
  return true;
}
function checkin(kind) {
  let l = s.logs[day()]?.[kind] || {};
  return `<form data-form="${kind}"><label>Energía<select name="energy">${opts(['Baja', 'Media', 'Alta'], l.energy || 'Media')}</select></label><label>Ánimo<select name="mood">${opts(['Difícil', 'Normal', 'Bueno', 'Excelente'], l.mood || 'Normal')}</select></label><textarea name="note" placeholder="Notas opcionales" rows="2">${esc(l.note || '')}</textarea><button class="primary">Guardar registro</button>${l.energy ? '<small>✓ Guardado hoy</small>' : ''}</form>`;
}
const spanishDate = (d) => d.split('-').reverse().join('/');
const clock = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const parseClock = (t) => {
  if (typeof t !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) return NaN;
  let [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const nowMinutes = () => {
  let d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
let agendaDate = day();
function datePlus(d, n) {
  let x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
function planDate() {
  return tab === 'Agenda' ? agendaDate : day();
}
function getPlan() {
  return s.plans?.[planDate()];
}
function planNow() {
  return planDate() === day() ? nowMinutes() : 0;
}
function routinePreview(d) {
  if (!routineConfig().enabled || d < day()) return '';
  let l = dayPreferences(d),
    w =
      l.workToday === undefined
        ? routineWork(d)
        : { enabled: l.workToday, start: l.workStart, end: l.workEnd };
  let a = routineTemplates(d, l).filter(
    (x) => !s.routineOmissions?.includes('routine:' + d + ':' + x[0])
  );
  return panel(
    'Previsión de rutina',
    `<small>Provisional · ${esc(l.context)} · se confirma al generar el horario.</small><p>${a.map((x) => esc(x[1])).join(' · ')}</p>${w.enabled ? `<p>Trabajo previsto: ${esc(w.start)}–${esc(w.end)}</p>` : ''}`
  );
}
function dayPreferences(d) {
  // Durante la selección síncrona de sugerencias la vivienda y la jornada son estables.
  if (typeof opportunityHistoryScope !== 'undefined' && opportunityHistoryScope && opportunityHistoryScope.date === d)
    return { ...opportunityHistoryScope.preferences };
  let c = routineConfig(),
    w = routineWork(d);
  const inferred = typeof travelLocationInference === 'function' ? travelLocationInference(d) : null;
  const preferences = {
    context: inferred?.context || (s.context === 'Viaje' ? 'De viaje' : s.context),
    energy: 'Media',
    training: 'Si encuentro tiempo',
    workToday: w.enabled,
    workStart: w.start,
    workEnd: w.end,
    wake: c.wake,
    end: c.sleep,
    gymFrom: '07:00',
    gymTo: '09:00',
    gymMins: 90,
    gymOut: 20,
    gymBack: 20,
    gymDress: 10,
    gymAfter: 15,
    priorities: [],
    ...s.dayPreferences?.[d],
    ...s.logs[d]?.morning,
  };
  if (typeof dwellingDailyGym === 'function' && dwellingDailyGym(preferences.context)) {
    const prepared = s.dayPreferences?.[d], morning = s.logs[d]?.morning;
    Object.assign(preferences, dwellingGymSettings(preferences.context, prepared, morning));
    preferences.gymDecisionRecorded = [prepared, morning].some(saved =>
      saved?.context === preferences.context && typeof saved.training === 'string');
  }
  return preferences;
}
var preparedNotice = {};
function prepareDay(d) {
  if (d <= day()) return '';
  let l = dayPreferences(d);
  const inferredLocation = typeof travelLocationInference === 'function' ? travelLocationInference(d) : null;
  let gym = s.plans?.[d]?.items.find(
    (i) => s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':gym'
  );
  const gymIssue = l.training === 'Si encuentro tiempo' && gymTrainingWindowIssue(l.gymFrom, l.gymTo, l.gymMins);
  let notice =
    preparedNotice[d] ||
    (s.dayPreferences?.[d]
      ? 'Jornada preparada · ' +
        (l.training === 'Sí'
          ? gym && !gym.unscheduled
            ? 'Gimnasio con desplazamientos ' + clock(gym.start) + '–' + clock(gym.end)
            : 'Gimnasio sin hueco'
          : gymIssue ? '⚠️ Gimnasio sin programar. ' + gymIssue : 'Preferencias guardadas')
      : '');
  return (
    (notice ? `<div id="prepared-day-notice" class="notice" role="status">${esc(notice)}</div>` : '') +
    (inferredLocation?.uncertain ? '<div class="notice">⚠️ Destino final del viaje sin confirmar. Revisa la ubicación al preparar esta jornada.</div>' :
      inferredLocation?.context ? '<small>Ubicación prevista por el viaje: '+esc(inferredLocation.context)+'</small>' : '') +
    fold(
      'Preparar jornada · ' +
        (l.training === 'Sí'
          ? 'Gimnasio previsto'
          : l.training === 'Hoy descanso'
            ? 'Descanso'
            : 'Sin decidir'),
      `<form data-form="prepare-day" novalidate><p id="prepare-day-error" class="notice" role="alert" hidden></p><p class="muted" style="width:100%">Elige «Sí, quiero gimnasio» para incluirlo aunque no sea tu día habitual.</p><label>Ubicación<select name="context" required>${inferredLocation?.uncertain ? '<option value="" selected>Confirma el destino</option>' : ''}${opts(['Valladolid', 'Mataró', 'De viaje', 'Otro'], inferredLocation?.uncertain ? '' : l.context)}</select></label><label>Entrenamiento<select name="training">${[
        ['Sí', 'Sí, quiero gimnasio'],
        ['Si encuentro tiempo', 'Si encuentro tiempo'],
        ['Hoy descanso', 'No, descanso'],
      ]
        .map(([v, n]) => `<option value="${v}" ${v === l.training ? 'selected' : ''}>${n}</option>`)
        .join(
          ''
        )}</select></label><label>Gimnasio desde (preferencia)<input name="gymFrom" type="time" value="${esc(l.gymFrom)}" required></label><label>Gimnasio hasta (preferencia)<input name="gymTo" type="time" value="${esc(l.gymTo)}" required></label><label>Duración del entrenamiento<select name="gymMins">${durationOptions(l.gymMins)}</select></label><label>Ida (HH:MM)${durationInput('gymOut', l.gymOut)}</label><label>Vuelta (HH:MM)${durationInput('gymBack', l.gymBack)}</label><label>Vestirme y preparar bolsa (HH:MM)${durationInput('gymDress', l.gymDress)}</label><label>Ducha y cambiarme (HH:MM)${durationInput('gymAfter', l.gymAfter)}</label><small style="width:100%">La franja corresponde al entrenamiento. Preparación y trayectos se reservan juntos; la ducha se programa aparte, preferiblemente tras entrenar.</small><label class="wish-check"><input type="checkbox" name="workToday" ${l.workToday ? 'checked' : ''}><span>Trabajo este día</span></label><label>Inicio laboral<input name="workStart" type="time" value="${esc(l.workStart)}" required></label><label>Fin laboral<input name="workEnd" type="time" value="${esc(l.workEnd)}" required></label><label>Levantarme<input name="wake" type="time" value="${esc(l.wake)}" required></label><label>Fin del día<input name="end" type="time" value="${esc(l.end)}" required></label><div class="ritual-options">${cats.map((c) => `<label class="wish-check"><input type="checkbox" name="priorityArea" value="${esc(c)}" ${l.priorities.includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div><button type="submit" class="primary">Guardar y planificar jornada</button></form><small>Solo modifica esta fecha. Mañana podrás revisar tus preferencias en el ritual.</small>`
    )
  );
}
function buildDay(d, start, end, l) {
  if (s.plans?.[d]?.closedAt != null) return;
  if (s.plans?.[d]?.openEnded || afterPlannedBedtime(d)) end = 1440;
  ensureRoutine(d, l, { enabled: l.workToday, start: l.workStart, end: l.workEnd });
  normalizePlans();
  let old = s.plans?.[d],
    kept = old?.items.filter((i) => i.status !== 'pending') || [],
    pending =
      old?.items.filter(
        (i) => i.status === 'pending' && (i.reservationOnly || s.tasks.some((t) => t.id === i.taskId && !t.done))
      ) || [],
    ids = new Set([...kept, ...pending].map((i) => i.taskId)),
    elsewhere = new Set(
      Object.entries(s.plans || {})
        .filter(([date]) => date !== d)
        .flatMap(([date, p]) => p.items.filter((i) => i.status !== 'skipped' || date >= d).map((i) => i.taskId))
    );
  let added = afterPlannedBedtime(d) ? [] : s.tasks
    .filter((t) => automaticDayCandidate(t, d) && !ids.has(t.id) && !elsewhere.has(t.id))
    .map(planItem);
  for (let i of pending) {
    if (i.reservationOnly) continue;
    let t = s.tasks.find((t) => t.id === i.taskId);
    Object.assign(i, { kind: t.kind || 'flex', at: t.at, from: t.from, to: t.to });
  }
  let all = [...pending, ...added].sort(
    (a, b) =>
      ritualRank(s.tasks.find((t) => t.id === b.taskId) || {}, l) -
      ritualRank(s.tasks.find((t) => t.id === a.taskId) || {}, l)
  );
  let p = { ...old, start, end, items: [...kept, ...all] };
  if (afterPlannedBedtime(d)) p.openEnded=true;
  (s.plans ??= {})[d] = p;
  reschedule(p, start, d);
}

function agenda() {
  let d = agendaDate,
    w = datePlus(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7));
  const unscheduled = s.tasks
        .filter(
          (t) =>
            !t.done &&
            !optionalActivityHidden(t) &&
            (!t.ventilationSource || t.optionalContext === (d === day() ? s.context : dayPreferences(d).context)) &&
            (t.date || day()) === d &&
            !Object.values(s.plans || {}).some((p) => p.items.some((i) => i.taskId === t.id))
        );
  const selectedLabel = new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long'}).format(new Date(d+'T12:00:00'));
  return (
    panel(
      'Agenda · ' + selectedLabel,
      `<div class="actions agenda-date-controls"><button data-action="agenda-prev" aria-label="Día anterior">←</button><input type="date" id="agenda-date" value="${d}" aria-label="Fecha de la agenda"><button data-action="agenda-next" aria-label="Día siguiente">→</button><button data-action="agenda-today">Hoy</button></div><div class="weekstrip">${Array.from(
        { length: 7 },
        (_, i) => datePlus(w, i)
      )
        .map(
          (x, i) =>
            `<button class="${x === d ? 'active' : ''}" aria-pressed="${x===d}" ${x===day()?'aria-current="date"':''} data-action="agenda-pick" data-id="${x}"><small>${'LMXJVSD'[i]}</small><strong>${Number(x.slice(-2))}</strong><small>${(s.plans?.[x]?.items.filter((i) => i.status === 'pending').length || 0) + googleEvents(x).length}</small></button>`
        )
        .join('')}</div>${s.plans?.[d] && s.plans[d].closedAt==null ? '<button class="agenda-jump" data-action="agenda-jump">Ir al horario ↓</button>' : ''}${addTaskForm()}`
    ) +
    googleAgendaControls(d) +
    weatherPanel(d) +
    dayLoadPanel(s.plans?.[d], d) +
    prepareDay(d) +
    googleDay(d) +
    planner() +
    (!s.plans?.[d] ? routinePreview(d) : '') +
    (unscheduled.length ? panel('Misiones sin programar',unscheduled.map(taskRow).join('')) : '')
  );
}
