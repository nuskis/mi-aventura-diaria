'use strict';
// Búsqueda, localización y edición de misiones.
let lastAddedMission = '',
  missionSearch = '';
function openMissionEditor(t) {
  let loc = missionLocation(t);
  if (loc.i?.run) {
    alert('Finaliza o detén la actividad en curso antes de editarla.');
    return;
  }
  if (isAutoWork(t)) {
    alert(
      'Los bloques automáticos se configuran en Más → Rutina y jornada laboral. Puedes aplazarlos desde el horario.'
    );
    return;
  }
  let dialog = document.getElementById('mission-editor-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'mission-editor-dialog';
    document.body.append(dialog);
  }
  dialog.innerHTML =
    '<form data-form="mission-edit" data-id="' +
    esc(t.id) +
    '"><h2>Editar misión</h2><label>Nombre<input name="name" required maxlength="160" value="' +
    esc(t.name) +
    '"></label><label>Fecha<input type="date" name="date" min="' +
    day() +
    '" value="' +
    (loc.d < day() ? day() : loc.d) +
    '" required ' +
    (t.routineKey ? 'readonly' : '') +
    '></label><label>Área<select name="cat">' +
    opts([...cats, 'Trabajo'], isWorkMeeting(t) ? 'Trabajo' : t.cat) +
    '</select></label><label>Duración (hh:mm)<input name="duration" type="text" maxlength="5" ' +
    'pattern="[0-9]{1,2}:[0-5][0-9]" placeholder="00:30" value="' +
    clock(t.mins) +
    '" required></label>' +
    timingFields(t) +
    '<label class="wish-check"><input type="checkbox" name="priority" ' +
    (t.priority ? 'checked' : '') +
    '><span>Prioritaria</span></label><small class="muted">La fecha elegida se conserva aunque no haya hueco. Las citas fijas no se desplazan.</small><div class="actions"><button type="button" data-action="mission-edit-cancel">Cancelar</button><button class="primary">Guardar y reajustar</button></div></form>';
  if (!dialog.open) dialog.showModal();
}
function rescheduleMissionPriority(task) {
  const date = day();
  const currentOrFuture = Object.entries(s.plans || {}).find(([d, plan]) =>
    d >= date && plan.items.some((item) => item.taskId === task.id));
  const target = currentOrFuture?.[0] ?? (task.date > date ? task.date : date);
  const plan = currentOrFuture?.[1] ||
    (task.priority && eligibleTask(task, target) ? getOrCreateDayPlan(target) : null);
  if (!plan) return;
  if (!plan.items.some((item) => item.taskId === task.id)) plan.items.push(planItem(task));
  reschedule(plan, target === date ? nowMinutes() : plan.start, target);
}

function parseMissionDuration(value) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value || '');
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

