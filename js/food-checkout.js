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
        if(!saveInventoryLot(current.home,entry.id,{quantity,unit,state,storage,expiry}))return false;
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
    stock:values['stock'+index]==='on',quantity:values['quantity'+index],unit:values['unit'+index],
    storage:values['storage'+index],state:values['state'+index],expiry:values['expiry'+index]
  }));
  if(!confirmCheckout(day(),snapshot,lines)){
    alert('No se guardó la compra. Revisa las cantidades y vuelve a abrir la compra si ha cambiado la lista, la despensa o la vivienda.');
    return;
  }
  $('checkout-editor').close();
  save();
}
