'use strict';

// Solo se propone un envase si su unidad y estado coinciden con la necesidad.
function foodFormatAt(home,id) {
  if(!foodHomes.includes(home))return null;
  const formats=s.foodPurchaseFormats?.[home];
  return Array.isArray(formats)?formats.find(format=>format.product===id)||null:null;
}
function knownFoodForFormat(home,id) {
  return inventoryProduct(home,id)||foodCatalog().find(product=>product.id===id);
}
function saveFoodFormat(home,id,values) {
  if(!foodHomes.includes(home)||!knownFoodForFormat(home,id))return false;
  const quantity=Number(String(values.quantity??'').trim().replace(',','.'));
  if(!Number.isFinite(quantity)||quantity<=0||!foodUnits.includes(values.unit)||
    !Object.hasOwn(foodStates,values.state||''))return false;
  const format={product:id,quantity,unit:values.unit,state:values.state||''};
  s.foodPurchaseFormats??={};
  const formats=s.foodPurchaseFormats[home]??=[];
  const existing=formats.find(value=>value.product===id);
  if(existing)Object.assign(existing,format);else formats.push(format);
  return true;
}
function removeFoodFormat(home,id) {
  if(!foodFormatAt(home,id))return false;
  s.foodPurchaseFormats[home]=s.foodPurchaseFormats[home].filter(format=>format.product!==id);
  return true;
}
function plannedFoodPacks(need) {
  if(!need||need.status!=='buy'||!need.shortages.length)return null;
  const format=foodFormatAt(need.home,need.id);
  if(!format||!need.shortages.every(line=>line.unit===format.unit&&line.state===format.state))return null;
  const required=need.shortages.reduce((sum,line)=>sum+line.amount,0);
  const packs=Math.ceil(required/format.quantity-1e-10);
  if(!Number.isSafeInteger(packs)||packs<1)return null;
  return {count:packs,quantity:format.quantity,unit:format.unit,state:format.state,total:Math.round(packs*format.quantity*1e6)/1e6};
}
function foodPackText(plan) {
  if(!plan)return '';
  return plan.count+(plan.count===1?' envase':' envases')+' de '+plan.quantity+' '+plan.unit+' · '+plan.total+' '+plan.unit+' en total';
}
function foodFormatButton(date,row) {
  const home=shoppingHome(date),id=foodProductId(row.name);
  if(!home||row.checked||!knownFoodForFormat(home,id))return '';
  const format=foodFormatAt(home,id);
  return '<button type="button" data-action="food-format-open" data-product="'+esc(id)+'">'+
    (format?'Formato: '+esc(format.quantity+' '+format.unit):'Formato habitual')+'</button>';
}
function openFoodFormat(date,id) {
  const home=shoppingHome(date),product=knownFoodForFormat(home,id);
  if(!home||!product)return;
  const format=foodFormatAt(home,id);
  recoveryDialog('food-format-editor','<form data-form="food-format"><h2>Formato habitual · '+esc(product.name)+'</h2>'+
    '<input type="hidden" name="home" value="'+esc(home)+'"><input type="hidden" name="product" value="'+esc(id)+'">'+
    '<label>Cantidad de un envase<input type="number" min="0.001" step="any" name="quantity" required value="'+esc(format?.quantity??'')+'"></label>'+
    '<label>Unidad<select name="unit">'+foodOptions(Object.fromEntries(foodUnits.map(unit=>[unit,unit])),format?.unit||foodProductDefaults(product.name).unit)+'</select></label>'+
    '<label>Estado del alimento<select name="state">'+foodOptions(foodStates,format?.state||'')+'</select></label>'+
    '<p class="muted">Ejemplo: un paquete de 500 g. Solo se calcula el número de envases cuando las unidades y el estado son compatibles con la receta.</p>'+
    '<div class="actions"><button type="button" data-action="food-format-close">Cancelar</button>'+
    (format?'<button type="button" data-action="food-format-remove" data-home="'+esc(home)+'" data-product="'+esc(id)+'">Quitar formato</button>':'')+
    '<button class="primary">Guardar formato</button></div></form>');
}