function applyMissionEdit(t, v) {
  if (!t || t.done || isAutoWork(t)) return 'No se puede editar esta misión.';
  let loc = missionLocation(t),
    d = v.date,
    mins = parseMissionDuration(v.duration),
    name = (v.name || '').trim();
  if (loc.i?.run) return 'La actividad está en curso.';
  if (!Number.isInteger(mins) || mins < 1 || mins > 1440)
    return 'Indica la duración en horas:minutos, entre 00:01 y 24:00.';
  if (
    !name ||
    name.length > 160 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
    d < day() ||
    ![...cats, 'Trabajo'].includes(v.cat)
  )
    return 'Revisa nombre, fecha y área.';
  if (t.routineKey && d !== loc.d) return 'Las rutinas deben conservar su fecha.';
  let timing = readTiming(v, mins);
  if (!timing) return 'Revisa el tipo de horario y la franja.';
  if (v.cat === 'Trabajo' && timing.kind !== 'fixed')
    return 'Una reunión laboral necesita una hora fija.';
  if (timing.kind === 'fixed' && fixedConflict(d, timing.at, mins, t.id))
    return 'Coincide con otro compromiso fijo.';
  let source = s.plans?.[loc.d],
    old = loc.i;
  if (old && old.status === 'done') return 'La misión está completada.';
  const editedTiming = timing.kind !== t.kind ||
    (timing.kind === 'window' && (timing.from !== t.from || timing.to !== t.to)) ||
    (timing.kind === 'fixed' && timing.at !== t.at);
  if (editedTiming) delete t.autoGap;
  else if (v.priority && t.autoGap && t.kind === 'window' && t.to - t.from === t.mins) {
    timing = { kind: 'flex', at: undefined, from: undefined, to: undefined };
    delete t.autoGap;
  }
  let affected = new Set();
  for (let [date, p] of Object.entries(s.plans || {})) {
    if (p.items.some((i) => i.taskId === t.id)) {
      p.items = p.items.filter((i) => i.taskId !== t.id);
      affected.add(date);
    }
  }
  Object.assign(t, {
    name,
    cat: v.cat,
    mins,
    date: d,
    priority: !!v.priority,
    workMeeting: v.cat === 'Trabajo',
    noReward: v.cat === 'Trabajo',
    keepDate: true,
    ...timing,
  });
  if (isPetFeeding(t)) t.petTimeOverride = true;
  let p = s.plans?.[d];
  if (!p) {
    let l = dayPreferences(d);
    p = { start: parseClock(l.wake), end: parseClock(l.end), items: [] };
    (s.plans ??= {})[d] = p;
  }
  let i = old
    ? { ...old, name, duration: mins, status: 'pending', unscheduled: false, ...timing }
    : planItem(t);
  delete i.movedFrom;
  delete i.run;
  p.items.push(i);
  affected.add(d);
  for (let date of affected) {
    let q = s.plans[date];
    reschedule(q, date === day() ? nowMinutes() : q.start, date);
  }
  lastAddedMission = t.id;
  return null;
}
function missionLocation(t) {
  for (const [d, p] of Object.entries(s.plans || {})) {
    let i = p.items.find((i) => i.taskId === t.id);
    if (i)
      return {
        d,
        i,
        label:
          spanishDate(d) +
          ' · ' +
          (i.status === 'done'
            ? 'Completada'
            : i.status === 'skipped'
              ? 'Aplazada'
              : i.unscheduled
                ? 'Sin hueco'
                : clock(i.start) + '–' + clock(i.end)),
      };
  }
  return {
    d: t.date || day(),
    label: t.done ? 'Completada' : 'Sin programar · ' + spanishDate(t.date || day()),
  };
}
function missionSearchResults(query) {
  const words = libraryNormalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const found = s.tasks.filter((task) => {
    if (isAutoWork(task) || task.routineKey || task.treadmillSession) return false;
    const name = libraryNormalize(task.name);
    return words.every((word) => name.includes(word));
  }).reverse();
  if (!found.length) return '<p role="status">No hay coincidencias.</p>';
  return found.slice(0, 60).map((task) => {
    const location = missionLocation(task);
    return `<button type="button" class="mission-search-result" data-action="mission-preview" data-id="${esc(task.id)}">
      <span><strong>${esc(task.name)}</strong><small>${esc(location.label)}</small></span>
      <span aria-hidden="true">›</span>
    </button>`;
  }).join('') + (found.length > 60 ? '<p>Acota la búsqueda para ver más resultados.</p>' : '');
}

function openMissionPreview(task) {
  const { d, i: item, label } = missionLocation(task);
  let actions = '';
  if (d === day() && item?.status === 'pending' && !item.reservationOnly) {
    if (item.run) {
      actions = '<button data-action="mission-preview-today">Ir a la actividad en curso</button>';
    } else {
      const occupied = s.plans[d].items.some((entry) => entry.run && entry.status === 'pending');
      const early = item.kind === 'fixed' && !item.outing && nowMinutes() < item.at;
      const blocked = continuationBlocker(item) || !laundryTaskReady(task, d, nowMinutes());
      const start = occupied || early || blocked ? '' : executionButtons(item, d);
      const done = blocked ? '' : `<button data-action="plan-done" data-id="${esc(item.id)}">Hecho</button>`;
      const move = canMoveActivityTomorrow(item) ? nextDayActivityButton(item, 'Pasar a mañana') : '';
      actions = start + done + move;
    }
  }
  const dialog = recoveryDialog('mission-preview-dialog', `
    <h2 id="mission-preview-title">${esc(task.name)}</h2>
    <p>${esc(label)}</p>
    <div class="actions">
      ${actions}
      <button data-action="mission-locate" data-id="${esc(task.id)}">Ver en Agenda</button>
    </div>
    <form method="dialog"><button autofocus>Cerrar</button></form>
  `);
  dialog.setAttribute('aria-labelledby', 'mission-preview-title');
  dialog.onclick = (event) => {
    if (event.target.closest('button[data-action]')) dialog.close();
  };
}

