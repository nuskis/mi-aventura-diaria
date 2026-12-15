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
  const extra=[values.secondSize,values.thirdSize].filter(value=>String(value??'').trim())
    .map(value=>Number(String(value).trim().replace(',','.')));
  if(extra.some(size=>!Number.isFinite(size)||size<=0))return false;
  const sizes=[...new Set(extra)].filter(size=>size!==quantity);
  const format={product:id,quantity,unit:values.unit,state:values.state||'',sizes};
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
  return bestFoodPacks(required,format);
}

// Se comparan totales en millonésimas para no perder un envase por redondeo.
function bestFoodPacks(required,format) {
  const scale=1e6;
  const goal=Math.ceil(required*scale-1e-6);
  const sizes=[...new Set([format.quantity,...(format.sizes||[])].map(n=>Math.round(n*scale)))].sort((a,b)=>b-a);
  if(!Number.isSafeInteger(goal)||goal<=0||sizes.length>3||
      sizes.some(n=>!Number.isSafeInteger(n)||n<=0))return null;
  let best=null,attempts=0;
  function search(index,total,count,parts){
    if(++attempts>20000)return;
    const size=sizes[index];
    const limit=Math.ceil((goal-total)/size);
    for(let n=limit;n>=0;n--){
      const sum=total+n*size;
      const next=n?[...parts,{count:n,quantity:size/scale}]:parts;
      if(sum>=goal){
        if(!best||sum<best.sum||sum===best.sum&&count+n<best.count)
          best={sum,count:count+n,parts:next};
      }else if(index+1<sizes.length){
        if(best?.sum===goal&&count+n+Math.ceil((goal-sum)/sizes[index+1])>=best.count)break;
        search(index+1,sum,count+n,next);
      }
      if(index===sizes.length-1||attempts>20000)break;
    }
  }
  search(0,0,0,[]);
  // Ante entradas extremas no se presenta una búsqueda parcial como óptima.
  if(!best||attempts>20000||!Number.isSafeInteger(best.sum))return null;
  return {count:best.count,quantity:best.parts.length===1?best.parts[0].quantity:null,
    parts:best.parts,unit:format.unit,state:format.state,total:best.sum/scale,surplus:(best.sum-goal)/scale};
}
function foodPackText(plan) {
  if(!plan)return '';
  const parts=plan.parts||[plan];
  const description=parts.map(part=>part.count+(part.count===1?' envase':' envases')+
    ' de '+part.quantity+' '+plan.unit).join(' + ');
  return description+' · '+plan.total+' '+plan.unit+' en total'+
    (plan.surplus>0?' · Sobran '+plan.surplus+' '+plan.unit:plan.surplus===0?' · Sin sobrante':'');
}
function foodFormatButton(date,row) {
  const home=shoppingHome(date),id=foodProductId(row.name);
  if(!home||row.checked||!knownFoodForFormat(home,id))return '';
  const format=foodFormatAt(home,id);
  return '<button type="button" data-action="food-format-open" data-product="'+esc(id)+'">'+
    (format?'Formato: '+esc([format.quantity,...(format.sizes||[])].join(' / ')+' '+format.unit):'Formato habitual')+'</button>';
}
function openFoodFormat(date,id) {
  const home=shoppingHome(date),product=knownFoodForFormat(home,id);
  if(!home||!product)return;
  const format=foodFormatAt(home,id);
  recoveryDialog('food-format-editor','<form data-form="food-format"><h2>Formato habitual · '+esc(product.name)+'</h2>'+
    '<input type="hidden" name="home" value="'+esc(home)+'"><input type="hidden" name="product" value="'+esc(id)+'">'+
    '<label>Cantidad de un envase<input type="number" min="0.001" step="any" name="quantity" required value="'+esc(format?.quantity??'')+'"></label>'+
    '<label>Otro tamaño (opcional)<input type="number" name="secondSize" min="0.001" step="any" value="'+esc(format?.sizes?.[0]??'')+'"></label>'+
    '<label>Tercer tamaño (opcional)<input type="number" name="thirdSize" min="0.001" step="any" value="'+esc(format?.sizes?.[1]??'')+'"></label>'+
    '<label>Unidad<select name="unit">'+foodOptions(Object.fromEntries(foodUnits.map(unit=>[unit,unit])),format?.unit||foodProductDefaults(product.name).unit)+'</select></label>'+
    '<label>Estado del alimento<select name="state">'+foodOptions(foodStates,format?.state||'')+'</select></label>'+
    '<p class="muted">Indica tamaños que encuentres en tu tienda, con la misma unidad y estado. Se combina para que sobre lo mínimo y, en caso de empate, llevar menos envases.</p>'+
    '<div class="actions"><button type="button" data-action="food-format-close">Cancelar</button>'+
    (format?'<button type="button" data-action="food-format-remove" data-home="'+esc(home)+'" data-product="'+esc(id)+'">Quitar formato</button>':'')+
    '<button class="primary">Guardar formato</button></div></form>');
}
