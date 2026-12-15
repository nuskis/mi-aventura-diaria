'use strict';

// La preparación y la comida comparten una única misión de referencia.
function consumptionMeal(task) {
  return task?.mealPreparationFor ? s.tasks.find(row=>row.id===task.mealPreparationFor) : task;
}

function consumeIngredient(home,date,ingredient,servings,receipt) {
  const entry=inventoryProduct(home,foodProductId(ingredient.product));
  if(entry?.tracking==='basic')return;
  const review=reason=>receipt.review.push(ingredient.product+' · '+reason);
  if(!entry||entry.tracking!=='quantity'||!['available','low'].includes(entry.availability)){
    review('sin existencias cuantificadas disponibles');
    return;
  }
  if(!['exact','range'].includes(ingredient.kind)||!foodUnits.includes(ingredient.unit)){
    review(ingredient.sourceText||'cantidad sin especificar');
    return;
  }
  const demand={...ingredient,date};
  const average=ingredient.kind==='range';
  let remaining=(average?(ingredient.min+ingredient.max)/2:ingredient.max)*servings;
  if(average)(receipt.estimates??=[]).push(ingredient.product+' · '+Number(remaining.toPrecision(10))+' '+ingredient.unit+' (punto medio)');
  const eligible=entry.lots.filter(lot=>usableFoodLot(lot,demand))
    .sort(compareFoodLots);
  if(!eligible.length){review('sin lotes compatibles · comprobar '+remaining+' '+ingredient.unit);return;}
  if(!receipt.changes.some(change=>change.id===entry.id))
    receipt.changes.push({id:entry.id,before:structuredClone(entry)});
  for(const lot of eligible){
    const used=Math.min(remaining,lot.quantity);
    lot.quantity=Number((lot.quantity-used).toPrecision(12));
    if(lot.packaged&&used>0&&lot.quantity>0)lot.opened=true;
    remaining-=used;
    if(remaining<=1e-8)break;
  }
  entry.lots=entry.lots.filter(lot=>lot.quantity>0);
  delete entry.menuReview;
  if(remaining>1e-8){
    review('faltan por comprobar '+Number(remaining.toPrecision(10))+' '+ingredient.unit);
    entry.quantityConfirmed=false;
  }
  if(!entry.lots.length)entry.availability=entry.quantityConfirmed?'unavailable':'unknown';
}

function undoFoodConsumption(task) {
  const meal=consumptionMeal(task);
  const receipt=meal?.foodReceipt;
  if(!receipt||receipt.owner!==task.id)return true;
  const entries=inventoryAt(receipt.home);
  // Una edición posterior tiene prioridad. Nunca se restaura una copia obsoleta.
  if(receipt.changes.some(change=>JSON.stringify(entries.find(row=>row.id===change.id))!==JSON.stringify(change.after)))
    return false;
  for(const change of receipt.changes)
    entries[entries.findIndex(row=>row.id===change.id)]=structuredClone(change.before);
  delete meal.foodReceipt;
  return true;
}

function consumptionServings(meal,title) {
  const choice=meal?.foodPortions;
  return choice?.title===title&&Number.isSafeInteger(choice.count)&&choice.count>=0?choice.count:1;
}

function recordFoodConsumption(task,item,date) {
  if(!task||(!task.mealPreparationFor&&!item?.mealRecipe))return;
  const meal=consumptionMeal(task);
  if(!meal||meal.foodReceipt)return;
  // No volver a cobrar una preparación anterior a la instalación de esta versión.
  if(!task.mealPreparationFor&&s.tasks.some(row=>row.mealPreparationFor===meal.id&&row.done))return;
  const title=task.mealPreparationFor?
    (item.name||task.name).match(/^Preparar(?: para llevar)? · (.+)$/)?.[1]:item.mealRecipe;
  const recipe=findRecipeByTitle(title);
  if(!recipe)return;
  const home=foodHome(date);
  const batch=typeof effectiveBatch==='function'?effectiveBatch(meal,title,date,home):null;
  const count=batch?.servings??consumptionServings(meal,title);
  const receipt={owner:task.id,title,home,date,count,changes:[],review:[]};
  if(batch?.role==='cook')receipt.extraFor=batch.date;
  if(batch?.ready)receipt.fromDate=batch.date;
  if(count&&!home)receipt.review.push('Vivienda sin confirmar');
  else if(count){
    const adjusted=breakfastWithBanana(recipe,item.mealBananaUnits);
    for(const ingredient of recipeIngredients(adjusted))
      consumeIngredient(home,date,ingredient,count,receipt);
    for(const change of receipt.changes)
      change.after=structuredClone(inventoryProduct(home,change.id));
  }
  meal.foodReceipt=receipt;
}

function allowConsumptionUndo(task) {
  if(undoFoodConsumption(task))return true;
  alert('La despensa ha cambiado desde esta preparación. Para proteger los cambios posteriores, revisa los lotes antes de deshacer.');
  return false;
}

function portionTotals(recipe,count) {
  if(count<=1)return '';
  return '<p>Para '+count+' raciones</p><ul>'+recipeIngredients(recipe).map(ingredient=>{
    const amount=ingredient.kind==='exact'?
      Number((ingredient.max*count).toPrecision(10))+' '+ingredient.unit+' '+ingredient.qualifier:
      count+' × ('+ingredient.sourceText+')';
    return '<li>'+esc(ingredient.product+' · '+amount.trim())+'</li>';
  }).join('')+'</ul>';
}

function consumptionControls(item,title,recipe) {
  const task=s.tasks.find(row=>row.id===item.taskId);
  const meal=consumptionMeal(task);
  if(!meal)return '';
  const receipt=meal.foodReceipt;
  if(receipt){
    const summary=receipt.count?'Raciones preparadas · '+receipt.count:'Sobras · sin descuento';
    return '<details class="fold"><summary>'+summary+(receipt.review.length?' · Revisar '+receipt.review.length:'')+'</summary>'+
      receipt.changes.map(change=>'<p>'+esc(change.before.name)+' · '+change.before.lots.map(lot=>{
        const remaining=change.after.lots.find(row=>row.id===lot.id)?.quantity||0;
        return remaining<lot.quantity?esc(Number((lot.quantity-remaining).toPrecision(10))+' '+lot.unit):'';
      }).filter(Boolean).join(' + ')+'</p>').join('')+
      (receipt.estimates||[]).map(note=>'<p>Estimación · '+esc(note)+'</p>').join('')+
      receipt.review.map(note=>'<p>Revisar · '+esc(note)+'</p>').join('')+
      '<small>Para corregir las raciones, deshaz la misión que registró el consumo.</small></details>';
  }
  if(item.status!=='pending'||(!task.mealPreparationFor&&s.tasks.some(row=>row.mealPreparationFor===meal.id&&row.done)))return '';
  const batch=meal.mealBatch?.title===title?meal.mealBatch:null;
  const count=meal.foodPortions?.title===title?consumptionServings(meal,title):
    batch?.role==='cook'?2:batch?.ready?0:1;
  const note=batch&&typeof batchNotice==='function'?batchNotice({batch,servings:count}):'';
  return note+'<details class="fold"><summary>'+(count?'Raciones a preparar · '+count:'Sobras · sin descuento')+'</summary>'+
    portionTotals(recipe,count)+
    '<form data-form="food-portions" data-id="'+esc(meal.id)+'" data-title="'+esc(title)+'">'+
    '<label>Raciones (0 si son sobras)<input type="number" name="count" min="0" step="1" required value="'+count+'"></label>'+
    '<button>Guardar raciones</button><button type="submit" formnovalidate value="leftovers">Sobras</button></form></details>';
}
