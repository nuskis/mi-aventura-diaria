// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/meal-shopping-priority.js
'use strict';

// Cuenta productos distintos. La lista dinámica sigue calculando las cantidades reales.
function addMealProducts(products,recipe) {
  for(const [name] of recipe?.[3]||[])products.add(foodProductId(name));
}

function menuProductsByHome(dates,regenerate) {
  const products=new Map();
  for(const date of dates){
    const home=foodHome(date);
    if(!home)continue;
    if(!products.has(home))products.set(home,new Set((s.shoppingList||[])
      .filter(item=>item.home===home).map(item=>foodProductId(item.name))));
    const basket=products.get(home);
    for(const moment of mealPlanMoments){
      const choice=s.mealPlan?.[date]?.meals?.[moment];
      if(choice==='none'||mealPlanProgress(date,moment).locked)continue;
      const recipe=recipesByMoment[moment][choice]||
        (!regenerate&&findRecipeByTitle(s.mealPlanAutomatic?.[date]?.[moment]));
      if(recipe&&recipePreference(recipe)!=='discarded')addMealProducts(basket,recipe);
    }
  }
  return products;
}

function extraShoppingProducts(recipe,date,basket) {
  if(!basket)return 0;
  const home=foodHome(date);
  const added=new Set();
  for(const ingredient of recipeIngredients(recipe)){
    const id=foodProductId(ingredient.product);
    if(basket.has(id)||basicFoodKeys.has(id))continue;
    const entry=inventoryProduct(home,id);
    if(entry?.availability==='available'){
      if(!entry.lots.length&&!entry.quantityConfirmed)continue;
      if(foodNeedResult({id,home,demands:[{...ingredient,date}]}).status==='covered')continue;
    }
    added.add(id);
  }
  return added.size;
}

// Simular consumos en orden sin modificar las existencias reales.
function openedPackScore(recipe,date,remaining,commit=false) {
  const home=foodHome(date);
  if(!home)return 0;
  let score=0;
  for(const demand of recipeIngredients(recipe)){
    if(!['exact','range'].includes(demand.kind))continue;
    const entry=inventoryProduct(home,foodProductId(demand.product));
    if(entry?.tracking!=='quantity'||!['available','low'].includes(entry.availability))continue;
    let required=(demand.min+demand.max)/2;
    const lots=entry.lots.filter(lot=>usableFoodLot(lot,{...demand,date})).sort(compareFoodLots);
    for(const lot of lots){
      const available=remaining.get(lot)??lot.quantity;
      const used=Math.min(available,required);
      if(used<=0)continue;
      if(lot.opened||lot.packaged&&available<lot.quantity)score+=used/available;
      if(commit)remaining.set(lot,available-used);
      required-=used;
      if(required<=1e-8)break;
    }
  }
  return score;
}
;
// js/meal-plan.js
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
;
// js/meal-schedule.js
'use strict';

const mealRoutineKeys = { before: 'prebreakfast', after: 'postbreakfast', breakfast: 'breakfast',
  lunch: 'lunch', dinner: 'dinner' };
const extraMealWindows = { brunch: [600, 750], snack: [990, 1140] };
const noCookRecipes = new Set([
  'Café con leche y medio plátano', 'Manzana y frutos secos', 'Yogur con fresas',
  'Yogur con manzana y avena', 'Yogur con piña',
]);

