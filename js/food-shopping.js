'use strict';

// La lista automática es una proyección del menú. Solo se persiste una selección
// cuando la persona la marca durante la compra; no equivale a una compra confirmada.
function shoppingHome(date) {
  return typeof foodHome==='function'?foodHome(date):null;
}
function shoppingProductsAt(date) {
  const home=shoppingHome(date);
  return (s.shoppingList||[]).filter(item=>(item.home||null)===home);
}
function shoppingNeedFor(date,id,needs=calculateFoodNeeds(proposedMealPlan())){
  const home=shoppingHome(date);
  return home?needs.find(entry=>entry.home===home&&entry.id===id&&entry.status==='buy'):undefined;
}
function shoppingNeedText(need){
  return need.shortages.length?formatFoodShortages(need.shortages):need.note;
}
function shoppingPackPlan(need){
  return typeof plannedFoodPacks==='function'?plannedFoodPacks(need):null;
}
function dynamicShoppingRows(date,needs=calculateFoodNeeds(proposedMealPlan())){
  const home=shoppingHome(date),existing=shoppingProductsAt(date);
  const automatic=home?needs.filter(need=>need.home===home&&need.status==='buy'):[];
  const byProduct=new Map(automatic.map(need=>[need.id,need]));
  const rows=existing.map(item=>{
    const need=byProduct.get(foodProductId(item.name));
    byProduct.delete(foodProductId(item.name));
    return {...item,needText:item.checked?item.neededText:need?shoppingNeedText(need):undefined,
      packPlan:item.checked?item.packPlan:shoppingPackPlan(need),automaticNeed:!!need};
  });
  for(const need of byProduct.values()){
    rows.push({id:'need:'+need.id,name:need.name,home,checked:false,origin:'automatic',
      automaticNeed:true,needText:shoppingNeedText(need),packPlan:shoppingPackPlan(need),virtual:true});
  }
  return rows;
}
function setAutomaticShoppingChecked(date,product,checked){
  const home=shoppingHome(date);
  if(!home||typeof product!=='string')return false;
  const existing=shoppingProductsAt(date).find(item=>foodProductId(item.name)===product);
  if(existing){
    if(existing.origin!=='automatic')return false;
    if(checked)return false;
    s.shoppingList=(s.shoppingList||[]).filter(item=>item.id!==existing.id);
    return true;
  }
  if(!checked)return false;
  const need=shoppingNeedFor(date,product);
  if(!need)return false;
  (s.shoppingList??=[]).push({id:uid(),name:need.name,home,origin:'automatic',checked:true,
    neededText:shoppingNeedText(need),neededQuantities:need.shortages.map(value=>({...value})),packPlan:shoppingPackPlan(need)});
  return true;
}
function setManualShoppingChecked(date,item,checked){
  if(!item||item.origin==='automatic'||(item.home||null)!==shoppingHome(date))return false;
  if(checked&&!item.checked){
    const need=shoppingNeedFor(date,foodProductId(item.name));
    if(need){
      item.packPlan=shoppingPackPlan(need);
      item.neededText=shoppingNeedText(need);
      item.neededQuantities=need.shortages.map(value=>({...value}));
    }
  }else if(!checked){
    delete item.packPlan;
    delete item.neededText;
    delete item.neededQuantities;
  }
  item.checked=checked;
  return true;
}
function assignLegacyShoppingProduct(date,id){
  const home=shoppingHome(date),item=(s.shoppingList||[]).find(value=>value.id===id&&!value.home);
  if(!home||!item||shoppingProductsAt(date).some(value=>foodProductId(value.name)===foodProductId(item.name)))return false;
  item.home=home;
  return true;
}
function legacyShoppingPanel(date){
  const home=shoppingHome(date);
  if(!home)return '';
  const items=(s.shoppingList||[]).filter(item=>!item.home);
  if(!items.length)return '';
  return '<details class="fold"><summary>Productos anteriores sin vivienda ('+items.length+')</summary>'+
    '<p class="muted">No hemos supuesto dónde necesitas comprar estos productos. Asígnalos cuando corresponda.</p><ul class="shopping-grid">'+
    items.map(item=>'<li class="shopping-tile"><span>'+esc(item.name)+(item.checked?' · Marcado':'')+'</span>'+
      '<button data-action="shopping-assign-home" data-id="'+esc(item.id)+'">Asignar a '+esc(home)+'</button>'+
      '<button data-action="shopping-remove" data-id="'+esc(item.id)+'" aria-label="Quitar '+esc(item.name)+'">×</button></li>').join('')+'</ul></details>';
}
