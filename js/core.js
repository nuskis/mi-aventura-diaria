'use strict';
function gymDetails(i, d) {
  let t = s.tasks.find((t) => t.id === i.taskId);
  if (i.status === 'skipped') return '';
  let key = t?.routineKey?.split(':').at(-1);
  if (['morning', 'night', 'shower'].includes(key)) {
    let pos = i.start;
    return (
      '<details><summary>Ver pasos de la rutina</summary><div class="gym-steps">' +
      executionSteps(i, d)
        .map((x) => {
          let start = pos;
          pos += x.mins;
          return (
            '<div class="gym-step"><time>' +
            (i.unscheduled ? '' : clock(start) + '–' + clock(pos)) +
            '</time><span>' +
            esc(x.name) +
            '<small>' +
            durationText(x.mins) +
            '</small></span></div>'
          );
        })
        .join('') +
      '</div></details>'
    );
  }
  if (key !== 'gym') return '';
  if (i.run || i.actualSteps) {
    let r = i.run,
      steps = r?.steps || i.actualSteps;
    return (
      '<div class="gym-steps">' +
      steps
        .map(
          (x, j) =>
            '<div class="gym-step ' +
            (j === 1 || j === 3 ? 'travel' : 'prep') +
            '"><time>' +
            (r
              ? j < r.index
                ? clock(r.actual[j].start) + '–' + clock(r.actual[j].end)
                : j === r.index
                  ? 'En curso'
                  : 'Pendiente'
              : clock(x.start) + '–' + clock(x.end)) +
            '</time><span>' +
            esc(x.name) +
            (r && j < r.index ? ' ✓' : '') +
            '</span></div>'
        )
        .join('') +
      '</div>'
    );
  }
  if (i.unscheduled)
    return (
      '<div class="gym-steps">' +
      executionSteps(i, d)
        .map(
          (x) =>
            '<div class="gym-step"><span>' +
            esc(x.name) +
            '</span><small>' +
            durationText(x.mins) +
            '</small></div>'
        )
        .join('') +
      '</div>'
    );
  let l = dayPreferences(d),
    a = l.gymOut ?? 20,
    b = l.gymBack ?? 20,
    c = l.gymDress ?? 10,
    train = i.duration - a - b - c;
  if (train <= 0) return '';
  let pos = i.start;
  return (
    '<div class="gym-steps">' +
    [
      ['Vestirme y preparar bolsa', c, 'prep'],
      ['Desplazamiento al gimnasio', a, 'travel'],
      ['Entrenamiento', train, 'training'],
      ['Regreso a casa', b, 'travel'],
    ]
      .filter((x) => x[1] > 0)
      .map(([name, mins, kind]) => {
        let start = pos;
        pos += mins;
        return (
          '<div class="gym-step ' +
          kind +
          '"><time>' +
          clock(start) +
          '–' +
          clock(pos) +
          '</time><span>' +
          name +
          '<small>' +
          durationText(mins) +
          '</small></span></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function groupTimeline(rows) {
  let g = { done: [], deferred: [], unscheduled: [], past: [], pending: [] };
  for (let x of rows)
    g[
      x.done
        ? 'done'
        : x.deferred
          ? 'deferred'
          : x.unscheduled
            ? 'unscheduled'
            : x.past
              ? 'past'
              : 'pending'
    ].push(x);
  for (let v of Object.values(g)) v.sort((a, b) => a.start - b.start);
  return g;
}
function planner() {
  let p = getPlan(),
    n = nowMinutes(),
    start = planDate() === day() ? clock(Math.min(1439, n)) : dayPreferences(planDate()).wake;
  if (p?.closedAt != null) return closedDayPanel(p, planDate());
  let form = `<form data-form="plan"><label>Desde<input type="time" name="start" value="${p ? clock(p.start) : start}" required></label>${p?.openEnded ? '' : `<label>Hasta<input type="time" name="end" value="${p ? clock(p.end) : dayPreferences(planDate()).end}" required></label>`}<button class="primary">${p ? 'Guardar horario y reajustar' : 'Crear mi horario'}</button></form>`;
  if (!p)
    return panel(
      '✦ Tu jornada de aventura',
      `<p>Organiza tus misiones pendientes en un horario realista.</p>${form}`
    );
  const compact = tab==='Agenda' && typeof agendaCompact!=='undefined' && agendaCompact;
  let rows = p.items
    .filter((item) => !item.gymMealDeferred && !expiredOutingItem(item, planDate()))
    .filter(
      (i) =>
        !(
          planDate() === day() &&
          i.status === 'pending' &&
          i.kind === 'fixed' &&
          i.end <= nowMinutes() &&
          s.tasks.find((t) => t.id === i.taskId)?.routineKey
        )
    )
    .sort(
      (a, b) =>
        Number(a.status === 'skipped') - Number(b.status === 'skipped') ||
        Number(a.unscheduled) - Number(b.unscheduled) ||
        a.start - b.start
    )
    .map((i) => ({
      taskId: i.taskId,
      start: i.status === 'skipped' || i.unscheduled ? Infinity : i.start,
      end: i.end,
      block: !i.unscheduled && i.status !== 'skipped',
      done: i.status === 'done',
      deferred: i.status === 'skipped',
      unscheduled: i.unscheduled && i.status === 'pending',
      html: `<div data-mission-id="${esc(i.taskId)}" class="slot ${taskColor(i)} ${i.status === 'done' ? 'finished' : i.status === 'skipped' ? 'skipped' : ''}"><time>${i.status === 'skipped' ? 'Omitida' : i.resolvedWithoutTime ? 'Sin hora' : i.unscheduled ? (activityWaitingReason(p, i, planDate()) ? 'En espera' : 'Sin hueco') : clock(i.start) + '<br>' + clock(i.end)}</time><div class="quest">${(tab === 'Hoy' || compact) && i.status === 'pending' && !i.unscheduled && !i.run && (tab==='Hoy' || !i.needsDecision)
        ? (tab==='Hoy' ? '<details class="today-slot">' : '<details class="agenda-slot">') + '<summary><strong>' + esc(i.name) + '</strong></summary>' : '<strong>' + esc(i.name) + '</strong><br>'}<small>${workTask(i) && treadmillOpen()?.treadmillPhase==='walking' && planDate()===day() && i.status==='pending' ? '🚶 Caminadora activa · ' : ''}${s.tasks.some((task) => task.id === i.taskId && task.priority) ? '★ Prioritaria · ' : ''}${i.status === 'done' && !i.resolvedWithoutTime && Number.isFinite(i.start) && Number.isFinite(i.end) ? durationText(Math.max(0, i.end - i.start - pauseMinutes(i.actualPauses, i.start, i.end))) + ' reales · ' + durationText(i.duration) + ' previstos' : durationText(i.duration)} · ${isWorkMeeting(s.tasks.find((t) => t.id === i.taskId)) ? 'Reunión laboral · ' : ''}${timingName(i)}${i.movedFrom ? ' · Reprogramada desde ' + esc(i.movedFrom) : ''} · ${i.run ? 'En curso' : i.status === 'done' ? 'Completada' : i.status === 'skipped' ? 'Omitida' : 'Pendiente'}</small>${i.kind === 'fixed' && !i.outing && travelType(i.name)
        ? travelDepartureSummary({key:'manual:' + i.taskId, name:i.name, start:i.at}) : ''}${gymDetails(i, planDate())}${scheduledMealIngredients(i)}${laundryDryingControls(i,planDate())}${i.run && tab === 'Hoy' ? '<small class="timeline-running">⏱ En curso · controles arriba</small>' : p.items.some((x) => x.run) && !i.run ? '' : executionButtons(i, planDate())}${i.reservationOnly ? '<small>Horario original reservado</small>' : i.run ? '' : i.status === 'pending' ? `<div class="actions">${planDate() <= day() && !continuationBlocker(i) ? `<button data-action="plan-done" data-id="${esc(i.id)}">✓ Hecho</button>` : ''}${planDate() === day() ? continuationControls(i) : ''}${i.outing ? outingButton(i.outing) : i.kind === 'fixed' ? `<button data-action="task-edit" data-id="${esc(i.taskId)}">Editar compromiso</button>${!workTask(i) && planDate() >= day() ? outingButton('manual:' + i.taskId, i.name) : ''}${retirementButton(s.tasks.find((task) => task.id === i.taskId))}` : `<details class="slot-more"><summary>Opciones</summary><div class="actions"><button data-action="task-edit" data-id="${esc(i.taskId)}">Editar misión</button><button data-action="plan-less" data-id="${esc(i.id)}" ${i.duration <= 5 ? 'disabled' : ''}>−00:05</button><button data-action="plan-more" data-id="${esc(i.id)}">+00:05</button>${isAutoWork(s.tasks.find((t) => t.id === i.taskId)) ? '<details><summary>Aplazar trabajo</summary><div class="actions">' + [10, 15, 20, 30].map((m) => '<button data-action="plan-defer" data-id="' + esc(i.id) + '" data-defer="' + m + '">' + durationText(m) + '</button>').join('') + '</div></details>' : '<button data-action="plan-defer" data-id="' + esc(i.id) + '">Aplazar</button>'}${mandatoryActivity(i) || s.tasks.some((task) => task.id === i.taskId && task.ventilationSource) ? '' : `${canMoveActivityTomorrow(i) ? nextDayActivityButton(i) : ''}<button data-action="plan-omit" data-id="${esc(i.id)}">Omitir hoy</button>`}${retirementButton(s.tasks.find((task) => task.id === i.taskId))}</div></details>`}</div>` : i.status === 'skipped' ? (i.meetingCanceled ? meetingResultControls(i,planDate()) : planDate() >= day() && !optionalActivityHidden(s.tasks.find((task) => task.id === i.taskId)) ? `<div class="actions"><button data-action="plan-restore" data-id="${esc(i.id)}">Recuperar actividad</button>${retirementButton(s.tasks.find((task) => task.id === i.taskId))}</div>` : '') : `<button data-action="plan-undo" data-id="${esc(i.id)}">Deshacer</button>${meetingResultControls(i,planDate())}`}${(tab === 'Hoy' || compact) && i.status === 'pending' && !i.unscheduled && !i.run && (tab==='Hoy' || !i.needsDecision) ? '</details>' : ''}</div></div>`,
    }));
  for (const e of googleEvents(planDate()))
    rows.push({
      start: e.start,
      end: e.end,
      block: e.busy !== false,
      past: planDate() === day() && e.end <= n,
      html: `<div class="slot external"><time>${clock(e.start)}<br>${clock(e.end)}</time><div class="quest"><strong>${esc(e.name)}</strong><br><small>${e.busy === false ? 'Informativo' : '🔒 Google Calendar'}</small>${outingEligible(e) && !googleIsWork(e) && travelType(e.name)
        ? travelDepartureSummary({ ...e, key: googleOutingKey(e), preferenceKey: googleOutingPreferenceKey(e) }) : ''}<div class="actions">${googleMeetingStartButton(e, planDate(), p.items.some(i=>i.run))}<button data-action="google-toggle-block" data-id="${esc(googleKey(e))}">${e.busy === false ? 'Bloquear horario' : googleMeetingEligible(e) && planDate()<=day() ? 'Cancelar reunión' : 'Marcar informativo'}</button><button data-action="google-work" data-id="${esc(googleKey(e))}">${googleIsWork(e) ? '✓ Reunión laboral' : 'Contar como trabajo'}</button>${planDate() >= day() && outingEligible(e) && !googleIsWork(e) ? outingButton(googleOutingKey(e), e.name) : ''}</div></div></div>`,
    });
  for (const block of treadmillReservedBlocks(p)) {
    if(p.items.some(i=>i.status==='pending'&&i.start===block.start&&s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission))) continue;
    if (planDate() === day() && block.end <= n) continue;
    const slot = (p.treadmillSlots || []).find(slot => slot.setup === block.start || slot.remove === block.start);
    const setup = slot?.setup === block.start;
    rows.push({start:block.start,end:block.end,block:true,html:'<div class="slot health"><time>'+clock(block.start)+'<br>'+clock(block.end)+'</time><div class="quest"><strong>'+(setup?'Colocar caminadora':'Retirar caminadora')+'</strong><br><small>Reserva flexible · 3 min · '+(setup?'iniciar cuando esté disponible':'retirar si se ha utilizado')+'</small>'+treadmillAgendaControl(slot,setup,planDate())+'</div></div>'});
  }
  const gaps = [];
  let cursor = p.start;
  for (const e of rows
    .filter((x) => x.block && Number.isFinite(x.start))
    .sort((a, b) => a.start - b.start)) {
    let a = Math.min(e.start, p.end);
    if (a - cursor >= 5 && (planDate() !== day() || a > n))
      gaps.push([cursor, a]);
    cursor = Math.max(cursor, Math.min(p.end, e.end));
  }
  if (p.end - cursor >= 5 && (planDate() !== day() || p.end > n))
    gaps.push([cursor, p.end]);
  if (gaps.length) withOpportunityHistory(planDate(), () => {
    const usedSuggestions = new Set();
    for (const [from, to] of gaps) rows.push(freeRow(from, to, usedSuggestions, compact));
  });
  let grouped = groupTimeline(rows),
    completed = grouped.done.map((x) => x.html).join(''),
    deferred = grouped.deferred.map((x) => x.html).join(''),
    unscheduled = grouped.unscheduled.map((x) => x.html).join(''),
    past = grouped.past.map((x) => x.html).join('');
  rows = roomMissions(grouped.pending).map(group => group.steps.length===1 ? group.steps[0].html :
    '<details class="panel"><summary>'+roomMissionTitle(group)+'</summary>'+group.steps.map(row=>row.html).join('')+'</details>').join('');
  return panel(
    '✦ Tu jornada de aventura',
    `<p class="muted">${p.items.filter((i) => i.status === 'done').length}/${p.items.length} actividades · ${clock(p.start)}${p.openEnded ? ' · Hasta que termines el día' : '–' + clock(p.end)}</p>${tab === 'Hoy' ? '' : workSummary(p, planDate())}${fold('Configurar horario', form)}${tab === 'Agenda' ? treadmillAgenda(p,planDate()) : ''}${tab === 'Agenda' ? expiredOutingPanel(p, planDate()) + overdueCommitmentNotice(p, planDate()) + outingConflictPanel(p) : ''}${tab==='Agenda' ? '<div id="agenda-schedule" tabindex="-1"><strong>'+esc(new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short'}).format(new Date(planDate()+'T12:00:00')))+' · Horario</strong><button data-action="agenda-compact" aria-pressed="'+compact+'">Vista compacta</button></div>' : ''}<div class="timeline">${rows || empty('No tienes actividades programadas pendientes.')}</div><div class="timeline-archive">${completed ? fold('Completadas (' + grouped.done.length + ')', completed) : ''}${past ? fold('Compromisos pasados (' + grouped.past.length + ')', past) : ''}${deferred ? fold('Omitidas (' + grouped.deferred.length + ')', deferred) : ''}${unscheduled ? fold('Sin hueco (' + grouped.unscheduled.length + ')', unscheduled) : ''}</div>`
  );
}

function starterRoutine() {
  if (!s.cleanStarterV1)
    return panel(
      '✦ Empezar con tu rutina real',
      `<p>Elimina los datos de las pruebas anteriores y vuelve a cargar tus 9 misiones y 5 hábitos iniciales. Conserva tu cuenta y los datos importados de Google Calendar.</p><button class="primary" data-action="clean-starter">Limpiar pruebas y cargar mi rutina</button>`
    );
  if (s.starterRoutineV1) return '';
  return panel(
    '✦ Tu rutina inicial',
    `<p>Prepara una primera jornada de prueba para mañana y añade hábitos semanales. Conserva tus datos actuales y no crea eventos en Google.</p><button class="primary" data-action="starter-routine">Cargar rutina inicial</button>`
  );
}
function loadStarterRoutine(skipConfirm = false) {
  if (s.starterRoutineV1) return false;
  if (
    !skipConfirm &&
    !confirm('Añadir hábitos y misiones de ejemplo para mañana, sin borrar tus datos actuales?')
  )
    return false;
  const d = datePlus(day(), 1),
    norm = (x) =>
      String(x)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
  const hs = [
    ['Gimnasio', 'Salud', 3],
    ['Leer', 'Hobbies', 5],
    ['Practicar inglés', 'Hobbies', 3],
    ['Tiempo personal sin obligaciones', 'Salud', 4],
    ['Revisar gastos', 'Finanzas', 1],
  ];
  const ts = [
    ['Levantar persianas y aseo', 'Organización', 10, 360, 540],
    ['Café y desayuno', 'Salud', 20, 360, 660],
    ['Recoger cocina y platos', 'Casa', 10, 540, 840],
    ['Revisar ropa y lavadora', 'Casa', 10, 600, 1080],
    ['Pausa de redes sociales', 'Organización', 15, 720, 1200],
    ['Comer y desconectar del trabajo', 'Salud', 45, 780, 960],
    ['Recogida básica de casa', 'Casa', 10, 1080, 1320],
    ['Cena', 'Salud', 30, 1140, 1380],
    ['Higiene y preparar mañana', 'Organización', 15, 1200, 1440],
  ];
  for (const [name, cat, target] of hs)
    if (!s.habits.some((h) => norm(h.name) === norm(name)))
      s.habits.push({ id: uid(), name, cat, target, days: [] });
  for (const [name, cat, mins, from, to] of ts)
    if (!s.tasks.some((t) => norm(t.name) === norm(name) && (!t.done || (t.date || day()) === d)))
      s.tasks.push({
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
      });
  s.starterRoutineV1 = true;
  return true;
}
function fold(title, body) {
  return `<details class="fold"><summary>${title}</summary><div class="fold-body">${body}</div></details>`;
}
let assistantCategory = '',
  assistantExpanded = false;
function currentGap(p, d, n) {
  let blocks = [
    ...googleBlocks(d),
    ...treadmillReservedBlocks(p),
    ...p.items
      .filter((i) => !i.unscheduled && !i.run && i.status !== 'skipped')
      .map((i) => ({ start: i.start, end: i.end })),
  ];
  if (blocks.some((e) => e.start <= n && e.end > n)) return null;
  let a = Math.max(p.start, ...blocks.filter((e) => e.end <= n).map((e) => e.end)),
    b = Math.min(p.end, ...blocks.filter((e) => e.start > n).map((e) => e.start));
  return b - n >= 5 ? { a, b } : null;
}
function gymAlternative(p, d, id) {
  let original = s,
    trial = JSON.parse(JSON.stringify(s)),
    result = null;
  try {
    s = trial;
    let q = s.plans[d],
      i = q.items.find((x) => x.id === id),
      t = s.tasks.find((t) => t.id === i?.taskId);
    if (!i || !t || i.run || i.status !== 'pending') return null;
    let n = d === day() ? nowMinutes() : q.start;
    let previous = new Set(
      p.items
        .filter((x) => x.status === 'pending' && !x.unscheduled && !workTask(x) &&
          !s.tasks.some((task) => task.id === x.taskId && !task.priority &&
            (task.autoGap || task.mealPreparationFor || task.mealMoment ||
              (task.routineKey && planningPriority(x) < 85))))
        .map((x) => x.id)
    );
    let baseline = workMinutes(p, d, 1440, true);
    i.from = t.from = n;
    i.to = t.to = q.end;
    i.kind = t.kind = 'window';
    replan(q, n, d);
    rebuildWork(q, n, d);
    replan(q, n, d);
    let forecast = workMinutes(q, d, 1440, true),
      lost = q.items.filter((x) => previous.has(x.id) && x.unscheduled);
    if (!i.unscheduled && !lost.length && (typeof gymWorkCompatible==='function' ? gymWorkCompatible(d,forecast,workTarget(d),baseline) : forecast >= Math.min(workTarget(d), baseline)))
      result = { start: i.start, end: i.end, forecast, recovery:typeof weeklyTrainingRecovery==='function'?weeklyTrainingRecovery(d,forecast):null };
    return result;
  } finally {
    s = original;
  }
}
function gymWindowExplanation(p, d, item) {
  const start = Math.max(p.start, item.from, d === day() ? nowMinutes() : 0);
  const end = Math.min(p.end, item.to);
  const window = 'Franja prevista ' + clock(item.from) + '–' + clock(item.to) + '. ';
  if (end - start < item.duration) return window + 'El tiempo que queda en la franja es insuficiente.';
  const commitments = [...googleBlocks(d).filter((event) => !event.allDay),
    ...p.items.filter((entry) => entry.kind === 'fixed' && entry.status !== 'skipped' &&
      !entry.unscheduled && !isAutoWork(s.tasks.find((task) => task.id === entry.taskId))),
  ].filter((entry) => entry.start < end && entry.end > start).sort((a, b) => a.start - b.start);
  if (!commitments.length) return window + 'No cabe el bloque seguido con la preparación y las demás actividades.';
  return window + 'Compromisos en esa franja: ' + commitments.map((entry) =>
    entry.name + ' (' + clock(entry.start) + '–' + clock(entry.end) + ')').join(', ') + '.';
}

function gymOptions(p, d, i) {
  let alt = gymAlternative(p, d, i.id);
  return (
    '<div class="notice load-warning"><strong>⚠️ Gimnasio pendiente · ' +
    durationText(i.duration) +
    '</strong><p>' + esc(gymWindowExplanation(p, d, i)) + '</p><p>' +
    (alt
      ? 'Alternativa: ' +
        clock(alt.start) +
        '–' +
        clock(alt.end) +
        ' · trabajo previsto ' +
        durationText(alt.forecast) + (alt.recovery?.needed && !alt.recovery.shortfall ? ' · Recuperación semanal estimada: '+durationText(alt.recovery.needed) : '')
      : 'No encuentro una alternativa completa que conserve los compromisos y el trabajo previsto.') +
    '</p><div class="actions">' +
    (alt
      ? '<button class="primary" data-action="gym-recover" data-id="' +
        esc(i.id) +
        '">Aceptar nueva franja</button>'
      : '<button data-action="task-edit" data-id="' +
        esc(i.taskId) +
        '">Cambiar duración o franja</button>') +
    '<button data-action="gym-rest" data-id="' +
    esc(i.id) +
    '">Hoy descanso</button></div></div>'
  );
}
// Solo se ofrece la pausa actual; el horario sigue protegido frente al relleno automático.
function currentWorkBreak(plan,date,now) {
  if (!plan || plan.closedAt != null || date!==day() || plan.items.some(i=>i.run)) return null;
  const gap = currentGap(plan,date,now);
  if (!gap) return null;
  const end=protectedWorkGap(plan,date,now,gap.b);
  if(end-now<5)return null;
  // Ampliar solo una pausa real, sin invadir compromisos ni superar 20 minutos.
  if(gapActivityAlternatives(date,gap.a,end,true).length)return {a:gap.a,b:end};
  const next=plan.items.find(i=>i.status==='pending'&&!i.unscheduled&&i.start===gap.b);
  if(!next||!isAutoWork(s.tasks.find(t=>t.id===next.taskId)))return {a:gap.a,b:end};
  const hardEnd=Math.min(plan.end,gap.a+20,
    ...googleBlocks(date).filter(e=>e.end>now).map(e=>Math.max(now,e.start)),
    ...plan.items.filter(i=>i.status==='pending'&&!i.unscheduled&&i.start>=gap.b&&
      !isAutoWork(s.tasks.find(t=>t.id===i.taskId))).map(i=>i.start));
  for(let b=end+5;b<=hardEnd;b+=5)
    if(gapActivityAlternatives(date,gap.a,b,true).length)return {a:gap.a,b};
  return {a:gap.a,b:end};
}
function pendingBreakChores(d, b) {
  const plan = s.plans?.[d], now = nowMinutes();
  if (!plan || d !== day() || plan.closedAt != null || plan.items.some(i => i.run) ||
      s.gapRest?.[d] > now || dayPreferences(d).context === 'De viaje') return [];
  const tasks = indexTasksById(s.tasks);
  const choices = [];
  for (const item of plan.items) {
    const task = tasks.get(item.taskId);
    if (item.status !== 'pending' || item.kind === 'fixed' || item.reservationOnly ||
        item.deferUntil > now || item.duration > b - now || !item.id ||
        task?.cat !== 'Casa' || task.done || task.routineKey || task.outing || task.shoppingStore ||
        task.mealPreparationFor || task.mealMoment || task.treadmillMission || task.ventilationSource ||
        task.continuation || task.carryContinuation || task.laundryStart || task.laundryFollowup ||
        task.optionalKey === 'poner-una-lavadora' || task.optionalKey === 'hacer-la-compra' ||
        optionalActivityHidden(task) || mandatoryActivity(item) || cycleBound([task.optionalKey])) continue;
    if (dayPreferences(d).energy === 'Agotada' && !travelEssentialActivity([task.optionalKey])) continue;
    if (item.kind === 'window' && now < item.from) continue;
    if (task.optionalKey && (!activityFitsTime([task.optionalKey],now) ||
        !weatherAllows([task.optionalKey,task.name,task.cat,item.duration],d,now))) continue;
    const dep = activityDependencies(plan, item, d);
    if (dep.blocked || dep.earliest > now) continue;
    const mins = executionSteps(item,d).reduce((total,step) => total + step.mins, 0);
    if (!(mins > 0) || now + mins > b || (item.kind === 'window' && now + mins > item.to) ||
        executionConflict(plan,item,now,now+mins,d)) continue;
    const key = task.optionalKey || 'pending:' + task.id;
    choices.push({key, item, mins, priority: !!task.priority});
  }
  return choices.sort((x,y) => Number(y.priority) - Number(x.priority) ||
    Number(!!y.item.unscheduled) - Number(!!x.item.unscheduled) || x.mins - y.mins);
}

function nextBreakChore(d,b,used) {
  const available = pendingBreakChores(d,b).filter(row => !used.has(row.key));
  if (available.length < 2) return available[0];
  const first = available[0];
  const peers = available.filter(row => row.priority === first.priority &&
    !!row.item.unscheduled === !!first.item.unscheduled);
  const completed = s.plans[d].items.filter(i => i.status === 'done' && workTask(i)).length;
  return peers[Math.max(0, completed - 1) % peers.length];
}

function gapActivityAlternatives(d,a,b,workBreak=false) {
  const used=new Set(), candidates=[];
  let deferred;
  if (workBreak) {
    // Una ampliación de la misma pausa conserva las ideas descartadas.
    for (const [slot, keys] of Object.entries(s.gapAlternatives || {})) {
      if (slot.startsWith(d + ':' + a + ':')) for (const key of keys) used.add(key);
    }
    const pending = nextBreakChore(d,b,used);
    const rotate = pending && dayPreferences(d).energy==='Baja' && !travelEssentialActivity([pending.key]);
    if (pending) {
      used.add(pending.key);
      const row = [pending.key, pending.item.name, 'Casa', pending.mins];
      row.pendingItem = pending.item;
      if (!rotate) candidates.push(row);
      else if (!domesticPause(s.plans?.[d],d,nowMinutes()) && pending.mins<=15)
        deferred=row;
    }
  }
  for(let i=0;i<6;i++){
    const choice=gapSuggestion(d,a,b,used,workBreak);
    if(!choice || candidates.some(x=>x[0]===choice[0]))break;
    if (!candidates.some(x => x[1].trim().toLowerCase() === choice[1].trim().toLowerCase()))
      candidates.push(choice);
  }
  if (deferred && !candidates.some(x=>x[1]===deferred[1])) candidates.splice(1,0,deferred);
  return diverseActivityAlternatives(candidates,3);
}
function pendingBreakCard(choice, slot, end) {
  const item = choice.pendingItem;
  const task = s.tasks.find(t => t.id === item.taskId);
  const hide = task?.optionalKey ? retirementButton(task) : '';
  const timing = item.unscheduled ? 'Sin hueco en la agenda' : 'Prevista a las ' + clock(item.start);
  return '<div class="assistant-pick"><small>Casa · ' + durationText(choice[3]) +
    '</small><h3>' + esc(item.name) + '</h3><small>' + timing +
    '</small><div class="actions"><button class="primary" data-action="run-start" data-id="' +
    esc(item.id) + '" data-break-end="' + end + '">Empezar</button>' +
    '</div><details class="break-more"><summary>Más opciones</summary><div class="actions">' +
    '<button data-action="gap-change" data-id="' + esc(choice[0]) +
    '" data-slot="' + esc(slot) + '">Otra idea</button>' + hide + '</div></details></div>';
}
function opportunityPanel(d, breakOnly = false) {
  let p = s.plans?.[d],
    n = nowMinutes();
  if (d !== day() || !p || p.items.some((i) => i.run)) return '';
  const workBreak = currentWorkBreak(p,d,n);
  if (breakOnly && !workBreak) return '';
  let g = workBreak || currentGap(p, d, n),
    gym = p.items.find(
      (i) =>
        i.status === 'pending' &&
        i.unscheduled &&
        s.tasks.find((t) => t.id === i.taskId)?.routineKey?.endsWith(':gym')
    );
  if (!breakOnly && workBreak) return gym ? panel('Entrenamiento',gymOptions(p,d,gym)) : '';
  if (!g && !gym) return '';
  let key = g ? d + ':' + g.a + ':' + g.b : '',
    rest = g && (s.restSlots?.[key] || s.gapRest?.[d] > n),
    choices = g && !rest ? gapActivityAlternatives(d,g.a,g.b,!!workBreak) : [],
    work = p.items.find(
      (i) =>
        i.status === 'pending' &&
        !i.run &&
        isAutoWork(s.tasks.find((t) => t.id === i.taskId)) &&
        (i.unscheduled || i.start >= n)
    );
  const content = (g
      ? '<p class="muted">' +
        durationText(g.b - n) +
        ' disponibles hasta las ' +
        clock(g.b) +
        '</p>'
      : '') +
      (rest
        ? '<p>Descanso elegido. Disfrútalo.</p><button data-action="assistant-unrest" data-slot="' +
          key +
          '">Ver propuestas</button>'
        : choices.length
          ? choices.map((x,index) => {
            const compact = workBreak && index>0;
            const card = x.pendingItem ? pendingBreakCard(x,key,g.b) : '<div class="assistant-pick"><small>' +
            esc(x[2]) +
            ' · ' +
            durationText(x[3]) +
            '</small><h3>' +
            esc(x[1]) +
            '</h3><small>' +
            esc(opportunityReason(x, d)) +
            '</small><div class="actions"><button class="primary" data-action="optional-start" data-id="' +
            esc(x[0]) +
            '"' + (workBreak ? ' data-break-end="' + g.b + '"' : '') +
            '>Empezar</button>' + optionalQuickActions(x) +
            (workBreak ? '</div><details class="break-more"><summary>Más opciones</summary><div class="actions">' : '') +
            '<button data-action="gap-change" data-id="' +
            esc(x[0]) +
            '" data-slot="' +
            key +
            '">Otra idea</button>' + (x[4]!=='conditional' && !isPetFeeding({name:x[1],optionalKey:x[0]}) ? '<button data-action="gap-hide" data-id="'+esc(x[0])+'">No volver a proponer</button>' : '') + '</div>' +
            (workBreak ? '</details>' : '') + '</div>';
            if (!compact) return card;
            return '<details class="break-alternative"><summary><span>' + esc(x[1]) +
              '</span><small>' + durationText(x[3]) + '</small></summary>' + card + '</details>';
          }).join('')
          : (workBreak ? '<p>Descansa la vista, bebe agua o camina un poco.</p>' : '')) +
      (g && !rest
        ? '<div class="actions"><button data-action="gap-rest">Descansar</button>' +
          (work && (!workBreak || n-g.a>=5)
            ? '<button data-action="advance-work" data-id="' +
              esc(work.id) +
              '">Adelantar trabajo</button>'
            : '') +
          '</div>'
        : '') +
      (!workBreak && gym ? gymOptions(p, d, gym) : '');
  return breakOnly ? '<div class="mission"><div class="current-activity"><h3>Pausa laboral</h3>' +
    content + chooseActivityButton() + '</div></div>' : panel('Tu siguiente paso',content);
}
function quickMeeting() {
  let dialog = document.getElementById('meeting-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'meeting-dialog';
    document.body.append(dialog);
  }
  dialog.innerHTML =
    '<form data-form="quick-meeting"><h2>Nueva reunión laboral</h2><label>Nombre<input name="name" required maxlength="160" placeholder="Reunión de trabajo"></label><label>Fecha<input name="date" type="date" min="' +
    day() +
    '" value="' +
    day() +
    '" required></label><label>Inicio<input name="at" type="time" value="' +
    clock(nowMinutes()) +
    '" required></label><label>Duración (hh:mm)' + durationInput('mins', 30) + '</label><p class="muted">Bloquea el horario y cuenta dentro de tu objetivo laboral.</p><div class="actions"><button type="button" data-action="meeting-close">Cancelar</button><button class="primary">Añadir y reajustar</button></div></form>';
  if (!dialog.open) dialog.showModal();
}
function chooseActivityButton() {
  return '<button data-action="quick-choose" aria-expanded="' + assistantExpanded + '">' +
    (assistantExpanded ? 'Cerrar alternativas' : 'Elegir otra actividad') + '</button>';
}
function diverseActivityAlternatives(choices, limit = 3) {
  const selected=[], seen=new Set();
  for (const activity of choices) {
    const group=activity[2]==='Hobbies' ? 'hobby:'+hobbyGroup(activity[0]) : activity[2];
    if(seen.has(group)) continue;
    seen.add(group); selected.push(activity);
    if(selected.length===limit) return selected;
  }
  for(const activity of choices) {
    if(selected.includes(activity)) continue;
    selected.push(activity);
    if(selected.length===limit) break;
  }
  return selected;
}
function chooseActivityPanel(d, showChoice = true) {
  let p = s.plans?.[d],
    n = nowMinutes();
  const add = '<details class="quick-add-menu"><summary>Añadir</summary><div class="actions">' +
    '<button data-action="today-task-picker">Elegir tarea existente</button>' +
    '<button data-action="quick-add">Nueva tarea</button><button data-action="quick-meeting">Reunión</button></div></details>';
  if (!p) return '<div class="quick-actions">' + add + '</div>';
  let active = p.items.some((i) => i.run),
    limit = Math.max(
      0,
      Math.min(
        p.end,
        ...googleBlocks(d)
          .filter((e) => e.end > n)
          .map((e) => Math.max(n, e.start)),
        ...p.items
          .filter(
            (i) =>
              i.kind === 'fixed' &&
              i.status === 'pending' &&
              !isAutoWork(s.tasks.find((t) => t.id === i.taskId)) &&
              i.at + i.duration > n
          )
          .map((i) => Math.max(n, i.at))
      ) - n
    ),
    choices = optionalChoices(d, assistantCategory || null, limit, n);
  return (
    '<div class="quick-actions">' + (showChoice ? chooseActivityButton() : '') + add +
    '<button data-action="quick-plan">Reajustar el día</button><small id="quick-plan-status" role="status"></small></div>' +
    (assistantExpanded
      ? '<div class="notice" id="today-alternatives"><label>Área<select data-assistant-category><option value="">Todas</option>' +
        cats
          .map(
            (c) =>
              '<option ' + (assistantCategory === c ? 'selected' : '') + '>' + esc(c) + '</option>'
          )
          .join('') +
        '</select></label>' +
        (active
          ? '<p>Finaliza o detén la actividad en curso para empezar otra.</p>'
          : '<p class="muted">Actividades que caben antes del próximo compromiso fijo. Se reajustará lo flexible.</p>' +
            diverseActivityAlternatives(choices, 3)
              .map(
                (x) =>
                  '<div class="row"><div class="grow">' +
                  esc(x[1]) +
                  '<br><small>' +
                  durationText(x[3]) +
                  ' · ' +
                  esc(x[2]) +
                  '</small></div><button data-action="optional-start" data-id="' +
                  esc(x[0]) +
                  '">Empezar</button>' + optionalQuickActions(x) + '</div>'
              )
              .join('')) +
        '</div>'
      : '')
  );
}

function advanceWork(p, i, n, d) {
  if (!isAutoWork(s.tasks.find((t) => t.id === i.taskId)) || i.status !== 'pending' || i.run)
    return false;
  let gap = availableGap(p, d, n);
  if (gap < 5) return false;
  let t = s.tasks.find((t) => t.id === i.taskId),
    mins = Math.min(i.duration, gap);
  i.duration = mins;
  t.mins = mins;
  t.workFlexible = true;
  i.kind = 'flex';
  t.kind = 'flex';
  (s.workEarly ??= {})[d] = n;
  return executionStart(p, i, n, d);
}

// Agrupación visual. Cada paso conserva su identificador, tiempo e historial.
function roomMissions(rows) {
  const groups=[];
  const tasks=new Map(s.tasks.map(task=>[task.id,task]));
  for (const row of rows) {
    const task=tasks.get(row.taskId);
    const room=task?.autoGap && task.cat==='Casa' && task.optionalKey && !task.priority &&
      !task.continuation && !task.carryContinuation && !task.laundryStart && !task.laundryFollowup &&
      row.end>row.start && row.end-row.start<=10 && typeof domesticRoom==='function' &&
      domesticRoom([task.optionalKey,task.name,task.cat]);
    const last=groups.at(-1);
    if (room && last?.room===room && last.context===task.optionalContext &&
        last.end===row.start && row.end-last.start<=20) {
      last.steps.push(row);
      last.end=row.end;
    } else groups.push({room,context:task?.optionalContext,start:row.start,end:row.end,steps:[row]});
  }
  return groups;
}
function roomMissionTitle(group) {
  const room=({salon:'salón',bano:'baño'})[group.room] || group.room;
  return '<strong>Casa · '+esc(room)+'</strong> · '+group.steps.length+' pasos · '+(group.end-group.start)+' min';
}
function retainRoomSteps(plan,item,date) {
  const task=s.tasks.find(t=>t.id===item.taskId);
  if (!task?.autoGap || task.cat!=='Casa') return;
  const rows=plan.items.filter(row=>row.status==='pending' && !row.unscheduled)
    .concat(googleBlocks(date)).sort((a,b)=>a.start-b.start);
  const group=roomMissions(rows).find(g=>g.steps.includes(item));
  if (group?.steps.length>1) for (const step of group.steps) {
    if (step!==item) step.roomInProgress=true;
  }
}
function currentRoomMission(plan,item,date) {
  if (!item || item.unscheduled || !plan) return null;
  const rows=[item,...plan.items.filter(row=>row!==item && row.status==='pending' &&
    !row.unscheduled && row.start>=item.end),...googleBlocks(date).filter(e=>e.start>=item.end)];
  const group=roomMissions(rows.sort((a,b)=>a.start-b.start))[0];
  return group.steps.length>1 ? group : null;
}

const upcomingActivityLimit = 3;

function upcomingActivityRow(item, active, now) {
  const planned = Boolean(item.taskId);
  const task = planned && s.tasks.find((task) => task.id === item.taskId);
  const id = esc(item.id);
  const actionable = task && !continuationBlocker(item);
  const canStart = actionable && (item.kind !== 'fixed' || item.outing || isAutoWork(task) || item.at <= now);
  const actions =
    (canStart ? '<button data-action="run-start" data-id="' + id + '"' +
      (active ? ' disabled' : '') + '>Empezar</button>' : '') +
    (actionable ? '<button data-action="plan-done" data-id="' + id + '">Hecho</button>' : '') +
    (task ? nextDayActivityButton(item) : googleMeetingStartButton(item, planDate(), active));
  const name = '<strong>' + esc(item.name) + '</strong>';
  const ingredients = scheduledMealIngredients(item);
  const content = actions || ingredients
    ? '<details class="upcoming-options"><summary>' + name + '</summary>' + ingredients +
      (actions ? '<div class="actions">' + actions + '</div>' : '') + '</details>' : name;
  return '<li><time>' + clock(item.start) + '–' + clock(item.end) + '</time><div>' + content + '</div></li>';
}

function nextActivity(p, i, d, currentMeeting = null, deferRest = null, visible = null) {
  const now = nowMinutes();
  const candidates = [
    ...(p?.items || []).filter((item) => item !== i && item.status === 'pending' &&
      !item.unscheduled && !item.reservationOnly && !item.run),
    ...googleBlocks(d).filter((event) => !event.allDay &&
      (!currentMeeting || googleKey(event)!==googleKey(currentMeeting))),
  ].filter((entry) => entry.end > now).sort((a, b) => a.start - b.start);
  const distinct = new Map(candidates.map((entry) => [JSON.stringify([entry.start, entry.name]), entry]));
  const current=currentRoomMission(p,i,d);
  const rows = roomMissions([...distinct.values()].filter(row=>!current?.steps.includes(row)));
  if (!rows.length) return '<div class="next-preview"><small>Sin más actividades programadas</small></div>';
  const list = (items) => '<ol class="next-activities">' +
    items.map(group => group.steps.length===1 ? upcomingActivityRow(group.steps[0],Boolean(i?.run),now) :
      '<li><time>'+clock(group.start)+'–'+clock(group.end)+'</time><details><summary>'+roomMissionTitle(group)+
      '</summary><ol class="next-activities">'+group.steps.map(step=>upcomingActivityRow(step,Boolean(i?.run),now)).join('')+'</ol></details></li>').join('') + '</ol>';
  if (visible) for (const group of rows.slice(0,upcomingActivityLimit)) {
    if (group.steps.length===1) visible.add(group.steps[0]);
  }
  const rest = rows.slice(upcomingActivityLimit);
  if (rest.length && deferRest) deferRest(()=>list(rest));
  return '<div class="next-preview"><h2>Lo que queda hoy</h2>' +
    (i?.run ? '<p class="muted upcoming-status">Hay una actividad en curso.</p>' : '') +
    list(rows.slice(0, upcomingActivityLimit)) +
    (rest.length ? fold('Ver todas las pendientes (' + rows.length + ')', deferRest ? '' : list(rest)) : '') + '</div>';
}

function nextFixedPanel(p, d) {
  const now = nowMinutes();
  const rows = [
    ...googleBlocks(d).filter((event) => !event.allDay)
      .map((event) => ({ ...event, key: googleOutingKey(event), preferenceKey: googleOutingPreferenceKey(event) })),
    ...(p?.items || [])
      .filter((item) => item.kind === 'fixed' && !item.outing && !item.reservationOnly &&
        item.status === 'pending' && !isAutoWork(s.tasks.find((task) => task.id === item.taskId)))
      .map((item) => ({ start: item.at, end: item.at + item.duration, name: item.name, key: 'manual:' + item.taskId })),
  ].filter((event) => event.end > now).sort((a, b) => a.start - b.start);
  const event = rows[0];
  if (!event) return '';
  const outbound = outingLeadMinutes(outingPreferences(event));
  const departure = event.start - outbound;
  return '<div class="next-fixed"><small>Próximo compromiso fijo</small><strong>' +
    clock(event.start) + ' · ' + esc(event.name) + '</strong>' +
    (outbound > 0 && departure >= now ? '<small>Salir a las ' + clock(departure) + '</small>' : '') + '</div>';
}
function mergeLoadSpans(spans, a, b) {
  let merged = [];
  for (let [x, y] of spans
    .map(([x, y]) => [Math.max(a, x), Math.min(b, y)])
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && y > x)
    .sort((x, y) => x[0] - y[0])) {
    let last = merged.at(-1);
    if (last && x <= last[1]) last[1] = Math.max(last[1], y);
    else merged.push([x, y]);
  }
  return merged.reduce((sum, [x, y]) => sum + y - x, 0);
}
function dayLoad(p, d) {
  if (!p || d < day()) return null;
  let n = d === day() ? nowMinutes() : p.start,
    a = Math.max(p.start, n),
    b = p.end,
    span = Math.max(0, b - a);
  if (!span) return null;
  let pending = p.items.filter((i) => i.status === 'pending' && !i.gymMealDeferred && !expiredOutingItem(i, d)),
    scheduled = pending.filter((i) => !i.unscheduled),
    occupied = mergeLoadSpans(
      [
        ...scheduled.map((i) => [i.start, i.run ? executionEnd(i, n) : i.end]),
        ...googleBlocks(d).map((e) => [e.start, e.end]),
      ],
      a,
      b
    ),
    unscheduled = pending.filter(
      (i) =>
        i.unscheduled &&
        !activityWaitingReason(p, i, d) &&
        !mandatoryActivity(i) &&
        !isAutoWork(s.tasks.find((t) => t.id === i.taskId))
    ),
    missing = workTarget(d) ? Math.max(0, workTarget(d) - workMinutes(p, d, 1440, true)) : 0,
    free = span - occupied,
    workEnd = b,
    workFree = Math.max(
      0,
      workEnd -
        a -
        mergeLoadSpans(
          [
            ...scheduled.map((i) => [i.start, i.run ? executionEnd(i, n) : i.end]),
            ...googleBlocks(d).map((e) => [e.start, e.end]),
          ],
          a,
          workEnd
        )
    );
  return {
    free,
    workFree,
    span,
    occupied,
    unscheduled: unscheduled.length,
    missing,
    tight: free < Math.min(30, span * 0.15),
    over: unscheduled.length > 0 || missing > 0,
  };
}
function overdueCommitmentNotice(plan, date) {
  if (date !== day()) return '';
  const active = plan.items.find((item) => item.run && item.status === 'pending');
  if (!active) return '';
  const deadline = runDeadline(active.run);
  const now = nowMinutes();
  // El ocio iniciado expresamente durante el viaje puede coexistir con ese tramo.
  // Revalidar la reserva: si ha cambiado, no ocultar el conflicto general.
  const slot=runTravelSlot(plan,date,active.run);
  const arrivalWarning=slot && now>=slot.until
    ? '<div class="notice load-warning"><strong>⚠️ Termina la actividad y prepárate para continuar el viaje.</strong></div>' : '';
  if (active.run.pausedAt != null || now <= deadline) return arrivalWarning;
  const end = executionEnd(active, now);
  const commitments = [
    ...googleBlocks(date).filter((event) => !event.allDay),
    ...plan.items.filter((item) => item !== active && item.kind === 'fixed' &&
      item.status === 'pending' && !item.outing &&
      !isAutoWork(s.tasks.find((task) => task.id === item.taskId))),
  ].filter((item) => item.start < end && item.end > deadline &&
    !(slot && item.name===slot.name && item.start===slot.start && item.end===slot.end))
    .sort((a, b) => a.start - b.start);
  if (!commitments.length) return arrivalWarning;
  return arrivalWarning + '<div class="notice load-warning"><strong>⚠️ La actividad en curso coincide con un compromiso</strong><ul>' +
    commitments.map((item) => '<li>' + clock(item.start) + ' · ' + esc(item.name) + '</li>').join('') +
    '</ul></div>';
}

// Las dependencias conocidas y recuperables no equivalen a falta de tiempo.
function activityWaitingReason(plan, item, date) {
  if (item.status !== 'pending' || !item.unscheduled || item.gymMealDeferred ||
      item.kind === 'fixed' || item.outing || mandatoryActivity(item)) return '';
  const task = s.tasks.find((entry) => entry.id === item.taskId);
  if (!task || task.ventilationSource || isAutoWork(task)) return '';
  if(typeof domesticLocationMismatch==='function'&&domesticLocationMismatch(task,date))
    return 'Cuando vuelvas a '+task.optionalContext+'.';
  const prerequisite = continuationBlocker(item);
  if (prerequisite?.id && s.tasks.some((entry) => entry.id === prerequisite.id && !entry.done))
    return 'Después de terminar «' + prerequisite.name + '».';
  if (!Object.hasOwn(laundryDependencies, task.optionalKey)) return '';
  if (task.optionalContext && task.optionalContext !== dayPreferences(date).context)
    return 'Cuando vuelvas a ' + task.optionalContext + '.';
  const last = laundryState(date);
  const rule = laundryDependencies[task.optionalKey];
  const earliest = laundryEarliest(task.optionalKey, date, last);
  if (earliest !== null && earliest + item.duration > plan.end &&
      earliest > (date === day() ? nowMinutes() : plan.start))
    return task.optionalKey === 'recoger-la-ropa-seca'
      ? 'La ropa aún se está secando.' : 'El ciclo de lavado aún no ha terminado.';
  const phases = ['poner-una-lavadora', ...Object.keys(laundryDependencies)];
  const previous = phases.indexOf(rule.previous);
  const current = phases.indexOf(last?.key);
  if (current >= 0 && current < previous)
    return 'Después de «' + (activityCatalog(date).find((entry) => entry[0] === rule.previous)?.[1] || rule.previous) + '».';
  if (s.tasks.some((entry) => !entry.done && entry.optionalKey === rule.previous &&
      entry.optionalContext === task.optionalContext))
    return 'Después de «' + (activityCatalog(date).find((entry) => entry[0] === rule.previous)?.[1] || rule.previous) + '».';
  return '';
}

function unscheduledReason(p, i, d) {
  const task=s.tasks.find(t=>t.id===i.taskId);
  const leaving=typeof homeTravelTaskLatest==='function'?homeTravelTaskLatest(task,d):undefined;
  if(leaving!==undefined&&i.status==='pending'&&i.unscheduled&&!i.run)
    return 'Salida de viaje a las '+clock(leaving)+'. '+(mandatoryActivity(i)
      ?'Organiza el cuidado de los animales durante tu ausencia.':'No se presupone que estés disponible en la vivienda después de salir.');
  const waiting = activityWaitingReason(p, i, d);
  if (waiting) return waiting;
  const prerequisite = continuationBlocker(i);
  if (prerequisite) return 'Pendiente de terminar «' + prerequisite.name + '».';
  if (i.kind === 'fixed') return 'La actividad queda pendiente en el horario fijado.';
  if(task?.optionalKey==='poner-una-lavadora' && typeof laundryPreparationAllowed==='function' && !laundryPreparationAllowed(task,d))
    return 'No hay tendedero o modo de secado disponible en esta vivienda.';
  const dependency = activityDependencies(p, i, d);
  if (dependency.blocked) return 'Falta completar una actividad previa o revisar su ubicación.';
  const now = d === day() ? nowMinutes() : p.start;
  const start = Math.max(p.start, now, dependency.earliest, i.deferUntil || 0,
    i.kind === 'window' ? i.from : 0);
  const end = Math.min(p.end, i.kind === 'window' ? i.to : p.end);
  if (end <= start) return 'La franja disponible ya no tiene tiempo utilizable.';
  if (end - start < i.duration)
    return 'La franja disponible no alcanza los ' + durationText(i.duration) + ' necesarios.';

  const reservations = [
    ...googleBlocks(d),
    ...p.items.filter((item) => item !== i && !item.unscheduled && item.status !== 'skipped'),
  ].filter((item) => item.start < end && item.end > start)
    .sort((a, b) => a.start - b.start);
  let cursor = start;
  let longest = 0;
  for (const item of reservations) {
    longest = Math.max(longest, item.start - cursor);
    cursor = Math.max(cursor, item.end);
  }
  longest = Math.max(longest, end - cursor);
  const covering = reservations.find((item) =>
    item.kind === 'fixed' && item.name && item.start <= start && item.end >= end);
  if (covering) return '«' + covering.name + '» ocupa toda su franja.';
  if (longest === 0) return 'La franja está totalmente ocupada.';
  if (longest < i.duration)
    return 'El mayor hueco seguido es de ' + durationText(longest) + ' y necesita ' +
      durationText(i.duration) + '.';
  if(task?.optionalKey==='poner-una-lavadora') {
    const mode=task.laundryDryingMode;
    const delay=mode==='dryer'?180:60, attendance=mode==='mixed'?15:10;
    return 'No se ha podido reservar el lavado y los '+attendance+' min de atención después de '+durationText(delay)+' de ciclo, sin invadir otros compromisos.';
  }
  return 'Sigue pendiente con las restricciones y prioridades del plan actual.';
}
function isPetFeeding(t) {
  return (
    /:pet\d+$/.test(t?.routineKey || '') ||
    /^Comida (?:seca|húmeda) de los animales$/i.test(t?.name || '')
  );
}
// Un único panel de decisiones, derivado del plan persistido, no de un aviso transitorio.
function pendingConflictItems(plan, date) {
  return (plan?.items || []).filter(item => item.needsDecision && item.status === 'pending' &&
    item.unscheduled && !item.run && !item.reservationOnly && !item.gymMealDeferred &&
    !expiredOutingItem(item,date) && !activityWaitingReason(plan,item,date) &&
    !mandatoryActivity(item) &&
    !isAutoWork(s.tasks.find(task=>task.id===item.taskId)) &&
    !s.tasks.some(task=>task.id===item.taskId && task.ventilationSource));
}

function conflictControls(item) {
  const task=s.tasks.find(t=>t.id===item.taskId);
  if (!task || item.kind==='fixed' || item.outing) return task ?
    '<button data-action="task-edit" data-id="'+esc(task.id)+'">Cambiar hora</button>' : '';
  const protectedItem=task.treadmillMission==='remove' || task.mealMoment || task.mealPreparationFor ||
    task.laundryFollowup;
  return '<button data-action="task-edit" data-id="'+esc(task.id)+'">Editar</button>'+
    ' <button data-action="plan-defer" data-id="'+esc(item.id)+'">Aplazar</button>'+
    (!protectedItem && canMoveActivityTomorrow(item) ? ' '+nextDayActivityButton(item,'Pasar a mañana') : '')+
    (!protectedItem ? ' <button data-action="plan-omit" data-id="'+esc(item.id)+'">Omitir hoy</button>' : '')+
    (planDate()===day() && !continuationBlocker(item) && !protectedItem ?
      ' <button data-action="plan-done" data-id="'+esc(item.id)+'">Hecho</button>' : '');
}

function pendingConflictPanel(plan, date, items=pendingConflictItems(plan,date)) {
  if (!items.length || date<day() || plan?.closedAt!=null) return '';
  const rows=items.map(item => '<div class="row"><div class="grow"><strong>'+esc(item.name)+'</strong><p>'+
    esc(unscheduledReason(plan,item,date))+'</p><div class="actions">'+conflictControls(item)+'</div></div></div>').join('');
  return '<section class="notice load-warning" aria-label="Decisiones pendientes"><strong>⚠️ Decisiones pendientes ('+
    items.length+')</strong><p>Estas actividades siguen en su fecha hasta que decidas qué hacer.</p>'+rows+'</section>';
}

function pastManualConflictPanel(date) {
  const entries=pastManualConflicts(date);
  if (!entries.length) return '';
  const rows=entries.map(({date:d,item})=> '<div class="row"><div class="grow"><strong>'+esc(item.name)+
    '</strong><small>Sin resolver desde '+esc(spanishDate(d))+'</small><div class="actions">'+
    ['today','omit'].map(choice=>'<button data-action="past-conflict" data-choice="'+choice+'" data-date="'+esc(d)+
      '" data-id="'+esc(item.id)+'">'+(choice==='today'?'Programar hoy':'Omitir hoy')+'</button>').join(' ')+'</div></div></div>').join('');
  return '<section class="notice load-warning" aria-label="Decisiones de días anteriores"><strong>⚠️ Decisiones de días anteriores</strong>'+rows+'</section>';
}

function planChangesPanel(plan, date) {
  const changes = recentPlanChanges.get(plan);
  if (!changes?.length || date < day()) return '';
  const pending=new Set(pendingConflictItems(plan,date));
  const displayed=changes.filter(change=>change.kind!=='lost' || !pending.has(change.item));
  if (!displayed.length) return '';
  const classified = displayed.map((change) => ({...change, kind:
    change.kind === 'lost' && activityWaitingReason(plan, change.item, date) ? 'waiting' : change.kind}));
  const groups = [
    ['lost', 'sin hueco'], ['waiting', 'en espera'], ['found', 'recuperadas'], ['moved', 'reajustadas'],
  ];
  const counts = groups.map(([kind, label]) => {
    const count = classified.filter((change) => change.kind === kind).length;
    return count ? count + ' ' + label : '';
  }).filter(Boolean).join(' · ');
  const rows = [...classified].sort((a, b) => Number(b.kind === 'lost') - Number(a.kind === 'lost'))
    .map(({ item, kind, start, end }) => {
      const current = clock(item.start) + '–' + clock(item.end);
      const detail = kind === 'lost' ? '⚠️ ' + unscheduledReason(plan, item, date)
        : kind === 'waiting' ? activityWaitingReason(plan, item, date)
        : kind === 'found' ? 'Ahora tiene hueco de ' + current
          : clock(start) + '–' + clock(end) + ' → ' + current;
      return '<li><strong>' + esc(item.name) + '</strong> · ' + esc(detail) + '</li>';
    });
  return '<details class="fold plan-changes"><summary>Cambios en el planning · ' + counts +
    '</summary><div class="fold-body"><ul>' + rows.join('') + '</ul></div></details>';
}

function dayLoadPanel(p, d) {
  const ventilation = p?.items.find((item) => item.status === 'pending' && item.unscheduled &&
    s.tasks.some((task) => task.id === item.taskId && task.ventilationSource));
  const ventilationNotice = ventilation
    ? '<div class="notice load-warning"><strong>⚠️ Cerrar ventanas sigue pendiente</strong>' +
      '<p>No hay hueco para cerrarlas antes de las ' + clock(ventilation.to) + '.</p>' +
      executionButtons(ventilation, d) + '</div>'
    : '';
  let l = dayLoad(p, d);
  const decisions=pendingConflictItems(p,d);
  const decisionPanel=pendingConflictPanel(p,d,decisions);
  const changes = planChangesPanel(p, d);
  if (!l && (tab !== 'Hoy' || !p || d !== day())) return decisionPanel + changes;
  const waiting = p.items.filter((item) => activityWaitingReason(p, item, d));
  const waitingPanel = waiting.length ? fold('Actividades en espera (' + waiting.length + ')',
    '<ul>' + waiting.map((item) => '<li>' + esc(item.name) + ' · ' +
      esc(activityWaitingReason(p, item, d)) + ' <button data-action="task-edit" data-id="' +
      esc(item.taskId) + '">Editar</button></li>').join('') + '</ul>') : '';
  const prioritiesWithoutSlot = p.items.filter((item) => item.status === 'pending' &&
    item.unscheduled && !decisions.includes(item) && !waiting.includes(item) && !item.outing && !mandatoryActivity(item) &&
    s.tasks.some((task) => task.id === item.taskId && task.priority && !task.ventilationSource));
  let pets = p.items.filter((i) => i.status === 'pending' && i.unscheduled && mandatoryActivity(i));
  const leaving=typeof homeTravelCutoff==='function'?homeTravelCutoff(d):undefined;
  const travelRoutines=p.items.filter(i=>i.status==='pending'&&i.travelPersonalRoutine);
  const travelRoutineNotice=travelRoutines.length&&leaving!==undefined
    ? '<div class="notice"><strong>⚠️ Rutinas adaptadas al viaje</strong><p>Se mantienen los cuidados personales. Organiza los cuidados pendientes de la vivienda y de los animales antes de salir o durante tu ausencia.</p></div>':'';
  let petAlert = pets
    .map(
      (i) =>
        '<div class="notice load-warning"><strong>⚠️ Alimentación obligatoria pendiente: decide una hora</strong><p>' +
        esc(i.name) +
        ' · ' +
        clock(i.from) +
        '–' +
        clock(i.to) +
        (leaving!==undefined
          ? '. Salida de viaje a las '+clock(leaving)+'. Organiza su alimentación durante tu ausencia.'
          : '. No cabe en su franja habitual. Elige otra hora solo para este día.')+'</p><button data-action="task-edit" data-id="' +
        esc(i.taskId) +
        '">Elegir hora alternativa</button></div>'
    )
    .join('');
  const movedMeals = p.items.filter((item) =>
    item.status === 'pending' && item.outsideMealWindow && !item.unscheduled);
  const movedMealsNotice = movedMeals.length
    ? '<div class="notice load-warning"><strong>⚠️ Alimentación en horario alternativo</strong><ul>' +
      movedMeals.map((item) => '<li>' + esc(item.name) + ' · ' + clock(item.start) + '–' +
        clock(item.end) + '</li>').join('') + '</ul></div>'
    : '';
  if (tab === 'Hoy') {
    const priorities = prioritiesWithoutSlot.length
      ? '<div class="notice load-warning"><strong>⚠️ Prioridad sin hueco</strong><ul>' +
        prioritiesWithoutSlot.map((item) => '<li>' + esc(item.name) + ' · ' + esc(unscheduledReason(p, item, d)) +
          (canMoveActivityTomorrow(item) ? ' ' + nextDayActivityButton(item, 'Pasar a mañana') : '') +
          ' <button data-action="task-edit" data-id="' + esc(item.taskId) + '">Editar</button></li>').join('') +
        '</ul></div>'
      : '';
    const optional = p.items.filter((item) => item.status === 'pending' && item.unscheduled &&
      !decisions.includes(item) && !item.gymMealDeferred && !item.outing && item !== ventilation &&
      !mandatoryActivity(item) && !waiting.includes(item) && !prioritiesWithoutSlot.includes(item) &&
      !isAutoWork(s.tasks.find((task) => task.id === item.taskId)));
    return ventilationNotice + travelRoutineNotice + petAlert + decisionPanel +
      (typeof futureForecastPanel==='function' ? futureForecastPanel(d) : '') + priorities + waitingPanel + changes +
      (movedMealsNotice ? fold('Alimentación en horario alternativo', movedMealsNotice) : '') +
      (optional.length ? fold('Otras tareas sin hueco (' + optional.length + ')',
        '<ul>' + optional.map((item) => '<li>' + esc(item.name) + ' · ' +
          esc(unscheduledReason(p, item, d)) +
          (canMoveActivityTomorrow(item) ? ' ' + nextDayActivityButton(item, 'Pasar a mañana') : '') +
          '</li>').join('') + '</ul>') : '');
  }

  let label = l.over
    ? 'Hay actividades que no encajan'
    : l.tight
      ? 'Jornada con poco margen'
      : 'Margen disponible';
  return (
    ventilationNotice + petAlert + decisionPanel + movedMealsNotice + waitingPanel + changes +
    (prioritiesWithoutSlot.length
      ? '<div class="notice load-warning"><strong>⚠️ Prioridad sin hueco</strong><p>' +
        prioritiesWithoutSlot.map((item) => esc(item.name)).join(' · ') + '</p></div>'
      : '') +
    '<div class="load-summary ' +
    (l.over || l.tight ? 'load-warning' : '') +
    '"><strong>' +
    (l.over || l.tight ? '⚠️ ' : '') +
    label +
    '</strong><small>' +
    durationText(l.free) +
    ' sin ocupar en el horario' +
    (l.unscheduled ? ' · ' + l.unscheduled + ' actividades sin hueco' : '') +
    (l.missing
      ? ' · ' +
        durationText(l.missing) +
        ' de trabajo por encajar · ' +
        durationText(l.workFree) +
        ' libres antes del fin laboral (incluye pausas)'
      : '') +
    '</small>' +
    (l.over || l.tight
      ? '<small>Revisa prioridades o conserva tiempo de descanso. No se moverán compromisos fijos.</small>'
      : '') +
    (p.items.some(i=>i.status==='pending'&&i.unscheduled&&!decisions.includes(i)&&!waiting.includes(i)&&!i.gymMealDeferred&&!expiredOutingItem(i,d)&&!mandatoryActivity(i)&&!isAutoWork(s.tasks.find(t=>t.id===i.taskId)))
      ? '<details><summary>Ver actividades sin hueco</summary>' +
        p.items
          .filter(
            (i) =>
              i.status === 'pending' &&
              i.unscheduled && !decisions.includes(i) && !waiting.includes(i) && !i.gymMealDeferred && !expiredOutingItem(i, d) &&
              !mandatoryActivity(i) &&
              !isAutoWork(s.tasks.find((t) => t.id === i.taskId))
          )
          .map(
            (i) =>
              '<div class="row"><div class="grow"><strong>' +
              esc(i.name) +
              '</strong><br><small>' +
              esc(unscheduledReason(p, i, d)) +
              '</small></div><button data-action="task-edit" data-id="' +
              esc(i.taskId) +
              '">Editar</button></div>'
          )
          .join('') +
        '</details>'
      : '') +
    '</div>'
  );
}

