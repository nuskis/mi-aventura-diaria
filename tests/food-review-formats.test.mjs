import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),day:()=> '2026-12-14',
    dayPreferences:date=>({context:date==='2026-12-15'?'Mataró':'Valladolid'})});
  for(const file of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-needs','food-shopping','food-review','food-formats','state-validation'])
    vm.runInContext(readFileSync('js/'+file+'.js','utf8'),box);
  vm.runInContext(`function days(amount,date='2026-12-14'){return [{date,meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Pasta integral',amount]]]}}]}]}`,box);
  return code=>vm.runInContext(code,box);
}
test('Review is scoped to the current requirements and home, without fabricated quantities',()=>{
  const run=fixture();
  assert.equal(run("reviewFoodNeeds('2026-12-14',new Map([['pasta integral','enough']]),days('90 g en seco'))"),1);
  assert.equal(run("calculateFoodNeeds(days('90 g en seco'))[0].status"),'covered');
  assert.equal(run("inventoryProduct('Valladolid','pasta integral').lots.length"),0);
  assert.equal(run("calculateFoodNeeds(days('180 g en seco'))[0].status"),'review');
  assert.equal(run("calculateFoodNeeds(days('90 g en seco','2026-12-15'))[0].status"),'review');
  assert.equal(run("reviewFoodNeeds('2026-12-14',new Map([['pasta integral','buy']]),days('180 g en seco'))"),1);
  assert.equal(run("calculateFoodNeeds(days('180 g en seco'))[0].status"),'buy');
  assert.equal(run("calculateFoodNeeds(days('180 g en seco'))[0].shortages.length"),0);
  assert.equal(run("reviewFoodNeeds('2026-12-14',new Map([['pasta integral','reset']]),days('180 g en seco'))"),1);
  assert.equal(run("calculateFoodNeeds(days('180 g en seco'))[0].status"),'review');
});
test('Formats are editable and only convert compatible units and states, not unknown amounts',()=>{
  const run=fixture();
  run("registerAvailableFoods('Valladolid',['Pasta integral']);updateInventoryProduct('Valladolid','pasta integral','quantity','unavailable')");
  assert.equal(run("saveFoodFormat('Valladolid','pasta integral',{quantity:500,unit:'g',state:'dry'})"),true);
  assert.equal(run("plannedFoodPacks(calculateFoodNeeds(days('180 g en seco'))[0]).count"),1);
  assert.equal(run("plannedFoodPacks(calculateFoodNeeds(days('800 g en seco'))[0]).total"),1000);
  assert.equal(run("plannedFoodPacks(calculateFoodNeeds(days('180 g cocidos'))[0])"),null);
  assert.equal(run("plannedFoodPacks(calculateFoodNeeds(days('180 g en seco','2026-12-15'))[0])"),null);
  assert.equal(run("validFoodPurchaseFormats(s.foodPurchaseFormats)"),true);
  assert.equal(run("saveFoodFormat('Valladolid','pasta integral',{quantity:0,unit:'g'})"),false);
});
test('A marked line preserves its original pack proposal after format changes',()=>{
  const run=fixture();
  run("registerAvailableFoods('Valladolid',['Pasta integral']);updateInventoryProduct('Valladolid','pasta integral','quantity','unavailable');saveFoodFormat('Valladolid','pasta integral',{quantity:500,unit:'g',state:'dry'});const proposedMealPlan=()=>days('180 g en seco')");
  assert.equal(run("setAutomaticShoppingChecked('2026-12-14','pasta integral',true)"),true);
  run("saveFoodFormat('Valladolid','pasta integral',{quantity:1000,unit:'g',state:'dry'})");
  assert.equal(run("dynamicShoppingRows('2026-12-14')[0].packPlan.total"),500);
});
test('Choose least surplus before fewest packs and allow mixed sizes',()=>{
  const run=fixture();
  run("const pack=(goal,...sizes)=>bestFoodPacks(goal,{quantity:sizes[0],sizes:sizes.slice(1),unit:'g',state:''})");
  assert.equal(run("pack(600,300,750).count"),2);
  assert.equal(run("pack(600,300,600,750).count"),1);
  assert.equal(run("pack(780,500,300).total"),800);
  assert.equal(run("pack(780,500,300).surplus"),20);
  assert.equal(run("pack(780,500,300).parts.length"),2);
  assert.equal(run("pack(0.3,0.1,0.2).surplus"),0);
  assert.equal(run("saveFoodFormat('Mataró','pasta integral',{quantity:300,secondSize:750,thirdSize:300,unit:'g',state:'dry'})"),true);
  assert.equal(run("foodFormatAt('Mataró','pasta integral').sizes.length"),1);
  assert.ok(run('validFoodPurchaseFormats(s.foodPurchaseFormats)'));
});
test('Compare pack choices with exhaustive enumeration for small baskets',()=>{
  const run=fixture();
  const pack=run("(goal,a,b,c)=>bestFoodPacks(goal,{quantity:a,sizes:[b,c],unit:'g',state:''})");
  for(let a=1;a<=5;a++)for(let b=a+1;b<=8;b++)for(let c=b+1;c<=10;c++)for(let goal=1;goal<=32;goal++){
    let total=Infinity,count=Infinity;
    for(let i=0;i<=Math.ceil(goal/a);i++)for(let j=0;j<=Math.ceil(goal/b);j++){
      const k=Math.max(0,Math.ceil((goal-i*a-j*b)/c)),n=i+j+k,sum=i*a+j*b+k*c;
      if(sum<total||sum===total&&n<count){total=sum;count=n;}
    }
    const plan=pack(goal,a,b,c);
    assert.deepEqual([plan.total,plan.count],[total,count]);
  }
});
