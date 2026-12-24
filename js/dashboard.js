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
  const move = nextDayActivityButton(i);
  const complete = '<button data-action="plan-done" data-id="' + id + '">✓ Hecho</button>';
  return '<details class="slot-more current-options"><summary>Opciones</summary><div class="actions">' +
    complete + continuationControls(i) + defer + omit + move + retire + '</div></details>';
}

function currentActivityCard(item, date) {
  const group=currentRoomMission(s.plans?.[date],item,date);
  const heading=group ? '<p>'+roomMissionTitle(group)+'</p><small>Primer paso pendiente</small>' : '';
  const following=group ? '<ol class="next-activities">'+group.steps.slice(1).map(step=>
    upcomingActivityRow(step,Boolean(item.run),nowMinutes())).join('')+'</ol>' : '';
  const label = item.run ? 'EN CURSO' : item.unscheduled ? 'SIN HUECO' :
    item.start <= nowMinutes() ? 'ACTIVIDAD ACTUAL' : 'PRÓXIMA ACTIVIDAD';
  const priority = s.tasks.some((task) => task.id === item.taskId && task.priority);
  const duration=!item.run && !group && item.duration>0 ? ' · '+item.duration+' min' : '';
  return '<div class="mission"><div class="current-activity"><small class="focus-label">' + label +
    (priority ? ' · ★ PRIORITARIA' : '') + (item.unscheduled ? '' : ' · ' + clock(item.start)) + duration + '</small>' + heading + '<h3>' + esc(item.name) +
    '</h3>' + (s.tasks.find(t=>t.id===item.taskId)?.optionalKey==='poner-una-lavadora' && !item.run ? '<button data-action="laundry-type" data-id="'+esc(item.taskId)+'">Elegir tipo de colada</button>' : '') + (workTask(item) && !isWorkMeeting(s.tasks.find(t=>t.id===item.taskId)) && treadmillOpen()?.treadmillPhase==='walking' ? '<small class="tag">🚶 Caminadora activa</small>' : '') + laundryDryingControls(item,date) + scheduledMealIngredients(item) + executionButtons(item, date, true) +
    (item.run ? '' : chooseActivityButton()) +
    currentActivityOptions(item) + following + '</div></div>';
}

function currentTravelCard(plan,date,slot) {
  const choices=travelActivityChoices(plan,date,nowMinutes(),slot);
  const button=(choice,index)=>'<button'+(index===0?' class="primary"':'')+' data-action="travel-start" data-id="'+esc(choice.key)+'" data-item="'+
    esc(choice.itemId||'')+'">'+esc(choice.name)+' · '+durationText(choice.minutes)+'</button>';
  return '<div class="mission"><div class="current-activity"><small>EN VIAJE · Llegada '+clock(slot.end)+
    '</small><h3>'+esc(slot.name)+'</h3>'+
    (choices.length?'<p class="muted">Si te apetece, puedes aprovechar el trayecto. Hasta las '+clock(slot.until)+'.</p>'+
      '<div class="actions">'+choices.slice(0,3).map(button).join('')+'</div>'+
      (choices.length>3?'<details class="slot-more"><summary>Más ideas</summary><div class="actions">'+
        choices.slice(3).map(choice=>button(choice,-1)).join('')+'</div></details>':'')+
      '<small>También puedes descansar. No se añade nada hasta que lo elijas.</small>'+ (slot.travel==='flight'?'<p class="muted">Usa contenido descargado o actividades sin conexión. Comprueba que tienes el material antes de empezar.</p>':'<p class="muted">Si no tienes conexión, elige contenido descargado o una actividad que puedas hacer sin internet.</p>'):
      '<p class="muted">Puedes descansar y prepararte para continuar el viaje.</p>')+
    '</div></div>';
}

function morningBrief(plan, date, current, visible=new Set()) {
  if (!plan || current?.run || nowMinutes() >= morningBriefEnd) return '';
  const tasks = new Map(s.tasks.map((task) => [task.id, task]));
  const pending = plan.items.filter((item) => item.status === 'pending' && !item.gymMealDeferred &&
    (item.unscheduled || item.end > nowMinutes()));
  const breakfast = pending.find((item) => /:(?:breakfast|postbreakfast)$/.test(tasks.get(item.taskId)?.routineKey || ''));
  const animals = pending.filter((item) => mandatoryActivity(item)).sort((a, b) =>
    (a.unscheduled ? a.from : a.start) - (b.unscheduled ? b.from : b.start))[0];
  const preferences = dayPreferences(date);
  const priority = pending.find((item) => !item.unscheduled &&
    (tasks.get(item.taskId)?.priority || preferences.priorities.includes(tasks.get(item.taskId)?.cat)) &&
    !mandatoryActivity(item) && !item.mealRecipe && !tasks.get(item.taskId)?.mealPreparationFor &&
    item !== current);
  const essentials = [...new Set([animals, breakfast, priority].filter(item=>item && item!==current && !visible.has(item)))].map((item) =>
    '<li>' + esc(item.name) + ' · ' + (item.unscheduled ? '⚠️ Sin hueco' : clock(item.start)) + '</li>').join('');
  return '<section class="morning-brief" aria-labelledby="morning-brief-title">' +
    '<div class="morning-brief-heading"><h2 id="morning-brief-title">Tu mañana</h2>' +
    '<button data-action="ritual-edit">Ajustar mi mañana</button></div>' +
    nextFixedPanel(plan, date) + (essentials ? '<ul>' + essentials + '</ul>' : '') + '</section>';
}

