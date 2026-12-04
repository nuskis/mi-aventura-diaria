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
  let form = `<form data-form="plan"><label>Desde<input type="time" name="start" value="${p ? clock(p.start) : start}" required></label><label>Hasta<input type="time" name="end" value="${p ? clock(p.end) : dayPreferences(planDate()).end}" required></label><button class="primary">${p ? 'Regenerar pendientes' : 'Crear mi horario'}</button></form>`;
  if (!p)
    return panel(
      '✦ Tu jornada de aventura',
      `<p>Organiza tus misiones pendientes en un horario realista. Deja 5 minutos de margen entre actividades.</p>${form}`
    );
  let rows = p.items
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
      start: i.status === 'skipped' || i.unscheduled ? Infinity : i.start,
      end: i.end,
      block: !i.unscheduled && i.status !== 'skipped',
      done: i.status === 'done',
      deferred: i.status === 'skipped',
      unscheduled: i.unscheduled && i.status === 'pending',
      html: `<div data-mission-id="${esc(i.taskId)}" class="slot ${taskColor(i)} ${i.status === 'done' ? 'finished' : i.status === 'skipped' ? 'skipped' : ''}"><time>${i.status === 'skipped' ? 'Aplazada' : i.unscheduled ? 'Sin hueco' : clock(i.start) + '<br>' + clock(i.end)}</time><div class="quest"><strong>${esc(i.name)}</strong><br><small>${i.status === 'done' && Number.isFinite(i.start) && Number.isFinite(i.end) ? durationText(Math.max(0, i.end - i.start - pauseMinutes(i.actualPauses, i.start, i.end))) + ' reales · ' + durationText(i.duration) + ' previstos' : durationText(i.duration)} · ${isWorkMeeting(s.tasks.find((t) => t.id === i.taskId)) ? 'Reunión laboral · ' : ''}${timingName(i)}${i.movedFrom ? ' · Reprogramada desde ' + esc(i.movedFrom) : ''} · ${i.run ? 'En curso' : i.status === 'done' ? 'Completada' : i.status === 'skipped' ? 'Aplazada' : 'Pendiente'}</small>${gymDetails(i, planDate())}${i.run && tab === 'Hoy' ? '<small class="timeline-running">⏱ En curso · controles arriba</small>' : p.items.some((x) => x.run) && !i.run ? '' : executionButtons(i, planDate())}${i.run ? '' : i.status === 'pending' ? `<div class="actions">${planDate() <= day() ? `<button data-action="plan-done" data-id="${esc(i.id)}">✓ Hecho</button>` : ''}${i.kind === 'fixed' ? `<button data-action="task-edit" data-id="${esc(i.taskId)}">Editar compromiso</button>` : `<details class="slot-more"><summary>Opciones</summary><div class="actions"><button data-action="task-edit" data-id="${esc(i.taskId)}">Editar misión</button><button data-action="plan-less" data-id="${esc(i.id)}" ${i.duration <= 5 ? 'disabled' : ''}>−5 min</button><button data-action="plan-more" data-id="${esc(i.id)}">+5 min</button>${isAutoWork(s.tasks.find((t) => t.id === i.taskId)) ? '<details><summary>Aplazar trabajo</summary><div class="actions">' + [10, 15, 20, 30].map((m) => '<button data-action="plan-skip" data-id="' + esc(i.id) + '" data-defer="' + m + '">' + m + ' min</button>').join('') + '</div></details>' : '<button data-action="plan-skip" data-id="' + esc(i.id) + '">Aplazar</button>'}${mandatoryActivity(i) ? '' : `<button data-action="plan-tomorrow" data-id="${esc(i.id)}">Mañana</button><button data-action="plan-omit" data-id="${esc(i.id)}">Omitir</button>`}</div></details>`}</div>` : i.status === 'skipped' ? `<div class="actions"><button data-action="plan-restore" data-id="${esc(i.id)}">Recuperar actividad</button></div>` : `<button data-action="plan-undo" data-id="${esc(i.id)}">Deshacer</button>`}</div></div>`,
    }));
  for (const e of googleEvents(planDate()))
    rows.push({
      start: e.start,
      end: e.end,
      block: e.busy !== false,
      past: planDate() === day() && e.end <= n,
      html: `<div class="slot external"><time>${clock(e.start)}<br>${clock(e.end)}</time><div class="quest"><strong>${esc(e.name)}</strong><br><small>${e.busy === false ? 'Informativo' : '🔒 Google Calendar'}</small><div class="actions"><button data-action="google-toggle-block" data-id="${esc(googleKey(e))}">${e.busy === false ? 'Bloquear horario' : 'Marcar informativo'}</button><button data-action="google-work" data-id="${esc(googleKey(e))}">${s.googleWork?.[googleKey(e)] ? '✓ Reunión laboral' : 'Contar como trabajo'}</button></div></div></div>`,
    });
  let cursor = p.start,
    usedSuggestions = new Set();
  for (const e of rows
    .filter((x) => x.block && Number.isFinite(x.start))
    .sort((a, b) => a.start - b.start)) {
    let a = Math.min(e.start, p.end);
    if (a - cursor >= 5 && (planDate() !== day() || a > n))
      rows.push(freeRow(cursor, a, usedSuggestions));
    cursor = Math.max(cursor, Math.min(p.end, e.end));
  }
  if (p.end - cursor >= 5 && (planDate() !== day() || p.end > n))
    rows.push(freeRow(cursor, p.end, usedSuggestions));
  let grouped = groupTimeline(rows),
    completed = grouped.done.map((x) => x.html).join(''),
    deferred = grouped.deferred.map((x) => x.html).join(''),
    unscheduled = grouped.unscheduled.map((x) => x.html).join(''),
    past = grouped.past.map((x) => x.html).join('');
  rows = grouped.pending.map((x) => x.html).join('');
  return panel(
    '✦ Tu jornada de aventura',
    `<p class="muted">${p.items.filter((i) => i.status === 'done').length}/${p.items.length} actividades · ${clock(p.start)}–${clock(p.end)}</p>${tab === 'Hoy' ? '' : workSummary(p, planDate())}${fold('Configurar horario', form + `<button data-action="plan-adjust">Reajustar pendientes</button>`)}<div class="timeline">${rows || empty('No tienes actividades programadas pendientes.')}</div><div class="timeline-archive">${completed ? fold('Completadas (' + grouped.done.length + ')', completed) : ''}${past ? fold('Compromisos pasados (' + grouped.past.length + ')', past) : ''}${deferred ? fold('Aplazadas (' + grouped.deferred.length + ')', deferred) : ''}${unscheduled ? fold('Sin hueco (' + grouped.unscheduled.length + ')', unscheduled) : ''}</div>`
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
        .filter((x) => x.status === 'pending' && !x.unscheduled && !workTask(x))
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
    if (!i.unscheduled && !lost.length && forecast >= Math.min(workTarget(d), baseline))
      result = { start: i.start, end: i.end, forecast };
    return result;
  } finally {
    s = original;
  }
}
function gymOptions(p, d, i) {
  let alt = gymAlternative(p, d, i.id);
  return (
    '<div class="notice"><strong>Gimnasio pendiente · ' +
    durationText(i.duration) +
    '</strong><p>' +
    (alt
      ? 'Alternativa: ' +
        clock(alt.start) +
        '–' +
        clock(alt.end) +
        ' · trabajo previsto ' +
        durationText(alt.forecast)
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
function opportunityPanel(d) {
  let p = s.plans?.[d],
    n = nowMinutes();
  if (d !== day() || !p || p.items.some((i) => i.run)) return '';
  let g = currentGap(p, d, n),
    gym = p.items.find(
      (i) =>
        i.status === 'pending' &&
        i.unscheduled &&
        s.tasks.find((t) => t.id === i.taskId)?.routineKey?.endsWith(':gym')
    );
  if (!g && !gym) return '';
  let key = g ? d + ':' + g.a + ':' + g.b : '',
    rest = g && (s.restSlots?.[key] || s.gapRest?.[d] > n),
    x = g && !rest ? gapSuggestion(d, g.a, g.b, new Set()) : null,
    work = p.items.find(
      (i) =>
        i.status === 'pending' &&
        !i.run &&
        isAutoWork(s.tasks.find((t) => t.id === i.taskId)) &&
        (i.unscheduled || i.start >= n)
    );
  return panel(
    'Tu siguiente paso',
    (g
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
        : x
          ? '<div class="assistant-pick"><small>' +
            esc(x[2]) +
            ' · ' +
            durationText(x[3]) +
            '</small><h3>' +
            esc(x[1]) +
            '</h3><small>' +
            esc(opportunityReason(x, d)) +
            '</small><div class="actions"><button class="primary" data-action="optional-start" data-id="' +
            esc(x[0]) +
            '">Empezar</button><button data-action="gap-change" data-id="' +
            esc(x[0]) +
            '" data-slot="' +
            key +
            '">Otra idea</button></div></div>'
          : '') +
      (g && !rest
        ? '<div class="actions"><button data-action="gap-rest">Descansar</button>' +
          (work
            ? '<button data-action="advance-work" data-id="' +
              esc(work.id) +
              '">Adelantar trabajo</button>'
            : '') +
          '</div>'
        : '') +
      (gym ? gymOptions(p, d, gym) : '')
  );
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
    '" required></label><label>Duración (minutos)<input name="mins" type="number" min="1" max="720" value="30" required></label><p class="muted">Bloquea el horario y cuenta dentro de tu objetivo laboral.</p><div class="actions"><button type="button" data-action="meeting-close">Cancelar</button><button class="primary">Añadir y reajustar</button></div></form>';
  if (!dialog.open) dialog.showModal();
}
function chooseActivityPanel(d) {
  let p = s.plans?.[d],
    n = nowMinutes();
  if (!p) return '';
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
    '<div class="quick-actions"><button data-action="quick-choose">' +
    (assistantExpanded ? 'Cerrar alternativas' : 'Elegir otra actividad') +
    '</button><button data-action="quick-add">＋ Nueva tarea</button><button data-action="quick-meeting">＋ Reunión</button><button data-action="quick-plan">Cambiar horario</button></div>' +
    (assistantExpanded
      ? '<div class="notice"><label>Área<select data-assistant-category><option value="">Todas</option>' +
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
            choices
              .slice(0, 12)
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
                  '">Empezar</button></div>'
              )
              .join('')) +
        '</div>'
      : '')
  );
}

