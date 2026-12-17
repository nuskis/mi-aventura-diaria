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
test('El ritual de dos pasos no requiere fin, conserva la decisión manual y valida el estado',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day();s=fresh();s.routineConfig={enabled:true,work:false};
    s.tasks=[{id:'manual',name:'Tarea prioritaria ficticia',cat:'Hobbies',mins:10,date:d,priority:true,done:false,kind:'flex'}];
    const form=ritual();
    if(form.includes('name="end"')||!form.includes('de 2')||ritualCompleted(d))return false;
    const saved=saveRitual(null,{start:'09:00',context:'Valladolid',energy:'Media',training:'Hoy descanso',
      workStart:'09:00',workEnd:'17:00'});
    const p=s.plans[d];
    return saved&&ritualCompleted(d)&&p.start===540&&p.end===1440&&p.openEnded&&
      s.tasks.find(t=>t.id==='manual').priority&&valid(s);
  })()`),true);
});
test('El cierre conserva el plan, bloquea ejecución y regeneración y es reversible',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day();s=fresh();s.routineConfig={enabled:true,work:false};
    saveRitual(null,{start:'08:00',context:'Mataró',energy:'Media',training:'Hoy descanso',
      workStart:'09:00',workEnd:'17:00'});
    const p=s.plans[d], item=p.items.find(i=>i.status==='pending');
    item.run={started:480,index:0,steps:[{name:'Ficticio',mins:5}],actual:[],stepStart:480};
    if(closeDailyPlan(p,480))return false;
    delete item.run;
    const before=JSON.stringify(p.items);
    if(!closeDailyPlan(p,480)||executionStart(p,item,480,d))return false;
    reschedule(p,480,d);
    refreshVisibleMealSchedule(d);
    if(before!==JSON.stringify(p.items)||!valid(s)||p.closedAt!==480)return false;
    return reopenDailyPlan(p,480,d)&&p.closedAt==null&&p.end===1440&&valid(s);
  })()`),true);
});
test('Un ritual histórico se sigue reconociendo sin reescribir',()=>{
  const run=engine();
  assert.equal(run("s.logs[day()]={morning:{sleep:'Bien'}};ritualCompleted(day())"),true);
});
