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
