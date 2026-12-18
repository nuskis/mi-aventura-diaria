import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const modules=['routines-state','dwelling-profiles','outings','weekly-work','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard','future-forecast',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
function engine(){
  const time=new Date(2026,11,16,8).getTime();
  class FixedDate extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  let id=0;
  const box=vm.createContext({Date:FixedDate,console,structuredClone,crypto:{randomUUID:()=> 'fake-'+(++id)},
    localStorage:{getItem:()=>null},document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const name of modules)vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  vm.runInContext(`s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:true};s.tasks=[];s.plans={};s.googleAgenda={blocks:[]};s.weeklyWorkEnabled=true;`,box);
  return code=>JSON.parse(JSON.stringify(vm.runInContext(code,box)));
}
test('Base semanal: 510x4 + 360; marcar no laborable reduce el objetivo sin generar deuda',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    const before=weeklyWorkStats(d).base;
    s.dayPreferences={[m]:{workToday:false}};
    return {before,after:weeklyWorkStats(d).base,debt:workPriorBalance(d),valid:valid(s)};
  })()`);
  assert.deepEqual(result,{before:2400,after:1890,debt:510,valid:true});
});
test('Corrección manual cuenta como minutos reales sin crear actividades ni alterar el historial',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);
    updateWorkDayCorrection(datePlus(m,1),480);
    updateWorkDayCorrection(d,60);
    return {actual:weeklyWorkStats(d).actual,debt:weeklyWorkStats(d).backlog,work:workMinutes(null,d,nowMinutes()),tasks:s.tasks.length,valid:valid(s)};
  })()`);
  assert.deepEqual(result,{actual:1050,debt:30,work:60,tasks:0,valid:true});
});
test('Poner retraso semanal a cero conserva miércoles y viernes habituales, sin inventar horas',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,450);updateWorkDayCorrection(datePlus(m,1),510);
    const before=workPriorBalance(d);
    updateWorkWeekCorrection(d,workPriorBalance(d,false));
    return {before,debt:workPriorBalance(d),today:workTarget(d),thursday:workTarget(datePlus(d,1)),
      friday:workTarget(datePlus(d,2)),actual:weeklyWorkStats(d).actual,valid:valid(s)};
  })()`);
  assert.deepEqual(result,{before:60,debt:0,today:510,thursday:510,friday:360,actual:960,valid:true});
});
test('Recuperación reparte según margen y preserva viernes corto',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,450);updateWorkDayCorrection(datePlus(m,1),510);
    const before=workRecoveryAllocation(d);
    s.googleAgenda={blocks:[{date:d,key:'busy',name:'Cita larga',start:480,end:1320,busy:true}]};
    return {before,after:workRecoveryAllocation(d),today:workTarget(d),thurs:workTarget(datePlus(d,1))};
  })()`);
  assert.equal(Object.values(result.before).reduce((a,b)=>a+b,0),60);
  assert.equal(result.after['2026-12-16'],0);
  assert.equal(result.thurs,570);
});
test('Poner pendiente diario a cero no falsifica tiempo trabajado ni cancela siguientes días',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    updateWorkDayCorrection(d,120,390,true);
    return {today:workTarget(d),tomorrow:workTarget(datePlus(d,1)),actual:workActualOn(d),valid:valid(s)};
  })()`);
  assert.deepEqual(result,{today:0,tomorrow:510,actual:120,valid:true});
});
test('Los cálculos son de solo lectura y los ajustes no se arrastran a otra semana',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day();
    updateWorkWeekCorrection(d,workPriorBalance(d,false));
    const before=JSON.stringify(s),next=datePlus(workWeekStart(d),7);
    const target=workTarget(next);
    return {target,same:JSON.stringify(s)===before,empty:s.tasks.length===0};
  })()`);
  assert.deepEqual(result,{target:510,same:true,empty:true});
});
test('Motor real: ajustar o poner a cero reconstruye solo trabajo pendiente sin eliminar compromisos',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);
    updateWorkDayCorrection(datePlus(m,1),510);
    const fixed={id:'fixed',name:'Compromiso',cat:'Organización',date:d,kind:'fixed',at:780,mins:30,done:false,priority:false};
    s.tasks=[fixed];
    buildDay(d,480,1320,dayPreferences(d));
    const before=s.plans[d].items.filter(i=>isAutoWork(s.tasks.find(t=>t.id===i.taskId))&&!i.unscheduled).length;
    updateWorkDayCorrection(d,60,450,true);
    reschedule(s.plans[d],480,d);
    return {before,after:s.plans[d].items.filter(i=>i.status==='pending'&&isAutoWork(s.tasks.find(t=>t.id===i.taskId))).length,
      fixed:s.plans[d].items.some(i=>i.taskId==='fixed'&&i.start===780),actual:workActualOn(d),valid:valid(s),
      future:Object.keys(s.plans).some(date=>date>d)};
  })()`);
  assert.ok(result.before>0);
  assert.deepEqual({...result,before:0},{before:0,after:0,fixed:true,actual:60,valid:true,future:false});
});
