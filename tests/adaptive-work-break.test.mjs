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
test('Pausas adaptativas: 5–20 minutos por duración y energía, respetando desactivación',()=>{
  const run=engine();
  const r=run(`[adaptiveWorkPause({breakMins:5},{energy:'Media'},10),
    adaptiveWorkPause({breakMins:5},{energy:'Media'},50),
    adaptiveWorkPause({breakMins:5},{energy:'Baja'},50),
    adaptiveWorkPause({breakMins:5},{energy:'Agotada'},50),
    adaptiveWorkPause({breakMins:25},{energy:'Agotada'},50),
    adaptiveWorkPause({microbreaks:false},{energy:'Baja'},50)]`);
  assert.deepEqual(r,[5,10,15,20,20,0]);
});
test('Pausa actual protegida: hacer una tarea cuenta como separación del trabajo, sin añadir otra pausa',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const task={id:'w',cat:'Organización',name:'Trabajo · concentración',workFlexible:true,workPause:10};
    s.tasks=[task,{id:'home',name:'Recoger cocina',cat:'Casa'}];
    p.items=[{taskId:'w',name:task.name,status:'done',start:430,end:480,duration:50},
      {taskId:'w',name:task.name,status:'pending',start:490,end:540,duration:50}];
    const pause=currentWorkBreak(p,d,480);
    const protectedUntil=protectedWorkGap(p,d,480,490);
    p.items.push({taskId:'home',name:'Recoger cocina',status:'done',start:480,end:490,duration:10});
    return {pause,protectedUntil,after:currentWorkBreak(p,d,490),actual:workMinutes(p,d,490)};
  })()`);
  assert.deepEqual(r,{pause:{a:480,b:490},protectedUntil:490,after:null,actual:50});
});
test('La sugerencia doméstica es voluntaria durante una pausa protegida y nunca automática',()=>{
  const box=vm.createContext({s:{plans:{},gapAlternatives:{}},day:()=> '2026-12-16',
    withOpportunityHistory:(d,fn)=>fn(),nowMinutes:()=>480,domesticPause:()=>null,variedHobbies:x=>x,eveningHobbies:x=>x,lastLeisureHour:()=>false,protectedWorkGap:(p,d,a,b)=>b,
    optionalChoices:()=>[['home','Recoger cocina','Casa',5]],domesticAllowanceFilter:()=>()=>true,
    automaticGapAllowance:()=>()=>true,baseActivityCatalog:()=>[],rankOpportunities:x=>x,
    opportunityScore:()=>1,opportunityTier:()=>1,dayPreferences:()=>({priorities:[]}),
    recentDomesticRoom:()=>null,clusteredOpportunity:()=>null});
  const code=readFileSync('js/activities.js','utf8').split('function gapSuggestion(')[1].split('// Tiempo personal:')[0];
  vm.runInContext('function gapSuggestion('+code,box);
  assert.equal(vm.runInContext("gapSuggestion(day(),480,490,new Set())",box),null);
  assert.equal(vm.runInContext("gapSuggestion(day(),480,490,new Set(),true)[0]",box),'home');
});

test('Replanificar después de terminar trabajo no rellena automáticamente la pausa con una tarea pendiente',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const work={id:'w',cat:'Organización',name:'Trabajo · concentración',mins:50,done:true,doneDate:d,date:d,
      priority:false,workFlexible:true,workPause:10,routineKey:'routine:'+d+':work0',kind:'window'};
    const home={id:'h',cat:'Casa',name:'Recoger cocina',mins:5,done:false,date:d,priority:true,kind:'flex'};
    s.tasks=[work,home];p.items=[{...planItem(work),status:'done',start:430,end:480},planItem(home)];
    reschedule(p,480,d);
    const item=p.items.find(i=>i.taskId===home.id);
    return {start:item.start,unscheduled:item.unscheduled,pause:currentWorkBreak(p,d,480)};
  })()`);
  assert.ok(r.unscheduled||r.start>=490);
  assert.deepEqual(r.pause,{a:480,b:490});
});

test('Descartar una sugerencia de pausa persiste al volver a calcular',()=>{
  const run=engine();
  const handler=readFileSync('js/events.js','utf8').split("case 'gap-hide':")[1].split("case 'gap-change':")[0];
  assert.deepEqual(run(`(()=>{
    const d=day(), id='registrar-medidas-corporales';
    s.plans[d]={items:[],start:420,end:1320};
    s.optionalDisabled=activityCatalog(d).filter(x=>x[0]!==id).map(x=>x[0]);
    const choices=()=>gapActivityAlternatives(day(),480,500,true).map(x=>x[0]);
    const before=choices();
    (()=>{do ${handler} while(false)})();
    s=JSON.parse(JSON.stringify(s));
    return [before,choices(),s.optionalDisabled.includes(id)];
  })()`),[['registrar-medidas-corporales'],[],true]);
});

