import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../js/planning.js', import.meta.url), 'utf8');
const date = '2026-12-10';

function fixture({reverse = true, events = [{start:300,end:340}], morningTo = 480,
  oldUnscheduled = false, done = false} = {}) {
  const task = key => ({id:key,name:key,routineKey:'routine:'+date+':'+key,date,mins:30});
  const item = (key, start) => ({
    id:'i-'+key,taskId:key,status:key==='morning'&&done?'done':'pending',
    kind:'window',from:300,to:key==='morning'?morningTo:480,duration:30,
    start,end:start+30,unscheduled:key==='morning'&&oldUnscheduled
  });
  const morning = item('morning',300);
  const breakfast = item('breakfast',330);
  const s = {tasks:[task('breakfast'),task('morning')]};
  const plan = {start:300,end:480,items:reverse?[breakfast,morning]:[morning,breakfast]};
  const box = vm.createContext({s,plan,date,day:()=>date,nowMinutes:()=>300,
    googleBlocks:()=>events,dayPreferences:()=>({priorities:[],context:'Valladolid'}),
    isAutoWork:()=>false,isPetFeeding:()=>false,continuationBlocker:()=>false,
    laundryDependencies:{}});
  vm.runInContext(source,box);
  return {morning,breakfast,allocate:()=>vm.runInContext('allocateDay(plan,300,date,false)',box)};
}

test('A pending breakfast uses the newly allocated morning routine, regardless of item order',()=>{
  for (const reverse of [true,false]) {
    const f = fixture({reverse});
    f.allocate();
    assert.equal(f.morning.start,340);
    assert.equal(f.morning.end,370);
    assert.equal(f.breakfast.start,370);
    assert.equal(f.breakfast.end,400);
    assert.equal(f.breakfast.unscheduled,false);
    f.allocate();
    assert.equal(f.breakfast.start,f.morning.end);
  }
});

test('Breakfast can still fit if the morning routine cannot',()=>{
  const f = fixture({morningTo:350});
  f.allocate();
  assert.equal(f.morning.unscheduled,true);
  assert.equal(f.breakfast.unscheduled,false);
  assert.equal(f.breakfast.start,340);
});

test('A recovered morning routine takes precedence over a previously available breakfast slot',()=>{
  const f = fixture({oldUnscheduled:true});
  f.allocate();
  assert.equal(f.morning.unscheduled,false);
  assert.equal(f.breakfast.start,f.morning.end);
});

test('Completed morning routines are preserved',()=>{
  const f = fixture({done:true,events:[]});
  f.allocate();
  assert.equal(f.morning.status,'done');
  assert.equal(f.morning.start,300);
  assert.equal(f.morning.end,330);
  assert.equal(f.breakfast.start,330);
});