function missionFinder() {
  const saved = s.tasks.find((task) => task.id === lastAddedMission);
  const notice = saved ? `<div class="notice" role="status">
    <strong>✓ Misión guardada</strong>
    <div class="row"><div class="grow"><strong>${esc(saved.name)}</strong><br>
      <small>${esc(missionLocation(saved).label)}</small></div>
      <button data-action="mission-locate" data-id="${esc(saved.id)}">Ver</button>
    </div>
    <button data-action="mission-dismiss">Cerrar aviso</button>
  </div>` : '';
  return notice + `<details class="fold mission-finder"><summary>Buscar misiones</summary>
    <input type="search" aria-label="Nombre de la misión" placeholder="Nombre de la misión"
      autocomplete="off" data-mission-search value="${esc(missionSearch)}">
    <div class="mission-search-results">${missionSearchResults(missionSearch)}</div>
  </details>`;
}

// Retira propuestas pendientes sin alterar ejecuciones, registros ni puntos.
function optionalActivityHidden(task) {
  return !!task?.optionalKey && !!s.optionalDisabled?.includes(task.optionalKey) &&
    !Object.hasOwn(laundryDependencies, task.optionalKey);
}

function retirementAction(task) {
  if (!task || task.done || task.routineKey || task.outing || task.habitId ||
      isPetFeeding(task) || task.continuation || task.carryContinuation ||
      s.tasks.some((other) => !other.done && other.continuation?.after === task.id) ||
      Object.values(s.plans || {}).some((plan) =>
        plan.items.some((item) => item.taskId === task.id && (item.run || item.status === 'done'))))
    return '';
  if (!task.optionalKey) return 'task-delete';
  const activity = baseActivityCatalog().find(([key]) => key === task.optionalKey);
  return activity && activity[4] !== 'conditional' ? 'activity-hide' : '';
}

function retirementButton(task) {
  const action = retirementAction(task);
  if (!action) return '';
  return '<button data-action="' + action + '" data-id="' + esc(task.id) + '">' +
    (action === 'activity-hide' ? 'No volver a proponer' : 'Eliminar misión') + '</button>';
}

function replanAffectedMissions(matches) {
  for (const [date, plan] of Object.entries(s.plans || {})) {
    if (date < day()) continue;
    const kept = plan.items.filter((item) => item.status !== 'pending' || item.run || !matches(item));
    if (kept.length === plan.items.length) continue;
    plan.items = kept;
    reschedule(plan, date === day() ? nowMinutes() : plan.start, date, false);
  }
}

function hideOptionalActivity(key) {
  if (!(s.optionalDisabled ??= []).includes(key)) s.optionalDisabled.push(key);
  replanAffectedMissions((item) => s.tasks.some((task) => task.id === item.taskId &&
    task.optionalKey === key && !task.done && !task.routineKey && !isPetFeeding(task)));
}

// Una misión se traslada con su identidad para conservar dependencias y avance.
function canMoveActivityTomorrow(item) {
  const task = s.tasks.find((task) => task.id === item?.taskId);
  return Boolean(task && item.status === 'pending' && item.kind !== 'fixed' &&
    !item.reservationOnly && !task.ventilationSource && !task.mealPreparationFor && !mandatoryActivity(item) && !isAutoWork(task));
}

function nextDayActivityButton(item, label = 'Mañana') {
  const task = s.tasks.find((task) => task.id === item.taskId);
  if (!task || item.reservationOnly || isAutoWork(task)) return '';
  if (!canMoveActivityTomorrow(item)) {
    if (item.outing) return outingButton(item.outing);
    if (item.kind === 'fixed' || mandatoryActivity(item) ||
        task.ventilationSource) {
      return '<button data-action="task-edit" data-id="' + esc(item.taskId) + '">Cambiar hora</button>';
    }
    return '';
  }
  return '<button data-action="plan-tomorrow" data-id="' + esc(item.id) + '">' +
    (item.run ? 'Guardar lo hecho y seguir mañana' : esc(label)) + '</button>';
}

// No volver a sugerir hoy una actividad trasladada expresamente de fecha.
function dismissOptionalForDate(key,date) {
  const keys=((s.autoGapDismissed ??= {})[date] ??= []);
  if (!keys.includes(key)) keys.push(key);
}

