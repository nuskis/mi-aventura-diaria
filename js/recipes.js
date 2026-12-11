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
    ["Café con leche y medio plátano", "training", 5,
      [["Café","1 taza"],["Leche semidesnatada","150–200 ml"],["Plátano","½ unidad"]],
      ["Prepara una taza de café con 150–200 ml de leche semidesnatada.","Come medio plátano y reserva el resto tapado en la nevera para después de entrenar."],
      "Referencia 1.0: café con leche. El medio plátano es una adaptación de la rutina."],
    ["Tostada de tomate", "training", 5,
      [["Pan blanco","40 g"],["Tomate","½ unidad"]],
      ["Pesa 40 g de pan y tuéstalo.","Lava el tomate, rállalo o frótalo sobre la tostada."],
      "Alternativa del recetario: cantidades orientativas."]
  ],
  after: [
    ["Porridge de plátano con huevos revueltos", "training", 12,
      [["Copos de avena","30 g"],["Harina de avena con sabor","20 g"],["Leche semidesnatada","100–200 ml"],["Plátano","½ unidad"],["Canela","1 pizca"],["Huevos","2 unidades"],["Café","1 taza (leche al gusto)"],["Sal","1 pizca"]],
      ["Pesa los copos y la harina de avena; mezcla con 100–200 ml de leche en un bol amplio.","Calienta en el microondas 1 minuto, remueve y repite en tandas de 30 segundos hasta obtener la textura deseada.","Añade el medio plátano reservado y canela. Si no comiste plátano antes, usa uno entero.","Bate los dos huevos con sal y remueve en sartén antiadherente a fuego medio-bajo hasta cuajar.","Prepara el café y sirve el porridge y los huevos."],
      "Referencia 1.0; plátano repartido con el preentreno. La leche del café adicional no está cuantificada."],
    ["Tostadas de huevo y queso fresco", "training", 10,
      [["Pan de molde integral","60 g (2 rebanadas aprox.)"],["Huevos","2 unidades"],["Queso fresco de Burgos","60 g"]],
      ["Pesa el pan y el queso.","Tuesta el pan.","Bate los huevos y cuájalos removiendo en sartén antiadherente.","Reparte los huevos y el queso desmenuzado sobre las tostadas."],
      "Alternativa del recetario: cantidades orientativas."]
  ],
  breakfast: [
    ["Porridge de plátano y crema de cacahuete", "rest", 10,
      [["Copos de avena","30 g"],["Harina de avena con sabor","20 g"],["Leche semidesnatada","100–200 ml"],["Plátano","1 unidad"],["Canela","1 pizca"],["Crema de cacahuete","1 cucharada de postre"],["Café","1 taza (leche al gusto)"]],
      ["Pesa la avena y la harina; añade la leche en un bol amplio.","Calienta 1 minuto en microondas, remueve y continúa en tandas de 30 segundos hasta que espese.","Corta el plátano y añádelo con la canela y la cucharada de crema de cacahuete.","Prepara el café con leche y sirve."],
      "Referencia 1.0. No se especifica la leche del café aparte ni el peso de la cucharada."],
    ["Tostadas de tomate y queso fresco", "both", 8,
      [["Pan blanco","60 g"],["Tomate","1 unidad"],["Queso fresco de Burgos","60 g"]],
      ["Pesa y tuesta el pan.","Lava y ralla el tomate.","Corta el queso en láminas y reparte ambos sobre el pan."],
      "Alternativa del recetario: cantidades orientativas."],
    ["Yogur con manzana y avena", "both", 5,
      [["Yogur natural desnatado","1 unidad (125 g aprox.)"],["Manzana","1 unidad"],["Copos de avena","20 g"]],
      ["Lava la manzana, retira el corazón y trocéala.","Pesa los copos y mézclalos con la manzana y el yogur."],
      "Alternativa del recetario: cantidades orientativas."],
    ["Tortilla de espinacas con pan", "rest", 12,
      [["Huevos","2 unidades"],["Espinacas","60 g"],["Pan blanco","40 g"]],
      ["Lava las espinacas y saltea hasta que reduzcan.","Bate los huevos, vierte sobre las espinacas y cuaja por ambos lados a fuego medio.","Tuesta el pan y sirve."],
      "Alternativa del recetario: cantidades orientativas."]
  ],
  brunch: [
    ["Manzana y frutos secos", "both", 3,
      [["Manzana","1 unidad"],["Frutos secos","15 g"]],
      ["Lava la manzana.","Pesa los frutos secos y guárdalos en un recipiente."],
      "Tentempié adicional: ración orientativa, no incluida en el plan 1.0."],
    ["Yogur con fresas", "both", 5,
      [["Yogur bífidus","1 unidad (125 g aprox.)"],["Fresas","100 g"]],
      ["Lava las fresas, retira los tallos y trocéalas.","Mezcla con el yogur."],
      "Tentempié adicional: ración orientativa."],
    ["Bocadillo pequeño de pavo", "training", 5,
      [["Pan blanco","50 g"],["Pechuga de pavo","60 g cocinada"],["Tomate","½ unidad"]],
      ["Pesa el pan y el pavo ya cocinado.","Lava y corta el tomate.","Abre el pan y rellena con el pavo y tomate."],
      "Tentempié adicional: ración orientativa."],
    ["Tostada de queso fresco y tomate cherry", "rest", 7,
      [["Pan blanco","40 g"],["Queso fresco de Burgos","40 g"],["Tomates cherry","4 unidades"]],
      ["Tuesta el pan.","Pesa el queso y corta los tomates lavados por la mitad.","Monta la tostada."],
      "Tentempié adicional: ración orientativa."]
  ],
  lunch: [
    ["Ensalada de pasta con pollo y queso fresco", "training", 25,
      [["Pasta integral","90 g en seco"],["Pechuga de pollo","150 g"],["Queso fresco de Burgos","80 g aprox."],["Brotes tiernos","Al gusto (50 g orientativos)"],["Tomates cherry","Al gusto (80 g orientativos)"],["Aceite de oliva virgen extra","10 g"],["Limón","Al gusto"],["Yogur bífidus","1 unidad 0 %"],["Manzana","1 pieza mediana (o fruta de temporada)"]],
      ["Pesa la pasta en seco y cuécela en agua según el envase. Escurre y enfría si la quieres en ensalada.","Corta y sazona el pollo; saltéalo hasta que esté completamente cocinado.","Lava los brotes y tomates, corta los tomates y pesa el queso.","Mezcla la pasta con el pollo, las verduras y el queso.","Aliña con los 10 g de aceite y limón o vinagre. Sirve con el yogur y una fruta mediana."],
      "Referencia 1.0; las cantidades de vegetales son orientativas. Puede sustituirse pollo por pavo en igual cantidad."],
    ["Pasta boloñesa con verduras", "training", 30,
      [["Pasta integral","90 g en seco"],["Carne picada de ternera","150 g (magra)"],["Tomate triturado","150–200 g"],["Queso semicurado","30 g"],["Salteado de verduras","150–200 g"],["Orégano","Al gusto"],["Yogur bífidus","1 unidad 0 %"],["Manzana","1 pieza mediana (o fruta de temporada)"]],
      ["Pesa la pasta seca y cuécela según el envase.","Dora la carne desmenuzándola hasta que esté completamente hecha.","Añade el tomate y orégano; cocina a fuego medio-bajo 8–10 minutos.","Saltea las verduras aparte según el envase (sin patata ni arroz).","Escurre la pasta, mezcla con la salsa y añade 30 g de queso rallado.","Sirve con las verduras, el yogur y una fruta mediana."],
      "Referencia 1.0; la unidad del tomate se interpreta como gramos."],
    ["Lubina con patatas y tomate", "rest", 30,
      [["Lubina","1 unidad"],["Patatas","300 g"],["Tomate","1 unidad"],["Aceite de oliva virgen extra","Hasta 10 g para la patata; aliño al gusto"],["Perejil","Al gusto"],["Yogur bífidus","1 unidad 0 %"]],
      ["Lava, pela y pesa 300 g de patata; corta en trozos similares.","Mezcla con hasta 10 g de aceite y especias. Cocina en airfryer a 190 °C unos 18–25 minutos, removiendo a mitad, o cuece hasta que esté tierna.","Haz la lubina a la plancha a fuego medio-alto hasta que la carne esté opaca y se separe fácilmente.","Trocea y aliña el tomate. Sirve con la patata y el yogur de postre."],
      "Referencia 1.0. La cantidad de aceite del tomate no está especificada. El pescado puede ser dorada; el plan no indica peso neto."],
    ["Bol de garbanzos y arroz con limón", "both", 15,
      [["Garbanzos","150 g cocidos escurridos"],["Vasitos de arroz","125 g cocinado"],["Espinacas","60 g"],["Limón","½ unidad"]],
      ["Enjuaga y escurre los garbanzos; pesa 150 g.","Calienta el arroz según el envase.","Saltea las espinacas hasta que reduzcan.","Mezcla con los garbanzos y el arroz, calienta y añade limón."],
      "Alternativa del recetario: cantidades orientativas."]
  ],
  snack: [
    ["Yogur con piña", "both", 5,
      [["Yogur natural desnatado","1 unidad (125 g aprox.)"],["Piña","100 g limpios"]],
      ["Pela y pesa la piña sin piel.","Trocea y mezcla con el yogur."],
      "Tentempié adicional: ración orientativa."],
    ["Tostada de plátano y crema de cacahuete", "training", 7,
      [["Pan de molde integral","30 g"],["Plátano","½ unidad"],["Crema de cacahuete","10 g"]],
      ["Tuesta el pan.","Pesa y unta la crema.","Añade medio plátano en rodajas."],
      "Tentempié adicional: ración orientativa."],
    ["Manzana tibia con canela", "rest", 8,
      [["Manzana","1 unidad"],["Canela","1 pizca"],["Yogur natural desnatado","1 unidad (125 g aprox.)"]],
      ["Lava, descorazona y trocea la manzana.","Ponla en un recipiente apto para microondas y cocina 2–3 minutos; añade más tiempo si sigue dura.","Espolvorea canela, deja templar y sirve con yogur."],
      "Tentempié adicional: ración orientativa."],
    ["Batido de fresas y leche", "both", 5,
      [["Fresas","150 g"],["Leche semidesnatada","200 ml"]],
      ["Lava las fresas y retira los tallos.","Pesa 150 g y tritura con 200 ml de leche hasta que quede homogéneo."],
      "Tentempié adicional: ración orientativa."]
  ],
  dinner: [
    ["Pizza de tortilla con atún y mozzarella", "training", 15,
      [["Tortillas de trigo","100–110 g"],["Tomate triturado","100–200 g"],["Atún al natural","80–100 g escurrido"],["Mozzarella","80 g"],["Yogur de proteínas","1 unidad (mín. 10 g de proteína)"]],
      ["Precalienta el horno a 200 °C.","Pesa las tortillas, el tomate, el atún escurrido y la mozzarella.","Extiende el tomate sin empapar la base, reparte atún y mozzarella.","Hornea 8–12 minutos, hasta que el queso se funda y los bordes estén crujientes.","Sirve y toma el yogur de postre."],
      "Referencia 1.0. Ajusta el número de tortillas al peso total."],
    ["Revuelto de champiñones con jamón", "rest", 15,
      [["Champiñones","150–200 g"],["Jamón cocido","60 g"],["Huevos","2 unidades"],["Pan blanco","100 g"],["Aceite de oliva virgen extra","10 g"],["Sal","Al gusto"],["Pimienta negra","Al gusto"],["Perejil","Al gusto"],["Yogur de proteínas","1 unidad (mín. 10 g de proteína)"]],
      ["Limpia y lamina los champiñones; corta el jamón en dados.","Pesa el pan, el aceite y el jamón. Saltea los champiñones y el jamón con parte del aceite.","Bate los huevos, añádelos a la sartén y remueve a fuego medio-bajo hasta cuajar. Sazona.","Tuesta el pan y reparte el resto de los 10 g de aceite entre las tostadas.","Sirve el revuelto con las tostadas y el yogur de postre."],
      "Referencia 1.0; reparte el aceite entre cocción y tostadas sin superar la cantidad indicada."],
    ["Tostadas de salmón ahumado y queso fresco", "both", 8,
      [["Pan blanco","60 g"],["Salmón ahumado","60 g"],["Queso fresco de Burgos","50 g"],["Limón","Al gusto"]],
      ["Pesa y tuesta el pan.","Corta el queso fresco en láminas y repártelo entre las tostadas.","Añade el salmón y unas gotas de limón."],
      "Alternativa del recetario: cantidades orientativas. No sustituye las tostadas de jamón y salmón del plan de referencia."],
    ["Ensalada templada de lentejas y tomate", "both", 12,
      [["Lentejas","180 g cocidas escurridas"],["Tomate","1 unidad"],["Espinacas","60 g"],["Aceite de oliva virgen extra","5 g"]],
      ["Enjuaga y escurre las lentejas; pesa 180 g.","Lava y trocea el tomate y las espinacas.","Calienta las lentejas, mezcla con las verduras y aliña con el aceite."],
      "Alternativa del recetario: cantidades orientativas."]
  ]
};

