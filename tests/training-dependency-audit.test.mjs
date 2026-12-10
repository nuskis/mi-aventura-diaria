import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Motor de asignación real con reloj y calendario ficticios.
const source = readFileSync(new URL('../js/planning.js', import.meta.url), 'utf8');
const date = '2026-12-10';
const keys = ['morning','prebreakfast','gym','shower','postbreakfast','teeth'];
const durations = [30,10,90,20,25,5];

function simulate({defer={},events=[],gymTo=900,order=keys,minutes={},morningTo=900}={}) {
  const duration = key => minutes[key] ?? durations[keys.indexOf(key)];
  const tasks = keys.map(key => ({
    id:key,name:key,routineKey:'routine:'+date+':'+key,date,mins:duration(key)
  }));
  const items = order.map(key => {
    const start = 300 + keys.slice(0,keys.indexOf(key)).reduce((sum,k)=>sum+duration(k),0);
    return {id:'i-'+key,taskId:key,status:'pending',kind:'window',from:300,
      to:key==='gym'?gymTo:key==='morning'?morningTo:900,duration:duration(key),
      start,end:start+duration(key),deferUntil:defer[key]};
  });
  const s = {tasks};
  const plan = {start:300,end:900,items};
  const box = vm.createContext({s,plan,date,day:()=>date,nowMinutes:()=>300,
    googleBlocks:()=>events,dayPreferences:()=>({priorities:[],context:'Valladolid'}),
    isAutoWork:()=>false,isPetFeeding:()=>false,continuationBlocker:()=>false,
    laundryDependencies:{}});
  vm.runInContext(source,box);
  vm.runInContext('replan(plan,300,date)',box);
  return Object.fromEntries(items.map(item=>[item.taskId,item]));
}

const scenarios = [
  ['normal',{}],
  ['deferred gym',{defer:{gym:500}}],
  ['deferred light breakfast',{defer:{prebreakfast:400}}],
  ['deferred shower',{defer:{shower:560}}],
  ['deferred full breakfast',{defer:{postbreakfast:650}}],
  ['meeting',{events:[{start:360,end:480}]}],
  ['reverse order',{order:keys.slice().reverse(),events:[{start:300,end:340}]}],
  ['longer workout',{minutes:{gym:120}}],
];
for(const [name,options] of scenarios) test('Training dependency chain: '+name,()=>{
  const result=simulate(options);
  for(const key of keys){
    assert.equal(result[key].unscheduled,false,key);
    assert.ok(result[key].start >= (options.defer?.[key]||0),key+' respects deferral');
    for(const event of options.events||[])
      assert.ok(result[key].end<=event.start||result[key].start>=event.end,key+' avoids meeting');
  }
  for(let i=1;i<keys.length;i++)
    assert.ok(result[keys[i]].start>=result[keys[i-1]].end+(keys[i]==='teeth'?30:0),keys[i]);
});
for(const [name,options] of [
  ['gym does not fit',{gymTo:400}],
  ['gym deferred beyond window',{gymTo:500,defer:{gym:550}}],
  ['morning routine does not fit',{morningTo:310}]
])test('Fallback breakfast and shower: '+name,()=>{
  const result=simulate(options);
  assert.equal(result.gym.unscheduled,true);
  assert.equal(result.prebreakfast.unscheduled,true);
  assert.equal(result.postbreakfast.name,'Desayuno');
  assert.equal(result.postbreakfast.unscheduled,false);
  assert.equal(result.shower.unscheduled,false);
  assert.equal(result.teeth.unscheduled,false);
  assert.ok(result.teeth.start>=result.postbreakfast.end+30);
});
