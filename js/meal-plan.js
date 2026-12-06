'use strict';

const mealPlanMoments = ['before', 'after', 'breakfast', 'brunch', 'lunch', 'snack', 'dinner'];
const optionalMealMoments = ['brunch', 'snack'];

const mealPlanLengths = [1, 2, 3, 4, 5, 6, 7];
const defaultMealPlanLength = 3;

function mealPlanLength() {
  return mealPlanLengths.includes(s.mealPlanLength) ? s.mealPlanLength : defaultMealPlanLength;
}

function mealPlanDates() {
  return Array.from({ length: mealPlanLength() }, (_, offset) => datePlus(day(), offset));
}

function mealPlanTraining(date) {
  const gym = s.plans?.[date]?.items.find((item) =>
    s.tasks.some((task) => task.id === item.taskId && task.routineKey === 'routine:' + date + ':gym'));
  if (gym?.status === 'done' || gym?.run) return true;
  if (gym?.status === 'skipped' || s.routineOmissions?.includes('routine:' + date + ':gym')) return false;
  return trainingExpected(date, dayPreferences(date));
}

function mealPlanOptions(moment, training) {
  return recipesByMoment[moment].flatMap((recipe, index) =>
    recipe[1] === 'both' || recipe[1] === (training ? 'training' : 'rest') ? [{ recipe, index }] : []);
}

function proposedMeals(date) {
  const rotation = Date.parse(date + 'T00:00:00Z') / 86400000;
  const saved = s.mealPlan?.[date] || {};
  const scheduledTraining = mealPlanTraining(date);
  const training = saved.mode === 'training' || (saved.mode !== 'rest' && scheduledTraining);
  const moments = training ? mealPlanMoments.filter((moment) => moment !== 'breakfast')
    : mealPlanMoments.filter((moment) => !['before', 'after'].includes(moment));

  const meals = moments.map((moment) => {
    const options = mealPlanOptions(moment, training);
    const chosen = saved.meals?.[moment];
    const start = ['before', 'after'].includes(moment) ? 0 : rotation % recipesByMoment[moment].length;
    const suggested = optionalMealMoments.includes(moment) ? null
      : options.find(({ index }) => index >= start) ?? options[0];
    const selected = chosen === 'none' ? null : options.find(({ index }) => index === chosen) ?? suggested;
    return { moment, options, selected };
  });
  return { date, scheduledTraining, mode: saved.mode || 'auto', meals };
}

function mealPlanIngredients(days) {
  const products = new Map();
  for (const { meals } of days) {
    for (const { selected } of meals) {
      for (const [product, amount] of selected?.recipe[3] || []) {
        const key = shoppingProductKey(product);
        if (!products.has(key)) products.set(key, { product, amounts: new Map() });
        const amounts = products.get(key).amounts;
        amounts.set(amount, (amounts.get(amount) || 0) + 1);
      }
    }
  }
  return [...products.values()].sort((a, b) => a.product.localeCompare(b.product, 'es'));
}