// Se registra después de las recetas semanales para conservar las elecciones por índice.
function appendReferenceRecipes() {
  recipesByMoment.dinner.push(["Tostadas de jamón serrano y salmón ahumado","training",8,[["Pan blanco","100–110 g"],["Jamón serrano","60 g (magro)"],["Salmón ahumado","60 g"],["Aceite de oliva virgen extra","10 g"],["Yogur de proteínas","1 unidad (mín. 10 g de proteína)"]],["Pesa el pan y divídelo en dos mitades; tuéstalas.","Reparte los 10 g de aceite.","Coloca 60 g de jamón serrano en una mitad y 60 g de salmón en la otra.","Sirve con el yogur de postre."],"Referencia 1.0: dos mitades, una de jamón y otra de salmón."]);
  recipesByMoment.lunch.push(['Ensalada mixta con pollo y arroz basmati', 'rest', 20,
    [['Lechuga','Al gusto (50 g orientativos)'],['Tomate','1 unidad orientativa'],['Cebolla','¼ unidad orientativa'],
      ['Aceitunas negras','30 g'],['Pechuga de pollo','200 g'],['Vasitos de arroz','125 g precocinado'],
      ['Aceite de oliva virgen extra','Al gusto'],['Vinagre','Al gusto'],['Yogur bífidus','1 unidad 0 %']],
    ['Lava y corta la lechuga, el tomate y la cebolla. Añade 30 g de aceitunas.',
      'Aliña la ensalada con aceite y/o vinagre al gusto.',
      'Sazona los 200 g de pollo y hazlos a la plancha hasta que estén completamente cocinados.',
      'Calienta el vasito de arroz según el envase y sirve con el pollo. Toma el yogur de postre.'],
    'Referencia 1.0. Puede usarse pavo en igual cantidad. Las verduras y el aceite del aliño no están cuantificados en el plan.']);
}
function findRecipeByTitle(title) {
  return Object.values(recipesByMoment).flat().find(recipe => recipe[0] === title);
}

