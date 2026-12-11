import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('js/planning.js','utf8');
const context=vm.createContext({s:{context:'Valladolid',tasks:[]}, day:()=> '2026-12-07', dayPreferences:()=>({context:'Valladolid',workToday:true,energy:'Media'}),uid:()=> 'session',prompt:()=> '0',Date});
vm.runInContext(source.slice(source.indexOf('function treadmillGoal(')),context);
context.isWorkMeeting=()=>false;context.googleEvents=()=>[];context.googleIsWork=()=>false;context.workClosed=()=>false;context.workTask=i=>i.taskId==='work';context.workSpans=()=>[];context.unionWorkMinutes=spans=>spans.reduce((sum,[a,b])=>sum+b-a,0);
test('Caminadora: objetivo adaptable y ubicación',()=>{assert.equal(vm.runInContext("treadmillGoal({context:'Valladolid',workToday:true,energy:'Media'})",context),90);assert.equal(vm.runInContext("treadmillGoal({context:'Mataró',workToday:true})",context),0);assert.equal(vm.runInContext("treadmillGoal({context:'Valladolid',workToday:false})",context),0);});
test('Caminadora: ciclo paralelo, sin duplicados',()=>{const run=a=>vm.runInContext("treadmillAction('"+a+"',45)",context);assert.equal(run('treadmill-setup'),true);assert.equal(run('treadmill-setup'),false);assert.equal(run('treadmill-start'),true);assert.equal(run('treadmill-stop'),true);assert.equal(run('treadmill-remove'),true);assert.equal(context.s.tasks[0].done,true);});

test('Los registros son persistibles y no son misiones ordinarias',()=>{
const task=context.s.tasks[0];assert.equal(task.priority,false);
const source=readFileSync('js/routines-state.js','utf8');const start=source.indexOf('function eligibleTask(');const end=source.indexOf('\n}',start);
vm.runInContext(source.slice(start,end+2),context);
assert.equal(vm.runInContext("eligibleTask({treadmillSession:true,done:false},day())",context),false);
assert.equal(JSON.parse(JSON.stringify(task)).treadmillPhase,'closed');
});

test('Propone sesiones solo en bloques de trabajo con preparación y retirada libres',()=>{
context.s={tasks:[{id:'work'}],restSlots:{}};context.googleBlocks=()=>[];context.isAutoWork=t=>t?.id==='work';context.protectedWorkGap=(p,d,a,b)=>a===600?605:a;
context.plan={start:500,end:700,items:[{taskId:'work',status:'pending',start:540,end:600}]};
const slots=()=>vm.runInContext("treadmillSlots(plan,day(),500)",context);
assert.equal(slots().length,1);assert.equal(slots()[0].setup,537);assert.equal(slots()[0].remove,605);
context.s.restSlots={'2026-12-07:530:540':true};assert.equal(slots().length,0);
});

test('Las reservas ocupan solo los seis minutos de preparación y recogida',()=>{
context.plan={treadmillSlots:[{setup:537,start:540,end:600,remove:605}]};
const blocks=vm.runInContext('treadmillReservedBlocks(plan)',context);
assert.equal(JSON.stringify(blocks),JSON.stringify([{start:537,end:540},{start:605,end:608}]));
});

test('Una sesión iniciada mantiene una reserva de retirada sin reservar otra colocación',()=>{
context.s={tasks:[{id:'active',date:'2026-12-07',treadmillSession:true,treadmillPhase:'remove',treadmillTarget:45}],restSlots:{}};
context.plan={start:500,end:700,items:[{taskId:'work',status:'pending',start:540,end:600}]};
const slots=vm.runInContext("treadmillSlots(plan,day(),600)",context);
assert.equal(slots.length,1);assert.equal(slots[0].sessionId,'active');assert.equal(slots[0].remove,605);
context.plan.treadmillSlots=slots;
assert.equal(JSON.stringify(vm.runInContext('treadmillReservedBlocks(plan)',context)),JSON.stringify([{start:605,end:608}]));
});

test('El contador usa segundos reales y finalizar no requiere introducir minutos',()=>{
const now=Date.now();context.s={context:'Valladolid',tasks:[{id:'live',date:'2026-12-07',treadmillSession:true,treadmillPhase:'walking',treadmillStarted:now-125000}]};
context.prompt=()=>{throw new Error('No debe abrir una ventana emergente');};
assert.equal(vm.runInContext("treadmillClock(125)",context),'02:05');
assert.equal(vm.runInContext("treadmillAction('treadmill-stop')",context),true);
assert.equal(context.s.tasks[0].treadmillMinutes,2);assert.ok(context.s.tasks[0].treadmillSeconds>=125);
});

test('La caminadora integrada cuenta únicamente intersecciones con trabajo efectivo',()=>{
const base=new Date('2026-12-07T00:00:00').getTime();context.workSpans=()=>[[540,570],[580,600],[620,650]];context.session={date:'2026-12-07',treadmillStarted:base+550*60000,treadmillStopped:base+630*60000,treadmillIntegrated:true};
assert.equal(vm.runInContext("treadmillIntegratedMinutes(session,day())",context),50);
});

