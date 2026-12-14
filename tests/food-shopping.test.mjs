import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),day:()=> '2026-12-14',
    dayPreferences:date=>({context:date==='2026-12-15'?'Mataró':'Valladolid'})});
  for(const file of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-needs','food-shopping'])
    vm.runInContext(readFileSync('js/'+file+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}
test('Dynamic rows recalculate without writing state and manual rows persist',()=>{
  const run=fixture();
  const result=run(`
    registerAvailableFoods('Valladolid',['Huevos']);
    updateInventoryProduct('Valladolid','huevos','quantity','unavailable');
    const proposedMealPlan=()=>[{date:'2026-12-14',meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}}]}];
    addShoppingProduct('Papel higiénico');
    const before=JSON.stringify(s),rows=dynamicShoppingRows('2026-12-14');
    const unchanged=before===JSON.stringify(s);
    addShoppingProduct('Huevos');
    const merged=dynamicShoppingRows('2026-12-14');
    JSON.stringify({rows,unchanged,merged,withoutNeeds:dynamicShoppingRows('2026-12-14',[])})
  `);
  const data=JSON.parse(result);
  assert.equal(data.unchanged,true);
  assert.equal(data.rows.find(r=>r.name==='Huevos').virtual,true);
  assert.equal(data.merged.filter(r=>r.name==='Huevos').length,1);
  assert.equal(data.withoutNeeds.length,2);
});
test('Marking automatic products survives a changed menu; unmark does not create manual leftovers',()=>{
  const run=fixture();
  const result=run(`
    registerAvailableFoods('Valladolid',['Huevos']);
    updateInventoryProduct('Valladolid','huevos','quantity','unavailable');
    function proposedMealPlan(){return [{date:'2026-12-14',meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}}]}]}
    const marked=setAutomaticShoppingChecked('2026-12-14','huevos',true);
    const repeated=setAutomaticShoppingChecked('2026-12-14','huevos',true);
    const saved=dynamicShoppingRows('2026-12-14',[]);
    const differentHome=dynamicShoppingRows('2026-12-15',[]);
    const unmarked=setAutomaticShoppingChecked('2026-12-14','huevos',false);
    JSON.stringify({marked,repeated,saved,differentHome,unmarked,left:s.shoppingList.length})
  `);
  const data=JSON.parse(result);
  assert.equal(data.marked,true);
  assert.equal(data.repeated,false);
  assert.equal(data.saved[0].checked,true);
  assert.equal(data.saved[0].neededQuantities[0].amount,2);
  assert.equal(data.differentHome.length,0);
  assert.equal(data.unmarked,true);
  assert.equal(data.left,0);
});
test('Legacy products require explicit assignment; new items stay in their home',()=>{
  const run=fixture();
  const result=run(`
    s.shoppingList=[{id:'legacy',name:'Leche',checked:false}];
    addShoppingProduct('Huevos');
    const before=shoppingProductsAt('2026-12-14').length;
    const assigned=assignLegacyShoppingProduct('2026-12-15','legacy');
    JSON.stringify({before,assigned,other:shoppingProductsAt('2026-12-15').map(x=>x.name)})
  `);
  assert.deepEqual(JSON.parse(result),{before:1,assigned:true,other:['Leche']});
});

test('Manual product keeps quantity snapshot after marking and changing the menu',()=>{
  const run=fixture();
  const result=run(`
    registerAvailableFoods('Valladolid',['Huevos']);
    updateInventoryProduct('Valladolid','huevos','quantity','unavailable');
    const proposedMealPlan=()=>[{date:'2026-12-14',meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Huevos','2 unidades']]]}}]}];
    addShoppingProduct('Huevos');
    setManualShoppingChecked('2026-12-14',s.shoppingList[0],true);
    JSON.stringify(dynamicShoppingRows('2026-12-14',[]))
  `);
  assert.equal(JSON.parse(result)[0].neededQuantities[0].amount,2);
});
