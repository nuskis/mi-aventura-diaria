import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-09',travelDate='2026-12-10';
const flight={name:'Vuelo a Barcelona',busy:true,type:'fromGmail',start:420,end:510,date:travelDate};
function fixture(events=[flight],settings={},location='Valladolid',energy='Media'){
  const plan={start:420,end:1320,items:[]};
  const s={tasks:[],plans:{[date]:plan},outingPreferences:settings};
  let sources=events;
  const calls=[];
  const box=vm.createContext({s,plan,date,travelDate,day:()=>date,nowMinutes:()=>480,dayPreferences:()=>({context:location,energy}),
    googleEvents:d=>d===travelDate?sources:[],googleOutingKey:e=>'google:'+e.name,
    googleOutingPreferenceKey:e=>'google:'+e.name,googleIsWork:e=>!!e.work,workTask:()=>false,
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    planItem:t=>({id:t.id,taskId:t.id,name:t.name,duration:t.mins,status:'pending',kind:t.kind,from:t.from,to:t.to}),
    getOrCreateDayPlan:d=>s.plans[d]??={start:420,end:1320,items:[]},
    reschedule:(p,start,d,neighbors)=>calls.push({d,neighbors})});
  vm.runInContext(readFileSync('js/outings.js','utf8'),box);
  return {s,plan,calls,box,setEvents:e=>sources=e,
    sync:()=>vm.runInContext('syncTripPacking(plan,date)',box),
    home:()=>vm.runInContext('syncDepartureHome(plan,date)',box),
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
  assert.deepEqual(f.calls,[{d:date,neighbors:false},{d:'2026-12-11',neighbors:false}]);
  f.sync();f.setEvents([]);f.calls.length=0;f.neighbors();
  assert.deepEqual(f.calls,[{d:date,neighbors:false}]);
});


test('Pre-trip essentials reuse the kitchen routine and existing selected rubbish mission',()=>{
  const f=fixture();
  f.s.tasks.push(
    {id:'kitchen',name:'Recoger cocina y platos',date,routineKey:'routine:'+date+':kitchen'},
    {id:'trash',name:'Sacar la basura',date,optionalKey:'sacar-la-basura'}
  );
  f.home();f.home();
  assert.equal(f.plan.items.length,2);
  assert.deepEqual(f.s.tasks.filter(t=>t.departureHomeFor).map(t=>t.optionalKey).sort(),
    ['organizar-el-cuidado-de-los-animales','revisar-alimentos-que-puedan-caducar']);
  assert.ok(f.s.tasks.filter(t=>t.departureHomeFor).every(t=>t.date===date&&t.mins===10));
  assert.equal(vm.runInContext('departureHomePriority(s.tasks[0],date)',f.box),true);
  assert.equal(vm.runInContext('departureHomePriority(s.tasks[1],date)',f.box),true);
});
test('Home essentials are not scheduled outside Valladolid or without a recognised trip',()=>{
  for(const f of [fixture([flight],{},'Mataró'),fixture([]),fixture([{...flight,busy:false}])]){
    f.home();assert.equal(f.plan.items.length,0);
  }
});
test('Essential rubbish removal keeps evening preference unless departure requires earlier preparation',()=>{
  const f=fixture();f.home();
  assert.equal(f.s.tasks.find(t=>t.optionalKey==='sacar-la-basura').from,1080);
  const event={...flight,start:30};
  const g=fixture([event],{['google:'+event.name]:{outbound:200,travel:{arrivalMargin:240}}});
  g.home();assert.equal(g.s.tasks.find(t=>t.optionalKey==='sacar-la-basura').from,420);
  assert.ok(g.s.tasks.every(t=>t.to===1030));
  assert.equal(vm.runInContext('departureHomeLatest(s.tasks[0],date)',g.box),1030);
});
test('Cancellation retires untouched pre-trip essentials while preserving completed and started tasks',()=>{
  const f=fixture();f.home();
  f.s.tasks[0].done=true;f.plan.items[0].status='done';
  f.plan.items[1].run={started:500};f.setEvents([]);f.home();
  assert.equal(f.s.tasks.length,2);assert.equal(f.plan.items.length,2);
  assert.equal(f.plan.items[0].status,'done');assert.ok(f.plan.items[1].run);
  assert.equal(vm.runInContext('departureHomePriority(s.tasks[0],date)',f.box),false);
});


