import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),dayPreferences:date=>({context:date==='2026-12-16'?'Mataró':'Valladolid'})});
  for(const file of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-needs'])vm.runInContext(readFileSync('js/'+file+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}
test('Allocate physical quantities once across dates and never across homes',()=>{
  const run=fixture();
  const result=run(`
    registerAvailableFoods('Valladolid',['Huevos']);
    saveInventoryLot('Valladolid','huevos',{quantity:3,unit:'unidad',storage:'fridge'});
    updateInventoryProduct('Valladolid','huevos','quantity','available',true);
    const days=['2026-12-14','2026-12-15','2026-12-16'].map(date=>({date,meals:[
      {moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}},
      {moment:'dinner',locked:true,selected:{recipe:['Test','both',5,[['Huevos','3 unidades']]]}}
    ]}));
    const before=JSON.stringify(s),needs=calculateFoodNeeds(days);
    JSON.stringify({needs,unchanged:before===JSON.stringify(s)})
  `);
  const {needs,unchanged}=JSON.parse(result);
  assert.equal(unchanged,true);
  assert.equal(needs.find(n=>n.home==='Valladolid').status,'buy');
  assert.equal(needs.find(n=>n.home==='Valladolid').shortages[0].amount,1);
  assert.equal(needs.find(n=>n.home==='Mataró').status,'review');
});
test('Unknown amount, partial inventory, shared products and unverified conversions stay in review',()=>{
  const run=fixture();
  const json=run(`
    registerAvailableFoods('Valladolid',['Huevos','Pasta integral','Pechuga de pollo','Manzana','Sal']);
    saveInventoryLot('Valladolid','huevos',{quantity:1,unit:'unidad',storage:'fridge'});
    saveInventoryLot('Valladolid','pasta integral',{quantity:500,unit:'g',storage:'pantry',state:'dry'});
    saveInventoryLot('Valladolid','pechuga de pollo',{quantity:500,unit:'g',storage:'freezer',state:'frozen'});
    updateInventoryProduct('Valladolid','pechuga de pollo','quantity','available',true);
    updateInventoryProduct('Valladolid','manzana','shared','available');
    updateInventoryProduct('Valladolid','sal','basic','low');
    JSON.stringify(calculateFoodNeeds([{date:'2026-12-14',meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades'],['Pasta integral','90 g cocidos'],['Pechuga de pollo','100 g'],['Manzana','1 unidad']]]}}]}]))
  `);
  const needs=JSON.parse(json);
  for(const id of ['huevos','pasta integral','pechuga de pollo','manzana'])assert.equal(needs.find(n=>n.id===id).status,'review');
  assert.equal(needs.find(n=>n.id==='sal').status,'buy');
});
test('Use oldest eligible stock first; expired lots never cover future needs',()=>{
  const run=fixture();
  const json=run(`
    registerAvailableFoods('Valladolid',['Huevos']);
    saveInventoryLot('Valladolid','huevos',{quantity:2,unit:'unidad',storage:'fridge',expiry:'2026-12-14'});
    saveInventoryLot('Valladolid','huevos',{quantity:2,unit:'unidad',storage:'fridge',expiry:'2026-12-15'});
    updateInventoryProduct('Valladolid','huevos','quantity','available',true);
    JSON.stringify(calculateFoodNeeds(['2026-12-14','2026-12-15'].map(date=>({date,meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}}]}))))
  `);
  assert.equal(JSON.parse(json)[0].status,'covered');
  assert.equal(run("calculateFoodNeeds([{date:'2026-12-17',meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}}]}])[0].status"),'buy');
});