let librarySearch = '',
  libraryCategory = '',
  librarySelected = '',
  libraryState = 'all',
  libraryMoment = 'all',
  libraryMode = '';
function libraryNormalize(v) {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
function frequencyLabel(x) {
  return x[5] === 1
    ? 'Diaria'
    : x[5] > 1
      ? 'Cada ' + x[5] + ' días'
      : x[4] === 'conditional'
        ? 'Según necesidad'
        : 'Flexible';
}
function libraryRows() {
  let filtered = activityCatalog().filter(
    (x) =>
      (!libraryCategory || x[2] === libraryCategory) &&
      libraryNormalize(x[1]).includes(libraryNormalize(librarySearch)) &&
      (libraryState === 'all' ||
        (libraryState === 'active') !== !!s.optionalDisabled?.includes(x[0])) &&
      (libraryMoment === 'all' || activityTime(x) === libraryMoment)
  );
  return {
    count: filtered.length,
    html:
      filtered
        .map(
          (x) =>
            '<div class="row"><div class="grow"><strong>' +
            esc(x[1]) +
            '</strong><br><small>' +
            esc(x[2]) +
            ' · ' +
            durationText(x[3]) +
            ' · ' +
            frequencyLabel(x) +
            (s.optionalDisabled?.includes(x[0]) ? ' · Desactivada' : '') +
            '</small><br><small>' +
            esc(opportunityReason(x, day())) +
            '</small></div><div class="actions"><button data-action="activity-log-open" data-id="' +
            esc(x[0]) +
            '">Registrar</button><button data-action="activity-edit" data-id="' +
            esc(x[0]) +
            '">Editar</button></div></div>'
        )
        .join('') || empty('No hay actividades que coincidan.'),
  };
}
function refreshLibraryList() {
  let list = document.querySelector('[data-library-list]'),
    count = document.querySelector('[data-library-count]');
  if (!list || !count) return;
  let r = libraryRows();
  list.innerHTML = r.html;
  count.textContent = r.count + (r.count === 1 ? ' actividad' : ' actividades');
}
function activityMomentOptions(v) {
  return [
    ['any', 'Cualquier momento'],
    ['morning', 'Mañana (05–11)'],
    ['day', 'Día (09–19)'],
    ['evening', 'Noche (desde 19)'],
  ]
    .map(
      ([k, n]) => '<option value="' + k + '" ' + (v === k ? 'selected' : '') + '>' + n + '</option>'
    )
    .join('');
}
function optionalPanel() {
  let x = activityCatalog().find((x) => x[0] === librarySelected),
    r = libraryRows(),
    editor = '';
  if (libraryMode === 'new' || (x && libraryMode === 'edit')) {
    let isNew = libraryMode === 'new';
    editor =
      '<form data-form="' +
      (isNew ? 'activity-create' : 'activity-edit') +
      '" class="activity-editor"><input type="hidden" name="key" value="' +
      esc(x?.[0] || '') +
      '"><h3>' +
      (isNew ? 'Nueva actividad' : esc(x[1])) +
      '</h3>' +
      (isNew
        ? '<label>Nombre<input name="name" maxlength="160" required></label><label>Área<select name="cat">' +
          opts(cats) +
          '</select></label>'
        : '') +
      '<label>Duración (minutos)<input type="number" name="mins" min="1" max="240" required value="' +
      (x?.[3] ?? 10) +
      '"></label><label>Frecuencia (días; 0 = flexible)<input type="number" name="freq" min="0" max="365" required value="' +
      (x?.[5] ?? 0) +
      '"></label><label>Momento preferente<select name="time">' +
      activityMomentOptions(x ? activityTime(x) : 'any') +
      '</select></label><label class="wish-check"><input type="checkbox" name="enabled" ' +
      (!x || !s.optionalDisabled?.includes(x[0]) ? 'checked' : '') +
      '><span>Proponer esta actividad</span></label>' +
      (x
        ? '<p class="muted">' + esc(opportunityReason(x, day())) + ' · ' + esc(x[2]) + '</p>'
        : '') +
      '<div class="actions"><button class="primary">Guardar cambios</button>' +
      (x
        ? '<button type="button" data-action="activity-reset" data-id="' +
          esc(x[0]) +
          '">Restaurar valores iniciales</button>'
        : '') +
      '<button type="button" data-action="activity-close">Cerrar</button></div></form>';
  } else if (x && libraryMode === 'log') {
    editor =
      '<form data-form="activity-log" class="activity-editor"><input type="hidden" name="key" value="' +
      esc(x[0]) +
      '"><h3>Registrar · ' +
      esc(x[1]) +
      '</h3><label>Fecha<input type="date" name="date" max="' +
      day() +
      '" value="' +
      day() +
      '" required></label><label>Duración real (min)<input type="number" name="mins" min="1" max="1440" value="' +
      x[3] +
      '" required></label><p class="muted">Se registrará en el historial sin inventar una hora ni añadir un bloque al horario. Si ya hay una misión equivalente pendiente, se completará.</p><div class="actions"><button class="primary">Registrar realizada</button><button type="button" data-action="activity-close">Cancelar</button></div></form>';
  }
  return panel(
    'Biblioteca de actividades',
    '<p class="muted">Crea tus actividades, registra lo que has hecho y personaliza las próximas propuestas.</p><button class="primary" data-action="activity-new">＋ Nueva actividad</button><div class="library-filters"><input data-library-search placeholder="Buscar actividad" value="' +
      esc(librarySearch) +
      '"><select data-library-filter="category"><option value="">Todas las áreas</option>' +
      cats
        .map(
          (c) =>
            '<option value="' +
            esc(c) +
            '" ' +
            (c === libraryCategory ? 'selected' : '') +
            '>' +
            esc(c) +
            '</option>'
        )
        .join('') +
      '</select><select data-library-filter="state">' +
      [
        ['all', 'Todos los estados'],
        ['active', 'Activas'],
        ['disabled', 'Desactivadas'],
      ]
        .map(
          ([k, n]) =>
            '<option value="' +
            k +
            '" ' +
            (k === libraryState ? 'selected' : '') +
            '>' +
            n +
            '</option>'
        )
        .join('') +
      '</select><select data-library-filter="moment"><option value="all" ' +
      (libraryMoment === 'all' ? 'selected' : '') +
      '>Cualquier franja</option>' +
      activityMomentOptions(libraryMoment).replace('Cualquier momento', 'Sin preferencia') +
      '</select></div>' +
      editor +
      '<p class="muted" data-library-count>' +
      r.count +
      (r.count === 1 ? ' actividad' : ' actividades') +
      '</p><div class="activity-list" data-library-list>' +
      r.html +
      '</div>'
  );
}
function registerActivity(x, d, mins) {
  if (
    !x ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
    d > day() ||
    !Number.isInteger(mins) ||
    mins < 1 ||
    mins > 1440
  )
    return false;
  let p = s.plans?.[d],
    ctx = dayPreferences(d).context,
    existing = s.tasks.find(
      (t) =>
        t.done &&
        t.doneDate === d &&
        equivalentActivity(x, t) &&
        (x[2] !== 'Casa' || !t.optionalContext || t.optionalContext === ctx)
    );
  if (existing) return false;
  let t = s.tasks.find(
    (t) =>
      !t.done &&
      (t.date || day()) === d &&
      equivalentActivity(x, t) &&
      !Object.values(s.plans || {}).some((p) => p.items.some((i) => i.taskId === t.id && i.run))
  );
  if (!t && s.tasks.some((t) => !t.done && (t.date || day()) === d && equivalentActivity(x, t)))
    return false;
  if (t) {
    t.done = true;
    t.doneDate = d;
    t.optionalKey = x[0];
    t.optionalContext = ctx;
    t.manualMinutes = mins;
    t.manualEnd = d === day() ? nowMinutes() : null;
    for (const plan of Object.values(s.plans || {}))
      plan.items = plan.items.filter((i) => i.taskId !== t.id);
  } else {
    s.tasks.push({
      id: uid(),
      name: x[1],
      cat: x[2],
      mins,
      priority: false,
      done: true,
      doneDate: d,
      date: d,
      optionalKey: x[0],
      optionalContext: ctx,
      manualMinutes: mins,
      manualEnd: d === day() ? nowMinutes() : null,
    });
  }
  return true;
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

function nextActivity(p, i, d) {
  if (!p || !i) return '';
  let n = nowMinutes(),
    end = i.run ? executionEnd(i, n) : i.end || n;
  let candidates = p.items
      .filter(
        (x) => x !== i && x.status === 'pending' && !x.unscheduled && !x.run && x.start >= end
      )
      .map((x) => ({ start: x.start, name: x.name }))
      .concat(
        googleBlocks(d)
          .filter((x) => x.start >= end)
          .map((x) => ({ start: x.start, name: x.name }))
      )
      .sort((a, b) => a.start - b.start),
    next = candidates[0];
  let gap = next ? next.start - end : Math.max(0, p.end - end);
  let idea = gap >= 5 ? gapSuggestion(d, end, next ? next.start : p.end, new Set()) : null;
  return (
    '<div class="next-preview"><small>DESPUÉS</small><strong>' +
    esc(idea ? idea[1] : next ? next.name : 'Tiempo libre') +
    '</strong><small>' +
    (idea
      ? durationText(idea[3]) + ' · Propuesta'
      : next
        ? clock(next.start)
        : 'Sin más compromisos') +
    '</small>' +
    (idea && next
      ? '<small>Después: ' + esc(next.name) + ' · ' + clock(next.start) + '</small>'
      : '') +
    '</div>'
  );
}
function nextFixedPanel(p, d) {
  let n = nowMinutes(),
    rows = [
      ...googleBlocks(d).map((e) => ({ start: e.start, end: e.end, name: e.name })),
      ...(p?.items || [])
        .filter(
          (i) =>
            i.kind === 'fixed' &&
            i.status === 'pending' &&
            !isAutoWork(s.tasks.find((t) => t.id === i.taskId))
        )
        .map((i) => ({ start: i.at, end: i.at + i.duration, name: i.name })),
    ]
      .filter((e) => e.end > n)
      .sort((a, b) => a.start - b.start),
    e = rows[0];
  return e
    ? '<div class="next-fixed"><small>Próximo compromiso fijo</small><strong>' +
        clock(e.start) +
        ' · ' +
        esc(e.name) +
        '</strong></div>'
    : '';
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
  let pending = p.items.filter((i) => i.status === 'pending'),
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
function unscheduledReason(p, i, d) {
  let n = d === day() ? nowMinutes() : p.start,
    a = Math.max(p.start, n, i.kind === 'window' ? i.from : 0),
    b = Math.min(p.end, i.kind === 'window' ? i.to : p.end);
  if (b - a < i.duration)
    return 'La franja disponible no alcanza los ' + durationText(i.duration) + ' necesarios.';
  let occupied = [
      ...googleBlocks(d).map((e) => [e.start, e.end]),
      ...p.items
        .filter((x) => x !== i && !x.unscheduled && x.status !== 'skipped')
        .map((x) => [x.start, x.end]),
    ],
    free = Math.max(0, b - a - mergeLoadSpans(occupied, a, b));
  return free < i.duration
    ? 'Solo quedan ' + durationText(free) + ' libres dentro de su franja.'
    : 'El tiempo libre está repartido o no admite los márgenes entre actividades.';
}
function isPetFeeding(t) {
  return (
    /:pet\d+$/.test(t?.routineKey || '') ||
    /^Comida (?:seca|húmeda) de los animales$/i.test(t?.name || '')
  );
}
function dayLoadPanel(p, d) {
  let l = dayLoad(p, d);
  if (!l) return '';
  let pets = p.items.filter((i) => i.status === 'pending' && i.unscheduled && mandatoryActivity(i));
  let petAlert = pets
    .map(
      (i) =>
        '<div class="notice load-warning"><strong>⚠️ Alimentación obligatoria pendiente: decide una hora</strong><p>' +
        esc(i.name) +
        ' · ' +
        clock(i.from) +
        '–' +
        clock(i.to) +
        '. No cabe en su franja habitual. Elige otra hora solo para este día.</p><button data-action="task-edit" data-id="' +
        esc(i.taskId) +
        '">Elegir hora alternativa</button></div>'
    )
    .join('');
  let label = l.over
    ? 'Hay actividades que no encajan'
    : l.tight
      ? 'Jornada con poco margen'
      : 'Margen disponible';
  return (
    petAlert +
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
    (l.unscheduled
      ? '<details><summary>Ver actividades sin hueco</summary>' +
        p.items
          .filter(
            (i) =>
              i.status === 'pending' &&
              i.unscheduled &&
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
        '<button data-action="plan-adjust">Reajustar pendientes</button></details>'
      : '') +
    '</div>'
  );
}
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
function today() {
  let d = day(),
    l = s.logs[d]?.morning,
    p = s.plans?.[d],
    pending = (p?.items || [])
      .filter((i) => i.status === 'pending' && (i.run || (!i.unscheduled && i.end > nowMinutes())))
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
    `<h2 class="command-title">✧ Tu centro de mando</h2><div class="lunar-overview"><div class="lunar-daily-stats"><div><span class="lunar-stat-icon" aria-hidden="true">✓</span><strong>${done}</strong><small>Completadas</small></div><div><span class="lunar-stat-icon" aria-hidden="true">◴</span><strong>${remaining}</strong><small>Pendientes</small></div><div><span class="lunar-stat-icon" aria-hidden="true">✧</span><strong>${hab}/${s.habits.length}</strong><small>Hábitos</small></div></div><details class="fold lunar-weather"><summary>Tiempo y ropa · ${esc(s.context)} ${weatherHour(d, nowMinutes()) ? '· ' + Math.round(weatherHour(d, nowMinutes()).temp) + ' °C' : ''}</summary><div class="fold-body">${weatherPanel(d)}</div></details></div><div class="lunar-focus-grid"><section class="panel lunar-command" aria-label="Actividad actual">${i ? '<div class="mission"><small>' + (i.run ? 'EN CURSO' : i.unscheduled ? 'SIN HUECO' : i.start <= nowMinutes() ? 'ACTIVIDAD ACTUAL' : 'PRÓXIMA ACTIVIDAD') + (i.unscheduled ? '' : ' · ' + clock(i.start)) + '</small><h3>' + esc(i.name) + '</h3>' + executionButtons(i, d) + (i.run ? '' : '<button data-action="plan-done" data-id="' + esc(i.id) + '">✓ Hecho</button>') + nextActivity(p, i, d) + '</div>' : ''}</section><aside class="lunar-side">${workSummary(p, d)}${nextFixedPanel(p, d)}</aside></div>` +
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
function settings() {
  return (
    panel(
      'Configuración',
      `<p class="muted">${s.googleAgenda ? 'Calendario importado · ' + esc(new Date(s.googleAgenda.fetched).toLocaleString('es-ES')) : 'Calendario sin importar'}</p><button data-action="logout-proxy">Cerrar sesión</button>`
    ) +
    fold('Avisos sonoros', alarmOptions()) +
    fold('Google Calendar', googleSettings()) +
    fold('Rutina y jornada laboral', routinePanel()) +
    fold('Actividades opcionales', optionalPanel()) +
    fold(
      'Tu contexto',
      `<form data-form="context"><label>Ubicación actual<select name="context">${opts(['Valladolid', 'Mataró', 'Viaje', 'Otro'], s.context)}</select></label><button class="primary">Guardar</button></form><p class="muted">La ubicación adapta la rutina cuando generas o regeneras el horario.</p>`
    ) +
    fold(
      'Datos y copias de seguridad',
      `<p>Los datos se sincronizan con tu cuenta. El JSON es solo una copia de seguridad.</p><div class="actions"><button data-action="export">Exportar JSON</button><button data-action="import">Importar JSON</button></div><input id="file" type="file" accept="application/json,.json" hidden>`
    ) +
    fold(
      'Zona de peligro',
      `<p>Elimina el progreso de esta cuenta.</p><button class="danger" data-action="reset">Borrar todo</button>`
    )
  );
}
function render() {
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
  $('nav').innerHTML = tabs
    .map(
      (t) =>
        `<button data-tab="${t}" class="${tab === t || group === t ? 'active' : ''}" ${tab === t || group === t ? 'aria-current="page"' : ''}><span aria-hidden="true">${navIcons[t]}</span>${t}</button>`
    )
    .join('');
  $('app').innerHTML =
    alarmBanner() +
    (group && group !== 'Más'
      ? `<div class="subnav">${navGroups[group].map((t) => `<button data-tab="${t}" class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>`
      : '') +
    {
      Hoy: today,
      Agenda: agenda,
      Objetivos: goals,
      Hábitos: habits,
      Historial: history,
      Recompensas: rewards,
      Mundo: world,
      Personaje: character,
      Ajustes: settings,
    }[tab]();
  for (const e of $('app').querySelectorAll('details.fold'))
    if (
      open.has(e.firstElementChild.textContent) &&
      !/^Completadas \(/.test(e.firstElementChild.textContent)
    )
      e.open = true;
  if (tab === 'Hoy' || tab === 'Agenda') loadWeather(planDate());
}
document.addEventListener('submit', (e) => {
  let f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  let v = Object.fromEntries(new FormData(f)),
    name = (v.name || '').trim(),
    id = uid();
  switch (f.dataset.form) {
    case 'alarm-config':
      s.alarmSettings = { finish: true, start: false, calendar: false };
      break;
    case 'ritual':
      if (!saveRitual(f, v)) return;
      save();
      requestAnimationFrame(() =>
        $('today-plan')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      );
      return;
    case 'prepare-day': {
      let d = planDate();
      if (d <= day()) {
        alert('Selecciona una fecha futura.');
        return;
      }
      let a = parseClock(v.wake),
        b = parseClock(v.end),
        gf = parseClock(v.gymFrom),
        gt = parseClock(v.gymTo),
        gm = Number(v.gymMins),
        go = Number(v.gymOut),
        gb = Number(v.gymBack),
        gd = Number(v.gymDress),
        ga = Number(v.gymAfter),
        ws = parseClock(v.workStart),
        we = parseClock(v.workEnd);
      if (
        ![a, b].every(Number.isFinite) ||
        b <= a ||
        (v.training !== 'Hoy descanso' &&
          (![gf, gt, gm, go, gb, gd, ga].every(Number.isFinite) ||
            gm <= 0 ||
            gt - gf < gm ||
            go < 0 ||
            gb < 0 ||
            go > 180 ||
            gb > 180 ||
            gd < 0 ||
            ga < 0 ||
            gd > 120 ||
            ga > 120)) ||
        (v.workToday && (![ws, we].every(Number.isFinite) || we <= ws))
      ) {
        alert(
          'Revisa las franjas y duraciones: la hora final debe ser posterior y el gimnasio debe caber en su franja.'
        );
        return;
      }
      let previous = JSON.stringify(s);
      let l = {
        context: v.context,
        training: v.training,
        workToday: !!v.workToday,
        workStart: v.workStart,
        workEnd: v.workEnd,
        wake: v.wake,
        end: v.end,
        gymFrom: v.gymFrom,
        gymTo: v.gymTo,
        gymMins: gm,
        gymOut: go,
        gymBack: gb,
        gymDress: gd,
        gymAfter: ga,
        priorities: new FormData(f).getAll('priorityArea'),
      };
      (s.dayPreferences ??= {})[d] = l;
      if (l.training === 'Sí' && s.routineOmissions)
        s.routineOmissions = s.routineOmissions.filter((x) => x !== 'routine:' + d + ':gym');
      try {
        buildDay(d, a, b, dayPreferences(d));
        let gym = s.plans[d].items.find(
          (i) => s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':gym'
        );
        preparedNotice[d] =
          'Jornada preparada. ' +
          (l.training === 'Sí'
            ? gym && !gym.unscheduled
              ? 'Gimnasio con desplazamientos: ' + clock(gym.start) + '–' + clock(gym.end)
              : '⚠ No hay hueco para el gimnasio en la franja elegida.'
            : 'Preferencias guardadas.');
        save();
        requestAnimationFrame(() => {
          let el = document.querySelector('[data-form="prepare-day"]')?.closest('details');
          if (el) el.open = false;
          document
            .querySelector('[role="status"].notice')
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
      } catch (err) {
        s = JSON.parse(previous);
        alert('No se pudo planificar: ' + err.message);
      }
      return;
    }
    case 'plan': {
      normalizePlans();
      if (planDate() < day()) {
        alert('Consulta el historial sin regenerar días pasados.');
        return;
      }
      let start = parseClock(v.start),
        end = parseClock(v.end);
      if (end <= start) {
        alert('La hora final debe ser posterior a la inicial.');
        return;
      }
      if (planDate() === day()) start = Math.max(start, nowMinutes());
      if (end <= start) {
        alert('No queda tiempo en esta jornada. Selecciona mañana en Agenda.');
        return;
      }
      let rd = planDate(),
        rl = dayPreferences(rd);
      ensureRoutine(
        rd,
        rl,
        rl.workToday === undefined
          ? routineWork(rd)
          : { enabled: rl.workToday, start: rl.workStart, end: rl.workEnd }
      );
      let old = getPlan(),
        fixed = old?.items.filter((i) => i.status !== 'pending') || [],
        excluded = new Set(fixed.map((i) => i.taskId));
      let elsewhere = new Set(
        Object.entries(s.plans || {})
          .filter(([d]) => d !== planDate())
          .flatMap(([d, p]) => p.items.filter((i) => i.status !== 'done').map((i) => i.taskId))
      );
      let items = s.tasks
        .filter((t) => eligibleTask(t, planDate()) && !excluded.has(t.id) && !elsewhere.has(t.id))
        .sort((a, b) => Number(b.priority) - Number(a.priority))
        .map(planItem);
      let existing =
        old?.items.filter(
          (i) => i.status === 'pending' && s.tasks.some((t) => t.id === i.taskId && !t.done)
        ) || [];
      for (const i of existing) {
        let t = s.tasks.find((t) => t.id === i.taskId);
        Object.assign(i, { kind: t.kind || 'flex', at: t.at, from: t.from, to: t.to });
      }
      let ids = new Set(existing.map((i) => i.taskId));
      let p = {
        start,
        end,
        items: [...fixed, ...existing, ...items.filter((i) => !ids.has(i.taskId))],
      };
      (s.plans ??= {})[planDate()] = p;
      reschedule(p, Math.max(start, planNow()));
      break;
    }
    case 'quick-meeting': {
      let d = v.date,
        at = parseClock(v.at),
        mins = Number(v.mins);
      if (
        !name ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        d < day() ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 720 ||
        !Number.isFinite(at) ||
        at + mins > 1440 ||
        fixedConflict(d, at, mins)
      ) {
        alert(
          'Revisa los datos: la reunión debe tener una hora válida y no coincidir con otra cita fija.'
        );
        return;
      }
      let p = s.plans?.[d],
        active = p?.items.find((i) => i.run);
      if (active && at < executionEnd(active, nowMinutes()) && at + mins > active.start) {
        alert(
          'La reunión coincide con la actividad en curso. Finalízala o detenla antes de añadir la reunión.'
        );
        return;
      }
      let t = {
        id,
        name,
        cat: 'Trabajo',
        mins,
        done: false,
        priority: false,
        date: d,
        kind: 'fixed',
        at,
        noReward: true,
        workMeeting: true,
        keepDate: true,
      };
      s.tasks.push(t);
      if (p) {
        p.items.push(planItem(t));
        reschedule(p, d === day() ? nowMinutes() : p.start, d);
      } else {
        let l = dayPreferences(d);
        buildDay(d, parseClock(l.wake), parseClock(l.end), l);
      }
      lastAddedMission = id;
      document.getElementById('meeting-dialog')?.close();
      break;
    }
    case 'task': {
      if (!name) return;
      let mins = v.mins === 'custom' ? 60 * Number(v.hours) + Number(v.minutes) : Number(v.mins);
      if (!Number.isFinite(mins) || mins <= 0) {
        alert('Indica una duración mayor que cero.');
        return;
      }
      let timing = readTiming(v, mins);
      if (!timing) {
        alert('Selecciona un tipo de horario válido y una franja suficiente.');
        return;
      }
      if (timing.kind === 'fixed' && fixedConflict(planDate(), timing.at, mins)) {
        alert('Coincide con otra cita fija o un evento ocupado de Google Calendar.');
        return;
      }
      if (v.cat === 'Trabajo' && timing.kind !== 'fixed') {
        alert('Para reservar una reunión laboral, elige horario fijo.');
        return;
      }
      s.tasks.push({
        id,
        name,
        cat: v.cat,
        mins,
        done: false,
        priority: false,
        date: planDate(),
        keepDate: timing.kind === 'window',
        ...(v.cat === 'Trabajo' ? { noReward: true, workMeeting: true } : {}),
        ...timing,
      });
      if (getPlan()) {
        let d = planDate(),
          p = getPlan();
        p.items.push(planItem(s.tasks.find((t) => t.id === id)));
        reschedule(p, d === day() ? nowMinutes() : p.start, d);
      } else if (timing.kind === 'fixed') {
        let d = planDate(),
          l = dayPreferences(d);
        buildDay(d, parseClock(l.wake), parseClock(l.end), l);
      }
      lastAddedMission = id;
      break;
    }
    case 'habit':
      if (!name) return;
      s.habits.push({ id, name, cat: v.cat, target: +v.target, days: [] });
      break;
    case 'goal':
      if (!name) return;
      s.goals.push({ id, name, cat: v.cat, done: false, steps: [] });
      break;
    case 'step':
      if (!name) return;
      s.goals.find((g) => g.id === f.dataset.id).steps.push({ id, name, done: false });
      break;
    case 'reward':
      if (!name) return;
      s.rewards.push({ id, name, cost: +v.cost });
      break;
    case 'morning':
    case 'night':
      (s.logs[day()] ??= {})[f.dataset.form] = {
        energy: v.energy,
        mood: v.mood,
        note: v.note,
        context: s.context,
      };
      break;
    case 'mission-edit': {
      let t = s.tasks.find((t) => t.id === f.dataset.id),
        err = applyMissionEdit(t, v);
      if (err) {
        alert(err);
        return;
      }
      document.getElementById('mission-editor-dialog')?.close();
      break;
    }
    case 'mission-search':
      missionSearch = v.search.trim();
      missionFinderOpen = true;
      render();
      return;
    case 'activity-search':
      librarySearch = v.search.trim();
      libraryCategory = v.category;
      librarySelected = '';
      render();
      return;
    case 'activity-create': {
      let mins = Number(v.mins),
        freq = Number(v.freq);
      if (
        !name ||
        name.length > 160 ||
        !cats.includes(v.cat) ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 240 ||
        !Number.isInteger(freq) ||
        freq < 0 ||
        freq > 365 ||
        !['any', 'morning', 'day', 'evening'].includes(v.time)
      )
        return;
      if (baseActivityCatalog().some((x) => libraryNormalize(x[1]) === libraryNormalize(name))) {
        alert('Ya existe una actividad con ese nombre.');
        return;
      }
      let key = 'custom-' + uid();
      (s.customActivities ??= []).push([
        key,
        name,
        v.cat,
        mins,
        freq === 1 ? 'habitual' : freq ? 'periodic' : 'optional',
        freq,
      ]);
      (s.activityPrefs ??= {})[key] = { mins, freq, time: v.time };
      if (!v.enabled) (s.optionalDisabled ??= []).push(key);
      libraryMode = '';
      librarySelected = '';
      librarySearch = '';
      libraryCategory = '';
      libraryState = 'all';
      libraryMoment = 'all';
      break;
    }
    case 'activity-log': {
      let x = activityCatalog().find((x) => x[0] === v.key);
      if (!registerActivity(x, v.date, Number(v.mins))) {
        alert('No se pudo registrar: revisa la fecha, duración o si ya está hecha o en curso.');
        return;
      }
      libraryMode = '';
      librarySelected = '';
      break;
    }
    case 'activity-edit': {
      let x = baseActivityCatalog().find((x) => x[0] === v.key),
        mins = Number(v.mins),
        freq = Number(v.freq);
      if (
        !x ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 240 ||
        !Number.isInteger(freq) ||
        freq < 0 ||
        freq > 365 ||
        !['any', 'morning', 'day', 'evening'].includes(v.time)
      )
        return;
      (s.activityPrefs ??= {})[x[0]] = { mins, freq, time: v.time };
      s.optionalDisabled = (s.optionalDisabled || []).filter((k) => k !== x[0]);
      if (!v.enabled) s.optionalDisabled.push(x[0]);
      librarySelected = '';
      break;
    }
    case 'optional-config':
      s.optionalDisabled = opportunityCatalog
        .map((x) => x[0])
        .filter((k) => !new FormData(f).getAll('optional').includes(k));
      break;
    case 'routine-config':
      if (!v.workStart || !v.workEnd || parseClock(v.workEnd) <= parseClock(v.workStart)) {
        alert('Revisa el horario laboral');
        return;
      }
      if (
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.wake) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.sleep) ||
        parseClock(v.sleep) <= parseClock(v.wake)
      ) {
        alert('Revisa las horas de inicio y fin en formato HH:MM');
        return;
      }
      if (
        !Number.isInteger(+v.focusMins) ||
        +v.focusMins < 15 ||
        +v.focusMins > 59 ||
        !Number.isInteger(+v.breakMins) ||
        +v.breakMins < 5 ||
        +v.breakMins > 29
      ) {
        alert('Revisa la duración de bloques y pausas');
        return;
      }
      s.routineConfig = {
        ...s.routineConfig,
        workTarget: 420,
        petMeals: !!v.petMeals,
        focusMins: +v.focusMins,
        breakMins: +v.breakMins,
        enabled: !!v.enabled,
        work: !!v.work,
        microbreaks: !!v.microbreaks,
        workStart: v.workStart,
        workEnd: v.workEnd,
        wake: v.wake,
        sleep: v.sleep,
      };
      break;
    case 'context':
      s.context = v.context;
      break;
  }
  save();
});
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-tab],[data-action]');
  if (!b) return;
  if (b.dataset.tab) {
    selectedBuilding = null;
    if (b.dataset.tab === 'Agenda' && tab !== 'Agenda') agendaDate = day();
    tab = navGroups[b.dataset.tab]?.[0] || b.dataset.tab;
    render();
    window.scrollTo(0, 0);
    return;
  }
  let a = b.dataset.action,
    id = b.dataset.id,
    t = s.tasks.find((t) => t.id === id),
    h = s.habits.find((h) => h.id === id),
    g = s.goals.find((g) => g.id === id),
    r = s.rewards.find((r) => r.id === id);
  switch (a) {
    case 'mission-dismiss':
      lastAddedMission = '';
      render();
      return;
    case 'mission-locate': {
      let t = s.tasks.find((t) => t.id === id);
      if (!t) return;
      let loc = missionLocation(t);
      agendaDate = loc.d;
      tab = 'Agenda';
      render();
      let el = document.querySelector('[data-mission-id="' + CSS.escape(id) + '"]');
      if (el) {
        for (let p = el.parentElement; p; p = p.parentElement)
          if (p.tagName === 'DETAILS') p.open = true;
        el.scrollIntoView({ block: 'center' });
        el.classList.add('mission-highlight');
      } else window.scrollTo(0, 0);
      return;
    }
    case 'quick-meeting':
      quickMeeting();
      return;
    case 'meeting-close':
      document.getElementById('meeting-dialog')?.close();
      return;
    case 'quick-choose':
      assistantExpanded = !assistantExpanded;
      render();
      return;
    case 'quick-add': {
      let el = document.getElementById('quick-add-target');
      if (el) {
        el.closest('details').open = true;
        el.querySelector('details').open = true;
        el.scrollIntoView({ block: 'center' });
        el.querySelector('input')?.focus();
      }
      return;
    }
    case 'quick-plan': {
      let el = document.getElementById('today-plan');
      let f = [...el.querySelectorAll('details.fold')].find(
        (x) => x.querySelector('summary')?.textContent === 'Configurar horario'
      );
      if (f) f.open = true;
      el.scrollIntoView({ block: 'start' });
      return;
    }
    case 'assistant-unrest': {
      delete (s.restSlots || {})[b.dataset.slot];
      delete (s.gapRest || {})[day()];
      break;
    }
    case 'activity-new':
      libraryMode = 'new';
      librarySelected = '';
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-log-open':
      libraryMode = 'log';
      librarySelected = id;
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-edit':
      libraryMode = 'edit';
      librarySelected = id;
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-close':
      libraryMode = '';
      librarySelected = '';
      render();
      return;
    case 'activity-reset':
      if (s.activityPrefs) delete s.activityPrefs[id];
      s.optionalDisabled = (s.optionalDisabled || []).filter((k) => k !== id);
      break;
    case 'building-open': {
      let j = Number(id);
      if (!Number.isInteger(j) || !realm[j]) return;
      selectedBuilding = j;
      tab = 'Mundo';
      render();
      window.scrollTo(0, 0);
      return;
    }
    case 'building-back':
      selectedBuilding = null;
      render();
      window.scrollTo(0, 0);
      return;
    case 'weather-refresh':
      loadWeather(planDate(), true);
      return;
    case 'alarm-stop':
      stopAlarm();
      return;
    case 'alarm-test':
      enableAlarms().then((ok) => {
        if (ok) startAlarm([{ type: 'start', text: 'Prueba de alarma' }]);
      });
      return;
    case 'logout-proxy':
      $('logout').click();
      return;
    case 'google-work': {
      let ev = googleEvents(planDate()).find((x) => googleKey(x) === id);
      if (!ev || planDate() < day()) return;
      (s.googleWork ??= {})[id] = !s.googleWork?.[id];
      if (s.googleWork[id]) (s.googleOverrides ??= {})[id] = true;
      let p = getPlan();
      if (p) reschedule(p, planNow(), planDate());
      break;
    }
    case 'google-toggle-block': {
      let ev = googleEvents(planDate()).find((x) => googleKey(x) === id);
      if (!ev || planDate() < day()) return;
      (s.googleOverrides ??= {})[id] = ev.busy === false;
      let p = getPlan();
      if (p) reschedule(p, planNow(), planDate());
      break;
    }
    case 'clean-starter': {
      if (!ready || conflict || s.cleanStarterV1) return;
      if (
        !confirm(
          'Se borrarán todas las misiones, hábitos, objetivos, recompensas, planes, registros y puntos anteriores. Se volverá a cargar tu rutina inicial. Tu cuenta y Google Calendar se conservan. ¿Continuar?'
        )
      )
        return;
      const previous = s;
      try {
        s = fresh();
        s.context = previous.context;
        if (previous.googleAgenda) s.googleAgenda = previous.googleAgenda;
        loadStarterRoutine(true);
        s.cleanStarterV1 = true;
        ritualStep = 0;
        ritualEditing = false;
        tab = 'Hoy';
      } catch (err) {
        s = previous;
        alert('No se pudo cargar la rutina: ' + err.message);
        return;
      }
      break;
    }
    case 'starter-routine':
      if (!loadStarterRoutine()) return;
      break;
    case 'ritual-view-plan':
      $('today-plan')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    case 'ritual-edit':
      ritualEditing = true;
      ritualStep = 0;
      render();
      $('ritual-form')?.scrollIntoView({ block: 'start' });
      return;
    case 'ritual-back':
    case 'ritual-next': {
      let f = $('ritual-form');
      if (
        a === 'ritual-next' &&
        !Array.from(
          f.querySelectorAll('.ritual-step:not([hidden]) input,.ritual-step:not([hidden]) select')
        ).every((x) => x.reportValidity())
      )
        return;
      ritualStep = Math.max(0, Math.min(7, ritualStep + (a === 'ritual-next' ? 1 : -1)));
      showRitualStep();
      return;
    }
    case 'agenda-prev':
    case 'agenda-next':
    case 'agenda-today':
    case 'agenda-pick':
      agendaDate =
        a === 'agenda-pick'
          ? id
          : a === 'agenda-today'
            ? day()
            : datePlus(agendaDate, a === 'agenda-prev' ? -1 : 1);
      render();
      return;
    case 'equip': {
      let n = b.dataset.name;
      if (!loot.some((r) => r.name === n && xp() >= r.need)) return;
      s.equipped ??= [];
      s.equipped = s.equipped.includes(n) ? s.equipped.filter((v) => v !== n) : [...s.equipped, n];
      break;
    }
    case 'plan-tomorrow':
    case 'plan-omit': {
      let p = getPlan(),
        i = p?.items.find((i) => i.id === id),
        t = s.tasks.find((t) => t.id === i?.taskId);
      if (!p || !i || !t || i.status !== 'pending' || i.kind === 'fixed' || planDate() < day())
        return;
      if (mandatoryActivity(i)) {
        alert('La alimentación es obligatoria. Elige otra hora para hoy.');
        return;
      }
      if (a === 'plan-omit' && !confirm('¿Omitir esta actividad sin recompensa?')) return;
      let d = planDate();
      if (t.routineKey) (s.routineOmissions ??= []).push(t.routineKey);
      p.items = p.items.filter((x) => x.id !== id);
      if (t.autoGap && t.optionalKey) {
        ((s.autoGapDismissed ??= {})[d] ??= []).push(t.optionalKey);
      }
      if (a === 'plan-omit' || isAutoWork(t) || t.workFlexible)
        s.tasks = s.tasks.filter((x) => x.id !== t.id);
      else {
        t.date = datePlus(d, 1);
        delete t.autoGap;
        delete t.routineKey;
        let next = ((s.plans ??= {})[t.date] ??= { start: 300, end: 1320, items: [] });
        next.items.push({ ...i, movedFrom: d });
        reschedule(next, next.start, t.date);
      }
      reschedule(p, planNow(), d);
      break;
    }
    case 'gap-rest': {
      let d = day(),
        p = s.plans?.[d],
        n = nowMinutes();
      (s.gapRest ??= {})[d] = n + availableGap(p, d, n);
      break;
    }
    case 'gym-recover': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || p.items.some((x) => x.run)) return;
      let alt = gymAlternative(p, d, id);
      if (!alt) {
        alert('Ya no encaja la alternativa.');
        return;
      }
      let t = s.tasks.find((t) => t.id === i.taskId);
      Object.assign(t, { from: nowMinutes(), to: p.end, gymAlternative: true });
      Object.assign(i, { from: t.from, to: t.to });
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'gym-rest': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || i.run || i.status !== 'pending') return;
      let t = s.tasks.find((t) => t.id === i.taskId);
      if (!t?.routineKey?.endsWith(':gym')) return;
      (s.routineOmissions ??= []).push(t.routineKey);
      (s.dayPreferences ??= {})[d] = { ...s.dayPreferences[d], training: 'Hoy descanso' };
      if (s.logs[d]?.morning) s.logs[d].morning.training = 'Hoy descanso';
      p.items = p.items.filter((x) => x !== i);
      s.tasks = s.tasks.filter((x) => x !== t);
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'work-close': {
      let d = day(),
        p = s.plans?.[d],
        n = nowMinutes();
      if (!p || workClosed(d)) return;
      if (
        !confirm(
          '¿Cerrar la jornada laboral de hoy? Se conservará lo trabajado y las reuniones fijas. Se eliminarán los bloques de concentración pendientes y no se volverán a generar hoy.'
        )
      )
        return;
      let active = p.items.find((i) => i.run && isAutoWork(s.tasks.find((t) => t.id === i.taskId)));
      if (active) {
        executionAdvance(p, active, n, d);
        if (active.run) {
          alert('Finaliza primero los pasos del trabajo en curso.');
          return;
        }
      }
      (s.workClosedDays ??= {})[d] = { closedAt: n };
      reschedule(p, n, d);
      break;
    }
    case 'work-reopen': {
      let d = day(),
        p = s.plans?.[d];
      if (!p || !workClosed(d)) return;
      delete s.workClosedDays[d];
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'advance-work': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || p.items.some((x) => x.run) || !advanceWork(p, i, nowMinutes(), d)) return;
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'gap-change': {
      let key = b.dataset.slot;
      if (!key) return;
      ((s.gapAlternatives ??= {})[key] ??= []).push(id);
      break;
    }
    case 'gap-slot-rest':
    case 'gap-unrest': {
      let key = b.dataset.slot;
      if (!key) return;
      (s.restSlots ??= {})[key] = a === 'gap-slot-rest';
      break;
    }
    case 'optional-accept':
    case 'optional-start': {
      let d = a === 'optional-start' ? day() : planDate(),
        p = s.plans?.[d],
        n = nowMinutes();
      if (!p || d < day()) return;
      if (a === 'optional-start' && p.items.some((x) => x.run)) {
        alert('Termina o detén primero la actividad en curso.');
        return;
      }
      let slot = b.dataset.slot?.split(':'),
        from = slot ? Number(slot[1]) : n,
        to = slot ? Number(slot[2]) : p.end;
      if (d === day()) from = Math.max(from, n);
      let x = optionalChoices(
        d,
        null,
        a === 'optional-start' ? 1440 : to - from,
        a === 'optional-start' ? n : from,
        true
      ).find((x) => x[0] === id);
      if (!x) {
        alert('Esta propuesta ya no está disponible.');
        return;
      }
      let t = {
        id: uid(),
        name: x[1],
        cat: x[2],
        mins: x[3],
        date: d,
        kind: a === 'optional-accept' ? 'window' : 'flex',
        from,
        to,
        optionalKey: x[0],
        optionalContext: dayPreferences(d).context,
        done: false,
        priority: false,
      };
      let i = planItem(t);
      if (a === 'optional-start' && (n + x[3] > p.end || executionConflict(p, i, n, n + x[3], d))) {
        alert('No cabe ahora sin afectar a un compromiso fijo o al fin de la jornada.');
        return;
      }
      if (a === 'optional-accept' && (!slot || slot[0] !== d || to - from < x[3])) return;
      s.tasks.push(t);
      p.items.push(i);
      if (a === 'optional-start') executionStart(p, i, n, d);
      else {
        i.start = from;
        i.end = from + x[3];
      }
      reschedule(p, d === day() ? n : p.start, d);
      break;
    }
    case 'run-defer':
    case 'run-skip-step':
    case 'run-start':
    case 'run-next':
    case 'run-cancel':
    case 'run-pause': {
      let d = planDate(),
        p = getPlan(),
        i = p?.items.find((x) => x.id === id),
        n = nowMinutes();
      if (d !== day() || !i || i.status !== 'pending') return;
      if (a === 'run-start') {
        if (p.items.some((x) => x.run && x.status === 'pending')) {
          alert('Termina o detén primero la actividad en curso.');
          return;
        }
        if (i.kind === 'fixed' && !isAutoWork(s.tasks.find((t) => t.id === i.taskId)) && n < i.at) {
          alert('Este compromiso tiene una hora fija.');
          return;
        }
        let end = n + executionSteps(i, d).reduce((a, x) => a + x.mins, 0),
          conflict = executionConflict(p, i, n, end, d);
        if (
          conflict &&
          !confirm(
            '⚠ Coincide con un compromiso fijo. Se conservará su horario. ¿Empezar igualmente?'
          )
        )
          return;
        if (!executionStart(p, i, n, d)) return;
      } else if (a === 'run-pause') {
        if (!i.run) return;
        if (i.run.pausedAt != null) resumeRun(i, n);
        else pauseRun(i, n);
      } else if (a === 'run-defer' || a === 'run-skip-step') {
        if (!deferRoutineStep(p, i, n, d, a === 'run-skip-step')) return;
      } else if (a === 'run-next') {
        if (!i.run) return;
        executionAdvance(p, i, n, d);
      } else {
        if (!i.run || !confirm('¿Detener sin completar? Se conservará la misión pendiente.'))
          return;
        delete i.run;
      }
      reschedule(p, n, d);
      break;
    }
    case 'plan-adjust':
    case 'plan-done':
    case 'plan-more':
    case 'plan-less':
    case 'plan-restore':
    case 'plan-undo':
    case 'plan-skip': {
      let p = getPlan(),
        i = p?.items.find((i) => i.id === id);
      if (!p) return;
      if (
        a !== 'plan-adjust' &&
        (!i ||
          i.status !== (a === 'plan-restore' ? 'skipped' : a === 'plan-undo' ? 'done' : 'pending'))
      )
        return;
      if (a === 'plan-restore' || a === 'plan-undo') {
        i.status = 'pending';
        delete i.deferUntil;
        if (a === 'plan-restore') {
          p.items = p.items.filter((x) => x !== i);
          p.items.push(i);
        }
        let task = s.tasks.find((t) => t.id === i.taskId);
        if (task && a === 'plan-undo') {
          task.done = false;
          task.doneDate = null;
        }
      }
      if (a === 'plan-done' && planDate() > day()) {
        alert('No puedes completar una actividad futura.');
        return;
      }
      if (a === 'plan-done') {
        let t0 = s.tasks.find((t) => t.id === i.taskId);
        if (
          ['tender-la-ropa', 'recoger-la-ropa-seca'].includes(t0?.optionalKey) &&
          !laundryReady([t0.optionalKey], planDate(), nowMinutes())
        ) {
          alert('El ciclo de lavado o secado todavía no ha terminado.');
          return;
        }
        if (i.run) {
          alert('Finaliza los pasos de la actividad en curso.');
          return;
        }
        i.status = 'done';
        i.unscheduled = false;
        if (workTask(i) && !i.run && i.kind !== 'fixed') {
          let raw = prompt('Minutos realmente trabajados', String(i.duration));
          if (raw === null) {
            i.status = 'pending';
            return;
          }
          let mins = Number(raw);
          if (!Number.isInteger(mins) || mins < 1 || mins > 720) {
            i.status = 'pending';
            alert('Indica minutos válidos');
            return;
          }
          i.end = nowMinutes();
          i.start = Math.max(0, i.end - mins);
        } else if (i.kind !== 'fixed') {
          i.end = nowMinutes();
          i.start = Math.min(i.start ?? i.end, i.end);
        }
        let t = s.tasks.find((t) => t.id === i.taskId);
        if (t) {
          t.done = true;
          t.doneDate = planDate();
        }
      }
      if (i?.kind === 'fixed' && ['plan-more', 'plan-less', 'plan-skip'].includes(a)) {
        alert('Modifica el compromiso fijo desde Horario.');
        return;
      }
      if (a === 'plan-more') i.duration = Math.min(1440, i.duration + 5);
      if (a === 'plan-less') {
        let t = s.tasks.find((t) => t.id === i.taskId),
          l = dayPreferences(planDate()),
          min = t?.routineKey?.endsWith(':gym')
            ? (l.gymOut ?? 20) + (l.gymBack ?? 20) + (l.gymDress ?? 10) + 5
            : 5;
        i.duration = Math.max(min, i.duration - 5);
      }
      if (a === 'plan-skip') {
        if (i.run) {
          alert('Finaliza o detén primero la actividad en curso.');
          return;
        }
        if (isAutoWork(s.tasks.find((t) => t.id === i.taskId))) {
          let n = planDate() === day() ? nowMinutes() : Math.max(p.start, i.start);
          let choice = Number(b.dataset.defer || 20);
          if (![10, 15, 20, 30].includes(choice)) return;
          p.deferWorkUntil = Math.max(
            p.deferWorkUntil || 0,
            workPauseUntil(p, Math.max(n, i.start || n), choice)
          );
          p.items = p.items.filter((x) => x.id !== i.id);
          s.tasks = s.tasks.filter((t) => t.id !== i.taskId);
        } else {
          let t = s.tasks.find((t) => t.id === i.taskId);
          let base = Math.max(planDate() === day() ? nowMinutes() : p.start, i.start || 0);
          i.deferUntil = base + 60;
          if (t?.autoGap) {
            delete t.autoGap;
            t.keepDate = true;
            i.kind = t.kind = 'flex';
          }
          i.status = 'pending';
          i.unscheduled = true;
        }
      }
      reschedule(p, planNow());
      break;
    }
    case 'task-toggle': {
      if (!t) return;
      if (
        !t.done &&
        ((t.date && t.date > day()) ||
          Object.entries(s.plans || {}).some(
            ([d, p]) => d > day() && p.items.some((i) => i.taskId === t.id)
          ))
      ) {
        alert('Esta misión está programada para otro día.');
        return;
      }
      t.done = !t.done;
      t.doneDate = t.done ? day() : null;
      let entry = Object.entries(s.plans || {}).find(([d, p]) =>
          p.items.some((i) => i.taskId === t.id)
        ),
        p = entry?.[1];
      if (p) {
        let i = p.items.find((i) => i.taskId === t.id);
        if (i) {
          i.status = t.done ? 'done' : 'pending';
          if (t.done) {
            if (i.kind !== 'fixed') {
              i.end = entry[0] === day() ? nowMinutes() : i.end;
              i.start = Math.min(i.start ?? i.end, i.end);
            }
            i.unscheduled = false;
          }
          reschedule(p, entry[0] === day() ? nowMinutes() : p.start, entry[0]);
        }
      }
      break;
    }
    case 'task-edit':
    case 'task-timing':
      if (t && !t.done) openMissionEditor(t);
      return;
    case 'mission-edit-cancel':
      document.getElementById('mission-editor-dialog')?.close();
      return;
    case 'priority':
      if (!t.priority && s.tasks.filter((t) => t.priority && !t.done).length >= 3) {
        alert('Ya tienes tres prioridades pendientes.');
        return;
      }
      t.priority = !t.priority;
      break;
    case 'habit-edit': {
      if (!h) return;
      let name = prompt('Nombre', h.name);
      if (name === null || !name.trim()) return;
      let cat = prompt('Categoría: ' + cats.join(', '), h.cat);
      if (cat === null || !cats.includes(cat)) return;
      let raw = prompt('Días por semana (1-7)', h.target);
      if (raw === null) return;
      let target = Number(raw);
      if (!Number.isInteger(target) || target < 1 || target > 7) return;
      Object.assign(h, { name: name.trim(), cat, target });
      break;
    }
    case 'habit-week-prev':
      habitWeekOffset--;
      render();
      return;
    case 'habit-week-next':
      habitWeekOffset = Math.min(0, habitWeekOffset + 1);
      render();
      return;
    case 'habit-day': {
      let d = b.dataset.date;
      if (!h || d > day()) return;
      if (s.tasks.some((t) => t.done && t.habitId === h.id && t.doneDate === d)) {
        alert('Registro vinculado a una misión completada.');
        return;
      }
      h.days = h.days.includes(d) ? h.days.filter((x) => x !== d) : [...h.days, d];
      break;
    }
    case 'habit-toggle':
      if (s.tasks.some((t) => t.done && t.habitId === h.id && t.doneDate === day())) {
        alert(
          'Este hábito se ha registrado al completar una misión. Deshaz la misión para cambiarlo.'
        );
        render();
        return;
      }
      h.days = h.days.includes(day()) ? h.days.filter((d) => d !== day()) : [...h.days, day()];
      break;
    case 'goal-toggle':
      g.done = !g.done;
      g.doneDate = g.done ? day() : null;
      break;
    case 'step-toggle': {
      let m = g.steps.find((m) => m.id === b.dataset.step);
      m.done = !m.done;
      break;
    }
    case 'step-delete':
      if (!confirm('¿Eliminar este hito?')) return;
      g.steps = g.steps.filter((m) => m.id !== b.dataset.step);
      break;
    case 'task-delete':
    case 'habit-delete':
    case 'goal-delete':
    case 'reward-delete': {
      if (a === 'task-delete' && isPetFeeding(t)) {
        alert('La alimentación es obligatoria. Edita su horario.');
        return;
      }
      if (!confirm('¿Eliminar este elemento? Se perderán sus registros y puntos asociados.'))
        return;
      let k = {
        'task-delete': 'tasks',
        'habit-delete': 'habits',
        'goal-delete': 'goals',
        'reward-delete': 'rewards',
      }[a];
      s[k] = s[k].filter((i) => i.id !== id);
      if (a === 'task-delete') {
        if (t?.routineKey) (s.routineOmissions ??= []).push(t.routineKey);
        for (const p of Object.values(s.plans || {}))
          p.items = p.items.filter((i) => i.taskId !== id);
      }
      break;
    }
    case 'redeem':
      if (coins() < r.cost) return;
      if (!confirm('¿Canjear ' + r.name + ' por ' + r.cost + ' monedas?')) return;
      s.redemptions.push({ name: r.name, cost: r.cost, date: day() });
      break;
    case 'export': {
      let url = URL.createObjectURL(
          new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' })
        ),
        link = document.createElement('a');
      link.href = url;
      link.download = 'mi-aventura-' + day() + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    case 'import':
      $('file').click();
      return;
    case 'reset':
      if (prompt('Esta acción borra todos los datos. Escribe BORRAR para confirmar.') !== 'BORRAR')
        return;
      s = fresh();
      break;
    default:
      return;
  }
  save();
});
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
function valid(v) {
  v = repairState(v);
  const str = (x) => typeof x === 'string',
    num = (x) => Number.isFinite(x),
    base = (x) => x && str(x.id) && str(x.name),
    date = (x) => str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x),
    bool = (x) => typeof x === 'boolean';
  return (
    v &&
    (!v.plans ||
      (typeof v.plans === 'object' &&
        Object.values(v.plans).every(
          (p) =>
            p &&
            num(p.start) &&
            num(p.end) &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i &&
                str(i.id) &&
                str(i.name) &&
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
document.addEventListener('input', (e) => {
  if (e.target.matches('[data-library-search]')) {
    librarySearch = e.target.value;
    refreshLibraryList();
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.matches('[data-assistant-category]')) {
    assistantCategory = e.target.value;
    render();
    return;
  }
  if (e.target.matches('[data-library-filter]')) {
    let k = e.target.dataset.libraryFilter;
    if (k === 'category') libraryCategory = e.target.value;
    if (k === 'state') libraryState = e.target.value;
    if (k === 'moment') libraryMoment = e.target.value;
    refreshLibraryList();
    return;
  }
  if (e.target.id === 'agenda-date') {
    if (e.target.value) {
      agendaDate = e.target.value;
      render();
    }
    return;
  }
  if (e.target.matches('[data-kind]')) {
    let f = e.target.form;
    f.querySelector('.fixed-fields').hidden = e.target.value !== 'fixed';
    f.querySelector('.window-fields').hidden = e.target.value !== 'window';
    return;
  }
  if (e.target.matches('[data-duration]')) {
    e.target.form.querySelector('.custom-duration').hidden = e.target.value !== 'custom';
    return;
  }
  if (e.target.id === 'available') {
    available = Number(e.target.value);
    render();
    return;
  }
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  try {
    let v = JSON.parse(await e.target.files[0].text());
    if (!valid(v)) throw Error('Formato incompatible');
    if (confirm('¿Sustituir los datos actuales por la copia?')) {
      s = v;
      save();
    }
  } catch (err) {
    alert('No se pudo importar: ' + err.message);
  }
  e.target.value = '';
});
if (!valid(s)) s = fresh();
render();