function unpackingFixture(energy='Media',events=[flight]){
  const f=fixture(events,{},'Valladolid',energy);
  const next='2026-12-11';
  const arrivalPlan={start:420,end:1320,items:[]};
  const nextPlan={start:420,end:1320,items:[]};
  f.s.plans[travelDate]=arrivalPlan;f.s.plans[next]=nextPlan;
  f.box.arrivalPlan=arrivalPlan;f.box.nextPlan=nextPlan;f.box.next=next;
  return {...f,arrivalPlan,nextPlan,
    arrive:()=>vm.runInContext('syncTripUnpacking(arrivalPlan,travelDate)',f.box),
    defer:()=>vm.runInContext('deferTripUnpacking(arrivalPlan,travelDate)',f.box),
    following:()=>vm.runInContext('syncTripUnpacking(nextPlan,next)',f.box)};
}
test('Unpacking uses the final recognised arrival, and never starts before it',()=>{
  const f=unpackingFixture('Media',[flight,{...flight,name:'Tren a Mataró',start:700,end:760}]);
  f.arrive();f.arrive();
  assert.equal(f.arrivalPlan.items.length,1);
  assert.equal(f.s.tasks[0].from,760);
  assert.equal(f.s.tasks[0].mins,20);
  f.arrivalPlan.items[0].unscheduled=false;
  f.following();assert.equal(f.nextPlan.items.length,0);
});
test('Low energy or a late arrival postpones unpacking to the following day',()=>{
  for(const f of [unpackingFixture('Baja'),unpackingFixture('Agotada'),unpackingFixture('Alta',[{...flight,end:1310}])]){
    f.arrive();assert.equal(f.arrivalPlan.items.length,0);
    f.following();f.following();
    assert.equal(f.nextPlan.items.length,1);
    assert.equal(f.s.tasks[0].date,'2026-12-11');
  }
});
test('If no gap is allocated, unpacking moves to the following day without duplication',()=>{
  const f=unpackingFixture();f.arrive();f.defer();f.following();
  assert.equal(f.arrivalPlan.items.length,0);assert.equal(f.nextPlan.items.length,1);
  assert.equal(f.s.tasks.length,1);
});
test('Completed, running and manually chosen unpacking is preserved',()=>{
  for(const [taskFields,itemFields] of [[{done:true},{status:'done'}],[{}, {run:{started:600}}],[{keepDate:true},{}]]){
    const f=unpackingFixture();f.arrive();
    Object.assign(f.s.tasks[0],taskFields);Object.assign(f.arrivalPlan.items[0],itemFields);
    f.setEvents([]);f.arrive();f.following();
    assert.equal(f.arrivalPlan.items.length,1);assert.equal(f.nextPlan.items.length,0);
  }
  const f=unpackingFixture();f.s.tasks.push({id:'manual',name:'Deshacer la maleta',date:travelDate});
  f.arrive();f.following();assert.equal(f.s.tasks.length,1);
});
test('Cancellation retires unstarted unpacking and does not create another mission',()=>{
  const f=unpackingFixture();f.arrive();f.setEvents([]);f.arrive();f.following();
  assert.equal(f.s.tasks.length,0);assert.equal(f.arrivalPlan.items.length,0);assert.equal(f.nextPlan.items.length,0);
});


