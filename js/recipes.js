'use strict';

const recipeMoments = {
  before: 'Antes de entrenar',
  after: 'Después de entrenar',
  breakfast: 'Desayuno',
  brunch: 'Almuerzo · media mañana',
  lunch: 'Comida',
  snack: 'Merienda',
  dinner: 'Cena',
};
const recipeDayTypes = { training: 'Entreno', rest: 'Descanso', both: 'Ambos' };

// Fichas de una ración. Los nombres de producto coinciden con los del catálogo.
const recipesByMoment = {
  before: [
    ['Café con leche y medio plátano', 'training', 5,
      [['Café', '1 taza'], ['Leche semidesnatada', 'Al gusto'], ['Plátano', '½ unidad']],
      ['Prepara el café con leche y come medio plátano. Guarda la otra mitad para el porridge de la vuelta.'],
      'En el plan de Alberto figuraba el café con leche. El plátano se reparte entre esta toma y el desayuno.'],
    ['Tostada de tomate', 'training', 5, [['Pan blanco', '1 rebanada'], ['Tomate', '½ unidad']],
      ['Tuesta el pan y frota el tomate cortado sobre la tostada.']],
  ],
  after: [
    ['Porridge de plátano con huevos revueltos', 'training', 12,
      [['Copos de avena', 'Al gusto'], ['Leche semidesnatada', 'Para cubrir'], ['Plátano', '½ unidad'],
        ['Canela', 'Una pizca'], ['Huevos', '2 unidades']],
      ['Calienta la avena con la leche y remueve hasta que espese.', 'Añade la otra mitad del plátano y canela. Prepara los huevos revueltos aparte.'],
      'Si tomaste medio plátano antes de salir, aprovecha la otra mitad aquí.'],
    ['Tostadas de huevo y queso fresco', 'training', 10,
      [['Pan de molde integral', '2 rebanadas'], ['Huevos', '2 unidades'], ['Queso fresco de Burgos', 'Un trozo']],
      ['Tuesta el pan, prepara los huevos revueltos y sírvelos con el queso desmenuzado.']],
  ],
  breakfast: [
    ['Porridge de plátano y crema de cacahuete', 'rest', 10,
      [['Copos de avena', 'Al gusto'], ['Leche semidesnatada', 'Para cubrir'], ['Plátano', '1 unidad'],
        ['Canela', 'Una pizca'], ['Crema de cacahuete', '1 cucharadita']],
      ['Cuece la avena con leche hasta que espese.', 'Añade plátano, canela y crema de cacahuete.']],
    ['Tostadas de tomate y queso fresco', 'both', 8,
      [['Pan blanco', '2 rebanadas'], ['Tomate', '1 unidad'], ['Queso fresco de Burgos', 'Un trozo']],
      ['Tuesta el pan y añade el tomate rallado y el queso en láminas.']],
    ['Yogur con manzana y avena', 'both', 5,
      [['Yogur natural desnatado', '1 unidad'], ['Manzana', '1 unidad'], ['Copos de avena', '2 cucharadas']],
      ['Corta la manzana y mézclala con el yogur y la avena.']],
    ['Tortilla de espinacas con pan', 'rest', 12,
      [['Huevos', '2 unidades'], ['Espinacas', '1 puñado'], ['Pan blanco', '1 rebanada']],
      ['Saltea las espinacas, añade los huevos batidos y cuaja la tortilla. Sirve con pan tostado.']],
  ],
  brunch: [
    ['Manzana y frutos secos', 'both', 3, [['Manzana', '1 unidad'], ['Frutos secos', '1 puñado']],
      ['Lava la manzana y prepara los frutos secos en un recipiente para llevar.']],
    ['Yogur con fresas', 'both', 5, [['Yogur bífidus', '1 unidad'], ['Fresas', '1 puñado']],
      ['Lava y trocea las fresas. Mézclalas con el yogur.']],
    ['Bocadillo pequeño de pavo', 'training', 5, [['Pan blanco', '1 trozo'], ['Pechuga de pavo', '1 filete cocinado'], ['Tomate', '½ unidad']],
      ['Abre el pan y rellena con el pavo cocinado y tomate en rodajas.']],
    ['Tostada de queso fresco y tomate cherry', 'rest', 7, [['Pan blanco', '1 rebanada'], ['Queso fresco de Burgos', 'Un trozo'], ['Tomates cherry', '4 unidades']],
      ['Tuesta el pan y pon encima el queso y los tomates cortados.']],
  ],
  lunch: [
    ['Ensalada de pasta con pollo y queso fresco', 'training', 25,
      [['Pasta integral', '1 ración'], ['Pechuga de pollo', '1 filete'], ['Queso fresco de Burgos', 'Un trozo'],
        ['Brotes tiernos', '1 puñado'], ['Tomates cherry', '1 puñado'], ['Limón', '½ unidad']],
      ['Cuece y escurre la pasta. Cocina el pollo y córtalo en tiras.', 'Mezcla con los brotes, tomates y queso. Aliña con limón.']],
    ['Pasta boloñesa con verduras', 'training', 30,
      [['Pasta integral', '1 ración'], ['Carne picada de ternera', '1 ración'], ['Tomate triturado', '½ vaso'],
        ['Queso semicurado', 'Al gusto'], ['Salteado de verduras', '1 ración']],
      ['Cuece la pasta. Dora la carne hasta que esté hecha y cocínala unos minutos con el tomate.', 'Sirve con el queso y las verduras salteadas.']],
    ['Lubina con patatas y tomate', 'rest', 30,
      [['Lubina', '1 filete'], ['Patatas', '1 ración'], ['Tomate', '1 unidad'], ['Aceite de oliva virgen extra', 'Al gusto']],
      ['Corta las patatas y cocínalas hasta que estén tiernas.', 'Haz la lubina a la plancha y acompaña con tomate aliñado.']],
    ['Bol de garbanzos y arroz con limón', 'both', 15,
      [['Garbanzos', '½ bote cocido'], ['Vasitos de arroz', '1 vasito'], ['Espinacas', '1 puñado'], ['Limón', '½ unidad']],
      ['Escurre los garbanzos, calienta el arroz y saltea las espinacas.', 'Mezcla todo y añade un chorrito de limón.']],
  ],
  snack: [
    ['Yogur con piña', 'both', 5, [['Yogur natural desnatado', '1 unidad'], ['Piña', '1 rodaja']],
      ['Corta la piña y sírvela con el yogur.']],
    ['Tostada de plátano y crema de cacahuete', 'training', 7,
      [['Pan de molde integral', '1 rebanada'], ['Plátano', '½ unidad'], ['Crema de cacahuete', '1 cucharadita']],
      ['Tuesta el pan, unta la crema y coloca por encima el plátano en rodajas.']],
    ['Manzana tibia con canela', 'rest', 8, [['Manzana', '1 unidad'], ['Canela', 'Una pizca'], ['Yogur natural desnatado', '1 unidad']],
      ['Trocea la manzana y cocínala en el microondas hasta que esté tierna. Añade canela y yogur.']],
    ['Batido de fresas y leche', 'both', 5, [['Fresas', '1 puñado'], ['Leche semidesnatada', '1 vaso']],
      ['Lava las fresas y tritúralas con la leche.']],
  ],
  dinner: [
    ['Pizza de tortilla con atún y mozzarella', 'training', 15,
      [['Tortillas de trigo', '1 unidad'], ['Tomate triturado', '2 cucharadas'], ['Atún al natural', '1 lata'], ['Mozzarella', 'Al gusto']],
      ['Cubre la tortilla con tomate, atún escurrido y mozzarella.', 'Hornea a 200 °C hasta que el queso se funda y los bordes estén crujientes.']],
    ['Revuelto de champiñones con jamón', 'rest', 15,
      [['Champiñones', '1 puñado'], ['Jamón cocido', '2 lonchas'], ['Huevos', '2 unidades'], ['Pan blanco', '1 rebanada']],
      ['Saltea los champiñones troceados y añade el jamón.', 'Incorpora los huevos, remueve hasta que cuajen y sirve con pan tostado.']],
    ['Tostadas de salmón ahumado y queso fresco', 'both', 8,
      [['Pan blanco', '2 rebanadas'], ['Salmón ahumado', '2 lonchas'], ['Queso fresco de Burgos', 'Un trozo'], ['Limón', 'Unas gotas']],
      ['Tuesta el pan y coloca el queso y el salmón. Termina con limón.']],
    ['Ensalada templada de lentejas y tomate', 'both', 12,
      [['Lentejas', '½ bote cocido'], ['Tomate', '1 unidad'], ['Espinacas', '1 puñado'], ['Aceite de oliva virgen extra', 'Al gusto']],
      ['Escurre y calienta las lentejas. Mézclalas con tomate troceado y espinacas, y aliña.']],
  ],
};