// Intervalos de viaje conocidos, incluida la salida hacia la terminal y las conexiones.
function travelMealBlocks(date) {
  if(typeof outingSources!=='function'||typeof travelType!=='function')return [];
  const blocks=[];
  for(const offset of [-1,0,1]){
    const sourceDate=datePlus(date,offset);
    for(const event of outingSources(s.plans?.[sourceDate]||{items:[]},sourceDate)){
      if(!travelType(event.name))continue;
      const settings=outingPreferences(event);
      const start=Math.max(0,event.start-outingLeadMinutes(settings)+offset*1440);
      const end=Math.min(1440,event.end+(settings.return||0)+offset*1440);
      if(end>start)blocks.push([start,end]);
    }
  }
  return blocks.sort((a,b)=>a[0]-b[0]).reduce((merged,block)=>{
    const last=merged.at(-1);
    if(last&&block[0]<=last[1])last[1]=Math.max(last[1],block[1]);
    else merged.push(block.slice());
    return merged;
  },[]);
}
function travelMealGap(from,to,duration,blocks) {
  let at=from;
  for(const [a,b] of blocks)if(at<b&&at+duration>a)at=b;
  return at+duration<=to?at:null;
}
function adaptTravelMealWindow(item,task,moment,recipe,plan,blocks) {
  // Las comidas ligadas al entrenamiento conservan sus dependencias normales.
  if(!['breakfast','brunch','lunch','snack','dinner'].includes(moment)||
    task.kind!=='window'||task.continuation||task.keepDate&&task.manualMinutes)return;
  if(!Number.isFinite(task.from)||!Number.isFinite(task.to))return;
  item.from=task.from;item.to=task.to;
  if(!recipe||!blocks.some(([a,b])=>a<task.to&&b>task.from))return;
  const minutes=item.duration+(noCookRecipes.has(recipe[0])?0:recipe[2]);
  if(travelMealGap(Math.max(plan.start,task.from),Math.min(plan.end,task.to),minutes,blocks)!==null)return;
  // Se amplía la ventana hasta una hora por cada lado, no se cambian recetas ni raciones.
  item.from=Math.max(plan.start,task.from-60);
  item.to=Math.min(plan.end,task.to+60);
}
function fitTravelMealPacking(plan,date,start) {
  const blocks=travelMealBlocks(date);
  if(!blocks.length)return;
  const tasks=new Map(s.tasks.map(task=>[task.id,task]));
  for(const meal of plan.items.slice()){
    const task=tasks.get(meal.taskId);
    if(!task||meal.savedServing||!meal.mealRecipe||meal.status!=='pending'||meal.run||!meal.unscheduled||
      task.continuation||task.manualMinutes||!Number.isFinite(task.from)||!Number.isFinite(task.to))continue;
    const moment=task.mealMoment||task.routineKey?.split(':').at(-1);
    if(!['breakfast','brunch','lunch','snack','dinner'].includes(moment))continue;
    const relevant=blocks.filter(([a,b])=>a<task.to&&b>task.from);
    if(!relevant.length)continue;
    const departure=relevant[0][0];
    const recipe=typeof findRecipeByTitle==='function'?findRecipeByTitle(meal.mealRecipe):null;
    if(!recipe)continue;
    let prep=s.tasks.find(t=>t.date===date&&t.mealPreparationFor===task.id);
    let entry=prep&&plan.items.find(i=>i.taskId===prep.id);
    if(prep?.done||entry?.status==='done'){
      meal.travelMealNotice='Comida preparada. Llévala solo si puedes conservarla adecuadamente y come cuando sea posible.';
      continue;
    }
    if(entry&&(entry.run||entry.status!=='pending'||entry.deferUntil||entry.actualSteps?.length||
      entry.actualPauses?.length||prep.continuation||prep.manualMinutes))continue;
    const duration=(noCookRecipes.has(recipe[0])?0:recipe[2])+5;
    const occupied=[...blocks,...googleBlocks(date).map(e=>[e.start,e.end]),
      ...plan.items.filter(i=>i!==entry&&!i.unscheduled&&i.status!=='skipped').map(i=>[i.start,i.end]),
      ...treadmillReservedBlocks(plan).map(e=>[e.start,e.end]),
      ...laundryAttentionBlocks(plan,date).map(e=>[e.start,e.end]),
      ...Object.keys(s.restSlots||{}).filter(key=>key.startsWith(date+':')&&s.restSlots[key])
        .map(key=>key.split(':').slice(1).map(Number))]
      .filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a).sort((a,b)=>a[0]-b[0]);
    const earliest=Math.max(plan.start,start,date===day()?nowMinutes():0);
    // Buscar el hueco más tardío anterior a la salida, sin invadir el trabajo protegido.
    let at=null;
    for(let candidate=Math.min(departure,plan.end)-duration;candidate>=earliest;candidate--){
      if(occupied.some(([a,b])=>candidate<b&&candidate+duration>a))continue;
      if(protectedWorkGap(plan,date,candidate,candidate+duration)>candidate)continue;
      at=candidate;break;
    }
    if(at===null){
      meal.travelMealNotice='No queda hueco para preparar esta comida antes del viaje. Revisa una alternativa adecuada del menú.';
      continue;
    }
    if(!prep){
      prep={id:uid(),date,name:'Preparar · '+recipe[0],cat:'Salud',kind:'window',from:0,to:departure,
        mins:duration,keepDate:true,priority:false,done:false,mealPreparationFor:task.id};
      s.tasks.push(prep);
    }
    if(!entry){entry=planItem(prep);plan.items.push(entry);}
    Object.assign(prep,{mins:duration,to:departure});
    Object.assign(entry,{name:'Preparar para llevar · '+recipe[0],duration,to:departure,start:at,end:at+duration,unscheduled:false,
      travelMealNotice:'Preparar para llevar. Comprueba que puedes conservar los alimentos de forma segura durante el viaje.'});
    if ([0.5,1].includes(meal.mealBananaUnits)) entry.mealBananaUnits=meal.mealBananaUnits;
    else delete entry.mealBananaUnits;
    meal.name=task.name+' · '+recipe[0]+' · Para llevar';
    meal.travelMealNotice='Para llevar: comer cuando sea posible durante el viaje. No se reserva una hora ficticia dentro del transporte.';
  }
}

function scheduledMealProposal(date) {
  return proposedMealPlan().find((entry) => entry.date === date);
}

function mealScheduleSignature(proposal) {
  return JSON.stringify(proposal?.meals.map(({ moment, selected, batch, servings }) => [moment, selected?.recipe[0], ...(batch?[batch,servings]:[]), ...([0.5,1].includes(selected?.bananaUnits) ? [selected.bananaUnits] : [])]) || []);
}

