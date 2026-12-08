'use strict';

// Adaptaciones propias de una ración. Los enlaces llevan a las ideas originales.
const weeklyRecipes = [
  {
    "id": "chickpea-tacos",
    "moment": "dinner",
    "source": "https://www.directoalpaladar.com/recetario/tacos-veganos-de-garbanzos-y-soja-la-receta-que-convencera-a-todos-en-casa",
    "recipe": [
      "Tacos crujientes de garbanzos y limón",
      "both",
      25,
      [
        [
          "Garbanzos",
          "150 g cocidos escurridos"
        ],
        [
          "Tortillas de trigo",
          "60 g (2 pequeñas aprox.)"
        ],
        [
          "Limón",
          "½ unidad"
        ],
        [
          "Pimentón",
          "½ cucharadita"
        ],
        [
          "Yogur natural desnatado",
          "30 g"
        ]
      ],
      [
        "Enjuaga, escurre y seca los garbanzos. Pésalos.",
        "Dóralos en sartén con pimentón durante 8–10 minutos.",
        "Calienta las tortillas, rellena con garbanzos y añade yogur y limón."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "apple-blinis",
    "moment": "brunch",
    "source": "https://www.recetasdeescandalo.com/cocina/",
    "recipe": [
      "Tostaditas de manzana y queso de cabra",
      "both",
      15,
      [
        [
          "Pan blanco",
          "60 g"
        ],
        [
          "Manzana",
          "½ unidad"
        ],
        [
          "Queso de cabra",
          "40 g"
        ]
      ],
      [
        "Pesa el pan y el queso; corta la manzana fina.",
        "Dora la manzana en sartén 3–4 minutos por lado.",
        "Tuesta el pan y monta con el queso y la manzana."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "chickpea-pot",
    "moment": "lunch",
    "source": "https://www.recetasdeescandalo.com/potaje-de-garbanzos-con-verduras-facil-y-rico/",
    "recipe": [
      "Garbanzos melosos con tomate y espinacas",
      "both",
      35,
      [
        [
          "Garbanzos",
          "180 g cocidos escurridos"
        ],
        [
          "Tomate triturado",
          "150 g"
        ],
        [
          "Espinacas",
          "80 g"
        ],
        [
          "Cebolla",
          "½ unidad"
        ],
        [
          "Pimentón",
          "½ cucharadita"
        ]
      ],
      [
        "Pica la cebolla y póchala en sartén antiadherente con un poco de agua.",
        "Añade tomate y pimentón, cocina 8 minutos.",
        "Incorpora los garbanzos enjuagados y escurridos; cocina 10 minutos y añade espinacas al final."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "oat-pancakes",
    "moment": "breakfast",
    "recipe": [
      "Tortitas de avena y plátano",
      "both",
      20,
      [
        [
          "Copos de avena",
          "40 g"
        ],
        [
          "Plátano",
          "1 unidad"
        ],
        [
          "Huevos",
          "1 unidad"
        ],
        [
          "Canela",
          "1 pizca"
        ]
      ],
      [
        "Tritura la avena, el plátano, el huevo y la canela.",
        "Deja reposar 3 minutos.",
        "Vierte porciones pequeñas en una sartén antiadherente a fuego medio; voltea cuando cuajen y cocina por ambos lados."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "baked-apple",
    "moment": "snack",
    "recipe": [
      "Manzana asada con avena crujiente",
      "both",
      30,
      [
        [
          "Manzana",
          "1 unidad"
        ],
        [
          "Copos de avena",
          "20 g"
        ],
        [
          "Canela",
          "1 pizca"
        ],
        [
          "Yogur natural desnatado",
          "1 unidad (125 g aprox.)"
        ]
      ],
      [
        "Precalienta el horno a 180 °C.",
        "Lava y parte la manzana, retira el corazón y reparte la avena y canela.",
        "Hornea 20–25 minutos hasta que esté tierna; sirve templada con yogur."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "lemon-chicken",
    "moment": "lunch",
    "source": "https://www.directoalpaladar.com/recetario/recetas-rapidas-para-comer-cenar-bien-poco-tiempo-menu-semanal-9-junio",
    "recipe": [
      "Pollo al limón con patatas doradas",
      "both",
      55,
      [
        [
          "Pechuga de pollo",
          "150 g"
        ],
        [
          "Limón",
          "1 unidad"
        ],
        [
          "Ajo",
          "1 diente"
        ],
        [
          "Patatas",
          "250 g"
        ],
        [
          "Aceite de oliva virgen extra",
          "10 g"
        ]
      ],
      [
        "Precalienta el horno a 200 °C. Corta la patata y mezcla con parte del aceite.",
        "Hornea 20 minutos; mientras, aliña el pollo con ajo, limón y el aceite restante.",
        "Añade el pollo a la bandeja y hornea hasta que esté completamente cocinado y la patata tierna (15–25 minutos, según grosor)."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "paprika-eggs",
    "moment": "dinner",
    "recipe": [
      "Huevos al plato con tomate y pimentón",
      "both",
      25,
      [
        [
          "Huevos",
          "2 unidades"
        ],
        [
          "Tomate triturado",
          "150 g"
        ],
        [
          "Pimentón",
          "1 pizca"
        ],
        [
          "Cebolla",
          "½ unidad"
        ],
        [
          "Pan blanco",
          "40 g"
        ]
      ],
      [
        "Pica la cebolla y póchala en sartén antiadherente.",
        "Agrega tomate y pimentón, cocina 8–10 minutos hasta reducir.",
        "Abre dos huecos, casca los huevos, tapa y cocina hasta cuajar.",
        "Tuesta el pan y sirve."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  },
  {
    "id": "pineapple-yogurt",
    "moment": "after",
    "recipe": [
      "Yogur con piña dorada y avena tostada",
      "both",
      15,
      [
        [
          "Piña",
          "100 g limpios"
        ],
        [
          "Copos de avena",
          "30 g"
        ],
        [
          "Yogur natural desnatado",
          "1 unidad (125 g aprox.)"
        ],
        [
          "Canela",
          "1 pizca"
        ]
      ],
      [
        "Pesa y tuesta la avena en sartén seca 3–4 minutos.",
        "Corta y dora la piña 3–5 minutos, añade canela.",
        "Sirve sobre el yogur y termina con la avena."
      ],
      "Receta adicional: cantidades orientativas por ración, no pertenecen al plan nutricional de referencia."
    ]
  }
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