function recipeSourceLink(url) {
  return url ? '<p><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Ver receta que sirvió de inspiración</a></p>' : '';
}

function recipeCard(recipe, moment, index) {
  const [name, dayType, minutes, ingredients, steps, note, source] = recipe;
  const time = String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  return '<details class="recipe-card" data-recipe-moment="' + moment + '" data-recipe-day="' + dayType + '">' +
    '<summary><strong>' + esc(name) + '</strong> <small>' + time + ' · ' + recipeDayTypes[dayType] + '</small></summary>' +
    '<p class="muted">1 ración</p>' + (note ? '<p>' + esc(note) + '</p>' : '') +
    '<ol>' + steps.map((step) => '<li>' + esc(step) + '</li>').join('') + '</ol>' +
    recipeSourceLink(source) + '<form data-form="recipe-ingredients" data-moment="' + moment + '" data-index="' + index + '">' +
    '<fieldset><legend>Marca los ingredientes que te faltan</legend>' +
    ingredients.map(([product, amount], ingredientIndex) =>
      '<label><input type="checkbox" name="ingredients" value="' + ingredientIndex + '"> ' +
      esc(product) + ' · ' + esc(amount) + '</label>').join('') +
    '</fieldset><button type="submit">Añadir a Compra</button><p role="status" class="muted" data-recipe-status></p></form></details>';
}

