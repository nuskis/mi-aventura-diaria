import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const modules=['routines-state','dwelling-profiles','outings','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
function engine(){
  const time=new Date(2026,11,17,8,0).getTime();
  class FixedDate extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  let id=0;
  const box=vm.createContext({Date:FixedDate,console,structuredClone,crypto:{randomUUID:()=> 'fake-'+(++id)},
    localStorage:{getItem:()=>null},document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const name of modules)vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}
test('Las tareas desplazadas quedan en su fecha, incluso después de recargar el estado',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(), n=nowMinutes();s=fresh();s.routineConfig={enabled:false,work:false};
    s.optionalDisabled=opportunityCatalog.map(x=>x[0]);
    const task={id:'manual',name:'Tarea ficticia',cat:'Hobbies',date:d,kind:'flex',mins:30,priority:false,done:false};
    s.tasks=[task];const item={...planItem(task),start:n,end:n+30,unscheduled:false};
    const p={start:n,end:n+45,items:[item]};s.plans={[d]:p};
    reschedule(p,n,d);if(item.unscheduled)return false;
    const fixed={id:'fixed',name:'Cita ficticia',cat:'Hobbies',date:d,kind:'fixed',at:n,mins:45,priority:false,done:false};
    s.tasks.push(fixed);p.items.push(planItem(fixed));
    reschedule(p,n,d);
    if(!item.unscheduled||!item.needsDecision||Object.keys(s.plans).length!==1)return false;
    s=JSON.parse(JSON.stringify(s));const saved=s.plans[d];
    reschedule(saved,n,d);
    if(!pendingConflictItems(saved,d).some(i=>i.taskId===task.id))return false;
    const html=pendingConflictPanel(saved,d);
    if(!html.includes('Pasar a mañana')||!html.includes('Omitir hoy')||!html.includes('Aplazar'))return false;
    s.tasks=s.tasks.filter(t=>t.id!=='fixed');saved.items=saved.items.filter(i=>i.taskId!=='fixed');
    reschedule(saved,n,d);
    return !saved.items.find(i=>i.taskId==='manual').needsDecision&&
      !saved.items.find(i=>i.taskId==='manual').unscheduled&&valid(s);
  })()`),true);
});
test('Una decisión antigua no se arrastra automáticamente; se puede programar hoy u omitir',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),y=datePlus(d,-1);s=fresh();s.routineConfig={enabled:false,work:false};
    s.optionalDisabled=opportunityCatalog.map(x=>x[0]);
    s.tasks=['a','b'].map(id=>({id,name:'Misión '+id,cat:'Hobbies',date:y,kind:'flex',mins:10,done:false,priority:false}));
    s.plans={[y]:{start:420,end:1320,items:s.tasks.map(t=>({...planItem(t),start:1320,end:1320,unscheduled:true,needsDecision:true}))}};
    const ids=s.plans[y].items.map(i=>i.id);
    s.plans[d]={items:[],start:420,end:1320};
    if(pastMissionCandidates(s.plans[d],d).length)return false;
    if(pastManualConflicts(d).length!==2||s.plans[y].items.length!==2)return false;
    if(!resolvePastManualConflict(y,ids[0],'today')||!resolvePastManualConflict(y,ids[1],'omit'))return false;
    return s.plans[d].items.some(i=>i.id===ids[0]&&i.status==='pending')&&
      s.plans[y].items[0].status==='skipped'&&!eligibleTask(s.tasks.find(t=>t.id==='b'),d)&&
      pastManualConflicts(d).length===0&&valid(s);
  })()`),true);
});


test('Ocio en viaje: el tren no es un conflicto hasta el margen; las citas y otros inicios conservan avisos',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    s=fresh();const d=day(),n=nowMinutes();
    const trip={date:d,name:'Tren a Ciudad A',start:n-60,end:n+20,busy:true,type:'fromGmail',key:'trip'};
    s.googleAgenda={blocks:[trip]};
    const activity={id:'a',name:'Leer',taskId:'a',status:'pending',kind:'flex',duration:10,start:n-30,end:n-20,
      run:{started:n-30,stepStart:n-30,index:0,steps:[{name:'Leer',mins:10}],actual:[],travel:{name:trip.name,start:trip.start,end:trip.end}}};
    const p={start:0,end:1440,items:[activity]};s.plans={[d]:p};
    if(overdueCommitmentNotice(p,d)!=='')return false;
    if(todayTravelKey(d,n)===todayTravelKey(d,n+10))return false;
    trip.end=n+5;activity.run.travel.end=trip.end;
    if(!overdueCommitmentNotice(p,d).includes('prepárate para continuar el viaje'))return false;
    activity.run.pausedAt=n-1;
    if(!overdueCommitmentNotice(p,d).includes('prepárate para continuar el viaje'))return false;
    delete activity.run.pausedAt;
    const meeting={date:d,name:'Cita ficticia',start:n-5,end:n+5,busy:true,key:'meeting'};s.googleAgenda.blocks.push(meeting);
    const warning=overdueCommitmentNotice(p,d);
    if(!warning.includes('Cita ficticia')||warning.includes(trip.name))return false;
    delete activity.run.travel;
    return overdueCommitmentNotice(p,d).includes(trip.name);
  })()`),true);
});
