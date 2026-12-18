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
test('Reunión importada: tiempo provisional, inicio único y fin anticipado sin duplicar horas',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const event={date:d,key:'meeting',identity:'occurrence-id',name:'Reunión de prueba',start:480,end:540,busy:true};
    s.googleAgenda.blocks=[event,{...event,key:'duplicate'}];s.googleWork={'occurrence:occurrence-id':true};
    const provisional=workMinutes(p,d,480,true);
    const started=startGoogleMeeting(p,googleEvents(d)[0],d,480);
    const blocked=startGoogleMeeting(p,event,d,480);
    const active=p.items[0];
    const during=workMinutes(p,d,490);
    executionAdvance(p,active,500,d);
    const completed=workMinutes(p,d,540);
    s.googleAgenda.blocks=[{...event,key:'refreshed',end:550}];
    const afterRefresh=workMinutes(p,d,550,true);
    return {provisional,started,blocked,during,completed,afterRefresh,remaining:googleBlocks(d).length,
      actual:active.end-active.start,valid:valid(s)};
  })()`);
  assert.deepEqual(result,{provisional:60,started:true,blocked:false,during:10,completed:20,afterRefresh:20,remaining:0,actual:20,valid:true});
});
test('Reunión prolongada y con pausa: suma tiempo efectivo y libera el bloque externo',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const event={date:d,key:'meeting',name:'Reunión de prueba',start:460,end:485,busy:true};
    s.googleAgenda.blocks=[event];s.googleWork={meeting:true};
    startGoogleMeeting(p,event,d,480);const i=p.items[0];pauseRun(i,490);resumeRun(i,495);
    executionAdvance(p,i,520,d);
    return {actual:workMinutes(p,d,540),end:i.end,calendar:googleBlocks(d).length,valid:valid(s)};
  })()`);
  assert.deepEqual(r,{actual:35,end:520,calendar:0,valid:true});
});
test('Detener sin completar recupera la reserva provisional y respeta actividad activa',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const event={date:d,key:'meeting',name:'Reunión de prueba',start:470,end:530,busy:true};
    s.googleAgenda.blocks=[event];s.googleWork={meeting:true};
    p.items.push({id:'busy',run:{}});const blocked=startGoogleMeeting(p,event,d,480);p.items=[];
    startGoogleMeeting(p,event,d,480);releaseGoogleMeeting(p,p.items[0]);
    return {blocked,tasks:s.tasks.length,items:p.items.length,provisional:workMinutes(p,d,480,true),valid:valid(s)};
  })()`);
  assert.deepEqual(r,{blocked:false,tasks:0,items:0,provisional:60,valid:true});
});
test('Corrección voluntaria mantiene el final real y no suma una segunda reunión',()=>{
  const run=engine();
  const r=run(`(()=>{
    const d=day(),p={start:420,end:1320,items:[]};s.plans[d]=p;
    const event={date:d,key:'meeting',name:'Reunión de prueba',start:430,end:480,busy:true};
    s.googleAgenda.blocks=[event];s.googleWork={meeting:true};
    startGoogleMeeting(p,event,d,460);const i=p.items[0];executionAdvance(p,i,480,d);
    const rejected=adjustMeetingResult(i,d,900),changed=adjustMeetingResult(i,d,30);
    return {rejected,changed,actual:workMinutes(p,d,480),start:i.start,end:i.end,valid:valid(s)};
  })()`);
  assert.deepEqual(r,{rejected:false,changed:true,actual:30,start:450,end:480,valid:true});
});