function refreshVisibleMealSchedule(date) {
  const proposal = scheduledMealProposal(date);
  const old = s.plans?.[date];
  if (old?.closedAt != null) return;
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

function syncMealSchedule(plan, date, proposal) {
  // Una propuesta ausente también es un resultado válido de la consulta.
  if (arguments.length < 3) proposal = scheduledMealProposal(date);
  plan.mealSignature = mealScheduleSignature(proposal);
  const wanted = new Map((proposal?.meals || []).map(({ moment, selected }) => [moment, selected?.recipe]));
  const bananaUnits = new Map((proposal?.meals || []).map(({ moment, selected }) => [moment, selected?.bananaUnits]));
  const targets = new Map();
  const travelBlocks=travelMealBlocks(date);
  for (const [moment, key] of Object.entries(mealRoutineKeys)) {
    const task = s.tasks.find((entry) => entry.routineKey === 'routine:' + date + ':' + key);
    if (task) targets.set(moment, task);
  }
  // Una preferencia de menú puede diferir del entreno fijado en agenda.
  if (wanted.get('breakfast') && !targets.has('breakfast') && targets.has('after')) {
    wanted.set('after', wanted.get('breakfast'));
    bananaUnits.set('after',bananaUnits.get('breakfast'));
  }
  if (!wanted.has('breakfast') && targets.has('breakfast')) {
    wanted.set('breakfast', wanted.get('after'));
    bananaUnits.set('breakfast',bananaUnits.get('after'));
  }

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
    const lockedPrep = prep?.done || prep?.continuation || prepItem?.run || prepItem?.status === 'done' || prepItem?.actualSteps?.length;
    if (item.run || task.continuation || item.actualSteps?.length || lockedPrep) {
      if (prep) keep.add(prep.id);
      // El nombre, la receta y los pasos reales de una comida protegida no se reescriben.
      continue;
    }
    const recipe = wanted.get(moment);
    delete item.travelMealNotice;
    adaptTravelMealWindow(item,task,moment,recipe,plan,travelBlocks);
    if(prepItem)delete prepItem.travelMealNotice;
    const recipeName = recipe?.[0];
    item.name = recipeName ? task.name + ' · ' + recipeName : task.name;
    item.mealRecipe = recipeName;
    const units = bananaUnits.get(moment);
    if ([0.5,1].includes(units)) item.mealBananaUnits = units;
    else delete item.mealBananaUnits;
    const row=proposal?.meals.find(value=>value.moment===moment);
    if(row?.batch)task.mealBatch={...row.batch,title:recipeName,servings:row.servings};
    else delete task.mealBatch;
    item.savedServing=Boolean(row?.batch?.ready);
    if (!recipeName || item.savedServing || noCookRecipes.has(recipeName)) continue;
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
      if ([0.5,1].includes(units)) prepItem.mealBananaUnits = units;
      else delete prepItem.mealBananaUnits;
    }
    keep.add(prep.id);
  }

  const redundant = new Set(plan.items.filter((item) => item.status === 'pending' && !item.run)
    .map((item) => s.tasks.find((task) => task.id === item.taskId))
    .filter((task) => task?.date === date && (task.mealMoment || task.mealPreparationFor) &&
      !task.done && !task.continuation && !keep.has(task.id) &&
      !plan.items.some(item => item.taskId === task.id && item.actualSteps?.length) &&
      !(task.mealMoment && s.tasks.some(prep => prep.mealPreparationFor === task.id &&
        (prep.done || prep.continuation || plan.items.some(i => i.taskId === prep.id && (i.run || i.status === 'done' || i.actualSteps?.length)))))).map(({ id }) => id));
  plan.items = plan.items.filter((item) => !redundant.has(item.taskId));
  s.tasks = s.tasks.filter((task) => !redundant.has(task.id));
}

function scheduledMealIngredients(item) {
  const preparationTitle=item.name?.match(/^Preparar(?: para llevar)? · (.+)$/)?.[1];
  const preparing = preparationTitle && s.tasks.some((task) => task.id === item.taskId && task.mealPreparationFor);
  const title = item.mealRecipe || (preparing ? preparationTitle : '');
  const notice=item.travelMealNotice?'<p class="notice">⚠️ '+esc(item.travelMealNotice)+'</p>':'';
  const adjusted=item.adjustedMainMeal?'<p class="muted">Horario adaptado: la comida no cabía en su franja habitual.</p>':'';
  if (!title) return notice+adjusted;
  const recipe = findRecipeByTitle(title);
  if (!recipe) return notice+adjusted;
  const adjustedRecipe=breakfastWithBanana(recipe,item.mealBananaUnits);
  return notice+adjusted+recipeDetails(adjustedRecipe, 'meal-ingredients', 'Ingredientes')+
    (typeof consumptionControls==='function'?consumptionControls(item,title,adjustedRecipe):'');
}
