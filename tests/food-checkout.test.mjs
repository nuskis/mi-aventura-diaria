import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),structuredClone,
    dayPreferences:date=>({context:date})});
  for(const name of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-shopping','food-checkout','food-formats','food-inventory-ui'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run(`
    const home='Mataró', other='Valladolid';
    const item={id:'a',home,name:'Pasta integral',checked:true};
    const lot={stock:true,quantity:125,unit:'g',storage:'pantry',state:'dry'};
    ensureInventoryProduct(home,item.name);
    saveInventoryLot(home,'pasta integral',lot);
    inventoryAt(home)[0].quantityConfirmed=true;
    s.shoppingList=[item,{...item,id:'b',home:other},{...item,id:'c',checked:false,name:'Sal'}];
    const snapshot=checkoutSnapshot(home);
  `);
  return run;
}
test('Unknown purchases preserve known lots and mark the total incomplete',()=>{
  const run=fixture();
  assert.ok(run("confirmCheckout(home,snapshot,[{stock:true,quantity:''}])"));
  assert.ok(run("inventoryAt(home)[0].availability==='available'&&!inventoryAt(home)[0].quantityConfirmed&&inventoryAt(home)[0].lots[0].quantity===125"));
  assert.ok(run("s.shoppingList.length===2&&shoppingProductsAt(other)[0].checked"));
});
test('Actual amount is added once even after retry or restore',()=>{
  const run=fixture();
  assert.equal(run("confirmCheckout(other,snapshot,[lot])"),false);
  assert.ok(run("confirmCheckout(home,snapshot,[{...lot,quantity:'350,5'}])"));
  assert.equal(run("s=JSON.parse(JSON.stringify(s));confirmCheckout(home,snapshot,[lot])"),false);
  assert.equal(run("inventoryAt(home)[0].lots.reduce((sum,x)=>sum+x.quantity,0)"),475.5);
});
test('Stale changes and invalid second line cannot partially commit',()=>{
  const run=fixture();
  run("s.shoppingList.push({...item,id:'d',name:'Huevos'});const updated=checkoutSnapshot(home);const before=JSON.stringify(s)");
  assert.equal(run("confirmCheckout(home,snapshot,[lot])"),false);
  assert.equal(run("confirmCheckout(home,updated,[lot,{...lot,quantity:-1}])"),false);
  assert.ok(run('JSON.stringify(s)===before'));
  assert.equal(run("inventoryAt(home)[0].availability='low';confirmCheckout(home,updated,[lot,lot])"),false);
});
test('Household products never enter food stock',()=>{
  const run=fixture();
  assert.ok(run("item.name='Detergente';confirmCheckout(home,checkoutSnapshot(home),[lot])"));
  assert.equal(run("inventoryAt(home).length"),1);
});
test('Keep confirmed packs separate and never infer their sizes after a correction',()=>{
  const run=fixture();
  run("item.packPlan={count:2,total:600,quantity:300,state:'dry',unit:'g'}");
  assert.ok(run("confirmCheckout(home,checkoutSnapshot(home),[{...lot,quantity:600,split:true}])"));
  assert.equal(run("inventoryAt(home)[0].lots.filter(l=>l.packaged).map(l=>l.quantity).join()"),'300,300');
  assert.equal(run("confirmedPackages(item.packPlan,580,'g','dry')"),null);
  assert.equal(run("confirmedPackages(item.packPlan,600,'g','cooked')"),null);
});
