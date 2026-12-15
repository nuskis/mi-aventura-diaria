'use strict';

// Las propuestas se recalculan sin tocar la despensa. Solo una preparación
// completada puede dejar una ración disponible para el día siguiente.
function batchTitle(row) {
  return row?.selected?.recipe?.[0];
}

function batchDisabled(date,moment,title) {
  return s.mealPlan?.[date]?.separateCooking?.[moment]===title;
}

function batchMoment(task) {
  return task?.mealMoment||task?.routineKey?.split(':').at(-1);
}

function savedServing(date,moment,home,title) {
  if(!home)return null;
  return s.tasks.find(task=>{
    const receipt=task.foodReceipt;
    return receipt?.extraFor===date&&receipt.home===home&&receipt.title===title&&
      receipt.count>1&&batchMoment(task)===moment;
  })?.foodReceipt;
}

function batchNotice(row) {
  if(!row.batch)return '';
  const {role,date,ready}=row.batch;
  const message=role==='cook'?('Preparar '+(row.servings||2)+' raciones · reservar una para ')+spanishDate(date):
    (ready?'Ración preparada el ':'Ración prevista del ')+spanishDate(date);
  return '<p class="muted">'+esc(message)+'</p>';
}

function batchMenuControl(row,date) {
  if(row.locked||!batchTitle(row))return '';
  const separate=Boolean(s.mealPlan?.[date]?.separateCooking?.[row.moment]);
  if(!row.batch&&!separate)return '';
  return batchNotice(row)+'<button type="button" data-action="batch-toggle" data-date="'+esc(date)+
    '" data-moment="'+esc(row.moment)+'">'+(separate?'Volver a agrupar':'Cocinar por separado')+'</button>';
}

function toggleMealBatch(date,moment) {
  const row=proposedMealPlan().find(dayPlan=>dayPlan.date===date)?.meals.find(meal=>meal.moment===moment);
  if(!row||row.locked||!['lunch','dinner'].includes(moment)||!batchTitle(row))return;
  const saved=(s.mealPlan??={})[date]??={mode:'auto',meals:{}};
  const choices=saved.separateCooking??={};
  if(choices[moment])delete choices[moment];
  else choices[moment]=batchTitle(row);
  save();
}

function compatibleBatchOption(date,row,title) {
  if(!row||row.locked||!batchTitle(row)||s.mealPlan?.[date]?.separateCooking?.[row.moment])return null;
  if(batchTitle(row)===title)return row.selected;
  if(s.mealPlan?.[date]?.meals?.[row.moment]!=null)return null;
  return row.options.find(option=>option.recipe[0]===title);
}

function assignSavedServing(date,home,row) {
  if(row.locked||!batchTitle(row))return;
  const task=mealPlanProgress(date,row.moment).task;
  if(task?.foodReceipt||task?.foodPortions)return;
  const receipt=s.tasks.find(source=>source.foodReceipt?.extraFor===date&&
    source.foodReceipt.home===home&&source.foodReceipt.count>1&&batchMoment(source)===row.moment)?.foodReceipt;
  if(!receipt)return;
  const option=compatibleBatchOption(date,row,receipt.title);
  if(!option)return;
  row.selected=option;
  row.batch={role:'use',date:receipt.date,ready:true};
  row.servings=0;
}

function planMealBatches(days) {
  const mainMeals=entry=>entry.meals.filter(row=>['lunch','dinner'].includes(row.moment));
  for(const entry of days){
    const home=foodHome(entry.date);
    if(!home)continue;
    for(const row of mainMeals(entry)){
      const choice=mealPlanProgress(entry.date,row.moment).task?.foodPortions;
      if(choice&&choice.title===batchTitle(row))row.servings=choice.count;
      assignSavedServing(entry.date,home,row);
    }
  }
  for(const [index,current] of days.entries()){
    const next=days[index+1],home=foodHome(current.date);
    if(!next||!home||datePlus(current.date,1)!==next.date||foodHome(next.date)!==home)continue;
    let paired=mainMeals(next).some(row=>row.batch?.ready);
    // Primero coincidencias. Como máximo se cambia una receta automática por día.
    for(const repeat of [false,true]){
      for(const row of mainMeals(current)){
        const title=batchTitle(row),moment=row.moment;
        const target=next.meals.find(other=>other.moment===moment);
        if(!title||row.batch||target?.batch||repeat!==(title!==batchTitle(target)))continue;
        if(repeat&&typeof planRecipe==='function'&&!planRecipe(row.selected.recipe))continue;
        if(s.mealPlan?.[current.date]?.separateCooking?.[moment]||row.servings<2)continue;
        const progress=mealPlanProgress(current.date,moment);
        const task=progress.task;
        const started=task?.mealBatch?.role==='cook'&&task.mealBatch.title===title&&task.mealBatch.date===next.date;
        if(task?.foodReceipt||progress.skipped||row.locked&&!started||repeat&&paired&&!started)continue;
        const later=mealPlanProgress(next.date,moment).task;
        if(later?.done||later?.foodReceipt||later?.foodPortions)continue;
        const option=compatibleBatchOption(next.date,target,title);
        if(!option)continue;
        row.batch={role:'cook',date:next.date};
        row.servings??=2;
        target.selected=option;
        target.batch={role:'use',date:current.date,ready:false};
        target.servings=0;
        paired=true;
      }
    }
  }
  return days;
}

// Revalidar en el momento de cocinar, incluso si se editó el menú con el temporizador activo.
function effectiveBatch(meal,title,date,home) {
  const moment=batchMoment(meal);
  if(!home||!['lunch','dinner'].includes(moment)||batchDisabled(date,moment,title))return null;
  const manual=meal.foodPortions?.title===title;
  const ready=savedServing(date,moment,home,title);
  if(ready&&!manual)return {role:'use',date:ready.date,ready:true,servings:0};
  const link=meal.mealBatch;
  if(link?.role!=='cook'||link.title!==title||datePlus(date,1)!==link.date||
      foodHome(link.date)!==home||batchDisabled(link.date,moment,title))return null;
  if(manual&&meal.foodPortions.count<2)return null;
  const next=proposedMealPlan().find(row=>row.date===link.date)?.meals.find(row=>row.moment===moment);
  const target=mealPlanProgress(link.date,moment).task;
  if(target?.done||next?.locked||batchTitle(next)!==title||target?.foodReceipt||target?.foodPortions)return null;
  return {...link,servings:manual?meal.foodPortions.count:2};
}
