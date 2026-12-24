'use strict';
// ===== EJECUCIÓN Y TEMPORIZADORES
// Registra pasos, pausas y tiempos reales; el plan se adapta a la ejecución.
// Pasos que requieren estar en la vivienda habitual, no autocuidado portátil.
function homeRoutineStep(name) {
  return /ventan|ventilar|persianas|hacer la cama|agua de los animales|arenero/i.test(name);
}
function adaptableTravelRoutine(task,item) {
  return ['morning','night'].includes(task?.routineKey?.split(':').at(-1))&&
    !task.continuation&&!task.manualMinutes&&!item.run&&!item.actualSteps?.length&&!item.actualPauses?.length;
}
function executionSteps(i, d) {
  let t = s.tasks.find((t) => t.id === i.taskId),
    l = dayPreferences(d);
  const filterShower = (steps) => i.showerCovered
    ? steps.filter((step) => step.name !== 'Ducharme')
    : steps;
  if (t?.continuation?.steps) return filterShower(t.continuation.steps);
  if(t?.optionalKey==='cambiar-la-arena-completamente') return litterChangeSteps(i.duration);
  if(/^routine:.*:pet[12]$/.test(t?.routineKey||'')) return [{name:'Servir comida húmeda',mins:Math.max(1,i.duration-2)},{name:'Limpiar los cuencos de comida húmeda',mins:2}];
  if(t?.optionalKey==='cambiar-las-sabanas' && typeof sheetChangeSteps==='function') {
    const include=mattressDue(d);
    const base=s.activityPrefs?.['cambiar-las-sabanas']?.mins??20;
    return sheetChangeSteps(include?Math.max(i.duration,base+10):i.duration,include);
  }
  if (t?.shoppingMinutes) {
    const { review = 0, out, shop, back } = t.shoppingMinutes;
    if (review + out + shop + back === i.duration) return [
      { name: shoppingReviewName, mins: review },
      { name: 'Ir a la tienda', mins: out },
      { name: 'Hacer la compra', mins: shop },
      { name: 'Volver', mins: back },
    ].filter((step) => step.mins > 0);
  }
  let key = t?.routineKey?.split(':').at(-1);
  if (['morning', 'night', 'shower', 'polecare'].includes(key))
    return filterShower(routineSteps(key, d).map(([name, mins]) => ({ name, mins })))
      .filter((step) => !i.bedMakingCovered || step.name !== 'Hacer la cama')
      .filter(step=>!i.travelPersonalRoutine||!homeRoutineStep(step.name));
  if (key !== 'gym') return [{ name: i.name, mins: i.duration }];
  let a = l.gymDress ?? 10,
    b = l.gymOut ?? 20,
    c = l.gymBack ?? 20;
  return [
    { name: 'Vestirme y preparar bolsa', mins: a },
    { name: 'Desplazamiento al gimnasio', mins: b },
    { name: 'Entrenamiento', mins: Math.max(5, i.duration - a - b - c) },
    { name: 'Regreso a casa', mins: c },
  ].filter((x) => x.mins > 0);
}
function pauseMinutes(pauses, a, b) {
  return (pauses || []).reduce(
    (sum, p) => sum + Math.max(0, Math.min(b, p.end ?? b) - Math.max(a, p.start)),
    0
  );
}
function runDeadline(r) {
  return (
    r.stepStart +
    r.steps[r.index].mins +
    pauseMinutes(r.pauses, r.stepStart, r.pausedAt ?? Infinity)
  );
}
function executionEnd(i, n) {
  let r = i.run;
  if (!r) return i.end;
  let deadline = runDeadline(r) + (r.pausedAt != null ? Math.max(0, n - r.pausedAt) : 0);
  return Math.max(n, deadline) + r.steps.slice(r.index + 1).reduce((a, x) => a + x.mins, 0);
}
function pauseRun(i, n) {
  let r = i.run;
  if (!r || r.pausedAt != null) return false;
  r.pausedAt = n;
  (r.pauses ??= []).push({ start: n });
  return true;
}
function resumeRun(i, n) {
  let r = i.run;
  if (!r || r.pausedAt == null) return false;
  r.pauses.at(-1).end = Math.max(r.pausedAt, n);
  delete r.pausedAt;
  return true;
}
function netSpans(startMinute, endMinute, pauses) {
  const activeSpans = [];
  let cursor = startMinute;
  for (const pause of (pauses || []).slice().sort((x, y) => x.start - y.start)) {
    const start = Math.max(startMinute, pause.start);
    const end = Math.min(endMinute, pause.end ?? endMinute);
    if (end <= start) continue;
    if (start > cursor) activeSpans.push([cursor, start]);
    cursor = Math.max(cursor, end);
  }
  if (endMinute > cursor) activeSpans.push([cursor, endMinute]);
  return activeSpans;
}
function executionConflict(p, i, n, end, d) {
  return [
    ...googleBlocks(d),
    ...p.items
      .filter(
        (x) =>
          x !== i &&
          x.kind === 'fixed' &&
          !x.unscheduled &&
          x.status === 'pending' &&
          !isAutoWork(s.tasks.find((t) => t.id === x.taskId))
      )
      .map((x) => ({ start: x.at, end: x.at + x.duration })),
  ].find((x) => x.start < end && x.end > n);
}
function executionStart(p, i, n, d, preparedSteps) {
  if (p.closedAt != null) return false;
  if (continuationBlocker(i)) return false;
  let t = s.tasks.find((t) => t.id === i.taskId);
  if(typeof domesticLocationMismatch==='function'&&domesticLocationMismatch(t,d)){
    alert('⚠️ Esta tarea está pendiente para cuando vuelvas a '+t.optionalContext+'.');return false;
  }
  if(typeof textileReturnReady==='function'&&!textileReturnReady(t,d))return false;
  if(typeof treadmillMissionAllowed==='function'&&!treadmillMissionAllowed(t,d)) return false;
  if (typeof surfaceTaskReady === 'function' && !surfaceTaskReady(t, d)) {
    alert('⚠️ Antes debes preparar la superficie o zona correspondiente.');
    return false;
  }
  if (typeof floorTaskReady === 'function' && !floorTaskReady(t, d)) {
    alert('⚠️ Antes debes barrer o aspirar el suelo hoy.');
    return false;
  }
  if(typeof laundryStartAllowed==='function'&&!laundryStartAllowed(t,d,n)){alert('⚠️ No hay disponibilidad para atender esta lavadora al terminar.');return false;}
  if(typeof laundryPreparationAllowed==='function'&&!laundryPreparationAllowed(t,d)){alert('⚠️ No hay tendedero disponible.');return false;}
  if (!laundryTaskReady(t, d, n)) {
    alert('⚠️ Antes debe terminar la fase anterior de la colada en esta ubicación.');
    return false;
  }
  if (t?.optionalKey && cycleBound([t.optionalKey])) {
    alert('Este cuidado pertenece al ciclo de ducha.');
    return false;
  }
  if (i.run || p.items.some((x) => x.run && x.status === 'pending')) return false;
  // Reutilizar los mismos pasos con los que se comprobó el conflicto horario.
  let steps = preparedSteps ?? executionSteps(i,d);
  const leaving=typeof homeTravelCutoff==='function'&&adaptableTravelRoutine(t,i)?homeTravelCutoff(d):undefined;
  if(leaving!==undefined&&n+steps.reduce((sum,step)=>sum+step.mins,0)>leaving){
    steps=steps.filter(step=>!homeRoutineStep(step.name));
    i.travelPersonalRoutine=true;
  }
  if (!steps.length) return false;
  if(t?.treadmillMission==='remove' && treadmillOpen()?.treadmillPhase==='walking' && !treadmillAction('treadmill-stop')) return false;
  i.run = { started: n, stepStart: n, index: 0, steps, actual: [] };
  i.start = n;
  i.end = executionEnd(i, n);
  i.unscheduled = false;
  return true;
}
function canDeferRoutineStep(i) {
  let t = s.tasks.find((t) => t.id === i.taskId),
    step = i.run?.steps[i.run.index];
  return (
    !!step &&
    ['morning', 'night', 'shower'].includes(t?.routineKey?.split(':').at(-1)) &&
    !/ventan|ventilar|persianas|café|duchar|agua de los animales/i.test(step.name)
  );
}
function deferRoutineStep(p, i, n, d, skip) {
  if (!canDeferRoutineStep(i)) return false;
  let step = i.run.steps[i.run.index];
  if (!skip) {
    let t = {
      id: uid(),
      name: step.name,
      cat: /arenero|cama/i.test(step.name) ? 'Casa' : 'Organización',
      mins: step.mins,
      done: false,
      priority: false,
      date: d,
      kind: 'window',
      from: n,
      to: p.end,
      keepDate: true,
    };
    s.tasks.push(t);
    p.items.push(planItem(t));
  }
  executionAdvance(p, i, n, d);
  let actual = i.run?.actual || i.actualSteps;
  if (actual?.length) actual[actual.length - 1].outcome = skip ? 'skipped' : 'deferred';
  return true;
}
function executionAdvance(p, i, n, d) {
  let r = i.run;
  if (!r) return false;
  if (r.pausedAt != null) resumeRun(i, n);
  r.actual.push({ name: r.steps[r.index].name, start: r.stepStart, end: n });
  r.index++;
  if (r.index === r.steps.length) {
    const task=s.tasks.find(t=>t.id===i.taskId);
    if(typeof confirmLaundryCompletion==='function'&&!confirmLaundryCompletion(task,d)){r.index--;r.actual.pop();return false;}
    if(task?.treadmillMission && !completeTreadmillMission(task,d)) {r.index--;r.actual.pop();return false;}
    i.actualSteps = r.actual;
    if (typeof retainRoomSteps==='function') retainRoomSteps(p,i,d);
    i.actualPauses = r.pauses || [];
    i.status = 'done';
    i.end = n;
    i.start = r.started;
    delete i.run;
    if (task) {
      task.done = true;
      task.doneDate = d;
      if(typeof recordFoodConsumption==='function')recordFoodConsumption(task,i,d);
      if(task.optionalKey==='cambiar-las-sabanas'&&i.actualSteps.some(step=>step.name==='Aspirar el colchón sin sábanas'&&!step.outcome)) task.mattressVacuumed=true;
    }
    return true;
  }
  r.stepStart = n;
  i.end = executionEnd(i, n);
  return false;
}
function countdownData(r, now) {
  let step = r.steps[r.index],
    deadline = runDeadline(r) * 60,
    remaining = deadline - (r.pausedAt != null ? r.pausedAt * 60 : now),
    abs = Math.floor(Math.abs(remaining)),
    fmt = (v) => String(v).padStart(2, '0'),
    label = fmt(Math.floor(abs / 60)) + ':' + fmt(abs % 60);
  return {
    remaining,
    label,
    finish: runDeadline(r),
    totalFinish: runDeadline(r) + r.steps.slice(r.index + 1).reduce((a, x) => a + x.mins, 0),
    progress: Math.max(0, Math.min(100, (1 - remaining / (step.mins * 60)) * 100)),
  };
}
function secondsToday() {
  let now = new Date();
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
}
function timerMarkup(i) {
  let c = countdownData(i.run, secondsToday());
  return (
    '<div class="run-clock" data-run-clock="' +
    esc(i.id) +
    '" style="--arc:' +
    c.progress +
    '%"><div class="arcane-dial" aria-hidden="true"><div class="dial-inner"><svg viewBox="0 0 64 64" fill="none"><path d="M19 11h26M19 53h26M22 12v8c0 8 10 10 10 12s-10 4-10 12v8M42 12v8c0 8-10 10-10 12s10 4 10 12v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M25 21h14l-7 9zM24 49l8-10 8 10z" fill="currentColor" opacity=".8"/><path d="M8 32h6M50 32h6M32 2v5M32 57v5" stroke="currentColor"/></svg></div></div><div class="run-clock-head"><div><small data-timer-label>' +
    (i.run.pausedAt != null
      ? 'En pausa'
      : c.remaining > 0
        ? 'Tiempo restante'
        : c.remaining === 0
          ? 'Tiempo previsto terminado'
          : 'Tiempo extra') +
    '</small><div class="run-countdown" data-timer-value>' +
    c.label +
    '</div></div><div class="run-end"><small>Fin previsto' +
    (i.run.steps.length > 1 ? ' del paso' : '') +
    '</small><strong data-timer-end>' +
    (i.run.pausedAt != null ? 'En pausa' : clock(c.finish)) +
    '</strong>' +
    (i.run.steps.length > 1
      ? '<small data-timer-total>' +
        (i.run.pausedAt != null
          ? 'Fin al reanudar'
          : 'Actividad completa: ' + clock(c.totalFinish)) +
        '</small>'
      : '') +
    '</div></div><progress data-timer-progress max="100" value="' +
    c.progress +
    '" aria-label="Progreso del tiempo previsto"></progress></div>'
  );
}
function updateRunClocks() {
  if (!ready) return;
  let p = s.plans?.[day()],
    n = secondsToday();
  for (const el of document.querySelectorAll('[data-run-clock]')) {
    let i = p?.items.find((i) => i.id === el.dataset.runClock && i.run);
    if (!i) continue;
    let c = countdownData(i.run, n);
    el.querySelector('[data-timer-value]').textContent = c.label;
    el.querySelector('[data-timer-label]').textContent =
      i.run.pausedAt != null
        ? 'En pausa'
        : c.remaining > 0
          ? 'Tiempo restante'
          : c.remaining === 0
            ? 'Tiempo previsto terminado'
            : 'Tiempo extra';
    el.querySelector('[data-timer-end]').textContent =
      i.run.pausedAt != null ? 'En pausa' : clock(c.finish);
    let total = el.querySelector('[data-timer-total]');
    if (total)
      total.textContent =
        i.run.pausedAt != null
          ? 'Fin al reanudar'
          : 'Actividad completa: ' +
            clock(Math.max(c.finish, Math.ceil(n / 60)) + c.totalFinish - c.finish);
    el.querySelector('[data-timer-progress]').value = c.progress;
    el.style.setProperty('--arc', c.progress + '%');
    el.classList.toggle('overdue', c.remaining <= 0 && i.run.pausedAt == null);
  }
}
function executionButtons(i, d, compact = false) {
  if (i.reservationOnly || d !== day() || i.status !== 'pending' || continuationBlocker(i)) return '';
  if (i.run) {
    let r = i.run;
    return (
      '<div class="run-controls">' +
      (r.steps.length > 1
        ? '<p><strong>' +
          esc(r.steps[r.index].name) +
          '</strong><br><small>Paso ' +
          (r.index + 1) +
          ' de ' +
          r.steps.length +
          '</small></p>'
        : '') +
      (r.steps[r.index].name === shoppingReviewName
        ? '<button data-tab="Compra">Abrir lista de la compra</button>' : '') +
      timerMarkup(i) +
      '<button data-action="run-pause" data-id="' +
      esc(i.id) +
      '">' +
      (r.pausedAt != null ? '▶ Reanudar' : 'Ⅱ Pausar') +
      '</button> <button class="primary" data-action="run-next" data-id="' +
      esc(i.id) +
      '">' +
      (r.index === r.steps.length - 1 ? 'Finalizar actividad' : compact ? 'Terminar paso' : '✓ ' + esc(r.steps[r.index].name)) +
      '</button>' +
      (compact ? '<details class="slot-more"><summary>Opciones</summary><div class="actions">' : ' ') +
      '<button data-action="run-cancel" data-id="' +
      esc(i.id) +
      '">Detener</button>' +
      (canDeferRoutineStep(i)
        ? ' <button data-action="run-defer" data-id="' +
          esc(i.id) +
          '">Aplazar paso</button> <button data-action="run-skip-step" data-id="' +
          esc(i.id) +
          '">Omitir hoy</button>'
        : '') +
      (compact ? continuationControls(i) +
        (canMoveActivityTomorrow(i) ? nextDayActivityButton(i) : '') + '</div></details>' : '') +
      '</div>'
    );
  }
  return (
    '<button class="primary" data-action="run-start" data-id="' +
    esc(i.id) +
    '">' +
    (i.unscheduled ? 'Empezar ahora (sin hueco)' : 'Empezar ahora') +
    '</button>'
  );
}


// Ajuste voluntario de una reunión terminada, sin preguntar durante el cierre normal.
function meetingResultControls(item,date) {
  if (date > day() || !isWorkMeeting(s.tasks.find(task=>task.id===item.taskId))) return '';
  if (item.meetingCanceled) return '<button data-action="meeting-uncancel" data-id="' +
    esc(item.id) + '">Deshacer cancelación</button>';
  if (item.status !== 'done') return '';
  return '<button data-action="meeting-adjust" data-id="' + esc(item.id) +
    '">Corregir duración</button><button data-action="meeting-cancel" data-id="' +
    esc(item.id) + '">Cancelar reunión</button>';
}
function adjustMeetingResult(item,date,minutes) {
  if (item.status !== 'done' || !isWorkMeeting(s.tasks.find(task=>task.id===item.taskId)) ||
      !Number.isInteger(minutes) || minutes < 1 || minutes > item.end ||
      item.end > (date===day()?nowMinutes():1440) || date>day()) return false;
  item.start = item.end - minutes;
  item.actualPauses = [];
  item.actualSteps = [{name:item.name,start:item.start,end:item.end}];
  return true;
}
