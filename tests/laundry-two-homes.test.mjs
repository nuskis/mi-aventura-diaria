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

test('Mataró recibe la misma propuesta prioritaria sin consumir el cupo de colaboración',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=nowMinutes();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:false}};
    s.optionalDisabled=opportunityCatalog.filter(x=>x[0]!=='poner-una-lavadora').map(x=>x[0]);
    const other={id:'wash-other',name:'Lavadora de Valladolid',date:datePlus(d,-1),kind:'flex',mins:5,cat:'Casa',optionalContext:'Valladolid',optionalKey:'poner-una-lavadora',done:true,doneDate:datePlus(d,-1)};
    s.tasks=[other];const p={start:n,end:n+240,items:[]};s.plans={[d]:p};
    reschedule(p,n,d);reschedule(p,n,d);
    const washes=s.tasks.filter(t=>t.optionalKey==='poner-una-lavadora'&&t.optionalContext==='Mataró');
    const item=p.items.find(i=>i.taskId===washes[0]?.id);
    return washes.length===1&&washes[0].priority&&washes[0].laundryStart&&!washes[0].autoGap&&
      !!item&&!item.unscheduled&&domesticUsedMinutes(p,d)===0&&
      laundryRackRecommendation(d)==='inside'&&
      !setLaundryDryingMode(washes[0],'dryer',true)&&valid(s);
  })()`),true);
});
test('En Mataró se respeta el ciclo activo, el tendedero ocupado y la opción de desactivar',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=nowMinutes();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:false}};
    s.optionalDisabled=opportunityCatalog.filter(x=>x[0]!=='poner-una-lavadora').map(x=>x[0]);
    const p={start:n,end:n+240,items:[]};s.plans={[d]:p};
    s.laundryRacks={'Mataró':{inside:false}};
    reschedule(p,n,d);
    const wash=s.tasks.find(t=>t.optionalKey==='poner-una-lavadora');
    const item=p.items.find(i=>i.taskId===wash?.id);
    if(!item?.unscheduled)return false;
    s.laundryRacks['Mataró'].inside=true;reschedule(p,n,d);
    if(item.unscheduled)return false;
    wash.done=true;wash.doneDate=d;item.status='done';
    syncLaundryStart(p,d);
    if(s.tasks.filter(t=>t.optionalKey==='poner-una-lavadora').length!==1)return false;
    s.tasks=[];p.items=[];s.optionalDisabled.push('poner-una-lavadora');
    syncLaundryStart(p,d);
    return !s.tasks.some(t=>t.optionalKey==='poner-una-lavadora');
  })()`),true);
});
