import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),dayPreferences:date=>({context:date}),esc:String});
  for(const file of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','state-validation'])vm.runInContext(readFileSync('js/'+file+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}
test('Catalog shares identity with shopping and recipes without merging different foods',()=>{
  const run=fixture();
  assert.equal(run("foodProductId(' Plátano ')===shoppingProductKey('platano')"),true);
  assert.equal(run("foodProductId('Yogur de proteínas')!==foodProductId('Yogur natural desnatado')"),true);
  assert.equal(run("foodCatalog().some(p=>p.name==='Detergente')"),false);
  assert.equal(run("Object.values(recipesByMoment).flat().every(r=>r[3].every(([name])=>foodCatalog().some(p=>p.id===foodProductId(name))))"),true);
  assert.equal(run("foodProductDefaults('Canela').tracking"),'basic');
  assert.equal(run("foodProductDefaults('Pechuga de pollo').storage"),'fridge');
});
test('Quick entry only records availability and never replaces an existing product',()=>{
  const run=fixture();
  assert.equal(run("registerAvailableFoods('Mataró',['Plátano','Canela','Detergente'])"),2);
  assert.equal(run("inventoryAt('Valladolid').length"),0);
  assert.equal(run("inventoryProduct('Mataró','platano').lots.length"),0);
  assert.equal(run("inventoryProduct('Mataró','platano').availability"),'available');
  assert.equal(run("updateInventoryProduct('Mataró','platano','shared','low')"),true);
  assert.equal(run("registerAvailableFoods('Mataró',['platano'])"),0);
  assert.equal(run("inventoryProduct('Mataró','platano').availability"),'low');
  assert.equal(run("registerAvailableFoods('Viaje',['Huevos'])"),0);
});
test('Different lots and homes do not overwrite each other; editing is not a new lot',()=>{
  const run=fixture();
  run("registerAvailableFoods('Mataró',['Pechuga de pollo']);registerAvailableFoods('Valladolid',['Pechuga de pollo'])");
  assert.equal(run("saveInventoryLot('Mataró','pechuga de pollo',{quantity:300,unit:'g',storage:'fridge',state:'raw',expiry:'2026-12-17'})"),true);
  assert.equal(run("saveInventoryLot('Mataró','pechuga de pollo',{quantity:200,unit:'g',storage:'freezer',state:'frozen'})"),true);
  assert.equal(run("saveInventoryLot('Mataró','pechuga de pollo',{lotId:'1',quantity:250,unit:'g',storage:'fridge',state:'raw'})"),true);
  assert.equal(run("inventoryProduct('Mataró','pechuga de pollo').lots.length"),2);
  assert.equal(run("inventoryProduct('Mataró','pechuga de pollo').lots[0].quantity"),250);
  assert.equal(run("inventoryProduct('Valladolid','pechuga de pollo').lots.length"),0);
  assert.equal(run("saveInventoryLot('Mataró','pechuga de pollo',{quantity:1,unit:'g',storage:'fridge',expiry:'2026-02-31'})"),false);
  assert.equal(run("validFoodInventory(s.foodInventory)"),true);
  assert.equal(run("removeInventoryLot('Mataró','pechuga de pollo','1')"),true);
  assert.equal(run("removeInventoryLot('Mataró','pechuga de pollo','2')"),true);
  assert.equal(run("inventoryProduct('Mataró','pechuga de pollo').availability"),'unknown');
});
