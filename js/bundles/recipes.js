// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/recipes.js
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
  const normalized = sourceText.trim().toLowerCase();
  const match = normalized.match(/^(\d+(?:[.,]\d+)?|[½¼¾])(?:\s*[-–—]\s*(\d+(?:[.,]\d+)?|[½¼¾]))?\s+(cucharadas? de postre|cucharaditas?|cucharadas?|unidad(?:es)?|piezas?|tazas?|pizcas?|dientes?|ml|g)(?=\s|\(|$)(.*)$/);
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

// La adaptación solo afecta a los dos desayunos de referencia, no al catálogo ni a otras tomas.
function referenceBananaBreakfast(recipe) {
  return ['Porridge de plátano con huevos revueltos','Porridge de plátano y crema de cacahuete'].includes(recipe?.[0]);
}

function recipeBananaUnits(recipe) {
  const item = recipeIngredients(recipe).find(i => i.product === 'Plátano');
  return item?.unit === 'unidad' && item.min === item.max && item.kind === 'exact' ? item.min : undefined;
}

function breakfastWithBanana(recipe, units) {
  if (!referenceBananaBreakfast(recipe) || ![0.5,1].includes(units)) return recipe;
  const amount = units === 0.5 ? '½ unidad' : '1 unidad';
  const portion = units === 0.5 ? 'medio plátano' : 'un plátano entero';
  const ingredients = recipe[3].map(([name,value]) => [name,name === 'Plátano' ? amount : value]);
  const steps = recipe[4].map(step => step.startsWith('Añade el medio plátano reservado')
    ? 'Añade ' + portion + ' y la canela.'
    : step.startsWith('Corta el plátano y añádelo')
      ? 'Corta ' + portion + ' y añádelo con la canela y la cucharada de crema de cacahuete.' : step);
  const note = recipe[5].replace('plátano repartido con el preentreno','cantidad de plátano según el preentreno');
  return [recipe[0],recipe[1],recipe[2],ingredients,steps,note,recipe[6]];
}

// La misma ficha se consulta desde Hoy, Agenda y el menú, sin duplicar datos.
function recipeDetails(recipe, className = 'meal-ingredients', summary = 'Ingredientes y preparación') {
  const [, , minutes, , steps, note, source] = recipe;
  return '<details class="' + esc(className) + '"><summary>' + esc(summary) + '</summary>' +
    (typeof nutritionDetails==='function'?nutritionDetails(recipe):'')+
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
  return '<details class="recipe-card" data-preference="'+(typeof recipePreference==='function'?recipePreference(recipe):'neutral')+'" data-recipe-moment="' + moment + '" data-recipe-day="' + dayType + '">' +
    '<summary><strong>' + esc(name) + '</strong> <small>' + time + ' · ' + recipeDayTypes[dayType] + '</small></summary>' +
    (typeof nutritionDetails==='function'?nutritionDetails(recipe):'')+
    (typeof preferenceButtons==='function'?preferenceButtons(recipe,moment,index):'')+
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
  return '<details class="recipe-book"><summary>Recetario</summary><p role="status" data-preference-status></p><div class="recipe-filters">' +
    '<div><label for="recipe-moment">Momento</label><select id="recipe-moment" data-recipe-filter="moment"><option value="">Todos</option>' +
    Object.entries(recipeMoments).map(([id, label]) => '<option value="' + id + '">' + label + '</option>').join('') +
    '</select></div><div><label for="recipe-day">Tipo de día</label><select id="recipe-day" data-recipe-filter="day"><option value="">Todos</option>' +
    '<option value="training">Entreno</option><option value="rest">Descanso</option></select></div>'+
    '<label>Preferencia<select data-recipe-filter="preference"><option value="">Todas</option>'+
    '<option value="favorite">Favoritas</option><option value="discarded">Excluidas de sugerencias</option></select></label></div>' +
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
  const preference=book.querySelector('[data-recipe-filter="preference"]')?.value;
  for (const card of book.querySelectorAll('[data-recipe-moment]')) {
    card.hidden = (preference&&card.dataset.preference!==preference) || (moment && card.dataset.recipeMoment !== moment) ||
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
;
// js/weekly-recipes.js
'use strict';

// Adaptaciones propias de una ración. Los enlaces llevan a las ideas originales.
const weeklyRecipes = [
  { id: "chickpea-tacos", moment: "dinner", source: "https://www.directoalpaladar.com/recetario/tacos-veganos-de-garbanzos-y-soja-la-receta-que-convencera-a-todos-en-casa",
    recipe: ["Tacos crujientes de garbanzos y limón", "both", 25,
      [["Garbanzos","150 g cocidos escurridos"],["Tortillas de trigo","60 g (2 pequeñas aprox.)"],["Limón","½ unidad"],["Pimentón","½ cucharadita"],["Yogur natural desnatado","30 g"]],
      ["Enjuaga, escurre y seca los garbanzos. Pésalos.","Dóralos en sartén con pimentón durante 8–10 minutos.","Calienta las tortillas, rellena con garbanzos y añade yogur y limón."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "apple-blinis", moment: "brunch", source: "https://www.recetasdeescandalo.com/cocina/",
    recipe: ["Tostaditas de manzana y queso de cabra", "both", 15,
      [["Pan blanco","60 g"],["Manzana","½ unidad"],["Queso de cabra","40 g"]],
      ["Pesa el pan y el queso; corta la manzana fina.","Dora la manzana en sartén 3–4 minutos por lado.","Tuesta el pan y monta con el queso y la manzana."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "chickpea-pot", moment: "lunch", source: "https://www.recetasdeescandalo.com/potaje-de-garbanzos-con-verduras-facil-y-rico/",
    recipe: ["Garbanzos melosos con tomate y espinacas", "both", 35,
      [["Garbanzos","180 g cocidos escurridos"],["Tomate triturado","150 g"],["Espinacas","80 g"],["Cebolla","½ unidad"],["Pimentón","½ cucharadita"]],
      ["Pica la cebolla y póchala en sartén antiadherente con un poco de agua.","Añade tomate y pimentón, cocina 8 minutos.","Incorpora los garbanzos enjuagados y escurridos; cocina 10 minutos y añade espinacas al final."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "oat-pancakes", moment: "breakfast",
    recipe: ["Tortitas de avena y plátano", "both", 20,
      [["Copos de avena","40 g"],["Plátano","1 unidad"],["Huevos","1 unidad"],["Canela","1 pizca"]],
      ["Tritura la avena, el plátano, el huevo y la canela.","Deja reposar 3 minutos.","Vierte porciones pequeñas en una sartén antiadherente a fuego medio; voltea cuando cuajen y cocina por ambos lados."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "baked-apple", moment: "snack",
    recipe: ["Manzana asada con avena crujiente", "both", 30,
      [["Manzana","1 unidad"],["Copos de avena","20 g"],["Canela","1 pizca"],["Yogur natural desnatado","1 unidad (125 g aprox.)"]],
      ["Precalienta el horno a 180 °C.","Lava y parte la manzana, retira el corazón y reparte la avena y canela.","Hornea 20–25 minutos hasta que esté tierna; sirve templada con yogur."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "lemon-chicken", moment: "lunch", source: "https://www.directoalpaladar.com/recetario/recetas-rapidas-para-comer-cenar-bien-poco-tiempo-menu-semanal-9-junio",
    recipe: ["Pollo al limón con patatas doradas", "both", 55,
      [["Pechuga de pollo","150 g"],["Limón","1 unidad"],["Ajo","1 diente"],["Patatas","250 g"],["Aceite de oliva virgen extra","10 g"]],
      ["Precalienta el horno a 200 °C. Corta la patata y mezcla con parte del aceite.","Hornea 20 minutos; mientras, aliña el pollo con ajo, limón y el aceite restante.","Añade el pollo a la bandeja y hornea hasta que esté completamente cocinado y la patata tierna (15–25 minutos, según grosor)."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "paprika-eggs", moment: "dinner",
    recipe: ["Huevos al plato con tomate y pimentón", "both", 25,
      [["Huevos","2 unidades"],["Tomate triturado","150 g"],["Pimentón","1 pizca"],["Cebolla","½ unidad"],["Pan blanco","40 g"]],
      ["Pica la cebolla y póchala en sartén antiadherente.","Agrega tomate y pimentón, cocina 8–10 minutos hasta reducir.","Abre dos huecos, casca los huevos, tapa y cocina hasta cuajar.","Tuesta el pan y sirve."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] },
  { id: "pineapple-yogurt", moment: "after",
    recipe: ["Yogur con piña dorada y avena tostada", "both", 15,
      [["Piña","100 g limpios"],["Copos de avena","30 g"],["Yogur natural desnatado","1 unidad (125 g aprox.)"],["Canela","1 pizca"]],
      ["Pesa y tuesta la avena en sartén seca 3–4 minutos.","Corta y dora la piña 3–5 minutos, añade canela.","Sirve sobre el yogur y termina con la avena."],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."] }
];

for (const entry of weeklyRecipes) {
  entry.recipe[6] = entry.source;
  entry.index = recipesByMoment[entry.moment].push(entry.recipe) - 1;
}

appendReferenceRecipes();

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
  const eligible=weeklyRecipes.filter(entry=>typeof recipePreference!=='function'||recipePreference(entry.recipe)!=='discarded');
  if(!eligible.length)return [];
  const primary = eligible[week % eligible.length];
  const knownProducts = new Set(mealPlanIngredients(days).map(({ product }) => shoppingProductKey(product)));
  for (const product of mealPlanPriorityProducts()) knownProducts.add(product);
  const secondary = eligible.filter((entry) => entry !== primary &&
    !savedWeeklyRecipe(entry) && entry.recipe[3].filter(([name]) => knownProducts.has(shoppingProductKey(name))).length >= 2)
    .sort((a, b) => a.id.localeCompare(b.id));
  return secondary.length ? [primary, secondary[week % secondary.length]] : [primary];
}

function weeklyRecipeFitsDay(entry, dayPlan) {
  const weekday = new Date(dayPlan.date + 'T12:00:00').getDay();
  return (entry.recipe[2] <= 35 || weekday === 0 || weekday === 6) &&
    dayPlan.meals.some(({ moment, locked }) => moment === entry.moment && !locked);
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
        '<p class="muted">' + esc(entry.recipe[5] || '') + '</p>' + recipeSourceLink(entry.source) + '</details>' +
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
;
// js/recipe-options.js
'use strict';

// Añadir al final conserva los índices de recetas guardados en menús anteriores.
// Cada variante mantiene las cantidades de su plato de origen y su tipo de día.
function addPlanVariant(moment,source,title,swaps,note) {
  const base=recipesByMoment[moment].find(recipe=>recipe[0]===source);
  if(!base)throw new Error('Missing recipe: '+source);
  const replace=text=>swaps.reduce((value,[from,to])=>value.replaceAll(from,to),text);
  const ingredients=base[3].map(([name,amount])=>[replace(name),amount]);
  const steps=base[4].map(replace);
  recipesByMoment[moment].push([title,base[1],base[2],ingredients,steps,'Referencia 1.1 · Variante. '+note]);
}

const turkeySwaps=[['Pechuga de pollo','Pechuga de pavo'],['pollo','pavo']];
const pastaSaladTitle='Ensalada de pasta con pollo y queso fresco';
const riceSaladTitle='Ensalada mixta con pollo y arroz basmati';
const scrambleTitle='Revuelto de champiñones con jamón';
const pizzaTitle='Pizza de tortilla con atún y mozzarella';
addPlanVariant('lunch',pastaSaladTitle,'Ensalada de pasta con pavo y queso fresco',turkeySwaps,
  'Pavo en la misma cantidad. Las verduras se ajustan al gusto.');
addPlanVariant('lunch',pastaSaladTitle,'Pasta tricolor con espinacas y pollo',
  [['Pasta integral','Pasta tricolor'],['Brotes tiernos','Espinacas'],['brotes','espinacas'],['los espinacas','las espinacas']],
  'Pasta tricolor y espinacas. Las cantidades de verdura son orientativas.');
addPlanVariant('lunch','Lubina con patatas y tomate','Dorada con patatas y tomate',
  [['Lubina','Dorada'],['lubina','dorada']],'Una dorada. El plan no indica el peso neto del pescado.');
addPlanVariant('lunch',riceSaladTitle,'Ensalada mixta con pavo y arroz basmati',turkeySwaps,
  'Pavo en la misma cantidad. El aliño y las verduras de la ensalada se ajustan al gusto.');
addPlanVariant('lunch',riceSaladTitle,'Ensalada con pollo y arroz al vinagre',
  [['Aceite de oliva virgen extra','Vinagre'],['aceite y/o vinagre','vinagre']],
  'Aliño de vinagre sin aceite añadido.');
const vinegarSalad=recipesByMoment.lunch.at(-1);
vinegarSalad[3]=vinegarSalad[3].filter(([name],index,rows)=>rows.findIndex(row=>row[0]===name)===index);
addPlanVariant('dinner',pizzaTitle,'Pizza de tortilla con bonito y mozzarella',
  [['Atún al natural','Bonito al natural'],['atún','bonito']],'Bonito al natural en lugar de atún.');
addPlanVariant('dinner',pizzaTitle,'Pizza integral de atún y mozzarella',
  [['Tortillas de trigo','Tortillas de trigo integral'],['las tortillas','las tortillas integrales']],
  'La base integral conserva el peso total indicado.');
addPlanVariant('dinner',scrambleTitle,'Revuelto de setas con jamón',
  [['Champiñones','Setas'],['los champiñones','las setas'],['champiñones','setas']],
  'Reparte el aceite entre el salteado y las tostadas.');
addPlanVariant('dinner',scrambleTitle,'Revuelto mixto de setas y champiñones',
  [['Champiñones','Mezcla de setas y champiñones'],['los champiñones','las setas y los champiñones']],
  'Los 150–200 g corresponden al total de la mezcla.');
addPlanVariant('dinner',scrambleTitle,'Tostadas con revuelto de champiñones al perejil',
  [],'Mismos ingredientes y cantidades, con el revuelto sobre el pan.');
recipesByMoment.dinner.at(-1)[4].splice(-1,1,'Reparte el revuelto sobre las tostadas, termina con perejil y sirve el yogur de postre.');

function planRecipe(recipe) {
  return /^Referencia 1\.[01]/.test(recipe?.[5]||'')||
    (typeof balancedAlternative==='function'&&balancedAlternative(recipe));
}

function recipePreference(recipe) {
  const value=s.recipePreferences?.[recipe?.[0]];
  return ['favorite','discarded'].includes(value)?value:'neutral';
}

function preferenceButtons(recipe,moment,index) {
  const value=recipePreference(recipe);
  const button=(key,label)=>'<button type="button" data-action="recipe-preference" data-moment="'+moment+
    '" data-index="'+index+'" data-value="'+key+'" aria-pressed="'+(value===key)+'">'+label+'</button>';
  return '<div class="actions">'+button('favorite',value==='favorite'?'★ Quitar de favoritas':'☆ Favorita')+
    button('discarded',value==='discarded'?'Volver a sugerir':'No volver a sugerir')+'</div>';
}

function changeRecipePreference(button) {
  const {moment,index,value}=button.dataset;
  const recipe=recipesByMoment[moment]?.[index];
  if(!recipe||!['favorite','discarded'].includes(value))return;
  const book=button.closest('.recipe-book');
  const filters=[...book.querySelectorAll('[data-recipe-filter]')].map(field=>field.value);
  const prefs=s.recipePreferences??={};
  if(recipePreference(recipe)===value)delete prefs[recipe[0]];
  else {
    prefs[recipe[0]]=value;
    if(value==='discarded')replacePendingRecipe(moment,recipe);
  }
  save();
  const updated=document.querySelector('.recipe-book');
  if(!updated)return;
  updated.open=true;
  updated.querySelectorAll('[data-recipe-filter]').forEach((field,i)=>field.value=filters[i]);
  filterShoppingRecipes(updated);
  const card=updated.querySelector('[data-moment="'+moment+'"][data-index="'+index+'"]')?.closest('.recipe-card');
  if(card&&!card.hidden)card.open=true;
  const notice=updated.querySelector('[data-preference-status]');
  if(notice&&recipePreference(recipe)==='discarded'){
    const missing=proposedMealPlan().some(entry=>entry.meals.some(row=>row.moment===moment&&noRecipeNotice(row,entry.date)));
    notice.textContent=missing?'Receta excluida. Hay comidas sin alternativa automática. Revisa tu menú.':
      'Receta excluida. Se conservan las preparaciones iniciadas y las comidas ya hechas.';
  }
}

function recipeStockScore(recipe,date) {
  const home=foodHome(date);
  if(!home)return 0;
  const ingredients=recipeIngredients(recipe);
  const covered=ingredients.reduce((sum,demand)=>{
    const id=foodProductId(demand.product);
    const result=foodNeedResult({home,id,restock:false,demands:[{...demand,date}]});
    return sum+(result.status==='covered'?1:0);
  },0);
  return covered/Math.max(1,ingredients.length);
}

function planAlternatives(row,date) {
  if(row.locked||!row.selected||!['lunch','dinner'].includes(row.moment))return [];
  const task=mealPlanProgress(date,row.moment).task;
  const prep=task&&s.tasks.find(t=>t.mealPreparationFor===task.id);
  const slot=prep&&s.plans?.[date]?.items.find(item=>item.taskId===prep.id&&!item.unscheduled);
  const minutes=slot?.duration??row.selected.recipe[2];
  const basket=typeof menuProductsByHome==='function'?menuProductsByHome(mealPlanDates(),false).get(foodHome(date)):null;
  return row.options.filter(option=>option.index!==row.selected.index&&planRecipe(option.recipe)&&
    recipePreference(option.recipe)!=='discarded').map(option=>{
      const recipe=option.recipe;
      return {...option,minutes,added:basket?extraShoppingProducts(recipe,date,basket):0,stock:recipeStockScore(recipe,date),favorite:recipePreference(recipe)==='favorite',
        fits:recipe[2]<=minutes};
    }).sort((a,b)=>Number(b.fits)-Number(a.fits)||a.added-b.added||b.stock-a.stock||Number(b.favorite)-Number(a.favorite)||
      a.recipe[2]-b.recipe[2]).slice(0,3);
}

function alternativePanel(row,date) {
  const options=planAlternatives(row,date);
  if(!options.length)return '';
  return '<details><summary>Alternativas del plan ('+options.length+')</summary>'+
    options.map(({recipe,index,favorite,fits})=>'<div><strong>'+esc((favorite?'★ ':'')+recipe[0])+
      '</strong> · '+recipe[2]+' min'+(fits?'':' · requiere más tiempo')+
      recipeDetails(recipe,'meal-ingredients','Ver receta')+
      '<button type="button" data-action="choose-alternative" data-date="'+date+'" data-moment="'+row.moment+
      '" data-index="'+index+'">Cambiar solo este día</button></div>').join('')+'</details>';
}

function chooseAlternative(button) {
  const {date,moment,index}=button.dataset;
  const row=proposedMealPlan().find(entry=>entry.date===date)?.meals.find(meal=>meal.moment===moment);
  if(!row||!planAlternatives(row,date).some(option=>String(option.index)===index))return;
  const field=button.closest('fieldset').querySelector('[data-meal-field="'+moment+'"]');
  // El cambio puntual no debe arrastrar la misma receta a mañana.
  const saved=(s.mealPlan??={})[date]??={mode:'auto',meals:{}};
  (saved.separateCooking??={})[moment]=recipesByMoment[moment][Number(index)][0];
  field.value=index;
  updateMealPlanChoice(field);
}

function hasPreparedServing(date,moment,title) {
  return typeof savedServing==='function'&&Boolean(savedServing(date,moment,foodHome(date),title));
}

function replacePendingRecipe(moment,recipe) {
  const title=recipe[0];
  const dates=new Set([...Object.keys(s.mealPlan||{}),...Object.keys(s.mealPlanAutomatic||{})]);
  for(const date of dates){
    if(date<day()||mealPlanProgress(date,moment).locked||hasPreparedServing(date,moment,title))continue;
    const saved=s.mealPlan?.[date];
    if(recipesByMoment[moment][saved?.meals?.[moment]]?.[0]===title){
      delete saved.meals[moment];
      if(saved.separateCooking?.[moment]===title)delete saved.separateCooking[moment];
    }
    const automatic=s.mealPlanAutomatic?.[date];
    if(automatic?.[moment]===title)delete automatic[moment];
  }
}

function recipeAllowed(date,moment,recipe) {
  return recipePreference(recipe)!=='discarded'||hasPreparedServing(date,moment,recipe[0]);
}

function noRecipeNotice(row,date) {
  if(row.locked||row.selected||s.mealPlan?.[date]?.meals?.[row.moment]==='none')return '';
  const excluded=recipesByMoment[row.moment].some(recipe=>recipePreference(recipe)==='discarded');
  return excluded?'<p role="status">Sin receta automática disponible. Revisa las recetas excluidas en el recetario.</p>':'';
}
;
// js/recipe-nutrition.js
'use strict';

// Porción de consulta en gramos, kcal, proteínas, hidratos disponibles y grasas.
// Health Canada: hidratos totales menos fibra; las trazas se aproximan a cero.
// Las etiquetas europeas ya separan la fibra. Se conserva la energía declarada.
const foodValues={
  'Pasta integral':[100,347,13,64,2.5],
  'Pechuga de pollo':[100,104,23,0.9,1],
  'Queso fresco de Burgos':[100,181,12,4,13],
  'Aceite de oliva virgen extra':[100,900,0,0,100],
  'Mozzarella':[100,321,22,2,25],
  'Yogur bífidus':[100,42,4,5,0.4],
  'Yogur de proteínas':[100,50,8,4.1,0.5],
  'Brotes tiernos':[58,12,1,0.9,0],
  'Tomates cherry':[123,22,1,3.5,0],
  'Tomate':[123,22,1,3.5,0],
  'Tomate triturado':[127,22,1,3.7,0],
  'Manzana':[138,72,0,16.4,0],
  'Lechuga':[59,10,1,0.8,0],
  'Cebolla':[41,17,0,3.4,0],
  'Aceitunas negras':[16,13,0,1,1],
  'Vasitos de arroz':[83,109,2,23.6,0],
  'Arroz':[83,109,2,23.6,0],
  'Tortillas de trigo':[49,159,4,25.4,3],
  'Atún al natural':[75,87,19,0,1],
  'Champiñones':[54,12,2,1.4,0],
  'Jamón cocido':[56,62,10,1,2],
  'Huevos':[50,78,6,1,5],
  'Pan blanco':[35,93,3,17.2,1],
  'Patatas':[135,116,2,25.1,0],
  'Bacalao fresco':[75,79,17,0,1],
  'Salmón fresco':[75,155,17,0,9],
  'Pimiento rojo':[60,15,1,3.2,0],
  'Espinacas':[32,7,1,0.3,0],
  'Lentejas':[146,170,13,22.8,1],
  'Guisantes':[85,66,4,8.3,0],
  'Cuscús':[83,93,3,18.3,0]
};

const mealBenchmarks={
  lunchTraining:{title:pastaSaladTitle,grams:[90,150,80,50,80,10,0,120,138],
    note:'Pasta seca, pollo en crudo, 50 g de brotes, 80 g de tomate, 80 g de queso y una manzana de 138 g. Sin contar el limón.'},
  lunchRest:{title:riceSaladTitle,grams:[50,123,30,30,200,125,5,0,120],
    note:'Pollo en crudo, arroz cocido, 50 g de lechuga, 123 g de tomate, 30 g de cebolla y 5 g de aceite. Sin contar el vinagre.'},
  dinnerTraining:{title:pizzaTitle,grams:[105,150,90,80,150],
    note:'Puntos medios de los intervalos. Tortilla de trigo, atún escurrido y mozzarella rallada para pizza.'},
  dinnerRest:{title:scrambleTitle,grams:[175,60,100,100,10,0,0,0,150],
    note:'175 g de champiñones, jamón cocido magro y dos huevos de 50 g sin cáscara. Sin contar especias.'}
};

function nutrientTotals(ingredients,grams) {
  if(ingredients.length!==grams.length)return null;
  const totals=[0,0,0,0];
  for(const [index,[name]] of ingredients.entries()){
    const weight=grams[index];
    if(weight===0)continue;
    const values=foodValues[name];
    if(!values||!Number.isFinite(weight)||weight<=0)return null;
    for(let i=0;i<4;i++)totals[i]+=weight*values[i+1]/values[0];
  }
  return totals;
}

const nutritionByTitle=new Map();
for(const benchmark of Object.values(mealBenchmarks)){
  const recipe=findRecipeByTitle(benchmark.title);
  benchmark.totals=nutrientTotals(recipe[3],benchmark.grams);
  nutritionByTitle.set(benchmark.title,{benchmark,totals:benchmark.totals});
}

// Criterio de selección de la aplicación, no una pauta clínica.
function closeMealProfile(values,base) {
  return Boolean(values&&base&&[base[0]*0.07,5,8,4].every((limit,i)=>Math.abs(values[i]-base[i])<=limit));
}

function addBalancedDish(key,title,minutes,items,steps) {
  const benchmark=mealBenchmarks[key];
  const moment=key.startsWith('lunch')?'lunch':'dinner';
  const type=key.endsWith('Training')?'training':'rest';
  const dessert=moment==='lunch'?'Yogur bífidus':'Yogur de proteínas';
  items.push([dessert,moment==='lunch'?120:150,'1 unidad']);
  const ingredients=items.map(([name,grams,amount])=>[name,amount||grams+' g']);
  const totals=nutrientTotals(ingredients,items.map(item=>item[1]));
  if(!closeMealProfile(totals,benchmark.totals))return;
  const note='Propuesta de la app basada en '+benchmark.title+'. Pesos en crudo salvo indicación. Incluye el postre.';
  steps.push(moment==='lunch'?'Termina con un yogur bífidus 0 % de 120 g.':'Termina con un yogur de proteínas de 150 g.');
  recipesByMoment[moment].push([title,type,minutes,ingredients,steps,note]);
  nutritionByTitle.set(title,{totals,benchmark,alternative:true});
}

const oilName='Aceite de oliva virgen extra';
const applePortion=['Manzana',138,'1 pieza'];
addBalancedDish('lunchTraining','Cuscús con salmón, guisantes y pimiento',25,
  [['Salmón fresco',170,'170 g cocinado'],['Cuscús',230,'230 g cocido'],['Guisantes',100,'100 g cocidos'],['Pimiento rojo',100],[oilName,5],applePortion],
  ['Prepara el cuscús según el envase y cuece los guisantes. Pesa ambos ya cocidos.',
   'Corta el pimiento en tiras y saltéalo con el aceite. Cocina el salmón a la plancha hasta que esté hecho y pesa la porción cocinada.',
   'Mezcla el cuscús con las verduras y reparte el salmón en lascas. Toma la manzana de postre.']);
addBalancedDish('lunchTraining','Arroz salteado con lentejas, pollo y queso fresco',20,
  [['Arroz',145,'145 g cocido'],['Lentejas',100,'100 g cocidas'],['Pechuga de pollo',160],['Pimiento rojo',100],[oilName,10],['Queso fresco de Burgos',80],applePortion],
  ['Parte el pollo y el pimiento en dados. Saltea con el aceite hasta que el pollo esté completamente hecho.',
   'Incorpora el arroz y las lentejas ya cocidos y calienta todo bien. Retira del fuego y añade el queso en dados. Toma la manzana de postre.']);
addBalancedDish('lunchRest','Bacalao sobre patata chafada con espinacas',30,
  [['Bacalao fresco',185,'185 g cocinado'],['Patatas',200,'200 g cocidas'],['Espinacas',100],[oilName,6],['Tomate',100]],
  ['Cuece las patatas peladas hasta que estén tiernas. Pesa la ración y cháfala con la mitad del aceite.',
   'Hornea el bacalao hasta que esté hecho y pesa la porción. Saltea las espinacas con el aceite restante. Monta las capas y acompaña con tomate picado.']);
addBalancedDish('lunchRest','Ensalada rápida de lentejas, atún y picatostes',10,
  [['Atún al natural',145,'145 g escurrido'],['Lentejas',150,'150 g cocidas'],['Pimiento rojo',100],['Pan blanco',30],[oilName,5]],
  ['Escurre el atún y pesa las lentejas cocidas. Lava y corta el pimiento en dados pequeños.',
   'Tuesta el pan y córtalo en cubitos. Mezcla el resto con el aceite y añade los picatostes al servir.']);
addBalancedDish('dinnerTraining','Pimientos rellenos de arroz y pollo gratinados',30,
  [['Pechuga de pollo',155],['Arroz',180,'180 g cocido'],['Pimiento rojo',100],['Cebolla',50],['Mozzarella',50],[oilName,12]],
  ['Abre el pimiento, retira las semillas y hornéalo a 200 °C mientras preparas el relleno.',
   'Saltea la cebolla y el pollo picado con el aceite hasta que esté completamente cocinado. Añade el arroz cocido y calienta.',
   'Rellena el pimiento y reparte el sobrante alrededor. Cubre con mozzarella y gratina hasta dorar.']);
addBalancedDish('dinnerTraining','Pastel de bacalao, tomate y patata',35,
  [['Bacalao fresco',125,'125 g cocinado'],['Patatas',280,'280 g cocidas'],['Espinacas',100],['Mozzarella',65],[oilName,9],['Tomate triturado',150]],
  ['Cuece las patatas, pesa la cantidad cocida y tritura con el aceite. Cocina el bacalao y desmenúzalo retirando las espinas.',
   'Reduce el tomate con las espinacas en una sartén. Incorpora el pescado ya pesado y pasa la mezcla a una fuente.',
   'Cubre con el puré, reparte la mozzarella y gratina hasta dorar.']);
addBalancedDish('dinnerRest','Ensalada templada de salmón y patata',25,
  [['Salmón fresco',120,'120 g cocinado'],['Patatas',260,'260 g cocidas'],['Tomate',120],[oilName,10],['Espinacas',80]],
  ['Cuece las patatas peladas en dados y pesa la ración. Haz el salmón a la plancha y pesa la cantidad cocinada.',
   'Mezcla las espinacas lavadas con el tomate troceado y la patata templada. Añade el salmón en lascas y aliña con el aceite.']);
addBalancedDish('dinnerRest','Huevos al plato con lentejas y espinacas',18,
  [['Huevos',100,'2 unidades'],['Lentejas',180,'180 g cocidas'],['Tomate triturado',150],['Pan blanco',50],[oilName,12],['Espinacas',50]],
  ['Calienta el aceite, añade el tomate y deja que reduzca. Incorpora las lentejas cocidas y las espinacas.',
   'Haz dos huecos, añade los huevos y tapa hasta que cuajen. Acompaña con el pan tostado.']);

const nutrientSources=[
  "https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/nutrient-value-some-common-foods-2008.html",
  "https://www.carrefour.es/supermercado/pasta-espaguetis-integrales-barilla-500-g/R-720619037/p",
  "https://www.carrefour.es/supermercado/pechuga-de-pollo-corte-extrafino-320-g/R-711907656/p",
  "https://www.carrefour.es/supermercado/queso-fresco-de-burgos-carrefour-220-g-aprox/R-603504386/p",
  "https://www.carrefour.es/supermercado/aceite-de-oliva-virgen-extra-carrefour-extra-1-l/R-520660335/p",
  "https://galbani.es/quesos-galbani/galbani-mozzarella-cucina-rallada-speciale-pizza-150g/",
  "https://www.danone.es/producto/activia-0-natural-120g-x16/",
  "https://www.carrefour.es/supermercado/leche-fermentada-desnatada-natural-skyr-carrefour-sensation-150-g/R-VC4AECOMM-503694/p"
];

function balancedAlternative(recipe) {
  const profile=nutritionByTitle.get(recipe[0]);
  return Boolean(profile?.alternative&&closeMealProfile(profile.totals,profile.benchmark.totals));
}

function nutritionDetails(recipe) {
  const profile=nutritionByTitle.get(recipe[0]);
  if(!profile?.totals)return '';
  const {totals,benchmark,alternative}=profile;
  const labels=['Health Canada','Pasta','Pollo','Queso fresco','Aceite','Mozzarella','Yogur 0 %','Skyr'];
  const line=values=>Math.round(values[0])+' kcal · '+Math.round(values[1])+' g de proteína · '+
    Math.round(values[2])+' g de hidratos · '+Math.round(values[3])+' g de grasa';
  return '<details class="nutrition"><summary>Estimación nutricional por ración</summary>'+
    '<p><strong>'+line(totals)+'</strong></p>'+
    (alternative?'<p>Comparación con '+esc(benchmark.title)+'<br>'+line(benchmark.totals)+'</p>':'')+
    '<p>Supuestos del plato de referencia · '+esc(benchmark.note)+'</p>'+
    '<p>Incluye el postre. Se estima '+(benchmark.title===pizzaTitle||benchmark.title===scrambleTitle?
      'un skyr natural de 150 g.':'un yogur 0 % de 120 g.')+' Los valores varían según el producto y la preparación.</p>'+
    '<p>Fuentes · '+nutrientSources.map((url,i)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+labels[i]+'</a>').join(' · ')+'</p></details>';
}
