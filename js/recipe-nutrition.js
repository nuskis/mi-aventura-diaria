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
