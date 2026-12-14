import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const box=vm.createContext({s:{},uid:()=>String(Math.random()),dayPreferences:()=>({context:'Mataró'})});
for(const file of ['shopping','recipes','pantry'])vm.runInContext(readFileSync('js/'+file+'.js','utf8'),box);
const run=code=>vm.runInContext(code,box);
test('Inventory stays separate and availability is not a quantity',()=>{
  assert.equal(run("savePantryEntry('Mataró',{name:'Huevos',mode:'quantity',amount:'6',unit:'unidad'})"),true);
  assert.equal(run("pantryEntries('Valladolid').length"),0);
  assert.equal(run("savePantryEntry('Valladolid',{name:'Huevos',mode:'available'})"),true);
  assert.equal(run("pantryNeed('Huevos',new Map([['2 unidades',2]]),'Mataró').covered"),true);
  assert.equal(run("pantryNeed('Huevos',new Map([['2 unidades',4]]),'Mataró').text"),'2 unidad');
  assert.equal(run("pantryNeed('Huevos',new Map([['2 unidades',4]]),'Valladolid').covered"),false);
  assert.equal(run("savePantryEntry('De viaje',{name:'Huevos',mode:'available'})"),false);
});
test('Unknown, ranged or incompatible quantities are never treated as sufficient',()=>{
  assert.equal(run("savePantryEntry('Mataró',{name:'Pasta integral',mode:'quantity',amount:'100',unit:'g',state:'dry'})"),true);
  assert.equal(run("pantryNeed('Pasta integral',new Map([['90 g en seco',1]]),'Mataró').covered"),true);
  assert.equal(run("pantryNeed('Pasta integral',new Map([['90 g cocidos',1]]),'Mataró').covered"),false);
  assert.equal(run("pantryNeed('Pasta integral',new Map([['80–90 g en seco',1]]),'Mataró').covered"),false);
  assert.equal(run("savePantryEntry('Mataró',{name:'Pasta integral',mode:'quantity',amount:'',unit:'g'})"),false);
});
test('Shopping preserves required text without duplicating products or assuming actual purchases',()=>{
  assert.equal(run("addShoppingProduct('Huevos','2 unidad')"),true);
  assert.equal(run("addShoppingProduct('Huevos','4 unidad')"),false);
  assert.equal(run("s.shoppingList[0].neededText"),'2 unidad');
  assert.equal(run("s.shoppingList.length"),1);
  assert.equal(run("s.shoppingList[0].checked"),false);
});
