'use strict';

// Adaptaciones propias de una ración. Los enlaces llevan a las ideas originales.
const weeklyRecipes = [
  { id: 'chickpea-tacos', moment: 'dinner', source: 'https://www.directoalpaladar.com/recetario/tacos-veganos-de-garbanzos-y-soja-la-receta-que-convencera-a-todos-en-casa',
    recipe: ['Tacos crujientes de garbanzos y limón', 'both', 25,
      [['Garbanzos', '½ bote cocido'], ['Tortillas de trigo', '2 unidades'], ['Limón', '½ unidad'],
        ['Pimentón', '½ cucharadita'], ['Yogur natural desnatado', '2 cucharadas']],
      ['Seca los garbanzos y dóralos en una sartén con pimentón.', 'Calienta las tortillas y rellénalas con los garbanzos, yogur y limón.']] },
  { id: 'apple-blinis', moment: 'brunch', source: 'https://www.recetasdeescandalo.com/cocina/',
    recipe: ['Tostaditas de manzana y queso de cabra', 'both', 15,
      [['Pan blanco', '2 rebanadas'], ['Manzana', '½ unidad'], ['Queso de cabra', 'Un trozo']],
      ['Dora en la sartén unas láminas finas de manzana.', 'Tuesta el pan y añade el queso y la manzana templada.']] },
  { id: 'chickpea-pot', moment: 'lunch', source: 'https://www.recetasdeescandalo.com/potaje-de-garbanzos-con-verduras-facil-y-rico/',
    recipe: ['Garbanzos melosos con tomate y espinacas', 'both', 35,
      [['Garbanzos', '½ bote cocido'], ['Tomate triturado', '½ vaso'], ['Espinacas', '1 puñado'],
        ['Cebolla', '½ unidad'], ['Pimentón', '½ cucharadita']],
      ['Pocha la cebolla y añade el tomate, el pimentón y un chorrito de agua.', 'Incorpora los garbanzos, deja espesar y termina con las espinacas.']] },
  { id: 'oat-pancakes', moment: 'breakfast',
    recipe: ['Tortitas de avena y plátano', 'both', 20,
      [['Copos de avena', '4 cucharadas'], ['Plátano', '1 unidad'], ['Huevos', '1 unidad'], ['Canela', 'Una pizca']],
      ['Tritura los ingredientes hasta tener una masa y déjala reposar unos minutos.', 'Haz tortitas pequeñas en una sartén y cocínalas por ambos lados hasta que cuajen.']] },
  { id: 'baked-apple', moment: 'snack',
    recipe: ['Manzana asada con avena crujiente', 'both', 30,
      [['Manzana', '1 unidad'], ['Copos de avena', '2 cucharadas'], ['Canela', 'Una pizca'], ['Yogur natural desnatado', '1 unidad']],
      ['Parte la manzana, retira el corazón y reparte la avena y la canela por encima.', 'Hornea a 180 °C hasta que esté tierna y sirve con yogur.']] },
  { id: 'lemon-chicken', moment: 'lunch', source: 'https://www.directoalpaladar.com/recetario/recetas-rapidas-para-comer-cenar-bien-poco-tiempo-menu-semanal-9-junio',
    recipe: ['Pollo al limón con patatas doradas', 'both', 55,
      [['Pechuga de pollo', '1 filete'], ['Limón', '1 unidad'], ['Ajo', '1 diente'], ['Patatas', '1 ración'],
        ['Aceite de oliva virgen extra', 'Al gusto']],
      ['Hornea las patatas cortadas con un poco de aceite a 200 °C.', 'Cuando empiecen a ablandarse, añade el pollo aliñado con ajo y limón y hornea hasta que esté hecho.']] },
  { id: 'paprika-eggs', moment: 'dinner',
    recipe: ['Huevos al plato con tomate y pimentón', 'both', 25,
      [['Huevos', '2 unidades'], ['Tomate triturado', '½ vaso'], ['Pimentón', 'Una pizca'],
        ['Cebolla', '½ unidad'], ['Pan blanco', '1 rebanada']],
      ['Pocha la cebolla, añade el tomate y reduce la salsa con pimentón.', 'Abre dos huecos, casca los huevos y tapa la sartén hasta que cuajen. Sirve con pan.']] },
  { id: 'pineapple-yogurt', moment: 'after',
    recipe: ['Yogur con piña dorada y avena tostada', 'both', 15,
      [['Piña', '1 rodaja'], ['Copos de avena', '3 cucharadas'], ['Yogur natural desnatado', '1 unidad'],
        ['Canela', 'Una pizca']],
      ['Tuesta la avena en una sartén y resérvala.', 'Dora la piña troceada, añade canela y sirve sobre el yogur con la avena.']] },
];

for (const entry of weeklyRecipes) {
  entry.recipe[6] = entry.source;
  entry.index = recipesByMoment[entry.moment].push(entry.recipe) - 1;
}