test('El objetivo acumula varios bloques sin contar descansos ni duplicar reuniones',()=>{
context.spans=[[540,590],[570,585],[610,660]];
const result=vm.runInContext('treadmillForecastSpans(spans,540,90)',context);
assert.equal(result.minutes,90);assert.equal(result.end,650);
context.spans=[[540,590],[610,630]];
const short=vm.runInContext('treadmillForecastSpans(spans,540,90)',context);
assert.equal(short.minutes,70);assert.equal(short.end,630);
});

test('Las reuniones no cuentan sin confirmación y solo cuentan desde la autorización',()=>{
context.s={tasks:[]};context.googleEvents=()=>[{name:'Reunión',start:570,end:600,busy:true}];context.googleIsWork=()=>true;
context.spans=[[540,620]];context.session={};context.plan={items:[]};
assert.equal(JSON.stringify(vm.runInContext('treadmillFilterMeetings(spans,plan,day(),session,620)',context)),JSON.stringify([[540,570],[600,620]]));
context.session.treadmillMeetings={'g:2026-12-07:570:600:Reunión':585};
assert.equal(JSON.stringify(vm.runInContext('treadmillFilterMeetings(spans,plan,day(),session,620)',context)),JSON.stringify([[540,570],[600,620],[585,600]]));
});

test('Las reservas crean una misión de colocación única y la finalización activa la caminadora',()=>{
context.s={context:'Valladolid',tasks:[]};context.googleEvents=()=>[];context.uid=(()=>{let n=0;return ()=>String(++n)})();context.planItem=t=>({id:'i'+t.id,taskId:t.id,name:t.name,duration:3,status:'pending',kind:'flex'});context.plan={items:[],treadmillSlots:[{setup:537,start:540,remove:605,minutes:60}]};
vm.runInContext('syncTreadmillMissions(plan,day());syncTreadmillMissions(plan,day())',context);
assert.equal(context.plan.items.length,1);assert.equal(context.s.tasks[0].treadmillMission,'setup');
assert.equal(vm.runInContext('completeTreadmillMission(s.tasks[0],day())',context),true);assert.equal(vm.runInContext('treadmillOpen().treadmillPhase',context),'walking');
});

test('Una retirada sin hueco permanece pendiente y no se duplica',()=>{
context.s={context:'Valladolid',tasks:[{id:'active',date:'2026-12-06',treadmillSession:true,treadmillPhase:'walking'}]};context.nowMinutes=()=>700;context.plan={start:500,end:700,items:[],treadmillSlots:[]};
vm.runInContext('syncTreadmillMissions(plan,day());syncTreadmillMissions(plan,day())',context);
assert.equal(context.plan.items.length,1);assert.equal(context.plan.items[0].unscheduled,true);assert.equal(context.s.tasks[1].treadmillMission,'remove');
});
test('Una sesión antigua no suma trabajo del día siguiente y su historial cerrado se conserva',()=>{
context.session={date:'2026-12-06',treadmillStarted:Date.parse('2026-12-06T10:00:00'),treadmillIntegrated:true,treadmillLocation:'Valladolid'};
assert.equal(vm.runInContext('treadmillIntegratedMinutes(session,day())',context),0);
context.session.treadmillHistory={'2026-12-06':42};context.session.done=true;
assert.equal(vm.runInContext("treadmillIntegratedMinutes(session,'2026-12-06')",context),42);
});

// La agenda también muestra reservas futuras que aún no tienen sesión asociada.
test('La agenda de caminadora no falla si no existe una sesión activa',()=>{
  const isolated=vm.createContext({s:{context:'Valladolid',tasks:[]},day:()=> '2026-12-07'});
  vm.runInContext(source.slice(source.indexOf('function treadmillGoal(')),isolated);
  const control=(slot,setup,date='2026-12-07')=>isolated.treadmillAgendaControl(slot,setup,date);
  const reservation={setup:537,start:540,remove:605,minutes:60};
  assert.equal(control(reservation,false),'');
  assert.match(control(reservation,true),/treadmill-setup/);
  assert.equal(control(undefined,false),'');
  assert.equal(control(undefined,true),'');
  isolated.s.tasks=[{id:'active',treadmillSession:true,treadmillPhase:'walking'}];
  assert.match(control({sessionId:'active'},false),/treadmill-stop/);
  assert.equal(control({sessionId:'other'},false),'');
  assert.equal(control(reservation,false),'');
  assert.equal(control(reservation,true),'');
  isolated.s.tasks[0].treadmillPhase='remove';
  assert.match(control({sessionId:'active'},false),/treadmill-remove/);
  isolated.s.tasks[0].done=true;
  assert.equal(control(reservation,false),'');
  assert.equal(control(reservation,true,'2026-12-08'),'');
  isolated.s.context='Mataró';
  assert.equal(control(reservation,true),'');
});
