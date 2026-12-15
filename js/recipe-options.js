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