function moveActivityTomorrow(plan, item, date) {
  if (!canMoveActivityTomorrow(item) || date < day() || (item.run && date !== day())) return false;
  const task = s.tasks.find((task) => task.id === item.taskId);
  const targetDate = datePlus(date, 1);
  const routineKey = task.routineKey &&
    'routine:' + targetDate + ':' + task.routineKey.split(':').at(-1);
  const target = s.plans?.[targetDate];
  if (target?.closedAt != null) {
    alert('El día de mañana está cerrado. Se conserva la actividad de hoy.');
    return false;
  }
  let existing = routineKey && s.tasks.find((entry) => entry.routineKey === routineKey);
  if (!routineKey && task.optionalKey) {
    const context = task.optionalContext || dayPreferences(date).context;
    const matches = s.tasks.filter(t => t.date === targetDate && !t.routineKey &&
      t.optionalKey === task.optionalKey && (task.cat !== 'Casa' ||
        (t.optionalContext || dayPreferences(targetDate).context) === context));
    existing = matches[0];
    // Solo sustituir una propuesta generada sin trabajo registrado.
    if (existing && (matches.length > 1 || !existing.autoGap || existing.keepDate ||
        existing.priority || existing.carryContinuation || existing.continuation || existing.done ||
        target?.items.some(i => i.taskId === existing.id &&
          (i.run || i.status !== 'pending' || i.actualSteps?.length || i.actualPauses?.length)))) {
      alert('Esta actividad ya está en la agenda de mañana. Se conservan ambas fechas.');
      return false;
    }
  }
  if (existing && (existing.done || existing.continuation ||
      target?.items.some((entry) => entry.taskId === existing.id &&
        (entry.run || entry.status !== 'pending')))) {
    alert('⚠️ La rutina de mañana ya tiene actividad registrada. Se conserva el plan actual.');
    return false;
  }
  const autoGap = task.autoGap;
  const started = Boolean(item.run || task.continuation || item.actualSteps?.length);
  if (item.run) {
    const steps = remainingProgressSteps(item, date);
    const minutes = Math.min(720, Math.max(steps.length, executionEnd(item, nowMinutes()) - nowMinutes()));
    if (!saveContinuation(plan, item, date, minutes, null)) return false;
  }

  if (task.routineKey) {
    (s.routineOmissions ??= []).push(task.routineKey);
    task.routineKey = routineKey;
  }
  if (existing) {
    s.tasks = s.tasks.filter((entry) => entry !== existing);
    if (target) target.items = target.items.filter((entry) => entry.taskId !== existing.id);
    for (const dependent of s.tasks) {
      if (dependent.continuation?.after === existing.id) dependent.continuation.after = task.id;
    }
  }
  if (task.optionalKey) dismissOptionalForDate(task.optionalKey,date);
  if (autoGap && task.optionalKey) {
    item.kind = task.kind = 'flex';
    delete task.from;
    delete task.to;
    delete item.from;
    delete item.to;
  }
  if (task.cat==='Casa' && !task.routineKey) {
    task.optionalContext??=dayPreferences(date).context;
    if (started) task.carryContinuation=true;
    else {
      task.keepDate=true;
      task.postponedHome=true;
    }
  }
  task.date = targetDate;
  delete task.autoGap;
  delete item.deferUntil;
  delete item.needsDecision;
  delete item.bedMakingCovered;
  delete item.showerCovered;
  plan.items = plan.items.filter((entry) => entry !== item);
  const next = target || getOrCreateDayPlan(targetDate);
  if (task.laundryFollowup && item.kind === 'window') {
    // La franja anterior pertenecía al día de recogida. La dependencia sigue vigente.
    task.from = item.from = next.start;
    task.to = item.to = next.end;
  }
  next.items.push({ ...item, movedFrom: date });
  reschedule(next, next.start, targetDate);
  reschedule(plan, date === day() ? nowMinutes() : plan.start, date);
  return true;
}


// Las decisiones pendientes de fechas anteriores se muestran sin mover sus misiones.
function pastManualConflicts(date) {
  const tasks = new Map(s.tasks.map(task => [task.id,task]));
  return Object.entries(s.plans || {}).filter(([d]) => d < date).flatMap(([d,plan]) =>
    plan.items.filter(item => item.needsDecision && item.unscheduled && item.status==='pending' &&
      !item.run && manualConflictTask(item,tasks.get(item.taskId)) && !tasks.get(item.taskId).done)
      .map(item => ({date:d,plan,item,task:tasks.get(item.taskId)})));
}

function resolvePastManualConflict(date, id, action) {
  const today=day();
  const entry=pastManualConflicts(today).find(x => x.date===date && x.item.id===id);
  if (!entry || !['today','omit'].includes(action) || s.plans?.[today]?.closedAt != null) return false;
  const {plan,item,task}=entry;
  if (action==='omit') {
    item.status='skipped';
    task.conflictOmittedThrough=today;
    delete item.needsDecision;
    return true;
  }
  const next=getOrCreateDayPlan(today);
  if (next.items.some(row=>row.taskId===task.id)) return false;
  // Se conserva la identidad, duración, franja y progreso; no se presume realizada.
  plan.items=plan.items.filter(row=>row!==item);
  task.date=today;
  delete item.needsDecision;
  delete item.deferUntil;
  next.items.push({...item,movedFrom:date});
  reschedule(next,nowMinutes(),today);
  return true;
}
