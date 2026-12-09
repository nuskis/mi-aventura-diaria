import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-12-10';
function scenario({busy=[{start:780,end:810}],defer=0,mealDefer=0,travel=false,manual=false}={}){
  const tasks=[{id:'meal',date,routineKey:'routine:'+date+':lunch',...(manual?{manualMinutes:true}:{})},
    {id:'prep',date,mealPreparationFor:'meal'}];
  const meal={id:'meal',taskId:'meal',status:'pending',kind:'window',from:780,to:840,duration:30,deferUntil:mealDefer};
  const prep={id:'prep',taskId:'prep',status:'pending',kind:'window',from:0,to:840,duration:30,deferUntil:defer};
  const plan={start:690,end:960,items:[meal,prep]};
  const box=vm.createContext({s:{tasks},plan,date,day:()=>date,nowMinutes:()=>690,googleBlocks:()=>busy,
    dayPreferences:()=>({priorities:[]}),lightTravelDay:()=>travel,isAutoWork:()=>false,isPetFeeding:()=>false,
    continuationBlocker:()=>false,laundryDependencies:{}});
  for(const name of ['planning','meal-schedule'])vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  vm.runInContext('allocateDay(plan,690,date,false)',box);
  return {meal,prep};
}
test('A commitment splitting preparation and lunch allows cooking earlier and eating within the normal window',()=>{
  const {meal,prep}=scenario();
  assert.equal(meal.unscheduled,false);assert.equal(meal.start,810);assert.equal(meal.end,840);
  assert.equal(prep.start,750);assert.equal(prep.end,780);assert.match(meal.mealTimeNotice,/Preparación anticipada/);
});
test('Lunch moves to the closest feasible interval without changing its duration',()=>{
  const {meal,prep}=scenario({busy:[{start:720,end:840}]});
  assert.equal(meal.unscheduled,false);assert.equal(meal.duration,30);
  assert.equal(meal.start,840);assert.equal(prep.end,720);
  assert.match(meal.mealTimeNotice,/Horario adaptado/);
});
test('An explicit postponement is respected when finding the separate preparation slot',()=>{
  const {meal,prep}=scenario({defer:750,mealDefer:810});
  assert.equal(meal.unscheduled,false);assert.equal(prep.start,750);assert.equal(meal.start,810);
});
test('No viable interval preserves both pending items without fictional hours',()=>{
  const {meal,prep}=scenario({busy:[{start:690,end:900}]});
  assert.equal(meal.unscheduled,true);assert.equal(prep.unscheduled,true);
});
test('Travel and manually edited meals keep their existing scheduling rules',()=>{
  for(const settings of [{travel:true},{manual:true}]){
    const {meal,prep}=scenario(settings);
    assert.equal(meal.unscheduled,true);assert.equal(prep.unscheduled,true);
  }
});
