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
