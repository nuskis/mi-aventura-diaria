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
