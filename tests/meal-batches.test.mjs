import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function fixture(){
  const box=vm.createContext({structuredClone,dayPreferences:date=>({context:'Mataró'}),
    datePlus:(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10)});
  for(const name of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-needs','food-consumption','meal-plan','meal-batches','meal-schedule'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run(`
    const today='2026-12-15',tomorrow=datePlus(today,1),home='Mataró',moment='lunch';
    const recipe=recipesByMoment.lunch[0],title=recipe[0],selected={recipe,index:0};
    const makeTask=date=>({date,id:date,routineKey:'routine:'+date+':lunch',name:'Comida'});
    const first=makeTask(today),second=makeTask(tomorrow);
    const s={tasks:[first,second],plans:{},mealPlan:{},logs:{}};
    const makeDays=()=>[today,tomorrow].map(date=>({date,meals:[{moment,selected,options:[selected]}]}));
    const originalPlan=proposedMealPlan;proposedMealPlan=()=>planMealBatches(makeDays());
    const assign=()=>{const days=proposedMealPlan();first.mealBatch={...days[0].meals[0].batch,title};return days};
    const cook=()=>{assign();first.done=true;recordFoodConsumption(first,{mealRecipe:title},today)};
  `);
  return run;
}
test('Pairing preserves total shopping, then carries a cooked serving overnight',()=>{
  const run=fixture();
  assert.equal(run("assign().map(row=>row.meals[0].servings).join()"),'2,0');
  assert.equal(run("collectFoodNeeds(assign()).find(x=>x.id==='pasta integral').demands[0].max"),run('recipeIngredients(recipe)[0].max*2'));
  assert.ok(run("cook();first.foodReceipt.extraFor===tomorrow&&first.foodReceipt.count===2"));
  assert.ok(run("planMealBatches(makeDays().slice(1))[0].meals[0].batch.ready"));
  assert.equal(run("recordFoodConsumption(second,{mealRecipe:title},tomorrow);second.foodReceipt.count"),0);
});
test('Never assume yesterday cooked, protect locations, opt-out and manual quantities',()=>{
  const run=fixture();
  assert.ok(run("!planMealBatches(makeDays().slice(1))[0].meals[0].batch"));
  assert.ok(run("first.foodPortions={title,count:1};!proposedMealPlan()[0].meals[0].batch"));
  assert.ok(run("delete first.foodPortions;s.mealPlan[tomorrow]={separateCooking:{lunch:title}};!proposedMealPlan()[0].meals[0].batch"));
  assert.ok(run("s.mealPlan={};dayPreferences=d=>({context:d===today?home:'Valladolid'});!proposedMealPlan()[0].meals[0].batch"));
});
test('Recheck changed plans and release the serving after undo',()=>{
  const run=fixture();
  assert.ok(run("assign();second.done=true;!effectiveBatch(first,title,today,home)"));
  assert.ok(run("second.done=false;cook();undoFoodConsumption(first);!savedServing(tomorrow,moment,home,title)"));
});
test('Repeat only a compatible automatic choice, respecting manual choices and omissions',()=>{
  const run=fixture();
  run(`
    const other={recipe:recipesByMoment.lunch[1],index:1};
    function pair(options){
      const days=makeDays();
      Object.assign(days[1].meals[0],{selected:other,options});
      return planMealBatches(days)[1].meals[0];
    }
  `);
  assert.ok(run("pair([other,selected]).selected===selected&&!pair([other]).batch"));
  assert.ok(run("s.mealPlan[tomorrow]={meals:{lunch:1}};!pair([other,selected]).batch"));
  assert.ok(run("s.mealPlan[tomorrow].meals.lunch='none';!pair([other,selected]).batch"));
});
test('Real menu, preparation, rollover and undo restore tomorrow’s cooking slot',()=>{
  const run=fixture();
  run(`
    let now=today,seq=0;
    const day=()=>now,uid=()=>String(++seq),trainingExpected=()=>true,nowMinutes=()=>450;
    const planItem=t=>({taskId:t.id,name:t.name,status:'pending'});
    s.mealPlanLength=2;
    s.mealPlan[today]={mode:'training',meals:{lunch:0,brunch:'none',snack:'none'}};
    s.mealPlan[tomorrow]={mode:'training',meals:{brunch:'none',snack:'none',dinner:'none'}};
    const plan=s.plans[today]={items:[planItem(first)]};
    const later=s.plans[tomorrow]={items:[planItem(second)]};
    proposedMealPlan=originalPlan;
    syncMealSchedule(plan,today);
    const prep=s.tasks.find(t=>t.mealPreparationFor===first.id);
    prep.done=true;
    recordFoodConsumption(prep,plan.items.find(i=>i.taskId===prep.id),today);
    now=tomorrow;
    syncMealSchedule(later,tomorrow);
  `);
  assert.ok(run("first.foodReceipt.count===2&&later.items[0].savedServing&&!s.tasks.some(t=>t.mealPreparationFor===tomorrow)"));
  assert.ok(run("undoFoodConsumption(prep);syncMealSchedule(later,tomorrow);s.tasks.some(t=>t.mealPreparationFor===tomorrow)"));
});
