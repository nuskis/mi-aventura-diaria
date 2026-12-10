import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../js/outings.js', import.meta.url), 'utf8');
const date = '2026-12-10';

function fixture({context='Mataró',cancel=false,done=false,running=false,deferred=false,events,careDone=false}={}) {
  const shower={id:'shower',routineKey:'routine:'+date+':shower',done,poleCareDeferred:deferred};
  const care={id:'care',routineKey:'routine:'+date+':polecare',done:careDone};
  const s={tasks:[shower,care],plans:{[date]:{items:[{
    taskId:'shower',status:done?'done':'pending',run:running?{}:undefined
  }]}},outingPreferences:{}};
  const calendar=cancel?[]:events??[{key:'pole',name:'Pole dance',start:1110,end:1170,busy:true}];
  const box=vm.createContext({s,date,googleEvents:()=>calendar,googleIsWork:e=>!!e.work,
    googleOutingKey:e=>'google:'+e.key,googleOutingPreferenceKey:e=>'google:'+e.key,
    dayPreferences:()=>({context})});
  vm.runInContext(source,box);
  return JSON.parse(JSON.stringify(vm.runInContext(`(()=>{
    const schedule=poleSchedule(date);
    const steps=[['Ducharme',8],...poleCareSteps,['Peinarme',3],['Vestirme',3]];
    const bounds=key=>poleTaskBounds({routineKey:'routine:'+date+':'+key},date,schedule);
    return {schedule,care:poleCareNeeded(date,schedule),shower:poleShowerSteps(date,steps).map(s=>s[0]),
      bounds:Object.fromEntries(['shower','postbreakfast','lunch','dinner','night','polecare'].map(key=>[key,bounds(key)])),
      segments:outingPlanSegments({items:[]},date).map(i=>[i.key,i.at,i.at+i.duration])};
  })()`,box)));
}

for(const [context,leave,back] of [['Valladolid',1075,1200],['Mataró',1090,1185]])
  test('Pole preparation, travel and skincare in '+context,()=>{
    const r=fixture({context});
    assert.deepEqual(r.schedule,{leave,back});
    assert.deepEqual(r.segments,[['clothes',leave-10,leave],['outbound',leave,1105],
      ['travel-buffer',1105,1110],['return',1170,back]]);
    assert.deepEqual(r.shower,['Ducharme','Peinarme','Vestirme']);
    assert.equal(r.care,true);
    assert.deepEqual(r.bounds.shower,{latest:leave});
    assert.deepEqual(r.bounds.polecare,{earliest:Math.max(1200,back)});
    for(const key of ['postbreakfast','lunch','dinner'])assert.deepEqual(r.bounds[key],{});
  });

test('Cancellation before shower restores normal care steps',()=>{
  const r=fixture({cancel:true});
  assert.equal(r.schedule,null);
  assert.equal(r.care,false);
  assert.ok(r.shower.includes('Crema corporal y desodorante'));
  assert.ok(r.shower.includes('Cuidado facial'));
  assert.deepEqual(r.segments,[]);
});
for(const status of [{done:true},{running:true}])
  test('Cancellation preserves deferred care for a started or finished shower '+JSON.stringify(status),()=>{
    const r=fixture({cancel:true,deferred:true,...status});
    assert.equal(r.care,true);
  });
test('Adding pole after ordinary completed shower does not generate duplicate care',()=>{
  assert.equal(fixture({done:true}).care,false);
});
test('Care is not proposed again once completed',()=>{
  assert.equal(fixture({done:true,deferred:true,careDone:true}).care,false);
});
test('Multiple classes use earliest departure and latest return',()=>{
  const r=fixture({events:[
    {key:'first',name:'Pole dance',start:600,end:660,busy:true},
    {key:'second',name:'Pole dance',start:1230,end:1290,busy:true}
  ]});
  assert.deepEqual(r.schedule,{leave:580,back:1305});
  assert.deepEqual(r.bounds.polecare,{earliest:1305});
});
test('Free and work calendar events do not activate pole rules',()=>{
  const r=fixture({events:[
    {key:'free',name:'Pole dance',start:600,end:660,busy:false},
    {key:'work',name:'Pole dance',start:1230,end:1290,busy:true,work:true}
  ]});
  assert.equal(r.schedule,null);
  assert.equal(r.care,false);
  assert.deepEqual(r.segments,[]);
});