function savedWeeklyRecipe(entry) {
  return Array.isArray(s.savedWeeklyRecipes) && s.savedWeeklyRecipes.includes(entry.id);
}

function weeklyRecipeEntry(moment, index) {
  return weeklyRecipes.find((entry) => entry.moment === moment && entry.index === index);
}

function weeklyRecipeSuggestions(days) {
  const today = day();
  const weekday = new Date(today + 'T12:00:00').getDay();
  const monday = datePlus(today, -((weekday + 6) % 7));
  const week = Math.floor(Date.parse(monday + 'T00:00:00Z') / 604800000);
  const primary = weeklyRecipes[week % weeklyRecipes.length];
  const knownProducts = new Set(mealPlanIngredients(days).map(({ product }) => shoppingProductKey(product)));
  for (const product of mealPlanPriorityProducts()) knownProducts.add(product);
  const secondary = weeklyRecipes.filter((entry) => entry !== primary &&
    !savedWeeklyRecipe(entry) && entry.recipe[3].filter(([name]) => knownProducts.has(shoppingProductKey(name))).length >= 2)
    .sort((a, b) => a.id.localeCompare(b.id));
  return secondary.length ? [primary, secondary[week % secondary.length]] : [primary];
}

function weeklyRecipeFitsDay(entry, dayPlan) {
  const weekday = new Date(dayPlan.date + 'T12:00:00').getDay();
  return (entry.recipe[2] <= 35 || weekday === 0 || weekday === 6) &&
    dayPlan.meals.some(({ moment }) => moment === entry.moment);
}

function shoppingWeeklyRecipes() {
  const days = proposedMealPlan();
  return '<details class="weekly-recipes"><summary>Recetas de la semana</summary>' +
    weeklyRecipeSuggestions(days).map((entry) => {
      const dates = days.filter((dayPlan) => weeklyRecipeFitsDay(entry, dayPlan));
      const saved = savedWeeklyRecipe(entry);
      return '<section><h3>' + esc(entry.recipe[0]) + '</h3><p>' + recipeMoments[entry.moment] +
        ' · ' + clock(entry.recipe[2]) + '</p><details><summary>Ingredientes y preparación</summary><ul>' +
        entry.recipe[3].map(([name, amount]) => '<li>' + esc(name + ' · ' + amount) + '</li>').join('') +
        '</ul><ol>' + entry.recipe[4].map((step) => '<li>' + esc(step) + '</li>').join('') + '</ol>' +
        recipeSourceLink(entry.source) + '</details>' +
        '<button type="button" data-action="weekly-recipe-save" data-recipe-id="' + entry.id + '"' +
        (saved ? ' disabled' : '') + '>' + (saved ? 'Guardada en Recetario' : 'Guardar en Recetario') + '</button>' +
        (dates.length ? '<form data-form="weekly-recipe-plan" data-recipe-id="' + entry.id +
          '"><label><span>Día para ' + esc(entry.recipe[0]) + '</span><select name="date">' +
          dates.map(({ date }) => '<option value="' + date + '">' + spanishDate(date) + '</option>').join('') +
          '</select></label><button>Añadir al menú</button></form>'
          : '<p class="muted">' + (entry.recipe[2] > 35 ? 'Para un día del fin de semana.' : 'Esta toma no está disponible en los días de tu menú actual.') + '</p>') + '</section>';
    }).join('') + '<p role="status" data-weekly-status></p></details>';
}

function saveWeeklyRecipe(button) {
  const entry = weeklyRecipes.find(({ id }) => id === button.dataset.recipeId);
  if (!entry || savedWeeklyRecipe(entry)) return;
  if (!Array.isArray(s.savedWeeklyRecipes)) s.savedWeeklyRecipes = [];
  s.savedWeeklyRecipes.push(entry.id);
  save();
  const panel = document.querySelector('.weekly-recipes');
  panel.open = true;
  panel.querySelector('[data-weekly-status]').textContent = 'Receta guardada en el recetario.';
}

function addWeeklyRecipeToMenu(form, date) {
  const entry = weeklyRecipes.find(({ id }) => id === form.dataset.recipeId);
  const target = proposedMealPlan().find((entry) => entry.date === date);
  if (!entry || !target || !weeklyRecipeFitsDay(entry, target)) return;
  s.mealPlan ??= {};
  const saved = s.mealPlan[date] ??= {};
  (saved.meals ??= {})[entry.moment] = entry.index;
  save();
  const panel = document.querySelector('.meal-plan');
  panel.open = true;
  panel.querySelector('[data-meal-status]').textContent = 'Receta añadida al menú del ' + spanishDate(date) + '.';
  panel.querySelector('[data-meal-date="' + date + '"][data-meal-field="' + entry.moment + '"]').focus();
}
