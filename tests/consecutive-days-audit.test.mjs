import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Motor y operaciones reales, sin red ni datos personales. Reloj que avanza entre jornadas.
const modules=['routines-state','outings','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
const scripts=modules.map(name=>new vm.Script(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
function engine(){
  let time=new Date(2026,11,10,5,0).getTime(),id=0;
  class Clock extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  const box=vm.createContext({Date:Clock,console,structuredClone,crypto:{randomUUID:()=> 'continuity-'+(++id)},
    localStorage:{getItem:()=>null},document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const script of scripts)script.runInContext(box);
  const run=code=>JSON.parse(JSON.stringify(vm.runInContext(code,box,{timeout:120000}))??'null');
  run(`s=fresh();s.plans={};s.tasks=[];s.habits=[];s.routineConfig={enabled:true,work:false,petMeals:true};
    s.dayPreferences={};s.googleAgenda={blocks:[]};s.context='Valladolid';
    function prepareAuditDay(date,context){
      s.dayPreferences[date]={context,training:'Hoy descanso',energy:'Baja',workToday:false};
      buildDay(date,300,1320,dayPreferences(date));
    }
    function addAuditTask(id,props,date=day()){
      const task={id,name:'Misión '+id,cat:'Organización',date,mins:15,kind:'flex',done:false,priority:false,...props};
      s.tasks.push(task);const item=planItem(task);s.plans[date].items.push(item);return item;
    }
    function auditSnapshot(id){
      const task=s.tasks.find(t=>t.id===id);
      return {valid:valid(s),task,placements:Object.entries(s.plans).flatMap(([date,plan])=>
        plan.items.filter(i=>i.taskId===id).map(i=>({date,status:i.status,unscheduled:!!i.unscheduled,start:i.start,end:i.end,run:i.run,deferUntil:i.deferUntil,waiting:activityWaitingReason(plan,i,date)})))};
    }`);
  return {run,setTime:(offset,minute=300)=>{time=new Date(2026,11,10+offset,0,minute).getTime();}};
}
test('Aplazar una misión al día siguiente conserva identidad y elimina el aplazamiento horario anterior',t=>{
  const e=engine();
  const result=e.run(`(()=>{
    const d=day(),next=datePlus(d,1);
    prepareAuditDay(d,'Valladolid');prepareAuditDay(next,'Valladolid');
    const item=addAuditTask('manual',{name:'Gestión ficticia',kind:'window',from:600,to:720});
    item.deferUntil=690;
    const moved=moveActivityTomorrow(s.plans[d],item,d);
    return {moved,...auditSnapshot('manual')};
  })()`);
  t.diagnostic('CONTINUITY '+JSON.stringify(result));
  assert.equal(result.moved,true);assert.equal(result.valid,true);
  assert.equal(result.placements.length,1);assert.equal(result.placements[0].date,'2026-12-11');
  assert.equal(result.placements[0].deferUntil,undefined);
});
test('Una continuación manual recupera el progreso al abrir el día siguiente',t=>{
  const e=engine();
  const before=e.run(`(()=>{
    const d=day();prepareAuditDay(d,'Valladolid');
    const item=addAuditTask('partial',{name:'Actividad personal ficticia',mins:30});
    Object.assign(item,{start:285,end:315});
    item.run={started:285,stepStart:285,index:0,steps:[{name:'Terminar actividad',mins:30}],actual:[]};
    const saved=saveContinuation(s.plans[d],item,d,15,null);
    return {saved,...auditSnapshot('partial')};
  })()`);
  assert.equal(before.saved,true);assert.equal(before.valid,true);assert.equal(before.task.continuation.records.length,1);
  e.setTime(1);
  const after=e.run(`prepareAuditDay(day(),'Valladolid');auditSnapshot('partial')`);
  t.diagnostic('CONTINUITY '+JSON.stringify({before,after}));
  assert.equal(after.valid,true);assert.equal(after.placements.length,1);
  assert.equal(after.placements[0].date,'2026-12-11');
  assert.deepEqual(after.task.continuation,before.task.continuation);
});
test('Auditar aplazamiento de tarea de vivienda hacia una jornada fuera de casa',t=>{
  const e=engine();
  const result=e.run(`(()=>{
    const d=day(),next=datePlus(d,1);
    prepareAuditDay(d,'Valladolid');prepareAuditDay(next,'Mataró');
    const item=addAuditTask('home',{name:'Cuidar plantas',cat:'Casa',optionalContext:'Valladolid',optionalKey:'revisar-y-cuidar-las-plantas'});
    const moved=moveActivityTomorrow(s.plans[d],item,d);
    return {moved,...auditSnapshot('home')};
  })()`);
  t.diagnostic('CONTINUITY HOME FIRST '+JSON.stringify(result));
  assert.equal(result.moved,true);
  assert.equal(result.valid,true);assert.equal(result.placements.length,1);
  assert.equal(result.placements[0].unscheduled,true);
  assert.ok(Number.isFinite(result.placements[0].start)&&Number.isFinite(result.placements[0].end));
  assert.match(result.placements[0].waiting,/Valladolid/);
  e.setTime(1);
  const away=e.run(`prepareAuditDay(day(),'Mataró');auditSnapshot('home')`);
  e.setTime(2);
  const returned=e.run(`prepareAuditDay(day(),'Valladolid');auditSnapshot('home')`);
  t.diagnostic('CONTINUITY HOME '+JSON.stringify({result,away,returned}));
  assert.equal(away.placements.length,1);
  assert.equal(away.placements[0].unscheduled,true);
  assert.equal(returned.valid,true);
  assert.equal(returned.placements.length,1);
  assert.equal(returned.placements[0].date,'2026-12-12');
  assert.equal(returned.placements[0].unscheduled,false);
});
test('Auditar continuación doméstica al viajar y regresar a la vivienda',t=>{
  const e=engine();
  const initial=e.run(`(()=>{
    const d=day();prepareAuditDay(d,'Valladolid');
    const item=addAuditTask('home-partial',{cat:'Casa',name:'Recoger dormitorio',optionalContext:'Valladolid',optionalKey:'recoger-objetos-dormitorio'});
    Object.assign(item,{start:285,end:315});
    item.run={started:285,stepStart:285,index:0,steps:[{name:'Recoger dormitorio',mins:30}],actual:[]};
    const saved=saveContinuation(s.plans[d],item,d,15,null);
    return {saved,...auditSnapshot('home-partial')};
  })()`);
  assert.equal(initial.saved,true);assert.equal(initial.valid,true);
  e.setTime(1);
  const away=e.run(`prepareAuditDay(day(),'Mataró');auditSnapshot('home-partial')`);
  e.setTime(2);
  const returned=e.run(`prepareAuditDay(day(),'Valladolid');auditSnapshot('home-partial')`);
  t.diagnostic('CONTINUITY RETURN '+JSON.stringify({initial,away,returned}));
  assert.equal(away.valid,true);assert.equal(returned.valid,true);
  // Hasta encontrar un hueco al volver, conservar el registro pendiente en origen.
  assert.deepEqual(away.placements,initial.placements);
  assert.deepEqual(away.task.continuation,initial.task.continuation);
  assert.deepEqual(returned.task.continuation,initial.task.continuation);
  assert.equal(returned.placements.length,1);
  assert.equal(returned.placements[0].date,'2026-12-12');
});
test('La colada en curso queda asociada a su vivienda y se recupera al volver',t=>{
  const e=engine();
  e.run(`(()=>{
    const d=day();prepareAuditDay(d,'Valladolid');
    const item=addAuditTask('wash',{cat:'Casa',optionalContext:'Valladolid',optionalKey:'poner-una-lavadora',laundryDryingMode:'air',laundryType:'normal',done:true,doneDate:d});
    Object.assign(item,{status:'done',start:300,end:305});
    reschedule(s.plans[d],305,d,false);
  })()`);
  e.setTime(1);
  const away=e.run(`prepareAuditDay(day(),'Mataró');({state:laundryState(day()),valid:valid(s)})`);
  e.setTime(2);
  const returned=e.run(`prepareAuditDay(day(),'Valladolid');({valid:valid(s),state:laundryState(day()),
    phases:s.plans[day()].items.filter(i=>s.tasks.some(t=>t.id===i.taskId&&t.laundryFollowup)).map(i=>({name:i.name,unscheduled:i.unscheduled,taskId:i.taskId}))})`);
  t.diagnostic('CONTINUITY LAUNDRY '+JSON.stringify({away,returned}));
  assert.equal(away.state,undefined);assert.equal(returned.state.key,'poner-una-lavadora');
  assert.equal(returned.valid,true);assert.equal(returned.phases.length,1);
});
