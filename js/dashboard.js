'use strict';

// Escena de aventura y resumen de la jornada.
function lunarRole(i, t) {
  if (!i?.run || i.run.pausedAt != null) return 'rest';
  let name = String(i.name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (t?.cat === 'Trabajo' || t?.workMeeting || /trabajo|concentracion|reunion/.test(name))
    return 'work';
  if (/gimnasio|entrenamiento|entrenar|powerlifting|movilidad|deporte/.test(name)) return 'gym';
  if (/leer|lectura|estudi|aprend|ingles|catalan|curso|formacion/.test(name)) return 'read';
  if (t?.cat === 'Casa' || /plantas|limpiar|fregar|lavadora|recoger cocina/.test(name))
    return 'home';
  if (/viaje|recado|pedido|comprar|paseo|explorar|desplazamiento/.test(name)) return 'explore';
  if (/descans|dormir|relaj|tiempo personal/.test(name)) return 'rest';
  return 'home';
}
function lunarScene(i, d) {
  let n = nowMinutes(),
    w = weatherDay(d),
    h = weatherHour(d, n),
    sunset = w?.sunset ? parseClock(w.sunset.slice(11, 16)) : 1080,
    phase =
      n < 420
        ? 'night'
        : n < 540
          ? 'dawn'
          : n < sunset - 40
            ? 'day'
            : n < sunset + 25
              ? 'dusk'
              : 'night',
    sky = h?.code ?? w?.code,
    weather =
      sky == null
        ? 'unknown'
        : (sky >= 71 && sky <= 77) || sky === 85 || sky === 86
          ? 'snow'
          : sky >= 51
            ? 'rain'
            : sky >= 45
              ? 'fog'
              : sky >= 1
                ? 'cloud'
                : 'clear',
    t = s.tasks.find((t) => t.id === i?.taskId),
    key = lunarRole(i, t),
    role = {
      work: 'Concentración',
      gym: 'Entrenamiento',
      read: 'Lectura y aprendizaje',
      home: 'Cuidado del refugio',
      rest: 'En el refugio',
      explore: 'Exploración',
    }[key];
  return (
    '<div class="lunar-banner" data-phase="' +
    phase +
    '" data-weather="' +
    weather +
    '" data-scene="' +
    key +
    '"><div class="lunar-atmosphere" aria-hidden="true"></div><div class="lunar-banner-copy"><span class="eyebrow">REFUGIO LUNAR · NIVEL ' +
    (1 + Math.floor(xp() / 100)) +
    '</span><h2>Bruja guerrera lunar</h2><small>' +
    esc(role) +
    ' · ' +
    { night: 'Noche', dawn: 'Amanecer', day: 'Día', dusk: 'Atardecer' }[phase] +
    '</small><div class="lunar-xp"><small>' +
    (xp() % 100) +
    ' / 100 XP · ' +
    coins() +
    ' monedas</small><div class="bar"><i style="width:' +
    (xp() % 100) +
    '%"></i></div></div></div><div class="lunar-scene-art" role="img" aria-label="' +
    esc(role) +
    '"></div></div>'
  );
}
function lunarEvolution() {
  return panel(
    'Evolución RPG',
    '<div class="lunar-level"><div><span class="eyebrow">BRUJA GUERRERA LUNAR</span><h3>Nivel ' +
      (1 + Math.floor(xp() / 100)) +
      '</h3><small>' +
      xp() +
      ' XP acumulados · ' +
      (100 - (xp() % 100)) +
      ' hasta el próximo nivel</small><div class="bar"><i style="width:' +
      (xp() % 100) +
      '%"></i></div></div><div class="lunar-level-portrait lunar-canonical" role="img" aria-label="Retrato de la protagonista"></div></div><div class="lunar-attributes">' +
      cats
        .map((c, j) => {
          let x = skillXP(c);
          return (
            '<div class="lunar-attribute"><strong>' +
            esc(
              [
                'Fuerza y bienestar',
                'Gestión económica',
                'Hogar',
                'Organización',
                'Conocimiento y creatividad',
              ][j] || c
            ) +
            '</strong><small>Nivel ' +
            (1 + Math.floor(x / 100)) +
            ' · ' +
            x +
            ' XP</small><div class="bar"><i style="width:' +
            (x % 100) +
            '%"></i></div></div>'
          );
        })
        .join('') +
      '</div>'
  );
}
function currentActivityOptions(i) {
  if (i.run || i.status !== 'pending') return '';
  const id = esc(i.id);
  const omit = i.kind === 'fixed' || mandatoryActivity(i) ||
    s.tasks.some((task) => task.id === i.taskId && task.ventilationSource)
    ? ''
    : ` <button data-action="plan-omit" data-id="${id}">Omitir hoy</button>`;
  const defer = i.kind === 'fixed' ? '' : `<button data-action="plan-defer" data-id="${id}">Aplazar</button>`;
  const retire = retirementButton(s.tasks.find((task) => task.id === i.taskId));
  if (!defer && !retire) return '';
  return '<div class="actions">' + defer + omit +
    (retire ? '<details class="slot-more"><summary>Opciones</summary>' + retire + '</details>' : '') + '</div>';
}

function currentActivityCard(p, item, date) {
  const label = item.run ? 'EN CURSO' : item.unscheduled ? 'SIN HUECO' :
    item.start <= nowMinutes() ? 'ACTIVIDAD ACTUAL' : 'PRÓXIMA ACTIVIDAD';
  const priority = s.tasks.some((task) => task.id === item.taskId && task.priority);
  const complete = item.run ? '' :
    '<button data-action="plan-done" data-id="' + esc(item.id) + '">✓ Hecho</button>';
  const completion = complete + continuationControls(item);
  return '<div class="mission"><div class="current-activity"><small>' + label +
    (priority ? ' · ★ PRIORITARIA' : '') + (item.unscheduled ? '' : ' · ' + clock(item.start)) + '</small><h3>' + esc(item.name) +
    '</h3>' + executionButtons(item, date) +
    (completion ? '<div class="actions">' + completion + '</div>' : '') +
    currentActivityOptions(item) + '</div>' + nextActivity(p, item, date) + '</div>';
}

function today() {
  let d = day(),
    l = s.logs[d]?.morning,
    p = s.plans?.[d],
    pending = (p?.items || [])
      .filter((i) => !i.reservationOnly && i.status === 'pending' && (i.run || (!i.unscheduled && i.end > nowMinutes())))
      .sort((a, b) => a.start - b.start),
    i =
      pending.find((x) => x.run) ||
      pending[0] ||
      p?.items.find(
        (x) =>
          x.status === 'pending' &&
          x.unscheduled &&
          s.tasks.find((t) => t.id === x.taskId)?.routineKey?.endsWith(':gym')
      ),
    done = p?.items.filter((i) => i.status === 'done').length || 0,
    remaining = pending.length,
    hab = s.habits.filter((h) => habitDays(h).includes(d)).length,
    rec = s.tasks
      .filter(
        (t) =>
          eligibleTask(t, d) &&
          !t.noReward &&
          t.mins <= available &&
          (l?.energy !== 'Baja' || t.mins <= 15) &&
          !Object.values(s.plans || {}).some((p) => p.items.some((i) => i.taskId === t.id))
      )
      .sort((a, b) => Number(b.priority) - Number(a.priority) || a.mins - b.mins)[0];
  return (
    lunarScene(i, d) +
    `<h2 class="command-title">✧ Tu centro de mando</h2><div class="lunar-overview"><div class="lunar-daily-stats"><div><span class="lunar-stat-icon" aria-hidden="true">✓</span><strong>${done}</strong><small>Completadas</small></div><div><span class="lunar-stat-icon" aria-hidden="true">◴</span><strong>${remaining}</strong><small>Pendientes</small></div><div><span class="lunar-stat-icon" aria-hidden="true">✧</span><strong>${hab}/${s.habits.length}</strong><small>Hábitos</small></div></div><details class="fold lunar-weather"><summary>Tiempo y ropa · ${esc(s.context)} ${weatherHour(d, nowMinutes()) ? '· ' + Math.round(weatherHour(d, nowMinutes()).temp) + ' °C' : ''}</summary><div class="fold-body">${weatherPanel(d)}</div></details></div><div class="lunar-focus-grid"><section class="panel lunar-command" aria-label="Actividad actual">${i ? currentActivityCard(p, i, d) : ''}</section><aside class="lunar-side">${workSummary(p, d)}${nextFixedPanel(p, d)}</aside></div>` +
    dayLoadPanel(p, d) +
    chooseActivityPanel(d) +
    missionFinder() +
    alarmPanel() +
    opportunityPanel(d) +
    starterRoutine() +
    (l?.sleep
      ? fold('Ritual de la mañana · completado', ritual())
      : nowMinutes() >= 1260
        ? fold('Ritual de la mañana · sin registrar', ritual())
        : panel('Ritual de la mañana', ritual())) +
    `<div id="today-plan">${s.plans?.[d] ? '' : googleDay(d)}${planner()}</div>` +
    fold(
      'Misiones pendientes sin programar',
      '<div id="quick-add-target">' +
        addTaskForm() +
        '</div>' +
        s.tasks
          .filter(
            (t) =>
              eligibleTask(t, d) &&
              !Object.values(s.plans || {}).some((p) => p.items.some((i) => i.taskId === t.id))
          )
          .map(taskRow)
          .join('')
    ) +
    fold('Cerrar mi día · registro de noche', checkin('night'))
  );
}
