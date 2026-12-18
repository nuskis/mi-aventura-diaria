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
test('Hacer la cama en Mataró se registra directamente sin temporizador ni horas laborales',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const key='hacer-la-cama-colaboracion';
    const done=completeOptionalActivity(p,key,d,nowMinutes());
    const duplicate=completeOptionalActivity(p,key,d,nowMinutes());
    const task=s.tasks.find(t=>t.optionalKey===key),item=p.items.find(i=>i.taskId===task?.id);
    return {done,duplicate,taskDone:task?.done,status:item?.status,start:item?.start,end:item?.end,
      untimed:item?.resolvedWithoutTime,actual:workMinutes(p,d,nowMinutes()),valid:valid(s),
      available:optionalChoices(d,null,1440,nowMinutes(),true).some(x=>x[0]===key)};
  })()`);
  assert.deepEqual(r,{done:true,duplicate:false,taskDone:true,status:'done',start:480,end:480,
    untimed:true,actual:0,valid:true,available:false});
});
test('Una propuesta que ya es misión pendiente se completa sin duplicarla',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const task={id:'bed',name:'Hacer la cama si está libre',cat:'Casa',date:d,kind:'flex',
      optionalKey:'hacer-la-cama-colaboracion',optionalContext:'Mataró',mins:3,priority:false,done:false};
    s.tasks.push(task);p.items.push({...planItem(task),start:540,end:543});
    const result=completeOptionalActivity(p,task.optionalKey,d,480);
    return {result,size:s.tasks.length,items:p.items.length,done:task.done,status:p.items[0].status,valid:valid(s)};
  })()`);
  assert.deepEqual(r,{result:true,size:1,items:1,done:true,status:'done',valid:true});
});
test('El registro directo no interrumpe una ejecución activa',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[{run:{}}]};s.plans[d]=p;
    return {completed:completeOptionalActivity(p,'hacer-la-cama-colaboracion',d,480),tasks:s.tasks.length};
  })()`);
  assert.deepEqual(result,{completed:false,tasks:0});
});

test('La propuesta cabe antes del compromiso y permanece disponible al replanificar',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const task={id:'w',name:'Trabajo · concentración',cat:'Organización',mins:50,done:true,doneDate:d,date:d,
      priority:false,kind:'window',workFlexible:true,workPause:5,routineKey:'routine:'+d+':work0'};
    s.tasks=[task];s.routineConfig={enabled:false,work:false,breakMins:5};
    s.optionalDisabled=activityCatalog(d).filter(x=>x[0]!=='hacer-la-cama-colaboracion').map(x=>x[0]);
    s.googleAgenda={blocks:[{date:d,key:'meeting',name:'Compromiso',start:660,end:1440,busy:true}]};
    p.items=[{...planItem(task),status:'done',start:605,end:655}];
    reschedule(p,655,d);
    return {suggestion:gapSuggestion(d,655,660,new Set(),true)?.[0],
      scheduled:s.tasks.some(t=>t.optionalKey==='hacer-la-cama-colaboracion')};
  })()`);
  assert.deepEqual(r,{suggestion:'hacer-la-cama-colaboracion',scheduled:false});
});

test('Aplazar registrar medidas corporales crea una misión de mañana y elimina la propuesta actual',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),next=datePlus(d,1),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const key='registrar-medidas-corporales';
    const moved=postponeOptionalActivity(p,key,d,nowMinutes());
    const duplicate=postponeOptionalActivity(p,key,d,nowMinutes());
    const tasks=s.tasks.filter(t=>t.optionalKey===key);
    const task=tasks[0];
    const placements=Object.entries(s.plans).flatMap(([date,p])=>p.items.filter(i=>i.taskId===task?.id).map(i=>({date,status:i.status})));
    return {moved,duplicate,count:tasks.length,date:task?.date,next,done:task?.done,placements,
      hidden:!optionalChoices(d,null,1440,nowMinutes(),true).some(x=>x[0]===key),valid:valid(s)};
  })()`);
  assert.equal(r.moved,true);assert.equal(r.duplicate,false);assert.equal(r.count,1);
  assert.equal(r.date,r.next);assert.equal(r.done,false);assert.deepEqual(r.placements,[{date:r.next,status:'pending'}]);
  assert.equal(r.hidden,true);assert.equal(r.valid,true);
});
test('Aplazar una sugerencia doméstica conserva su vivienda, aunque mañana cambie',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),next=datePlus(d,1),p={start:420,end:1320,items:[]};s.plans[d]=p;
    s.dayPreferences={[next]:{context:'Valladolid',workToday:false}};
    const moved=postponeOptionalActivity(p,'hacer-la-cama-colaboracion',d,480);
    const task=s.tasks.find(t=>t.optionalKey==='hacer-la-cama-colaboracion');
    const item=s.plans[next].items.find(i=>i.taskId===task?.id);
    return {moved,context:task?.optionalContext,waiting:item?.unscheduled,valid:valid(s)};
  })()`);
  assert.deepEqual(r,{moved:true,context:'Mataró',waiting:true,valid:true});
});
test('Si ya hay una propuesta idéntica en mañana se reutiliza sin generar otra',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),next=datePlus(d,1),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const key='registrar-medidas-corporales';
    const task={id:'future',name:'Registrar medidas corporales',cat:'Salud',date:next,kind:'flex',
      optionalKey:key,optionalContext:'Mataró',mins:10,priority:false,done:false};
    s.tasks.push(task);
    const moved=postponeOptionalActivity(p,key,d,480);
    return {moved,count:s.tasks.filter(t=>t.optionalKey===key).length,
      same:s.plans[next].items.some(i=>i.taskId===task.id),hidden:s.autoGapDismissed[d].includes(key),valid:valid(s)};
  })()`);
  assert.deepEqual(r,{moved:true,count:1,same:true,hidden:true,valid:true});
});
