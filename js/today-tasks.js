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

function todayTaskResults({ pending, suggestions }, query) {
  const words = libraryNormalize(query).split(/\s+/).filter(Boolean);
  const group = (title, choices) => {
    const matches = choices.filter((choice) =>
      words.every((word) => libraryNormalize(choice.name).includes(word)));
    if (!matches.length) return '';
    return '<fieldset><legend>' + title + '</legend>' + matches.map((choice) =>
      '<button class="today-task-result" name="choice" value="' + esc(choice.value) + '">' +
      '<span>' + esc(choice.name) + '</span><small>' + esc(durationText(choice.mins)) +
      '</small></button>').join('') + '</fieldset>';
  };
  return group('Misiones pendientes', pending) + group('Sugerencias', suggestions) ||
    '<p role="status">No hay tareas que coincidan.</p>';
}

function openTodayTaskPicker() {
  const choices = todayTaskChoices();
  const dialog = recoveryDialog('today-task-picker',
    '<form data-form="today-add-task"><h2>Añadir tarea a hoy</h2>' +
    '<label>Buscar tarea<input type="search" autocomplete="off" autofocus></label>' +
    '<label class="wish-check"><input type="checkbox" name="priority"><span>Marcar la tarea elegida como prioritaria</span></label>' +
    '<div class="today-task-results"></div>' +
    '<div class="actions"><button type="button" data-action="today-task-close">Cancelar</button></div></form>');
  const search = dialog.querySelector('input');
  const results = dialog.querySelector('.today-task-results');
  const refreshResults = () => { results.innerHTML = todayTaskResults(choices, search.value); };
  search.addEventListener('input', refreshResults);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });
  refreshResults();
}

function addTaskToToday(value, priority = false) {
  const date = day();
  const { pending, suggestions } = todayTaskChoices(date);
  const choice = [...pending, ...suggestions].find((entry) => entry.value === value);
  if (!choice) return null;
  const preferences = dayPreferences(date);
  const now = nowMinutes();
  const plan = getOrCreateDayPlan(date);
  const task = choice.task || {
    id: uid(), name: choice.name, cat: choice.category, mins: choice.mins, date,
    optionalKey: choice.key, optionalContext: preferences.context,
    kind: 'flex', priority: false, done: false,
  };
  if (!choice.task) s.tasks.push(task);
  if (priority) task.priority = true;
  task.keepDate = true;
  const item = planItem(task);
  plan.items.push(item);
  reschedule(plan, now, date);
  return item;
}
