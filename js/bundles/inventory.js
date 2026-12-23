// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/food-catalog.js
'use strict';

// El identificador coincide con el de Compra; no se fusionan alimentos distintos.
const foodTrackingLabels = Object.freeze({quantity:'Cantidad',basic:'Básico',shared:'Compartido'});
const foodStorageLabels = Object.freeze({pantry:'Despensa',fridge:'Nevera',freezer:'Congelador'});
const foodAvailabilityLabels = Object.freeze({unknown:'Sin comprobar',available:'Disponible',low:'Queda poco',unavailable:'Agotado'});
const foodUnits = ['g','ml','unidad','pieza'];
const foodStates = {'':'Sin especificar',dry:'En seco',raw:'Crudo',cooked:'Cocinado',drained:'Escurrido','cooked,drained':'Cocido y escurrido',frozen:'Congelado',cleaned:'Limpio'};
const basicFoodKeys = new Set(['cafe','canela','aceite de oliva virgen extra','vinagre','sal','pimienta negra','perejil','oregano','albahaca','pimenton','hierbas provenzales']);
const unitFoodKeys = new Set(['huevos','platano','manzana','limon','tomate','tomates cherry','lubina','dorada','yogur bifidus','yogur natural desnatado','yogur de proteinas']);
const fridgeFoodKeys = new Set(['salmón fresco','bacalao fresco','pimiento rojo','huevos','leche semidesnatada','brotes tiernos','espinacas','lechuga','fresas','champiñones','setas','esparragos verdes','brocoli','judias verdes','zanahoria'].map(shoppingProductKey));
function foodProductId(name) {
  return typeof name === 'string' ? shoppingProductKey(name).replace(/\s+/g,' ') : '';
}
function foodCatalog() {
  const products = new Map();
  for (const [category,names] of Object.entries(shoppingCatalog)) {
    if (category === 'Hogar y animales') continue;
    for (const name of names) products.set(foodProductId(name),{id:foodProductId(name),name,category});
  }
  for (const recipe of Object.values(recipesByMoment).flat()) {
    for (const [name] of recipe[3]) {
      const id = foodProductId(name);
      if (id && !products.has(id)) products.set(id,{id,name,category:'Otros alimentos'});
    }
  }
  return [...products.values()];
}
function foodProductDefaults(name) {
  const id = foodProductId(name);
  const known = foodCatalog().find(product=>product.id===id);
  const category = known?.category;
  const storage = category==='Congelados'?'freezer':
    category==='Lácteos y refrigerados'||category==='Carne, pescado y huevos'||fridgeFoodKeys.has(id)?'fridge':'pantry';
  return {id,name:known?.name || name.trim(),category:category||'Otros alimentos',
    tracking:basicFoodKeys.has(id)?'basic':'quantity',storage,
    unit:id.startsWith('leche ')?'ml':unitFoodKeys.has(id)?'unidad':'g'};
}
;
// js/food-inventory.js
'use strict';

