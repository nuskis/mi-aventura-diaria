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