function shoppingRecipes() {
  return '<details class="recipe-book"><summary>Recetario</summary><div class="recipe-filters">' +
    '<div><label for="recipe-moment">Momento</label><select id="recipe-moment" data-recipe-filter="moment"><option value="">Todos</option>' +
    Object.entries(recipeMoments).map(([id, label]) => '<option value="' + id + '">' + label + '</option>').join('') +
    '</select></div><div><label for="recipe-day">Tipo de día</label><select id="recipe-day" data-recipe-filter="day"><option value="">Todos</option>' +
    '<option value="training">Entreno</option><option value="rest">Descanso</option></select></div></div>' +
    Object.entries(recipesByMoment).map(([moment, recipes]) =>
      '<section data-recipe-group><h3>' + recipeMoments[moment] + '</h3>' +
      recipes.map((recipe, index) => {
        const weekly = weeklyRecipeEntry(moment, index);
        return !weekly || savedWeeklyRecipe(weekly) ? recipeCard(recipe, moment, index) : '';
      }).join('') + '</section>').join('') +
    '<p data-recipe-empty hidden>No hay recetas con estos filtros.</p></details>';
}

function filterShoppingRecipes(book) {
  const moment = book.querySelector('[data-recipe-filter="moment"]').value;
  const dayType = book.querySelector('[data-recipe-filter="day"]').value;
  for (const card of book.querySelectorAll('[data-recipe-moment]')) {
    card.hidden = (moment && card.dataset.recipeMoment !== moment) ||
      (dayType && ![dayType, 'both'].includes(card.dataset.recipeDay));
  }
  for (const group of book.querySelectorAll('[data-recipe-group]')) {
    group.hidden = !group.querySelector('.recipe-card:not([hidden])');
  }
  book.querySelector('[data-recipe-empty]').hidden = !!book.querySelector('.recipe-card:not([hidden])');
}

function addRecipeIngredients(form) {
  const recipe = Object.hasOwn(recipesByMoment, form.dataset.moment)
    ? recipesByMoment[form.dataset.moment][Number(form.dataset.index)] : null;
  const [, , , ingredients] = recipe || [];
  const selected = new FormData(form).getAll('ingredients');
  if (!ingredients || !selected.length) {
    form.querySelector('[data-recipe-status]').textContent = 'Marca al menos un ingrediente.';
    return;
  }
  const filters = [...form.closest('.recipe-book').querySelectorAll('[data-recipe-filter]')].map((select) => select.value);
  const added = selected.reduce((count, index) => {
    const product = ingredients[Number(index)]?.[0];
    return count + Number(!!product && addShoppingProduct(product));
  }, 0);
  if (!added) {
    form.querySelector('[data-recipe-status]').textContent = 'Los ingredientes seleccionados ya están pendientes.';
    return;
  }
  save();
  const book = document.querySelector('.recipe-book');
  book.open = true;
  book.querySelectorAll('[data-recipe-filter]').forEach((select, index) => { select.value = filters[index]; });
  filterShoppingRecipes(book);
  const updatedForm = [...book.querySelectorAll('form')].find((candidate) =>
    candidate.dataset.moment === form.dataset.moment && candidate.dataset.index === form.dataset.index);
  updatedForm.closest('details').open = true;
  updatedForm.querySelector('button').focus({ preventScroll: true });
  updatedForm.querySelector('[data-recipe-status]').textContent =
    added === 1 ? '1 ingrediente añadido a Compra.' : added + ' ingredientes añadidos a Compra.';
}