function closedDayPanel(plan, date) {
  const done=plan.items.filter(i=>i.status==='done').length, pending=plan.items.filter(i=>i.status==='pending'&&!i.reservationOnly).length;
  const rows=plan.items.filter(i=>!i.reservationOnly).map(i=>'<li>'+esc(i.name)+' · '+({done:'Completada',pending:'Pendiente',skipped:'Omitida'}[i.status]||'')+'</li>').join('');
  return panel('Jornada terminada', `<p>${done} completadas · ${pending} pendientes conservadas</p><p class="muted">Cerrada a las ${clock(plan.closedAt)}. No se marcaron tareas como realizadas.</p>${rows?fold('Consultar actividades', '<ul>'+rows+'</ul>'):''}${date===day()?'<button class="primary" data-action="day-reopen">Reabrir jornada</button>':''}`);
}
function tasksWithoutPlan(date) {
  const candidates=s.tasks.filter(task=>eligibleTask(task,date));
  if (!candidates.length) return [];
  const remaining=new Set(candidates.map(task=>task.id));
  for (const plan of Object.values(s.plans || {})) {
    for (const item of plan.items) remaining.delete(item.taskId);
    if (!remaining.size) return [];
  }
  return candidates.filter(task=>remaining.has(task.id));
}
function today(deferRest=null) {
  if(s.plans?.[day()]?.closedAt != null) return closedDayPanel(s.plans[day()],day()) + fold('Registro de noche',checkin('night'));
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
    hab = s.habits.filter((h) => habitDays(h).includes(d)).length;
  const meeting = !i?.run && googleBlocks(d).filter(event => googleMeetingEligible(event) &&
    event.start <= nowMinutes() && event.end > nowMinutes()).sort((a,b)=>a.start-b.start)[0];
  const meetingCard = meeting ? '<div class="mission"><div class="current-activity"><small>REUNIÓN LABORAL · ' +
    clock(meeting.start) + '</small><h3>' + esc(meeting.name) + '</h3>' +
    googleMeetingStartButton(meeting,d) + '</div></div>' : '';
  const travel = !meeting && !i?.run ? currentTravelSlot(p,d,nowMinutes()) : null;
  const travelCard = travel ? currentTravelCard(p,d,travel) : '';
  const pauseCard = !meeting && !travel && !i?.run ? opportunityPanel(d,true) : '';
  const visible=new Set();
  const upcoming=nextActivity(p,meeting || travelCard || pauseCard ? null : i,d,meeting,deferRest,visible);
  const brief = morningBrief(p, d, meeting || travelCard || pauseCard ? null : i,visible);
  const conflicts=p ? overdueCommitmentNotice(p,d)+outingConflictPanel(p) : '';
  const ritualPending = !ritualCompleted(d) || ritualEditing;
  return (
    (ritualPending ? panel('Ritual de la mañana', ritual()) : '') +
    `<div class="today-focus">
      ${meeting || travelCard || pauseCard || i || brief || conflicts ? `<section class="panel lunar-command" aria-label="Actividad actual">${meetingCard || travelCard || pauseCard || (i ? currentActivityCard(i, d) : '')}${conflicts}${brief}</section>` : ''}
      <section class="panel today-upcoming" aria-label="Lo que queda hoy">${upcoming}${p ? '<button class="today-schedule" data-action="ritual-view-plan" aria-controls="today-plan">Ver horario e historial</button>' : ''}</section>
      <aside class="lunar-side">${workSummary(p, d)}${brief ? '' : nextFixedPanel(p, d)}</aside></div>` +
    expiredOutingPanel(p, d) +
    dayLoadPanel(p, d) + pastManualConflictPanel(d) +
    chooseActivityPanel(d, !i) +
    shoppingSuggestionLink(d) +
    lunarScene(i, d) +
    '<p class="muted today-progress">' + done + ' completadas · ' + hab + '/' +
      s.habits.length + ' hábitos</p>' +
    fold('Tiempo y ropa', weatherPanel(d)) +
    missionFinder() +
    opportunityPanel(d) +
    starterRoutine() +
    (!ritualPending ? fold('Ritual de la mañana · completado', ritual()) : '') +
    `<details class="fold" id="today-plan"><summary>Horario e historial</summary><div class="fold-body"></div></details>` +
    previousDayPanel(d) +
    homeProjectPanel(d) +
    fold(
      'Misiones pendientes sin programar',
      '<div id="quick-add-target">' +
        addTaskForm() +
        '</div>' +
        tasksWithoutPlan(d)
          .map(taskRow)
          .join('')
    ) +
    fold('Registro de noche', checkin('night')) + (p ? '<button data-action="day-close">Terminar día</button>' : '')
  );
}

