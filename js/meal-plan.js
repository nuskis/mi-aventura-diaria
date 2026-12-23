'use strict';

const mealPlanMoments = ['before', 'after', 'breakfast', 'brunch', 'lunch', 'snack', 'dinner'];
// Prioridades relativas para ordenar el menú. No representan plazos de conservación.
const delicateMealProducts = new Set([
  'Fresas', 'Brotes tiernos', 'Espinacas', 'Champiñones', 'Lubina', 'Salmón ahumado',
  'Pechuga de pollo', 'Pechuga de pavo', 'Carne picada de ternera', 'Queso fresco de Burgos',
].map(shoppingProductKey));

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
  if (gym) return !gym.unscheduled && gym.status === 'pending';
  return trainingExpected(date, dayPreferences(date));
}

function mealPlanOptions(moment, training) {
  return recipesByMoment[moment].flatMap((recipe, index) =>
    recipe[1] === 'both' || recipe[1] === (training ? 'training' : 'rest') ? [{ recipe, index }] : []);
}

function mealPlanRandom(seed, key) {
  let hash = seed | 0;
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function mealPlanPriorityProducts() {
  return new Set(Array.isArray(s.mealPlanUseFirst) ? s.mealPlanUseFirst : []);
}

// Se distingue una elección automática persistida de una elección manual.
function mealPlanProgress(date, moment, tasks = s.tasks) {
  const keys = {before:'prebreakfast',after:'postbreakfast',breakfast:'breakfast'};
  const task = tasks.find(t => t.mealMoment === moment && t.date === date ||
    t.routineKey === 'routine:' + date + ':' + (keys[moment] || moment));
  if (!task) return {};
  const items = s.plans?.[date]?.items || [];
  const item = items.find(i => i.taskId === task.id);
  const prep = tasks.find(t => t.date === date && t.mealPreparationFor === task.id);
  const prepItem = prep && items.find(i => i.taskId === prep.id);
  const locked = Boolean(task.done || task.continuation || item?.run ||
    item?.status === 'done' || item?.status === 'skipped' || item?.actualSteps?.length ||
    prep?.done || prep?.continuation || prepItem?.run || prepItem?.status === 'done' ||
    prepItem?.actualSteps?.length);
  return {locked, skipped:item?.status === 'skipped', title:item?.mealRecipe || prep?.name?.match(/^Preparar(?: para llevar)? · (.+)$/)?.[1], bananaUnits:prepItem?.mealBananaUnits ?? item?.mealBananaUnits, item, task};
}

// El desayuno completo ya registrado no se reclasifica como preentreno.
function protectedBreakfast(date, tasks = s.tasks) {
  const ordinary = mealPlanProgress(date,'breakfast',tasks);
  if (ordinary.locked && !ordinary.skipped) return 'breakfast';
  const after = mealPlanProgress(date,'after',tasks);
  if (after.locked && !after.skipped) return 'after';
  // Compatibilidad con desayunos completos reclasificados por versiones anteriores.
  const before = mealPlanProgress(date,'before',tasks);
  if (before.locked && !before.skipped && recipesByMoment.breakfast.some(r => r[0] === before.title)) return 'before';
  return null;
}

function fallbackBreakfast(date, tasks = s.tasks) {
  const after = mealPlanProgress(date,'after',tasks);
  return after.locked && !after.skipped &&
    (recipesByMoment.breakfast.some(r => r[0] === after.title) ||
      /^Desayuno(?: · |$)/.test(after.item?.name || ''));
}

function breakfastMoments(date, training, tasks = s.tasks) {
  const anchor = protectedBreakfast(date,tasks);
  const after = mealPlanProgress(date,'after',tasks);
  const afterConsumed = after.task?.done || after.item?.status === 'done' || after.item?.run ||
    after.item?.actualSteps?.length || after.task?.continuation;
  if (anchor === 'breakfast' || anchor === 'before' ||
      (anchor === 'after' && (!training || afterConsumed || fallbackBreakfast(date,tasks)))) return [anchor];
  if (training && typeof afternoonGymDay === 'function' && afternoonGymDay(date)) return ['after'];
  return training ? ['before','after'] : ['breakfast'];
}

// Solo se escribe al confirmar una propuesta visible; las consultas del planificador son puras.
function rememberMealPlan(days) {
  const previous = s.mealPlanAutomatic || {};
  const next = Object.fromEntries(Object.entries(previous).filter(([date]) => date >= day()));
  for (const {date, meals} of days) {
    const choices = {...next[date]};
    for (const {moment, selected, batch} of meals) {
      if(batch?.role==='use'&&!batch.ready)continue;
      if (selected) choices[moment] = selected.recipe[0];
      else delete choices[moment];
    }
    next[date] = choices;
  }
  if (JSON.stringify(previous) === JSON.stringify(next)) return false;
  s.mealPlanAutomatic = next;
  return true;
}

function proposedMealPlan({regenerate = false} = {}) {
  const seed = Number.isInteger(s.mealPlanSeed) ? s.mealPlanSeed : 2166136261;
  const useFirst = mealPlanPriorityProducts();
  const recentProductDay = new Map();
  const recipeCounts = new Map();
  const remainingLots=new Map();
  const dates=mealPlanDates();
  // Una pasada por el historial para toda la propuesta. Conservar el orden de búsqueda.
  const mealTasks = s.tasks.filter(t => t.mealMoment || t.mealPreparationFor || t.routineKey?.startsWith('routine:'));
  const baskets=typeof menuProductsByHome==='function'?menuProductsByHome(dates,regenerate):null;
  const days=dates.map((date, offset) => {
    const basket=baskets?.get(foodHome(date));
    const saved = s.mealPlan?.[date] || {};
    const scheduledTraining = mealPlanTraining(date);
    const training = saved.mode === 'training' || (saved.mode !== 'rest' && scheduledTraining);
    const breakfast = breakfastMoments(date,training,mealTasks);
    const moments = mealPlanMoments.filter(moment => mealPlanProgress(date,moment,mealTasks).locked ||
      !['before','after','breakfast'].includes(moment) || breakfast.includes(moment));

    const mealsForDay = new Map();
    const meals = moments.map((moment) => {
      const chosen = saved.meals?.[moment];
      const progress = mealPlanProgress(date,moment,mealTasks);
      if (progress.locked) {
        const catalog = recipesByMoment[moment];
        const index = catalog.findIndex(recipe => recipe[0] === progress.title);
        const historical = index < 0 && ['before','after','breakfast'].includes(moment)
          ? ['breakfast','after','before'].flatMap(key => recipesByMoment[key]).find(recipe => recipe[0] === progress.title) : undefined;
        const recipe = index >= 0 ? catalog[index] : historical;
        const selected = recipe ? {recipe:breakfastWithBanana(recipe,progress.bananaUnits),index:index >= 0 ? index : -1,
          ...(referenceBananaBreakfast(recipe) && [0.5,1].includes(progress.bananaUnits) ? {bananaUnits:progress.bananaUnits} : {})} : null;
        mealsForDay.set(moment,selected);
        const ordinaryTitle = ['before','after'].includes(moment) && recipesByMoment.breakfast.some(r => r[0] === progress.title);
        return {moment,options:selected?[selected]:[],selected,locked:true,
          ...(ordinaryTitle ? {label:recipeMoments.breakfast} : {})};
      }
      const options = mealPlanOptions(moment, training).filter(({ index }) => {
        if(typeof recipeAllowed==='function'&&!recipeAllowed(date,moment,recipesByMoment[moment][index]))return false;
        const entry = weeklyRecipeEntry(moment, index);
        return !entry || index === chosen || savedWeeklyRecipe(entry);
      });
      if (chosen === 'none') return { moment, options, selected: null };
      const manual = options.find(({ index }) => index === chosen);
      const score = ({ recipe, index }) => {
        let value = 5 * mealPlanRandom(seed, date + ':' + moment + ':' + index);
        if(typeof recipePreference==='function'&&recipePreference(recipe)==='favorite')value+=4;
        value -= (basket?0.5:3) * (recipeCounts.get(recipe[0]) || 0);
        for (const [product] of recipe[3]) {
          const key = shoppingProductKey(product);
          const lastDay = recentProductDay.get(key);
          if (lastDay !== undefined) value += offset - lastDay <= 1 ? 2 : 0.5;
          if (delicateMealProducts.has(key)) value -= offset * 1.4;
          if (useFirst.has(key) && lastDay === undefined) value += Math.max(2, 14 - 3 * offset);
        }
        return value;
      };
      const ordinary = options.filter(({ index }) => !weeklyRecipeEntry(moment, index));
      const reference = ordinary.filter(({recipe}) => /^Referencia 1\.[01]/.test(recipe[5]||'')||
        (typeof balancedAlternative==='function'&&balancedAlternative(recipe)));
      const requiresPlan=recipesByMoment[moment].some(recipe=>/^Referencia 1\.[01]/.test(recipe[5]||'')&&
        (recipe[1]==='both'||recipe[1]===(training?'training':'rest')));
      const automatic = (requiresPlan ? reference : ordinary).filter(({recipe})=>
        typeof recipePreference!=='function'||recipePreference(recipe)!=='discarded');
      const stableTitle = s.mealPlanAutomatic?.[date]?.[moment] ?? progress.title;
      const stable = regenerate ? undefined : options.find(({recipe}) => recipe[0] === stableTitle);
      let selected = manual ?? stable ??
        automatic
          .map(option=>({option,score:score(option),opened:basket?openedPackScore(option.recipe,date,remainingLots):0,added:basket?extraShoppingProducts(option.recipe,date,basket):0}))
          .sort((a,b)=>a.added-b.added||b.opened-a.opened||b.score-a.score)[0]?.option;
      if (selected && ['after','breakfast'].includes(moment) && referenceBananaBreakfast(selected.recipe)) {
        // Si el preentreno se omite o no lleva plátano, el desayuno conserva la unidad completa.
        // Si ya se tomó el preentreno y se cancela el gimnasio, solo se adapta el desayuno pendiente.
        const before = mealPlanProgress(date,'before',mealTasks);
        const prior = mealsForDay.get('before');
        const units = !before.skipped && recipeBananaUnits(prior?.recipe) === 0.5 ? 0.5 : 1;
        selected = {...selected,recipe:breakfastWithBanana(selected.recipe,units),bananaUnits:units};
      }
      if (selected) {
        const [name, , , ingredients] = selected.recipe;
        if(basket){
          addMealProducts(basket,selected.recipe);
          openedPackScore(selected.recipe,date,remainingLots,true);
        }
        recipeCounts.set(name, (recipeCounts.get(name) || 0) + 1);
        for (const [ingredient] of ingredients) recentProductDay.set(shoppingProductKey(ingredient), offset);
      }
      mealsForDay.set(moment, selected);
      return { moment, options, selected,
        ...(moment === 'after' && typeof afternoonGymDay === 'function' && afternoonGymDay(date) ? {label:recipeMoments.breakfast} : {}) };
    });
    return { date, scheduledTraining, mode: saved.mode || 'auto', meals };
  });
  return typeof planMealBatches==='function'?planMealBatches(days):days;
}

function mealPlanIngredients(days) {
  const products = new Map();
  for (const { meals } of days) {
    for (const { selected, locked, servings=1 } of meals) {
      if (locked||!servings) continue;
      for (const { product, sourceText: amount } of recipeIngredients(selected?.recipe)) {
        const key = shoppingProductKey(product);
        if (!products.has(key)) products.set(key, { product, amounts: new Map() });
        const amounts = products.get(key).amounts;
        amounts.set(amount, (amounts.get(amount) || 0) + servings);
      }
    }
  }
  return [...products.values()].sort((a, b) => a.product.localeCompare(b.product, 'es'));
}

function mealPlanMarkup(days, excluded) {
  const fields = days.map(({ date, scheduledTraining, mode, meals }) => {
    const select = (moment, label, options, selected, locked = false) => '<label><span>' + label + '</span>' +
      '<select aria-label="' + esc(label + ' · ' + spanishDate(date)) + '" data-meal-date="' + date +
      '" data-meal-field="' + moment + '"' + (locked ? ' disabled' : '') + '>' +
      options.map(([value, name]) => '<option value="' + value + '"' +
        (value === selected ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select></label>';
    return '<fieldset class="meal-plan-day"><legend>' + spanishDate(date) + '</legend>' +
      select('mode', 'Tipo de día', [['auto', 'Según agenda · ' + (scheduledTraining ? 'Entreno' : 'Descanso')],
        ['training', 'Entreno para este menú'], ['rest', 'Descanso para este menú']], mode) +
      meals.map(row => {
        const {moment,options,selected,locked,label}=row;
        return select(moment, label || recipeMoments[moment],
          [['none', 'Sin receta'], ...options.map(({ recipe, index }) => [String(index), recipe[0]])],
          selected ? String(selected.index) : 'none', locked) +
          (typeof noRecipeNotice==='function'?noRecipeNotice(row,date):'')+
          (typeof alternativePanel==='function'?alternativePanel(row,date):'')+
          (typeof batchMenuControl==='function'?batchMenuControl(row,date):'')+
          (locked ? '<small class="muted">Comida o preparación registrada · se conserva.</small>' : '') +
          (selected ? recipeDetails(selected.recipe, 'meal-ingredients', 'Ingredientes de ' + selected.recipe[0]) : '');
      }).join('') + '</fieldset>';
  }).join('');
  const products=typeof shoppingProductsAt==='function'?shoppingProductsAt(day()):s.shoppingList||[];
  const pending = new Set(products.filter((item) => !item.checked).map((item) => shoppingProductKey(item.name)));
  const useFirst = mealPlanPriorityProducts();
  const ingredients = mealPlanIngredients(days).map(({ product, amounts }) => {
    const key = shoppingProductKey(product);
    const alreadyPending = pending.has(key);
    const checked = !alreadyPending && !excluded.has(key) && !useFirst.has(key);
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

function mealPlanPantry() {
  const priority = mealPlanPriorityProducts();
  const products = [...new Set(Object.values(recipesByMoment)
    .flatMap((recipes) => recipes.flatMap((recipe) => recipe[3].map(([name]) => name))))].sort((a, b) => a.localeCompare(b, 'es'));
  return '<details class="meal-plan-pantry"><summary>Usar primero lo que tengo</summary>' +
    '<p class="muted">Marca los ingredientes que quieres aprovechar en los primeros días.</p><div class="shopping-grid">' +
    products.map((name) => {
      const key = shoppingProductKey(name);
      return '<label><input type="checkbox" data-meal-field="pantry" value="' + esc(key) + '"' +
        (priority.has(key) ? ' checked' : '') + '> ' + esc(name) + '</label>';
    }).join('') + '</div></details>';
}

function shoppingMealPlan() {
  return '<details class="meal-plan"><summary>Plan de comidas</summary>' +
    '<label for="meal-plan-length">¿Cuántos días quieres planificar?</label>' +
    '<select id="meal-plan-length" data-meal-field="length">' +
    mealPlanLengths.map((days) => '<option value="' + days + '"' +
      (days === mealPlanLength() ? ' selected' : '') + '>' + days + (days === 1 ? ' día' : ' días') + '</option>').join('') +
    '</select> <button type="button" class="primary" data-action="meal-plan-generate">Generar menú</button>' +
    mealPlanPantry() +
    '<div data-meal-content>' + mealPlanMarkup(proposedMealPlan(), new Set()) + '</div>' +
    '<p role="status" data-meal-status></p></details>';
}

function updateMealPlanChoice(select) {
  const date = select.dataset.mealDate;
  const field = select.dataset.mealField;
  const excluded = new Set([...document.querySelectorAll('[name="mealProduct"]:not(:checked):not(:disabled)')]
    .map((input) => shoppingProductKey(input.value)));
  const panel = select.closest('.meal-plan');
  if (mealPlanMoments.includes(field) && mealPlanProgress(date,field).locked) return;
  if (field === 'pantry') {
    const priority = mealPlanPriorityProducts();
    if (select.checked) priority.add(select.value);
    else {
      priority.delete(select.value);
      excluded.delete(select.value);
    }
    s.mealPlanUseFirst = [...priority];
    const days = proposedMealPlan();
  rememberMealPlan(days);
  panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(days, excluded);
    panel.querySelector('[data-meal-status]').textContent = 'Menú actualizado con lo que quieres aprovechar.';
    queueSync();
    return;
  }
  if (field === 'length') {
    const length = Number(select.value);
    if (!mealPlanLengths.includes(length)) return;
    s.mealPlanLength = length;
    const days = proposedMealPlan();
  rememberMealPlan(days);
  panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(days, excluded);
    panel.querySelector('[data-meal-status]').textContent = '';
    queueSync();
    return;
  }
  s.mealPlan ??= {};
  for (const oldDate of Object.keys(s.mealPlan)) if (oldDate < day()) delete s.mealPlan[oldDate];
  const saved = s.mealPlan[date] ??= { mode: 'auto', meals: {} };
  if (field === 'mode') saved.mode = select.value;
  else (saved.meals ??= {})[field] = select.value === 'none' ? 'none' : Number(select.value);
  const days = proposedMealPlan();
  rememberMealPlan(days);
  panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(days, excluded);
  panel.querySelector('[data-meal-date="' + date + '"][data-meal-field="' + field + '"]')?.focus({ preventScroll: true });
  panel.querySelector('[data-meal-status]').textContent = field === 'mode'
    ? 'Menú actualizado. Revisa qué te falta antes de decidir si necesitas comprar.' : '';
  queueSync();
}

function regenerateMealPlan(button) {
  const panel = button.closest('.meal-plan');
  const excluded = new Set([...panel.querySelectorAll('[name="mealProduct"]:not(:checked):not(:disabled)')]
    .map((input) => shoppingProductKey(input.value)));
  s.mealPlanSeed = Math.floor(Math.random() * 4294967296);
  const days = proposedMealPlan({regenerate:true});
  rememberMealPlan(days);
  panel.querySelector('[data-meal-content]').innerHTML = mealPlanMarkup(days, excluded);
  panel.querySelector('[data-meal-status]').textContent = 'Menú generado. Se conservan las elecciones manuales y las comidas registradas.';
  queueSync();
}

function addMealPlanShopping(form) {
  const selected = new FormData(form).getAll('mealProduct');
  const current = new Set(mealPlanIngredients(proposedMealPlan()).map(({ product }) => product));
  const excluded = new Set([...form.querySelectorAll('[name="mealProduct"]:not(:checked):not(:disabled)')]
    .map((input) => shoppingProductKey(input.value)));
  let added = 0;
  for (const product of selected) if (current.has(product) && addShoppingProduct(product)) added++;
  if (added) save();
  const panel = document.querySelector('.meal-plan');
  panel.open = true;
  if (added) panel.querySelector('[data-meal-content]').innerHTML =
    mealPlanMarkup(proposedMealPlan(), excluded);
  panel.querySelector('[data-meal-status]').textContent = added
    ? added + (added === 1 ? ' ingrediente añadido a Compra.' : ' ingredientes añadidos a Compra.')
    : 'No hay ingredientes nuevos seleccionados.';
}
