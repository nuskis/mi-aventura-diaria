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
