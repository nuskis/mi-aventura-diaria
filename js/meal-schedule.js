'use strict';

const mealRoutineKeys = { before: 'prebreakfast', after: 'postbreakfast', breakfast: 'breakfast',
  lunch: 'lunch', dinner: 'dinner' };
const extraMealWindows = { brunch: [600, 750], snack: [990, 1140] };
const noCookRecipes = new Set([
  'Café con leche y medio plátano', 'Manzana y frutos secos', 'Yogur con fresas',
  'Yogur con manzana y avena', 'Yogur con piña',
]);

function scheduledMealProposal(date) {
  return proposedMealPlan().find((entry) => entry.date === date);
}

function mealScheduleSignature(proposal) {
  return JSON.stringify(proposal?.meals.map(({ moment, selected }) => [moment, selected?.recipe[0]]) || []);
}

function refreshVisibleMealSchedule(date) {
  const proposal = scheduledMealProposal(date);
  const old = s.plans?.[date];
  if (!old && (!proposal || (date === day() && !s.logs[date]?.morning &&
      !s.mealPlan && s.mealPlanLength === undefined && s.mealPlanSeed === undefined))) return;
  const signature = mealScheduleSignature(proposal);
  if ((old?.mealSignature ?? '[]') === signature) return;
  if (old) reschedule(old, date === day() ? nowMinutes() : old.start, date, false);
  else {
    const preferences = dayPreferences(date);
    const start = date === day() ? nowMinutes() : parseClock(preferences.wake);
    const end = parseClock(preferences.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
    buildDay(date, start, end, preferences);
  }
  queueSync();
}

function syncMealSchedule(plan, date) {
  const proposal = scheduledMealProposal(date);
  plan.mealSignature = mealScheduleSignature(proposal);
  const wanted = new Map((proposal?.meals || []).map(({ moment, selected }) => [moment, selected?.recipe]));
  const targets = new Map();
  for (const [moment, key] of Object.entries(mealRoutineKeys)) {
    const task = s.tasks.find((entry) => entry.routineKey === 'routine:' + date + ':' + key);
    if (task) targets.set(moment, task);
  }
  // Una preferencia de menú puede diferir del entreno fijado en agenda.
  if (wanted.get('breakfast') && !targets.has('breakfast') && targets.has('after'))
    wanted.set('after', wanted.get('breakfast'));
  if (!wanted.has('breakfast') && targets.has('breakfast'))
    wanted.set('breakfast', wanted.get('after'));

  const keep = new Set();
  for (const [moment, window] of Object.entries(extraMealWindows)) {
    const recipe = wanted.get(moment);
    let task = s.tasks.find((entry) => entry.date === date && entry.mealMoment === moment);
    if (!recipe || (!task && date === day() && nowMinutes() + 10 > window[1])) continue;
    if (!task) {
      task = { id: uid(), date, name: moment === 'brunch' ? 'Almuerzo' : 'Merienda', cat: 'Salud',
        kind: 'window', from: window[0], to: window[1], mins: 10, keepDate: true,
        priority: false, done: false, mealMoment: moment };
      s.tasks.push(task);
      plan.items.push(planItem(task));
    }
    keep.add(task.id);
    targets.set(moment, task);
  }

  for (const [moment, task] of targets) {
    const item = plan.items.find((entry) => entry.taskId === task.id);
    if (!item || item.status !== 'pending') continue;
    let prep = s.tasks.find((entry) => entry.date === date && entry.mealPreparationFor === task.id);
    let prepItem = prep && plan.items.find((entry) => entry.taskId === prep.id);
    const lockedPrep = prepItem && (prepItem.run || prepItem.status === 'done' || prep.continuation);
    if (item.run || task.continuation || lockedPrep) {
      if (prep) keep.add(prep.id);
      if (item.mealRecipe && !item.name?.startsWith('Desayuno · ')) item.name = task.name + ' · ' + item.mealRecipe;
      continue;
    }
    const recipe = wanted.get(moment);
    const recipeName = recipe?.[0];
    item.name = recipeName ? task.name + ' · ' + recipeName : task.name;
    item.mealRecipe = recipeName;
    if (!recipeName || noCookRecipes.has(recipeName)) continue;
    const minutes = recipe[2];
    const label = 'Preparar · ' + recipeName;
    if (!prep) {
      prep = { id: uid(), date, name: label, cat: 'Salud', kind: 'window', from: 0, to: task.to,
        mins: minutes, keepDate: true, priority: false, done: false, mealPreparationFor: task.id };
      s.tasks.push(prep);
    }
    if (!prepItem && !prep.done) {
      prepItem = planItem(prep);
      plan.items.push(prepItem);
    }
    if (prepItem?.status === 'pending') {
      Object.assign(prep, { name: label, mins: minutes, to: task.to });
      Object.assign(prepItem, { name: label, duration: minutes, to: task.to });
    }
    keep.add(prep.id);
  }

  const redundant = new Set(plan.items.filter((item) => item.status === 'pending' && !item.run)
    .map((item) => s.tasks.find((task) => task.id === item.taskId))
    .filter((task) => task?.date === date && (task.mealMoment || task.mealPreparationFor) &&
      !task.continuation && !keep.has(task.id)).map(({ id }) => id));
  plan.items = plan.items.filter((item) => !redundant.has(item.taskId));
  s.tasks = s.tasks.filter((task) => !redundant.has(task.id));
}

function scheduledMealIngredients(item) {
  const preparing = item.name?.startsWith('Preparar · ') &&
    s.tasks.some((task) => task.id === item.taskId && task.mealPreparationFor);
  const title = item.mealRecipe || (preparing ? item.name.slice('Preparar · '.length) : '');
  if (!title) return '';
  const recipe = Object.values(recipesByMoment).flat().find(([name]) => name === title);
  if (!recipe) return '';
  return '<details class="meal-ingredients"><summary>Ingredientes</summary><ul>' +
    recipe[3].map(([name, amount]) => '<li>' + esc(name) + ' · ' + esc(amount) + '</li>').join('') +
    '</ul>' + (preparing ? '<strong>Preparación</strong><ol>' +
      recipe[4].map((step) => '<li>' + esc(step) + '</li>').join('') + '</ol>' : '') + '</details>';
}
