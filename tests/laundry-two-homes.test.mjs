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
test('La colocación de la caminadora no invade el único hueco de atención de la colada',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:true,microbreaks:false};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:true}};
    const wash={id:'w',name:'Lavadora',cat:'Casa',date:d,kind:'window',from:480,to:750,mins:5,priority:true,optionalKey:'poner-una-lavadora',optionalContext:'Mataró',laundryDryingMode:'air'};
    const fixed={id:'f',name:'Cita',cat:'Organización',date:d,kind:'fixed',at:585,mins:65};
    const work={id:'work',name:'Trabajo · concentración',cat:'Organización',date:d,kind:'window',from:660,to:710,mins:50,routineKey:'routine:'+d+':work0',workFlexible:true,noReward:true};
    s.tasks=[wash,fixed,work];
    const p={start:580,end:750,items:[{...planItem(wash),start:580,end:585,unscheduled:false},
      {...planItem(fixed),start:585,end:650,unscheduled:false},
      {...planItem(work),start:660,end:710,unscheduled:false}]};s.plans={[d]:p};
    const before=plannedLaundryAttendance(p,d)[0]?.window;
    if(!before||before[0]!==650||before[1]!==660)return false;
    p.treadmillSlots=treadmillSlots(p,d,580);
    syncTreadmillMissions(p,d);
    validatePlannedLaundryAttendance(p,d);
    return !p.items[0].unscheduled&&p.items[1].start===585&&p.items[2].duration===50&&
      plannedLaundryAttendance(p,d)[0]?.window?.[0]===650&&p.treadmillSlots.length===0;
  })()`),true);
});
test('La jornada laboral mantiene su objetivo y reunión al volver a asignar lavado y tendido',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=nowMinutes();s=fresh();s.context='Mataró';
    s.routineConfig={enabled:true,work:true,workTarget:420,microbreaks:true,breakMins:5};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:true,workStart:'09:00',workEnd:'18:00'}};
    s.optionalDisabled=opportunityCatalog.filter(x=>x[0]!=='poner-una-lavadora').map(x=>x[0]);
    const meeting={id:'fixed-meeting',name:'Reunión de prueba',cat:'Trabajo',date:d,kind:'fixed',at:840,mins:240,workMeeting:true,noReward:true,done:false,priority:false};
    s.tasks=[meeting];const p={start:n,end:1320,items:[planItem(meeting)],treadmillSlots:[{setup:650,start:653,end:700,remove:708}]};s.plans={[d]:p};
    reschedule(p,n,d);reschedule(p,n,d);
    const wash=p.items.find(i=>s.tasks.some(t=>t.id===i.taskId&&t.optionalKey==='poner-una-lavadora'));
    const attention=plannedLaundryAttendance(p,d).find(e=>e.item===wash)?.window;
    if(!wash||wash.unscheduled||!attention)return false;
    const fixed=p.items.find(i=>i.taskId===meeting.id);
    return fixed.start===840&&fixed.end===1080&&workMinutes(p,d,1440,true)>=420&&
      !treadmillReservedBlocks(p).some(b=>b.start<attention[1]&&b.end>attention[0])&&valid(s);
  })()`),true);
});
test('El aviso distingue tendedero ocupado y falta de atención posterior',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=nowMinutes();s=fresh();s.context='Mataró';s.dayPreferences={[d]:{context:'Mataró'}};
    const wash={id:'w',name:'Lavadora',cat:'Casa',date:d,kind:'window',from:n,to:n+55,mins:5,optionalKey:'poner-una-lavadora',optionalContext:'Mataró',laundryDryingMode:'air'};
    s.tasks=[wash];const item={...planItem(wash),start:n,end:n+5,unscheduled:true};
    const p={start:n,end:n+55,items:[item]};s.plans={[d]:p};
    s.laundryRacks={'Mataró':{inside:false}};
    if(!unscheduledReason(p,item,d).includes('tendedero'))return false;
    s.laundryRacks['Mataró'].inside=true;
    return unscheduledReason(p,item,d).includes('10 min de atención');
  })()`),true);
});
