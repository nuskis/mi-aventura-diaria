'use strict';

function canRecordProgress(item) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  return item.status === 'pending' && item.kind !== 'fixed' && !!task &&
    !task.routineKey && !workTask(item) && !mandatoryActivity(item) &&
    !task.laundryStart && !task.laundryFollowup;
}

function continuationBlocker(item) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  if (!task?.continuation?.after) return null;
  const prerequisite = s.tasks.find((candidate) => candidate.id === task.continuation.after);
  return prerequisite?.done ? null : prerequisite || { name: task.continuation.afterName };
}

function continuationCandidates(plan, item) {
  return plan.items.filter((candidate) => {
    if (candidate === item || candidate.status !== 'pending') return false;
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

// Ofrece el vestidor como desbloqueo opcional cuando todavía no está en la jornada.
function missingDressingRoom(plan, item, date) {
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
  if (task?.optionalKey !== 'recoger-objetos-dormitorio' || dayPreferences(date).context !== 'Valladolid')
    return null;
  const key = 'recoger-objetos-vestidor';
  if (plan.items.some((candidate) =>
    s.tasks.some((entry) => entry.id === candidate.taskId && entry.optionalKey === key))) return null;
  return activityCatalog(date).find(([id]) => id === key);
}

function saveContinuation(plan, item, date, minutes, after) {
  if (!canRecordProgress(item) || !Number.isInteger(minutes) || minutes < 1 || minutes > 720)
    return false;
  const task = s.tasks.find((candidate) => candidate.id === item.taskId);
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
  const elapsed = item.run ? Math.max(0, n - item.run.started - pauseMinutes(item.run.pauses, item.run.started, n)) : null;
  const records = task.continuation?.records || [];
  task.continuation = {
    records: continuationBlocker(item) ? records : [...records, { date, at: n, elapsed }],
    after: prerequisite?.id || null,
    afterName: prerequisite?.name || '',
  };
  task.mins = item.duration = minutes;
  if (task.autoGap) {
    delete task.autoGap;
    task.kind = item.kind = 'flex';
  }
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
  const preferred = (candidate) => task.optionalKey === 'recoger-objetos-dormitorio' &&
    s.tasks.some((entry) => entry.id === candidate.taskId && entry.optionalKey === 'recoger-objetos-vestidor');
  candidates.sort((a, b) => Number(preferred(b)) - Number(preferred(a)));
  const current = task.continuation?.after;
  const option = (id, name) => '<option value="' + esc(id) + '"' +
    (current === id ? ' selected' : '') + '>' + esc(name) + '</option>';
  const special = missingDressingRoom(plan, item, date);
  recoveryDialog('continuation-editor',
    '<form data-form="activity-progress" data-id="' + esc(item.id) +
    '"><h2>' + esc(item.name) + '</h2><label>Minutos que faltan' +
    '<input type="number" name="minutes" min="1" max="720" required value="' +
    Math.min(720, item.duration) + '"></label><label>Continuar después de<select name="after">' +
    option('', 'Cuando haya hueco') + (special ? option('dressing-room', special[1]) : '') +
    candidates.map((candidate) => option(candidate.taskId, candidate.name)).join('') +
    '</select></label><div class="actions"><button type="button" data-action="progress-close">Cancelar</button>' +
    '<button class="primary">Guardar avance</button></div></form>');
}