test('Compra adaptable después del trabajo, con plazo antes y fija a su hora',()=>{
  const run=engine();
  assert.deepEqual(run(`(()=>{
    const d=day(), p=s.plans[d]={items:[],start:420,end:1320};
    reschedule=()=>{};
    const values={store:'froiz',out:'00:05',shop:'00:30',back:'00:05',opens:'09:00',closes:'21:00'};
    const buy=extra=>scheduleShopping(d,{...values,...extra});
    const normal=buy({}), essential=buy({mealDeadline:'13:00'}), fixed=buy({fixedStart:'16:00'});
    const work={id:'w',date:d,workFlexible:true,routineKey:'routine:'+d+':work0',kind:'window',mins:50};
    s.tasks.push(work);
    const order=sortPlanningItems([normal,planItem(work),essential],d);
    return [order.map(x=>x.taskId).join() === [essential.taskId,'w',normal.taskId].join(),
      essential.to,fixed.kind,fixed.at,buy({fixedStart:'12:50',mealDeadline:'13:00'})];
  })()`),[true,780,'fixed',960,null]);
});

test('Unir 30 y 20 minutos conserva el total y respeta descansos elegidos y citas',()=>{
  const run=engine();
  assert.deepEqual(run(`(()=>{
    const d=day();
    function check(rest,meeting,minutes=20){
      s.tasks=[30,minutes].map((mins,j)=>({id:'w'+j,date:d,mins,workFlexible:true,
        routineKey:'routine:'+d+':work'+j,from:480,to:900,kind:'window'}));
      const p={items:s.tasks.map((t,j)=>({...planItem(t),start:480+j*40,end:480+j*40+t.mins}))};
      s.restSlots={[d+':510:520']:rest};
      googleBlocks=()=>meeting?[{start:510,end:515}]:[];
      compactShortWorkBlocks(p,d);
      return p.items.map(i=>i.end-i.start);
    }
    return [check(false,false),check(true,false),check(false,true),check(false,false,25)];
  })()`),[[50],[30,20],[30,20],[30,25]]);
});

test('Una compra que ya no llega a tiempo avisa antes de crear la misión',()=>{
  const run=engine();
  assert.deepEqual(run(`(()=>{
    const d=day(), values={store:'froiz',out:'00:05',shop:'00:30',back:'00:05',
      opens:'07:00',closes:'21:00',mealDeadline:'08:44'};
    let error='';
    const rejected=scheduleShopping(d,values,message=>{error=message;});
    const unchanged=s.tasks.length===0 && !s.plans[d];
    reschedule=()=>{};
    s.plans[d]={items:[],start:420,end:1320};
    const exact=scheduleShopping(d,{...values,mealDeadline:'08:45'});
    return [rejected,unchanged,error.includes('08:45'),exact.to,s.tasks.length];
  })()`),[null,true,true,525,1]);
});

test('Pausa: rotar pendientes compatibles, recordar Otra idea y conservar la agenda',()=>{
  const run=engine();
  assert.deepEqual(run(`(()=>{
    const d=day(),p=s.plans[d]={start:420,end:1320,items:[]};
    function add(id,extra={}) {
      const task={id,name:id,cat:'Casa',kind:'flex',date:d,mins:5,...extra};
      s.tasks.push(task);
      const item={...planItem(task),start:600,end:600+task.mins};
      p.items.push(item);
      return item;
    }
    add('fija',{kind:'fixed',at:600});
    add('larga',{mins:25});
    add('luego',{kind:'window',from:600,to:700});
    add('aplazada').deferUntil=520;
    add('oculta',{optionalKey:'aspirar-el-salon'});
    s.optionalDisabled=['aspirar-el-salon'];
    add('mesa');add('platos');
    const before=JSON.stringify(p);
    const first=gapActivityAlternatives(d,480,490,true)[0];
    s.gapAlternatives={[d+':480:490']:[first[0]]};
    const second=gapActivityAlternatives(d,480,495,true)[0];
    const same=before===JSON.stringify(p);
    const valid=pendingBreakChores(d,490).map(x=>x.item.taskId);
    for(let j=0;j<2;j++) {
      const work=add('work'+j,{routineKey:'routine:'+d+':work'+j,cat:'Organización',done:true});
      Object.assign(work,{status:'done',start:420+30*j,end:445+30*j});
    }
    return [first.pendingItem.taskId,second.pendingItem.taskId,same,valid,
      nextBreakChore(d,490,new Set()).item.taskId];
  })()`),['mesa','platos',true,['mesa','platos'],'platos']);
});