function locationFixture(events,settings={}){
  const f=fixture(events,settings);
  f.s.googleAgenda={blocks:events};
  f.s.logs={};f.s.dayPreferences={};
  f.box.target='2026-12-11';
  return {...f,infer:(target='2026-12-11')=>{
    f.box.target=target;
    return JSON.parse(JSON.stringify(vm.runInContext('travelLocationInference(target)',f.box)));
  }};
}
test('An unequivocal final destination changes subsequent days, not the travel day',()=>{
  const f=locationFixture([{...flight,name:'Tren a Mataró'}]);
  assert.equal(f.infer(travelDate),null);
  assert.deepEqual(f.infer(),{context:'Mataró',uncertain:false,sourceDate:travelDate});
  assert.equal(f.infer('2026-12-12').context,'Mataró');
});
test('A terminal alone is uncertain; a confirmed final destination is authoritative',()=>{
  const f=locationFixture([flight]);
  assert.deepEqual(f.infer(),{context:null,uncertain:true,sourceDate:travelDate});
  f.s.outingPreferences['google:'+flight.name]={travel:{destinationContext:'Mataró'}};
  assert.equal(f.infer().context,'Mataró');
});
test('A later connection decides the destination; competing final destinations require confirmation',()=>{
  const first={...flight,name:'Tren a Valladolid'};
  const last={...flight,name:'Tren a Mataró',start:700,end:760};
  assert.equal(locationFixture([first,last]).infer().context,'Mataró');
  assert.equal(locationFixture([{...first,end:760},last]).infer().uncertain,true);
});
test('Explicit daily preferences, ritual and informational or cancelled trips are respected',()=>{
  const event={...flight,name:'Tren a Mataró'};
  const f=locationFixture([event]);
  f.s.dayPreferences['2026-12-11']={context:'Valladolid'};
  assert.equal(f.infer(),null);
  assert.equal(f.infer('2026-12-12'),null);
  delete f.s.dayPreferences['2026-12-11'];
  f.s.logs['2026-12-11']={morning:{context:'Valladolid'}};
  assert.equal(f.infer(),null);
  for(const other of [{...event,busy:false},{...event,work:true},{...event,allDay:true}]){
    assert.equal(locationFixture([other]).infer(),null);
  }
  f.setEvents([]);delete f.s.logs['2026-12-11'];f.s.googleAgenda.blocks=[];
  assert.equal(f.infer(),null);
});
test('A journey continuing after midnight does not imply arrival before the next day',()=>{
  const f=locationFixture([{...flight,name:'Tren a Mataró',end:1500,outingEnd:1500}]);
  assert.equal(f.infer().uncertain,true);
  assert.equal(f.infer('2026-12-12').context,'Mataró');
});


test('Barcelona con número de vuelo sugiere Mataró solo en el ritual y no confirma la ubicación',()=>{
  const f=locationFixture([{...flight,name:'Flight to Barcelona (XX 1234)'}]);
  f.s.context='Valladolid';
  f.s.dayPreferences['2026-12-11']={context:'Valladolid'};
  const suggestion=()=>vm.runInContext("travelLocationInference('2026-12-11',true)",f.box);
  assert.equal(suggestion().context,'Mataró');
  assert.equal(f.infer(),null);
  assert.equal(f.s.context,'Valladolid');
  assert.equal(f.s.dayPreferences['2026-12-11'].context,'Valladolid');
  f.s.dayPreferences['2026-12-11'].contextConfirmed=true;
  assert.equal(suggestion(),null);
  delete f.s.dayPreferences['2026-12-11'];
  f.s.logs['2026-12-11']={morning:{context:'Valladolid',sleep:'Bien'}};
  assert.equal(suggestion(),null);
});
test('La conexión posterior y el destino explícito prevalecen sobre la sugerencia de Barcelona',()=>{
  const f=locationFixture([flight,{...flight,name:'Tren a Valladolid',start:700,end:760}]);
  assert.equal(vm.runInContext("travelLocationInference('2026-12-11',true).context",f.box),'Valladolid');
  const saved=locationFixture([flight],{['google:'+flight.name]:{travel:{destinationContext:'Otro'}}});
  assert.equal(vm.runInContext("travelLocationInference('2026-12-11',true).context",saved.box),'Otro');
});