function mealPlanMarkup(days, excluded) {
  const fields = days.map(({ date, scheduledTraining, mode, meals }) => {
    const select = (moment, label, options, selected) => '<label><span>' + label + '</span>' +
      '<select aria-label="' + esc(label + ' · ' + spanishDate(date)) + '" data-meal-date="' + date +
      '" data-meal-field="' + moment + '">' +
      options.map(([value, name]) => '<option value="' + value + '"' +
        (value === selected ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select></label>';
    return '<fieldset class="meal-plan-day"><legend>' + spanishDate(date) + '</legend>' +
      select('mode', 'Tipo de día', [['auto', 'Según agenda · ' + (scheduledTraining ? 'Entreno' : 'Descanso')],
        ['training', 'Entreno para este menú'], ['rest', 'Descanso para este menú']], mode) +
      meals.map(({ moment, options, selected }) => {
        const details = selected?.recipe[3].map(([name, amount]) => esc(name + ' · ' + amount)).join(' · ');
        return select(moment, recipeMoments[moment],
          [['none', 'Sin receta'], ...options.map(({ recipe, index }) => [String(index), recipe[0]])],
          selected ? String(selected.index) : 'none') +
          (details ? '<details><summary>Ingredientes de ' + esc(selected.recipe[0]) + '</summary><p>' + details + '</p></details>' : '');
      }).join('') + '</fieldset>';
  }).join('');
  const pending = new Set((s.shoppingList || []).filter((item) => !item.checked).map((item) => shoppingProductKey(item.name)));
  const ingredients = mealPlanIngredients(days).map(({ product, amounts }) => {
    const key = shoppingProductKey(product);
    const alreadyPending = pending.has(key);
    const checked = !alreadyPending && !excluded.has(key);
    const quantities = [...amounts].map(([amount, count]) => count > 1 ? count + ' × ' + amount : amount);
    return '<label><input type="checkbox" name="mealProduct" value="' + esc(product) + '"' +
      (checked ? ' checked' : '') + (alreadyPending ? ' disabled' : '') + '> ' +
      esc(product) + ' <small>' + esc(alreadyPending ? 'Ya en Compra' : quantities.join(' + ')) + '</small></label>';
  });
  return '<div class="meal-plan-days">' + fields + '</div>' +
    '<form data-form="meal-plan-shopping"><fieldset><legend>Qué falta comprar</legend>' +
    (ingredients.join('') || '<p>Elige una receta para ver sus ingredientes.</p>') + '</fieldset>' +
    (ingredients.length ? '<button class="primary">Añadir seleccionados a Compra</button>' : '') + '</form>';
}

function shoppingMealPlan() {
  return '<details class="meal-plan"><summary>Plan de comidas</summary>' +
    '<label for="meal-plan-length">¿Cuántos días quieres planificar?</label>' +
    '<select id="meal-plan-length" data-meal-field="length">' +
    mealPlanLengths.map((days) => '<option value="' + days + '"' +
      (days === mealPlanLength() ? ' selected' : '') + '>' + days + (days === 1 ? ' día' : ' días') + '</option>').join('') +
    '</select>' +
    '<div data-meal-content>' + mealPlanMarkup(mealPlanDates().map(proposedMeals), new Set()) + '</div>' +
    '<p role="status" data-meal-status></p></details>';
}

function updateMealPlanChoice(select) {
  const date = select.dataset.mealDate;
  const field = select.dataset.mealField;
  const excluded = new Set([...document.querySelectorAll('[name="mealProduct"]:not(:checked):not(:disabled)')]
    .map((input) => shoppingProductKey(input.value)));
  const panel = select.closest('.meal-plan');
  if (field === 'length') {
    const length = Number(select.value);
    if (!mealPlanLengths.includes(length)) return;
    s.mealPlanLength = length;
    panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(mealPlanDates().map(proposedMeals), excluded);
    panel.querySelector('[data-meal-status]').textContent = '';
    queueSync();
    return;
  }
  s.mealPlan ??= {};
  for (const oldDate of Object.keys(s.mealPlan)) if (oldDate < day()) delete s.mealPlan[oldDate];
  const saved = s.mealPlan[date] ??= { mode: 'auto', meals: {} };
  if (field === 'mode') saved.mode = select.value;
  else (saved.meals ??= {})[field] = select.value === 'none' ? 'none' : Number(select.value);
  panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(mealPlanDates().map(proposedMeals), excluded);
  panel.querySelector('[data-meal-date="' + date + '"][data-meal-field="' + field + '"]')?.focus({ preventScroll: true });
  panel.querySelector('[data-meal-status]').textContent = field === 'mode'
    ? 'Menú actualizado. Revisa qué te falta antes de decidir si necesitas comprar.' : '';
  queueSync();
}

function addMealPlanShopping(form) {
  const selected = new FormData(form).getAll('mealProduct');
  const current = new Set(mealPlanIngredients(mealPlanDates().map(proposedMeals)).map(({ product }) => product));
  const excluded = new Set([...form.querySelectorAll('[name="mealProduct"]:not(:checked):not(:disabled)')]
    .map((input) => shoppingProductKey(input.value)));
  let added = 0;
  for (const product of selected) if (current.has(product) && addShoppingProduct(product)) added++;
  if (added) save();
  const panel = document.querySelector('.meal-plan');
  panel.open = true;
  if (added) panel.querySelector('[data-meal-content]').innerHTML =
    mealPlanMarkup(mealPlanDates().map(proposedMeals), excluded);
  panel.querySelector('[data-meal-status]').textContent = added
    ? added + (added === 1 ? ' ingrediente añadido a Compra.' : ' ingredientes añadidos a Compra.')
    : 'No hay ingredientes nuevos seleccionados.';
}
