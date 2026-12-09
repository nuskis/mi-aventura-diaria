import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-09',travelDate='2026-12-10';
const flight={name:'Vuelo a Barcelona',busy:true,type:'fromGmail',start:420,end:510,date:travelDate};
function fixture(events=[flight],settings={}){
  const plan={start:420,end:1320,items:[]};
  const s={tasks:[],plans:{[date]:plan},outingPreferences:settings};
  let sources=events;
  const calls=[];
  const box=vm.createContext({s,plan,date,travelDate,day:()=>date,nowMinutes:()=>480,
    googleEvents:d=>d===travelDate?sources:[],googleOutingKey:e=>'google:'+e.name,
    googleOutingPreferenceKey:e=>'google:'+e.name,googleIsWork:e=>!!e.work,workTask:()=>false,
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    planItem:t=>({id:t.id,taskId:t.id,name:t.name,duration:t.mins,status:'pending',kind:t.kind,from:t.from,to:t.to}),
    getOrCreateDayPlan:d=>s.plans[d]??={start:420,end:1320,items:[]},
    reschedule:(p,start,d,neighbors)=>calls.push({d,neighbors})});
  vm.runInContext(readFileSync('js/outings.js','utf8'),box);
  return {s,plan,calls,box,setEvents:e=>sources=e,
    sync:()=>vm.runInContext('syncTripPacking(plan,date)',box),
    neighbors:()=>vm.runInContext('rescheduleOutingNeighbors({items:[]},travelDate)',box)};
}
test('Packing is scheduled exactly one day before a recognised trip with one mission for connecting transport',()=>{
  const f=fixture([flight,{...flight,name:'Tren a Mataró',start:600,end:660}]);
  f.sync();f.sync();
  assert.equal(f.plan.items.length,1);assert.equal(f.s.tasks.length,1);
  const t=f.s.tasks[0];
  assert.equal(t.date,date);assert.equal(t.packingFor,travelDate);
  assert.equal(t.mins,20);assert.equal(t.kind,'window');assert.equal(t.from,420);assert.equal(t.to,1320);
  assert.equal(f.plan.items[0].taskId,t.id);
});
test('Non-travel, informational, work and all-day events do not trigger packing',()=>{
  for(const event of [{...flight,name:'Reunión'},{...flight,busy:false},{...flight,work:true},{...flight,allDay:true},{...flight,continues:true}]){
    const f=fixture([event]);f.sync();assert.equal(f.plan.items.length,0);
  }
});
test('Earlier departure on the previous calendar date bounds the packing window',()=>{
  const event={...flight,start:30,end:120};
  const f=fixture([event],{['google:'+event.name]:{type:'none',outbound:60,travel:{arrivalMargin:120}}});
  f.plan.end=1440;f.sync();
  assert.equal(f.s.tasks[0].to,1290);assert.equal(f.plan.items[0].to,1290);
});
test('An existing manually created packing task prevents automatic duplication',()=>{
  const f=fixture();f.s.tasks.push({id:'manual',name:'Preparar la maleta',date,done:false});
  f.sync();assert.equal(f.s.tasks.length,1);assert.equal(f.plan.items.length,0);
});
test('Cancellation removes only untouched automatic packing, preserving decisions and progress',()=>{
  const f=fixture();f.sync();f.setEvents([]);f.sync();
  assert.equal(f.plan.items.length,0);assert.equal(f.s.tasks.length,0);
  for(const [taskFields,itemFields] of [
    [{done:true},{status:'done'}],[{keepDate:true},{}],[{priority:true},{}],
    [{continuation:{}},{}],[{}, {status:'skipped'}],[{}, {run:{started:500}}],
    [{},{deferUntil:700}],[{},{actualSteps:[{}]}]]){
    const g=fixture();g.sync();Object.assign(g.s.tasks[0],taskFields);Object.assign(g.plan.items[0],itemFields);
    const before=JSON.stringify(g.plan.items);g.setEvents([]);g.sync();
    assert.equal(JSON.stringify(g.plan.items),before);assert.equal(g.s.tasks.length,1);
  }
});
test('Planning the travel date triggers the previous day and cancellation refreshes it without recursion',()=>{
  const f=fixture();f.neighbors();
  assert.deepEqual(f.calls,[{d:date,neighbors:false}]);
  f.sync();f.setEvents([]);f.calls.length=0;f.neighbors();
  assert.deepEqual(f.calls,[{d:date,neighbors:false}]);
});