// Interpretación conservadora de cantidades antiguas. El texto original sigue siendo
// la fuente visible y no se presume el peso de una unidad ni el estado de un alimento.
function parseRecipeAmount(amount) {
  const sourceText = String(amount ?? '');
  const normalized = sourceText.trim().toLowerCase().replace(/(\d)([½¼¾])/g, '$1 $2');
  const numberPattern = '(?:\\d+(?:[.,]\\d+)?|[½¼¾])';
  const unitPattern = 'cucharadas? de postre|cucharaditas?|cucharadas?|unidades?|piezas?|tazas?|pizcas?|dientes?|ml|g';
  const match = normalized.match(new RegExp('^(' + numberPattern + ')(?:\\s*[-–—]\\s*(' + numberPattern + '))?\\s+(' + unitPattern + ')(?=\\s|\\(|$)(.*)
function recipeDetails(recipe, className = 'meal-ingredients', summary = 'Ingredientes y preparación') {
  const [, , minutes, , steps, note, source] = recipe;
  return '<details class="' + esc(className) + '"><summary>' + esc(summary) + '</summary>' +
    '<p class="muted">1 ración · ' + minutes + ' min aprox.</p>' +
    (note ? '<p class="muted">' + esc(note) + '</p>' : '') +
    '<ul>' + recipeIngredients(recipe).map(({ product, sourceText }) => '<li>' + esc(product) + ' · ' + esc(sourceText) + '</li>').join('') +
    '</ul><strong>Preparación</strong><ol>' + steps.map(step => '<li>' + esc(step) + '</li>').join('') +
    '</ol>' + recipeSourceLink(source) + '</details>';
}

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
));
  const empty = { sourceText, min: null, max: null, unit: null, kind: 'unspecified', states: [], qualifier: sourceText };
  if (!match) return empty;
  const number = value => ({'½':0.5,'¼':0.25,'¾':0.75})[value] ?? Number(value.replace(',', '.'));
  const [, first, last, unitText, remainder] = match;
  const min = number(first), max = last ? number(last) : min;
  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) return empty;
  const units = {'unidades':'unidad','piezas':'pieza','tazas':'taza','pizcas':'pizca','dientes':'diente','cucharaditas':'cucharadita','cucharadas':'cucharada','cucharadas de postre':'cucharada de postre'};
  const qualifier = remainder.trim();
  const states = [];
  if (/\ben seco\b/.test(qualifier)) states.push('dry');
  if (/\bcrud[oa]s?\b/.test(qualifier)) states.push('raw');
  if (/\b(?:cocinad[oa]s?|cocid[oa]s?|precocinad[oa]s?)\b/.test(qualifier)) states.push('cooked');
  if (/\bescurrid[oa]s?\b/.test(qualifier)) states.push('drained');
  if (/\bcongelad[oa]s?\b/.test(qualifier)) states.push('frozen');
  if (/\blimpi[oa]s?\b/.test(qualifier)) states.push('cleaned');
  // Las aclaraciones no reconocidas pueden incluir otros ingredientes o condiciones.
  // Se conservan como tales, sin tratarlas como una cantidad exacta sin reservas.
  const onlyState = /^(?:(?:en seco|crud[oa]s?|cocinad[oa]s?|cocid[oa]s?|precocinad[oa]s?|escurrid[oa]s?|congelad[oa]s?|limpi[oa]s?)\s*)+$/.test(qualifier);
  const kind = /aprox|orientativ/.test(qualifier) ? 'estimated' :
    qualifier && !onlyState ? 'qualified' : last ? 'range' : 'exact';
  return { sourceText, min, max, unit: units[unitText] || unitText, kind, states, qualifier };
}

function recipeIngredients(recipe) {
  return (recipe?.[3] || []).map(([product, amount]) => ({ product, ...parseRecipeAmount(amount) }));
}

// La misma ficha se consulta desde Hoy, Agenda y el menú, sin duplicar datos.
function recipeDetails(recipe, className = 'meal-ingredients', summary = 'Ingredientes y preparación') {
  const [, , minutes, ingredients, steps, note, source] = recipe;
  return '<details class="' + esc(className) + '"><summary>' + esc(summary) + '</summary>' +
    '<p class="muted">1 ración · ' + minutes + ' min aprox.</p>' +
    (note ? '<p class="muted">' + esc(note) + '</p>' : '') +
    '<ul>' + ingredients.map(([name, amount]) => '<li>' + esc(name) + ' · ' + esc(amount) + '</li>').join('') +
    '</ul><strong>Preparación</strong><ol>' + steps.map(step => '<li>' + esc(step) + '</li>').join('') +
    '</ol>' + recipeSourceLink(source) + '</details>';
}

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