// Existencias físicas separadas de necesidades y compras. No se descuentan todavía.
const foodHomes = ['Valladolid','Mataró'];
function foodHome(date) {
  const location=dayPreferences(date).context;
  return foodHomes.includes(location)?location:null;
}
function inventoryAt(home) {
  return foodHomes.includes(home)&&Array.isArray(s.foodInventory?.[home])?s.foodInventory[home]:[];
}
function inventoryProduct(home,id) {
  return inventoryAt(home).find(entry=>entry.id===id);
}
function ensureInventoryProduct(home,name) {
  if(!foodHomes.includes(home)||typeof name!=='string'||!name.trim()||name.trim().length>120)return null;
  const product=foodProductDefaults(name);
  if(!product.id||Object.values(shoppingCatalog['Hogar y animales']).some(value=>foodProductId(value)===product.id))return null;
  const existing=inventoryProduct(home,product.id);
  if(existing)return existing;
  s.foodInventory??={};
  const entries=s.foodInventory[home]??=[];
  const entry={id:product.id,name:product.name,tracking:product.tracking,availability:'unknown',lots:[]};
  entries.push(entry);
  return entry;
}
function registerAvailableFoods(home,names) {
  let added=0;
  for(const name of names){
    const existing=inventoryProduct(home,foodProductId(name));
    if(existing)continue;
    const entry=ensureInventoryProduct(home,name);
    if(entry){entry.availability='available';added++;}
  }
  return added;
}
function updateInventoryProduct(home,id,tracking,availability,quantityConfirmed) {
  const entry=inventoryProduct(home,id);
  if(!entry||!Object.hasOwn(foodTrackingLabels,tracking)||!Object.hasOwn(foodAvailabilityLabels,availability))return false;
  delete entry.menuReview;
  entry.tracking=tracking;
  entry.availability=availability;
  if(typeof quantityConfirmed==='boolean')entry.quantityConfirmed=quantityConfirmed;
  return true;
}
function validInventoryExpiry(value) {
  if(value==='')return true;
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
function saveInventoryLot(home,id,values) {
  const entry=inventoryProduct(home,id);
  const raw=String(values.quantity??'').trim().replace(',','.');
  const quantity=Number(raw), expiry=values.expiry||'';
  if(!entry||!raw||!Number.isFinite(quantity)||quantity<=0||
    !foodUnits.includes(values.unit)||!Object.hasOwn(foodStorageLabels,values.storage)||
    !Object.hasOwn(foodStates,values.state||'')||!validInventoryExpiry(expiry))return false;
  const previous=values.lotId?entry.lots.find(lot=>lot.id===values.lotId):null;
  if(values.lotId&&!previous)return false;
  const lot={id:previous?.id||uid(),quantity,unit:values.unit,storage:values.storage,state:values.state||'',expiry};
  if(values.opened===true||values.opened==='on')lot.opened=true;
  else if(previous)delete previous.opened;
  if(values.packaged===true)lot.packaged=true;
  if(previous)Object.assign(previous,lot);else entry.lots.push(lot);
  delete entry.menuReview;
  entry.availability='available';
  return true;
}
function removeInventoryLot(home,id,lotId) {
  const entry=inventoryProduct(home,id);
  if(!entry||!entry.lots.some(lot=>lot.id===lotId))return false;
  delete entry.menuReview;
  entry.lots=entry.lots.filter(lot=>lot.id!==lotId);
  if(!entry.lots.length){entry.availability='unknown';entry.quantityConfirmed=false;}
  return true;
}
function removeInventoryProduct(home,id) {
  if(!inventoryProduct(home,id))return false;
  s.foodInventory[home]=inventoryAt(home).filter(entry=>entry.id!==id);
  return true;
}
;
// js/food-inventory-ui.js
'use strict';

// El alta rápida no obliga a cuantificar todos los alimentos.
function foodOptions(labels,selected) {
  return Object.entries(labels).map(([key,label])=>'<option value="'+esc(key)+'"'+(selected===key?' selected':'')+'>'+esc(label)+'</option>').join('');
}
function inventoryPanel(date) {
  const home=foodHome(date);
  if(!home)return '<details class="fold"><summary>Despensa</summary><p class="muted">Confirma una vivienda para consultar existencias.</p></details>';
  const entries=inventoryAt(home).slice().sort((a,b)=>a.name.localeCompare(b.name,'es'));
  const registered=new Set(entries.map(entry=>entry.id));
  const groups=new Map();
  for(const product of foodCatalog().filter(product=>!registered.has(product.id))){
    if(!groups.has(product.category))groups.set(product.category,[]);
    groups.get(product.category).push(product);
  }
  return '<details class="fold" data-food-inventory><summary>Despensa · '+esc(home)+'</summary>'+
    '<p class="muted">Selecciona los alimentos que tienes. Añade cantidades solo cuando las conozcas. La lista se actualiza según las existencias confirmadas y las necesidades del menú.</p>'+
    (entries.length?'<div class="inventory-entries">'+entries.map(entry=>{
      const attrs=' data-product="'+esc(entry.id)+'"';
      return '<section class="panel inventory-entry"><div class="shopping-heading"><strong>'+esc(entry.name)+'</strong>'+
        '<button type="button" data-action="food-product-edit"'+attrs+'>Editar</button></div>'+
        '<p class="muted">'+esc(foodTrackingLabels[entry.tracking])+' · '+esc(foodAvailabilityLabels[entry.availability])+'</p>'+
        (entry.lots.length?'<ul>'+entry.lots.map(lot=>'<li>'+esc(lot.quantity+' '+lot.unit+' · '+foodStorageLabels[lot.storage]+(lot.state?' · '+foodStates[lot.state]:'')+(lot.opened?' · Abierto':'')+(lot.expiry?' · Caducidad '+lot.expiry:''))+
          ' <button type="button" data-action="food-lot-edit"'+attrs+' data-lot="'+esc(lot.id)+'">Editar cantidad</button></li>').join('')+'</ul>':
          '<p class="muted">Cantidad sin confirmar.</p>')+
        '<button type="button" data-action="food-lot-edit"'+attrs+'>Añadir cantidad</button></section>';
    }).join('')+'</div>':'<p class="muted">Todavía no hay alimentos registrados.</p>')+
    '<form data-form="food-quick-add"><details><summary>Seleccionar alimentos del catálogo</summary>'+
    '<div class="shopping-grid">'+[...groups].map(([category,products])=>'<section><h4>'+esc(category)+'</h4>'+products.map(product=>
      '<label><input type="checkbox" name="food" value="'+esc(product.name)+'"> '+esc(product.name)+'</label>').join('')+'</section>').join('')+'</div>'+
    '<button class="primary">Guardar seleccionados</button></details></form>'+
    '<form data-form="food-custom-add"><label>Otro alimento<input name="name" maxlength="120" required></label>'+
    '<button>Añadir alimento</button></form></details>';
}
function reopenInventory() {
  document.querySelector('[data-food-inventory]')?.setAttribute('open','');
}
function openInventoryProduct(date,id) {
  const home=foodHome(date),entry=inventoryProduct(home,id);
  if(!entry)return;
  recoveryDialog('food-editor','<form data-form="food-product-edit"><h2>'+esc(entry.name)+'</h2>'+
    '<input type="hidden" name="home" value="'+esc(home)+'"><input type="hidden" name="product" value="'+esc(id)+'">'+
    '<label>Seguimiento<select name="tracking">'+foodOptions(foodTrackingLabels,entry.tracking)+'</select></label>'+
    '<label>Disponibilidad<select name="availability">'+foodOptions(foodAvailabilityLabels,entry.availability)+'</select></label>'+
    '<label><input type="checkbox" name="quantityConfirmed"'+(entry.quantityConfirmed?' checked':'')+'> He registrado toda la cantidad que tengo de este alimento</label>'+
    '<small>Las cantidades registradas se conservan al cambiar el seguimiento.</small>'+
    '<div class="actions"><button type="button" data-action="food-editor-close">Cancelar</button>'+
    '<button type="button" data-action="food-product-remove" data-home="'+esc(home)+'" data-product="'+esc(id)+'">Quitar alimento</button>'+
    '<button class="primary">Guardar</button></div></form>');
}
function openInventoryLot(date,id,lotId) {
  const home=foodHome(date),entry=inventoryProduct(home,id);
  if(!entry)return;
  const lot=entry.lots.find(value=>value.id===lotId);
  if(lotId&&!lot)return;
  const defaults=foodProductDefaults(entry.name);
  recoveryDialog('food-editor','<form data-form="food-lot-edit"><h2>'+esc(entry.name)+'</h2>'+
    '<input type="hidden" name="home" value="'+esc(home)+'"><input type="hidden" name="product" value="'+esc(id)+'"><input type="hidden" name="lotId" value="'+esc(lot?.id||'')+'">'+
    '<label>Cantidad<input type="number" name="quantity" min="0.001" step="any" value="'+esc(lot?.quantity??'')+'" required></label>'+
    '<label>Unidad<select name="unit">'+foodOptions(Object.fromEntries(foodUnits.map(unit=>[unit,unit])),lot?.unit||defaults.unit)+'</select></label>'+
    '<label>Conservación<select name="storage">'+foodOptions(foodStorageLabels,lot?.storage||defaults.storage)+'</select></label>'+
    '<label>Estado del alimento<select name="state">'+foodOptions(foodStates,lot?.state||'')+'</select></label>'+
    '<label><input type="checkbox" name="opened"'+(lot?.opened?' checked':'')+'> Envase abierto</label>'+
    '<label>Caducidad (opcional)<input type="date" name="expiry" value="'+esc(lot?.expiry||'')+'"></label>'+
    '<div class="actions"><button type="button" data-action="food-editor-close">Cancelar</button>'+
    (lot?'<button type="button" data-action="food-lot-remove" data-home="'+esc(home)+'" data-product="'+esc(id)+'" data-lot="'+esc(lot.id)+'">Quitar cantidad</button>':'')+
    '<button class="primary">Guardar cantidad</button></div></form>');
}
;
// js/food-needs.js
'use strict';

// Demanda por fecha y vivienda. No cambia el menú, las existencias ni la lista manual.
function collectFoodNeeds(days) {
  const groups=new Map();
  function group(home,name){
    const id=foodProductId(name),key=JSON.stringify([home,id]);
    if(!groups.has(key))groups.set(key,{home,id,name,demands:[],restock:false});
    return groups.get(key);
  }
  for(const {date,meals} of days){
    const home=foodHome(date);
    for(const {moment,selected,locked,servings} of meals){
      if(locked||!selected)continue;
      const meal=typeof consumptionServings==='function'&&typeof mealPlanProgress==='function'?mealPlanProgress(date,moment).task:null;
      const count=servings??(meal?consumptionServings(meal,selected.recipe[0]):1);
      if(!count||meal?.foodReceipt)continue;
      for(const ingredient of recipeIngredients(selected.recipe)){
        if(count!==1&&ingredient.max!=null){ingredient.max*=count;ingredient.min*=count;}
        group(home,ingredient.product).demands.push({...ingredient,date,moment});
      }
    }
  }
  // La reposición se propone solo para viviendas incluidas en el horizonte.
  const homes=new Set(days.map(({date})=>foodHome(date)).filter(Boolean));
  for(const home of homes){
    for(const entry of inventoryAt(home)){
      if(entry.tracking==='basic'&&['low','unavailable'].includes(entry.availability))
        group(home,entry.name).restock=true;
    }
  }
  return [...groups.values()].sort((a,b)=>(a.home||'').localeCompare(b.home||'','es')||a.name.localeCompare(b.name,'es'));
}
// A igualdad de caducidad se termina primero el envase abierto.
function compareFoodLots(a,b) {
  return (a.expiry||'9999-12-31').localeCompare(b.expiry||'9999-12-31')||
    Number(Boolean(b.opened))-Number(Boolean(a.opened));
}
function usableFoodLot(lot,demand){
  if(lot.expiry&&lot.expiry<demand.date)return false;
  const state=demand.states.slice().sort().join(',');
  // No se presume que un alimento congelado esté descongelado ni se convierte
  // de crudo a cocinado, peso escurrido o unidades sin equivalencias comprobadas.
  if(lot.storage==='freezer'&&!demand.states.includes('frozen'))return false;
  return lot.unit===demand.unit&&lot.state===state;
}
function foodNeedResult(group){
  const {home,id,demands,restock}=group;
  const entry=home?inventoryProduct(home,id):null;
  const result={...group,status:'review',shortages:[],note:'Existencias sin comprobar'};
  if(!home)return {...result,note:'Vivienda sin confirmar'};
  if(restock)return {...result,status:'buy',note:entry.availability==='low'?'Reponer básico: queda poco':'Reponer básico: agotado'};
  if(entry?.tracking==='basic'&&entry.availability==='available')
    return {...result,status:'covered',note:'Básico disponible; no se ha verificado la cantidad exacta'};
  if(!entry||entry.availability==='unknown')return result;
  if(entry.tracking==='shared')return {...result,note:'Alimento compartido: comprobar cantidad disponible'};
  if(entry.availability==='low'&&entry.tracking==='quantity')
    return {...result,note:'Queda poco: comprobar cantidad'};
  if(entry.availability==='unavailable'&&entry.lots.length)
    return {...result,note:'Existencia agotada y cantidades registradas: comprobar'};
  const confirmed=entry.availability==='unavailable'||entry.quantityConfirmed===true;
  const lots=entry.lots.map(lot=>({...lot,remaining:lot.quantity})).sort(compareFoodLots);
  let uncertain=false;
  for(const demand of demands.slice().sort((a,b)=>a.date.localeCompare(b.date))){
    if(!['exact','range'].includes(demand.kind)||!foodUnits.includes(demand.unit)||!Number.isFinite(demand.max)){
      uncertain=true;continue;
    }
    let remaining=demand.max;
    if(entry.availability==='unavailable') {
      result.shortages.push({unit:demand.unit,state:demand.states.slice().sort().join(','),amount:remaining,date:demand.date});
      continue;
    }
    for(const lot of lots){
      if(!usableFoodLot(lot,demand))continue;
      const used=Math.min(lot.remaining,remaining);
      lot.remaining-=used;remaining-=used;
      if(remaining<=1e-8)break;
    }
    if(remaining>1e-8){
      // Si hay otra presentación, estado o conservación, revisar antes de comprar.
      if(lots.some(lot=>lot.remaining>1e-8&&(!lot.expiry||lot.expiry>=demand.date)&&!usableFoodLot(lot,demand)))uncertain=true;
      result.shortages.push({unit:demand.unit,state:demand.states.slice().sort().join(','),amount:Math.round(remaining*1e6)/1e6,date:demand.date});
    }
  }
  if(uncertain)return {...result,note:'Comprobar cantidades, unidades, estado o conservación'};
  if(result.shortages.length)return {...result,status:confirmed?'buy':'review',
    note:confirmed?'Falta cantidad según existencias confirmadas':'Cantidad registrada insuficiente; comprobar existencias restantes'};
  if(demands.length)return {...result,status:'covered',note:'Cantidad registrada suficiente según el menú'};
  return result;
}
function calculateFoodNeeds(days){
  return collectFoodNeeds(days).map(typeof reviewedFoodNeed==='function'?reviewedFoodNeed:foodNeedResult);
}
function formatFoodShortages(shortages){
  const totals=new Map();
  for(const {unit,state,amount} of shortages){
    const key=JSON.stringify([unit,state]);
    totals.set(key,(totals.get(key)||0)+amount);
  }
  return [...totals].map(([key,amount])=>{
    const [unit,state]=JSON.parse(key);
    return new Intl.NumberFormat('es-ES',{maximumFractionDigits:3}).format(amount)+' '+unit+
      (state?' · '+foodStates[state]:'');
  }).join(' + ');
}
function foodNeedsPanel(date,needs=calculateFoodNeeds(proposedMealPlan())){
  const home=foodHome(date);
  const sections=[...new Set(needs.map(entry=>entry.home))].sort((a,b)=>Number(b===home)-Number(a===home));
  return '<details class="fold"><summary>Necesidades del menú</summary>'+
    '<p class="muted">Los faltantes confirmados de esta vivienda aparecen automáticamente en la lista. Revisa las existencias desconocidas antes de comprar.</p>'+
    (sections.map(location=>{
      const entries=needs.filter(entry=>entry.home===location);
      return '<h3>'+esc(location||'Ubicación sin confirmar')+'</h3>'+
        [['buy','Comprar o reponer'],['review','Comprobar'],['covered','Disponible']].map(([status,label])=>{
          const rows=entries.filter(entry=>entry.status===status);
          if(!rows.length)return '';
          return '<h4>'+label+'</h4><ul>'+rows.map(entry=>'<li><strong>'+esc(entry.name)+'</strong> · '+esc(entry.note)+
            (entry.shortages.length?' · Cantidad pendiente de cubrir: '+esc(formatFoodShortages(entry.shortages)):'')+'</li>').join('')+'</ul>';
        }).join('');
    }).join('')||'<p class="muted">Sin necesidades calculadas.</p>')+'</details>';
}
;
// js/food-shopping.js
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
;
// js/meal-batches.js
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
;
// js/food-consumption.js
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
;
// js/food-checkout.js
'use strict';

function checkoutSnapshot(date) {
  const home=shoppingHome(date);
  if(!home)return null;
  const rows=shoppingProductsAt(date).filter(item=>item.checked);
  if(!rows.length)return null;
  return {home,rows:structuredClone(rows),signature:JSON.stringify([home,rows,inventoryAt(home)])};
}

function isHouseholdItem(name) {
  return shoppingCatalog['Hogar y animales'].some(item=>foodProductId(item)===foodProductId(name));
}

// Se valida la compra completa antes de conservar ningún cambio.
function confirmCheckout(date,snapshot,lines) {
  const current=checkoutSnapshot(date);
  if(!current||current.signature!==snapshot?.signature||lines.length!==current.rows.length)return false;
  const previous=s.foodInventory;
  let committed=false;
  try {
    s.foodInventory=structuredClone(previous||{});
    for(const [index,row] of current.rows.entries()){
      const line=lines[index];
      if(!line)return false;
      if(!line.stock||isHouseholdItem(row.name))continue;
      const entry=ensureInventoryProduct(current.home,row.name);
      if(!entry)return false;
      const complete=entry.quantityConfirmed===true||
        (entry.availability==='unavailable'&&!entry.lots.length);
      if(String(line.quantity??'').trim()){
        const {quantity,unit,state,storage,expiry}=line;
        const packages=line.split?confirmedPackages(row.packPlan,quantity,unit,state):null;
        for(const amount of packages||[quantity]){
          if(!saveInventoryLot(current.home,entry.id,{quantity:amount,unit,state,storage,expiry,packaged:Boolean(packages)}))return false;
        }
        entry.quantityConfirmed=complete;
      }else{
        entry.availability='available';
        entry.quantityConfirmed=false;
        delete entry.menuReview;
      }
    }
    s.shoppingList=s.shoppingList.filter(item=>item.home!==current.home||!item.checked);
    committed=true;
    return true;
  }finally{
    if(!committed){
      if(previous===undefined)delete s.foodInventory;
      else s.foodInventory=previous;
    }
  }
}

// Un total editado no implica que se hayan comprado los envases sugeridos.
function confirmedPackages(plan,quantity,unit,state) {
  if(!plan||plan.unit!==unit||plan.state!==state||Number(quantity)!==plan.total)return null;
  const packs=plan.parts||[plan];
  if(!Array.isArray(packs)||!packs.length||packs.length>3)return null;
  const result=[];
  for(const part of packs){
    if(!Number.isSafeInteger(part.count)||part.count<1||part.count>100||
        !Number.isFinite(part.quantity)||part.quantity<=0)return null;
    result.push(...Array(part.count).fill(part.quantity));
  }
  return Math.abs(result.reduce((sum,n)=>sum+n,0)-plan.total)<1e-6?result:null;
}

function checkoutField(row,index,home) {
  const title='<legend>'+esc(row.name)+'</legend>';
  if(isHouseholdItem(row.name))return '<fieldset>'+title+'Solo se quitará de la lista.</fieldset>';
  const defaults=foodProductDefaults(row.name);
  const known=knownFoodForFormat(home,defaults.id);
  const plan=row.packPlan;
  const select=(key,label,options,value)=>'<label>'+label+'<select name="'+key+index+'">'+
    foodOptions(options,value)+'</select></label>';
  return '<fieldset>'+title+'<label><input type="checkbox" name="stock'+index+'"'+
    (known?' checked':'')+'> Añadir a la despensa</label>'+
    (plan?'<small>Propuesta · '+esc(foodPackText(plan))+'</small>':'')+
    '<label>Cantidad total comprada<input type="number" step="any" min="0.000001" name="quantity'+index+
    '" placeholder="Sin cantidad" value="'+esc(plan?.total??'')+'"></label>'+
    (plan?'<label><input type="checkbox" name="split'+index+'" checked> Compré los envases propuestos</label>'+
      '<small>Si cambias el total, la unidad o el estado, se guardará un único lote.</small>':'')+
    select('unit','Unidad',Object.fromEntries(foodUnits.map(unit=>[unit,unit])),plan?.unit||defaults.unit)+
    '<details><summary>Conservación, estado y caducidad</summary>'+
    select('storage','Ubicación',foodStorageLabels,defaults.storage)+
    select('state','Estado',foodStates,plan?.state||'')+
    '<label>Caducidad opcional<input type="date" name="expiry'+index+'"></label></details></fieldset>';
}

function openCheckout(date) {
  const snapshot=checkoutSnapshot(date);
  if(!snapshot)return;
  const dialog=recoveryDialog('checkout-editor','<form data-form="checkout"><h2>Finalizar compra · '+esc(snapshot.home)+'</h2>'+
    '<p>Se quitarán los productos marcados. Revisa cuáles pasan a la despensa y ajusta las cantidades reales.</p>'+
    '<p>Deja la cantidad vacía para indicar disponibilidad sin cambiar los lotes anteriores. Solo se guardan datos de conservación con cantidad.</p>'+
    snapshot.rows.map((row,index)=>checkoutField(row,index,snapshot.home)).join('')+
    '<div class="actions"><button type="button" data-action="checkout-close">Cancelar</button>'+
    '<button class="primary">Confirmar compra</button></div></form>');
  dialog.querySelector('form').checkoutSnapshot=snapshot;
}

function submitCheckout(form,values) {
  const snapshot=form.checkoutSnapshot;
  if(!snapshot||!form.closest('dialog')?.open)return;
  const lines=snapshot.rows.map((row,index)=>({
    split:values['split'+index]==='on',stock:values['stock'+index]==='on',quantity:values['quantity'+index],unit:values['unit'+index],
    storage:values['storage'+index],state:values['state'+index],expiry:values['expiry'+index]
  }));
  if(!confirmCheckout(day(),snapshot,lines)){
    alert('No se guardó la compra. Revisa las cantidades y vuelve a abrir la compra si ha cambiado la lista, la despensa o la vivienda.');
    return;
  }
  $('checkout-editor').close();
  save();
}
;
// js/food-review.js
'use strict';

// La comprobación de suficiencia se refiere a estas necesidades y existencias, no a una cantidad inventada.
function foodReviewSignature(group,entry) {
  return JSON.stringify([group.demands.map(demand=>[demand.date,demand.moment,demand.sourceText]),
    entry.tracking,entry.availability,entry.quantityConfirmed===true,entry.lots]);
}
function reviewedFoodNeed(group) {
  const result=foodNeedResult(group);
  const entry=group.home?inventoryProduct(group.home,group.id):null;
  const review=entry?.menuReview;
  if(!review||review.signature!==foodReviewSignature(group,entry))return result;
  return {...result,reviewed:true,shortages:[],status:review.decision==='enough'?'covered':'buy',
    note:review.decision==='enough'?'Suficiente para las necesidades comprobadas':'Necesito comprar · cantidad por confirmar'};
}
function reviewFoodNeeds(date,decisions,days=proposedMealPlan()) {
  const home=foodHome(date);
  if(!home)return 0;
  let changed=0;
  for(const group of collectFoodNeeds(days)){
    if(group.home!==home||!decisions.has(group.id))continue;
    const decision=decisions.get(group.id);
    const previous=reviewedFoodNeed(group);
    if(decision==='reset'&&previous.reviewed){
      delete inventoryProduct(home,group.id).menuReview;
      changed++;
      continue;
    }
    if(!['enough','buy'].includes(decision)||previous.status!=='review')continue;
    const entry=ensureInventoryProduct(home,group.name);
    if(!entry)continue;
    // Se registra lo conocido, sin crear lotes ni declarar agotado un alimento compartido.
    // Una revisión de menú no sustituye una cantidad explícita.
    if(!entry.lots.length&&!entry.quantityConfirmed&&entry.availability!=='unavailable'){
      entry.availability=decision==='enough'?'available':'low';
    }
    entry.menuReview={decision,signature:foodReviewSignature(group,entry)};
    changed++;
  }
  return changed;
}
function foodReviewPanel(date,needs) {
  const home=foodHome(date);
  if(!home)return '';
  const review=needs.filter(need=>need.home===home&&(need.status==='review'||need.reviewed));
  if(!review.length)return '';
  const pending=review.filter(need=>need.status==='review').length;
  return '<details class="fold" data-food-review><summary>Revisar antes de comprar ('+pending+')</summary>'+
    '<p class="muted">Comprueba solo lo que necesitas para las próximas comidas. Deja sin responder lo que no sepas.</p>'+
    '<form data-form="food-review"><input type="hidden" name="home" value="'+esc(home)+'">'+
    review.map(need=>{
      const amounts=need.demands.map(demand=>demand.sourceText).join(' + ');
      return '<div class="row"><div><strong>'+esc(need.name)+'</strong><p class="muted">'+esc(need.note)+
        (amounts?' · '+esc(amounts):'')+'</p></div><label>Comprobación de '+esc(need.name)+
        '<select name="review:'+esc(need.id)+'">'+(need.reviewed?
          '<option value="">Conservar comprobación</option><option value="reset">Volver a comprobar</option>':
          '<option value="">Sin comprobar</option><option value="enough">Tengo suficiente</option><option value="buy">Necesito comprar</option>')+
        '</select></label></div>';
    }).join('')+'<button class="primary">Guardar comprobaciones</button></form></details>';
}
;
// js/food-formats.js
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
;
// js/food.js
'use strict';

// La navegación separa el menú de la lista; ambos siguen utilizando el mismo estado.
function foodPanel(date) {
  return '<section class="panel food-page"><header class="shopping-heading"><h2>Alimentación</h2>'+
    '<button type="button" data-tab="Compra">Abrir lista de la compra</button></header>'+
    '<p class="muted">Menú y recetario · '+esc(dayPreferences(date).context)+'</p>'+
    shoppingMealPlan()+inventoryPanel(date)+shoppingWeeklyRecipes()+shoppingRecipes()+'</section>';
}
