'use strict';

function todayTaskChoices(date = day()) {
  const assigned = new Set(Object.entries(s.plans || {}).flatMap(([planDay, plan]) =>
    plan.items.filter((item) => item.status !== 'skipped' || planDay >= date).map((item) => item.taskId)
  ));
  const pending = s.tasks.filter((task) => eligibleTask(task, date) && !assigned.has(task.id))
    .map((task) => ({ value: 'task:' + task.id, name: task.name, mins: task.mins, task }));
  const suggestions = optionalChoices(date, null, 1440, nowMinutes(), true)
    .filter((entry) => entry[4] !== 'conditional')
    .map(([key, name, category, mins]) => ({ value: 'catalog:' + key, key, name, category, mins }));
  return { pending, suggestions };
}

function openTodayTaskPicker() {
  const { pending, suggestions } = todayTaskChoices();
  const options = (label, choices) => choices.length ? '<optgroup label="' + label + '">' +
    choices.map((choice) => '<option value="' + esc(choice.value) + '">' +
      esc(choice.name) + ' · ' + esc(durationText(choice.mins)) + '</option>').join('') + '</optgroup>' : '';
  const content = pending.length || suggestions.length
    ? '<form data-form="today-add-task"><h2>Añadir tarea a hoy</h2><label>Tarea' +
      '<select name="choice" required><option value="">Elige una tarea</option>' +
      options('Misiones pendientes', pending) + options('Sugerencias', suggestions) +
      '</select></label><p>El plan buscará un hueco. Si no cabe, quedará pendiente en la Agenda.</p>' +
      '<div class="actions"><button type="button" data-action="today-task-close">Cancelar</button>' +
      '<button class="primary">Añadir a hoy</button></div></form>'
    : '<h2>Añadir tarea a hoy</h2><p>No hay tareas disponibles para añadir.</p><form method="dialog"><button>Cerrar</button></form>';
  recoveryDialog('today-task-picker', content);
}

function addTaskToToday(value) {
  const date = day();
  const { pending, suggestions } = todayTaskChoices(date);
  const choice = [...pending, ...suggestions].find((entry) => entry.value === value);
  if (!choice) return null;
  const preferences = dayPreferences(date);
  const now = nowMinutes();
  const plan = ((s.plans ??= {})[date] ??= {
    start: now, end: Math.max(now, parseClock(preferences.end)), items: [],
  });
  const task = choice.task || {
    id: uid(), name: choice.name, cat: choice.category, mins: choice.mins, date,
    optionalKey: choice.key, optionalContext: preferences.context,
    kind: 'flex', priority: false, done: false,
  };
  if (!choice.task) s.tasks.push(task);
  task.keepDate = true;
  const item = planItem(task);
  plan.items.push(item);
  reschedule(plan, now, date);
  return item;
}
