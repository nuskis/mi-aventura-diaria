import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const modules=['routines-state','dwelling-profiles','outings','weekly-work','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard','future-forecast',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
function engine(dayOfMonth=16,hour=8){
  const time=new Date(2026,11,dayOfMonth,hour).getTime();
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
  assert.ok(result.thurs>=510&&result.thurs<=570,'Recuperación limitada por capacidad antes de las 19');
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
test('Gimnasio: acepta menos trabajo hoy cuando las jornadas siguientes pueden recuperar el saldo',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    const before=JSON.stringify(s),forecast=weeklyTrainingRecovery(d,390);
    const accepted=gymWorkCompatible(d,390,510,510);
    const unchanged=JSON.stringify(s)===before;
    s.googleAgenda={blocks:[1,2].map(n=>({date:datePlus(d,n),key:'busy'+n,name:'Compromiso',start:300,end:1320,busy:true}))};
    return {forecast,accepted,unchanged,blocked:gymWorkCompatible(d,390,510,510),risk:weeklyTrainingRecovery(d,390).shortfall};
  })()`);
  assert.equal(result.forecast.needed,120);
  assert.equal(result.forecast.shortfall,0);
  assert.equal(result.accepted,true);
  assert.equal(result.unchanged,true);
  assert.equal(result.blocked,false);
  assert.ok(result.risk>120);
});
test('Capacidad sin tope fijo: reserva pausas, entrenamiento y obligaciones; excluye los días sin trabajo',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),next=datePlus(d,1),friday=datePlus(d,2);
    s.routineConfig.microbreaks=false;
    s.dayPreferences={[next]:{context:'Mataró',training:'Hoy descanso'}};
    const free=workDayCapacity(next);
    s.dayPreferences={[next]:{context:'Mataró',training:'Sí'},[friday]:{workToday:false}};
    const gym=workDayCapacity(next);
    s.routineConfig.microbreaks=true;
    const withPauses=workDayCapacity(next);
    s.tasks=[{id:'important',name:'Obligación',date:next,kind:'window',from:600,to:900,mins:60,priority:true}];
    const withNeed=workDayCapacity(next);
    return {free,gym,withPauses,withNeed,friday:workBaseMinutes(friday)};
  })()`);
  assert.ok(result.free>720);
  assert.ok(result.gym<result.free);
  assert.ok(result.withPauses<result.gym);
  assert.ok(result.withNeed<result.withPauses);
  assert.equal(result.friday,0);
});
test('Trabajo temprano: usa el hueco corto antes de una cita, por delante de limpieza ordinaria',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    s.optionalDisabled=['poner-una-lavadora'];
    s.tasks=[{id:'house',name:'Limpiar la casa',cat:'Casa',date:d,kind:'window',from:480,to:1320,mins:60,done:false,priority:false}];
    s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Cita',start:520,end:550,busy:true}]};
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d],house=p.items.find(i=>i.taskId==='house');
    const work=p.items.filter(i=>!i.unscheduled&&isAutoWork(s.tasks.find(t=>t.id===i.taskId))).sort((a,b)=>a.start-b.start);
    return {first:work[0]?.start,firstEnd:work[0]?.end,house:house.start,valid:valid(s),
      all:workMinutes(p,d,1440,true),duration:work.every(i=>i.duration<=50)};
  })()`);
  assert.equal(result.first,480);
  assert.ok(result.firstEnd<=520);
  assert.ok(result.house>=result.firstEnd);
  assert.equal(result.valid,true);
  assert.equal(result.all,510);
  assert.equal(result.duration,true);
});
test('Motor real: mantiene el gimnasio completo en alternativa cuando cabe la recuperación semanal',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    s.dayPreferences={[d]:{context:'Mataró',training:'Sí'}};
    s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Compromiso',start:480,end:720,busy:true}]};
    s.optionalDisabled=['poner-una-lavadora'];
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d],gym=p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return {gym,afternoon:p.gymAfternoon,work:workMinutes(p,d,1440,true),valid:valid(s),
      withoutFuture:Object.keys(s.plans).every(x=>x<=d)};
  })()`);
  assert.equal(result.afternoon,true);
  assert.equal(result.gym.unscheduled,false);
  assert.equal(result.gym.duration,170);
  assert.ok(result.gym.start>=720);
  assert.ok(result.work<510);
  assert.equal(result.valid,true);
  assert.equal(result.withoutFuture,true);
});
test('La alternativa semanal también se puede elegir en Valladolid',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    s.context='Valladolid';s.dayPreferences={[d]:{context:'Valladolid',training:'Sí'}};
    s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Compromiso',start:480,end:720,busy:true}]};
    s.optionalDisabled=['poner-una-lavadora'];
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d],gym=p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return {gym,afternoon:p.gymAfternoon,valid:valid(s)};
  })()`);
  assert.equal(result.afternoon,true);
  assert.equal(result.gym.unscheduled,false);
  assert.equal(result.gym.duration,140);
  assert.equal(result.valid,true);
});
test('La prioridad doméstica normal se conserva cuando no hay trabajo pendiente o la tarea tiene fecha protegida',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day();
    const house={id:'house',name:'Preparar la mochila',cat:'Casa',date:d,kind:'window',mins:5,priority:false};
    s.tasks=[house];
    const item={taskId:'house',kind:'window'};
    const noWork=planningPriority(item);
    s.tasks.push({id:'work',name:'Trabajo · concentración',date:d,routineKey:'routine:'+d+':work0',done:false});
    const working=planningPriority(item);
    house.keepDate=true;
    return {noWork,working,protected:planningPriority(item)};
  })()`);
  assert.deepEqual(result,{noWork:92,working:76,protected:92});
});

test('Busca hueco después de la reunión antes de recurrir a la tarde',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    s.context='Valladolid';s.dayPreferences={[d]:{context:'Valladolid',training:'Sí'}};
    s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Compromiso',start:480,end:600,busy:true}]};
    s.optionalDisabled=['poner-una-lavadora'];
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d],gym=p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return {gym,afternoon:p.gymAfternoon,valid:valid(s)};
  })()`);
  assert.equal(result.afternoon,true);
  assert.equal(result.gym.unscheduled,false);
  assert.equal(result.gym.duration,140);
  assert.ok(result.gym.start>=600 && result.gym.start<840);
  assert.equal(result.valid,true);
});
for (const [context,from,to,duration] of [['Valladolid','08:00','11:00',140],['Mataró','16:00','17:00',170]]) {
test(context+' conserva la franja manual y admite otra hora si no cabe',()=>{
  const run=engine();
  const result=run(`(()=>{const d=day(),m=workWeekStart(d);
    updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
    s.context='${context}';s.dayPreferences={[d]:{context:'${context}',training:'Sí',gymFrom:'${from}',gymTo:'${to}'}};
    s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Compromiso',start:480,end:600,busy:true}]};
    s.optionalDisabled=['poner-una-lavadora'];
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d],gym=p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return {prefs:dayPreferences(d),gym,afternoon:p.gymAfternoon,valid:valid(s)};
  })()`);
  assert.equal(result.prefs.gymFrom,from);
  assert.equal(result.prefs.gymTo,to);
  assert.equal(result.afternoon,true);
  assert.equal(result.gym.unscheduled,false);
  assert.equal(result.gym.duration,duration);
  assert.ok(result.gym.start>=600 && result.gym.start<840);
  assert.equal(result.valid,true);
});
}
for (const context of ['Mataró','Valladolid']) {
  for (const energy of ['Baja','Agotada']) {
    test(context+' con energía '+energy+' permite entrenar si cabe y respeta el descanso',()=>{
      const run=engine();
      const result=run(`(()=>{
        const d=datePlus(day(),1);
        s.routineConfig.enabled=true;
        s.context='${context}';
        s.dayPreferences={[d]:{context:s.context,energy:'${energy}',workToday:false,training:'Si encuentro tiempo',gymDecisionRecorded:true}};
        s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Cita',start:720,end:780,busy:true}]};
        const prefs=dayPreferences(d);
        buildDay(d,390,1320,prefs);
        const gym=s.plans[d].items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
        return {gym,energy:prefs.energy,rest:trainingExpected(d,{...prefs,training:'Hoy descanso'}),
          no:trainingExpected(d,{...prefs,training:'No'})};
      })()`);
      assert.equal(result.energy,energy);
      assert.equal(result.rest,false);
      assert.equal(result.no,false);
      assert.equal(result.gym.unscheduled,false);
      assert.ok(result.gym.start>=780 || result.gym.start+result.gym.duration<=720);
      assert.equal(result.gym.duration,context==='Mataró'?170:140);
    });
  }
}
test('Valladolid busca otra hora al empezar el día tarde con energía agotada',()=>{
  const run=engine(17);
  const gym=run(`(()=>{
    const d=day();
    s.context='Valladolid';
    s.dayPreferences={[d]:{context:s.context,energy:'Agotada',training:'Si encuentro tiempo',workToday:false}};
    buildDay(d,600,1320,dayPreferences(d));
    return s.plans[d].items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
  })()`);
  assert.equal(gym.unscheduled,false);
  assert.ok(gym.start>=600);
  assert.equal(gym.duration,140);
});

test('Objetivo semanal sin crear planes, con descanso y cita de día completo',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    const selected=()=>dates.filter(d=>trainingExpected(d,dayPreferences(d))).map(d=>dates.indexOf(d));
    const normal=selected();
    s.dayPreferences={[dates[1]]:{training:'Hoy descanso'}};
    s.googleAgenda.blocks=[{date:dates[3],key:'full',name:'Cita',start:0,end:1440,busy:true}];
    const adjusted=selected();
    s.routineOmissions=['routine:'+dates[4]+':gym'];
    const weekend=selected();
    return {normal,adjusted,weekend,plans:Object.keys(s.plans),tasks:s.tasks.length};
  })()`);
  assert.deepEqual(result,{normal:[0,1,3,4],adjusted:[0,2,4,5],weekend:[0,2,5,6],plans:[],tasks:0});
});

test('El historial de ambas casas cuenta una vez por día y el lunes reinicia el objetivo',()=>{
  const run=engine(18);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    s.habits=[{id:'gym',name:'Gimnasio',days:[dates[0],dates[1],datePlus(dates[0],-1)]}];
    s.dayPreferences={[dates[0]]:{context:'Mataró'}};
    s.tasks=dates.slice(0,4).map((d,i)=>({id:'g'+i,done:true,doneDate:d,routineKey:'routine:'+d+':gym'}));
    const week=weeklyGymPlan(day());
    const automatic=trainingExpected(day(),dayPreferences(day()));
    const manual=trainingExpected(day(),{...dayPreferences(day()),training:'Sí'});
    const next=weeklyGymPlan(datePlus(dates[0],7));
    return [week.done.size,week.selected.size,automatic,manual,next.done.size,next.selected.size];
  })()`);
  assert.deepEqual(result,[4,0,false,true,0,4]);
});

test('Una sesión pendiente no suma al historial y se reserva el sí del domingo',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    s.dayPreferences={[dates[6]]:{training:'Sí'}};
    s.tasks=[{id:'gym',routineKey:'routine:'+day()+':gym',done:false}];
    s.plans[day()]={items:[{taskId:'gym',status:'pending',unscheduled:true}]};
    const week=weeklyGymPlan(day());
    return [week.done.size,[...week.selected].map(d=>dates.indexOf(d)).sort()];
  })()`);
  assert.deepEqual(result,[0,[1,3,4,6]]);
});

test('El sábado recupera una sesión pendiente al construir la jornada real',()=>{
  const run=engine(19);
  const result=run(`(()=>{
    const d=day(), dates=workWeekDates(d);
    s.context='Valladolid';
    s.habits=[{id:'gym',name:'Gimnasio',days:[dates[0],dates[1],dates[4]]}];
    s.dayPreferences={[d]:{context:'Valladolid',training:'Si encuentro tiempo',workToday:false}};
    buildDay(d,480,1320,dayPreferences(d));
    const gym=s.plans[d].items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return [gym?.unscheduled,gym?.duration,weeklyGymPlan(d).done.size,trainingExpected(dates[6],dayPreferences(dates[6]))];
  })()`);
  assert.deepEqual(result,[false,140,3,false]);
});

test('Tras viernes, sábado y domingo de gimnasio, el lunes queda libre sin perder el objetivo',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    s.habits=[{name:'Gimnasio',id:'g',days:[datePlus(day(),-3),datePlus(day(),-2)]}];
    s.tasks=[{id:'su',done:true,routineKey:'routine:'+datePlus(day(),-1)+':gym'}];
    const week=weeklyGymPlan(day());
    return [week.done.size,week.selected.size,week.selected.has(day()),trainingExpected(day(),{...dayPreferences(day()),training:'Sí'})];
  })()`);
  assert.deepEqual(result,[0,4,false,true]);
});

test('Cuatro días seguidos como única opción dejan una sesión sin proponer',()=>{
  const run=engine(17);
  const result=run(`(()=>{
    s.context='Valladolid';
    const week=weeklyGymPlan(day());
    return [...week.selected].sort();
  })()`);
  assert.deepEqual(result,['2026-12-17','2026-12-18','2026-12-19']);
});

test('La selección evita unir dos rachas y respeta las sesiones manuales futuras',()=>{
  const run=engine(16);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    s.habits=[{name:'Gimnasio',id:'g',days:dates.slice(0,2)}];
    s.dayPreferences={[dates[3]]:{training:'Sí'}};
    return [...weeklyGymPlan(day()).selected].sort();
  })()`);
  assert.deepEqual(result,['2026-12-17','2026-12-18']);
});

test('Pole dance entre sesiones no suma gimnasio ni prolonga la racha',()=>{
  const run=engine(17);
  const result=run(`(()=>{
    s.context='Valladolid';
    const dates=workWeekDates(day());
    s.habits=[{name:'Gimnasio',id:'g',days:dates.slice(0,2)},
      {name:'Pole dance',id:'p',days:[dates[2]]}];
    s.tasks=[{id:'pole',name:'Pole dance',habitId:'p',done:true,doneDate:dates[2]}];
    s.googleAgenda.blocks=[{date:dates[2],key:'pole',name:'Pole dance',start:1080,end:1140,busy:true}];
    const week=weeklyGymPlan(day());
    return [week.done.size,week.selected.size,week.selected.has(day())];
  })()`);
  assert.deepEqual(result,[2,2,true]);
});

test('El gimnasio cabe el mismo día que pole dance y respeta sus desplazamientos',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const d=day();
    s.context='Valladolid';
    s.dayPreferences={[d]:{context:'Valladolid',training:'Si encuentro tiempo',workToday:false}};
    s.googleAgenda.blocks=[{date:d,key:'pole',name:'Pole dance',start:1080,end:1140,busy:true}];
    buildDay(d,480,1320,dayPreferences(d));
    const gym=s.plans[d].items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
    return {gym,pole:poleSchedule(d),selected:weeklyGymPlan(d).selected.size};
  })()`);
  assert.equal(result.selected,4);
  assert.deepEqual(result.pole,{leave:1045,back:1170});
  assert.equal(result.gym.unscheduled,false);
  assert.equal(result.gym.duration,140);
  assert.ok(result.gym.start+result.gym.duration<=result.pole.leave || result.gym.start>=result.pole.back);
});

test('Mataró propone cuatro sesiones sin preparar la semana y redistribuye los descansos',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const dates=workWeekDates(day());
    const proposed=()=>dates.filter(d=>trainingExpected(d,dayPreferences(d))).map(d=>dates.indexOf(d));
    const normal=proposed();
    s.dayPreferences={[dates[1]]:{context:'Mataró',training:'Hoy descanso'}};
    return {normal,adjusted:proposed(),plans:Object.keys(s.plans),summary:weeklyGymSummary(day())};
  })()`);
  assert.deepEqual(result.normal,[0,1,3,4]);
  assert.deepEqual(result.adjusted,[0,2,3,4]);
  assert.deepEqual(result.plans,[]);
  assert.match(result.summary,/0 de 4/);
});

test('El cambio de Valladolid a Mataró conserva la racha y la sesión de 170 minutos',()=>{
  const run=engine(17);
  const result=run(`(()=>{
    const d=day(),dates=workWeekDates(d);
    s.dayPreferences=Object.fromEntries(dates.slice(0,3).map(date=>[date,{context:'Valladolid'}]));
    s.tasks=dates.slice(0,3).map((date,i)=>({id:'gym'+i,name:'Ir al gimnasio',date,done:true,doneDate:date,routineKey:'routine:'+date+':gym'}));
    const week=weeklyGymPlan(d);
    const next=dates[4];
    s.routineConfig.enabled=true;
    s.dayPreferences[next]={context:'Mataró',workToday:false};
    buildDay(next,390,1320,dayPreferences(next));
    const gym=s.plans[next].items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+next+':gym');
    return [week.done.size,week.selected.has(d),[...week.selected],gym?.duration,gym?.unscheduled];
  })()`);
  assert.deepEqual(result,[3,false,['2026-12-18'],170,false]);
});

test('Tras cuatro sesiones entre ambas casas, Mataró solo añade otra con un sí explícito',()=>{
  const run=engine(19);
  const result=run(`(()=>{
    const dates=workWeekDates(day());
    s.habits=[{name:'Gimnasio',id:'g',days:[0,1,3,4].map(i=>dates[i])}];
    s.dayPreferences={[dates[0]]:{context:'Valladolid'},[dates[1]]:{context:'Valladolid'}};
    const p=dayPreferences(day());
    return [trainingExpected(day(),p),trainingExpected(day(),{...p,training:'Sí'}),weeklyGymPlan(day()).done.size];
  })()`);
  assert.deepEqual(result,[false,true,4]);
});

test('El lunes no arrastra la cuarta sesión pendiente del domingo en ninguna vivienda',()=>{
  for (const context of ['Valladolid','Mataró']) {
    const run=engine(21);
    const result=run(`(()=>{
      s.context='${context}';
      const monday=day(), sunday=datePlus(monday,-1);
      s.habits=[{name:'Gimnasio',id:'g',days:[-7,-6,-4].map(n=>datePlus(monday,n))}];
      s.tasks=[{id:'pending',name:'Ir al gimnasio',date:sunday,done:false,routineKey:'routine:'+sunday+':gym'}];
      s.plans[sunday]={items:[{taskId:'pending',status:'pending',unscheduled:true}]};
      const current=weeklyGymPlan(monday);
      return [weeklyGymPlan(sunday).done.size,current.done.size,current.selected.size,
        current.selected.has(monday),weeklyGymSummary(monday)];
    })()`);
    assert.deepEqual(result.slice(0,4),[3,0,4,true]);
    assert.match(result[4],/0 de 4/);
  }
});

test('Los viajes mantienen el objetivo de cuatro aunque solo quepan tres sesiones',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const dates=workWeekDates(day());
    s.context='Valladolid';
    s.dayPreferences=Object.fromEntries(dates.map((date,i)=>[date,{context:i<2?'Valladolid':'Mataró'}]));
    s.googleAgenda.blocks=[1,4].map(i=>({date:dates[i],key:'trip'+i,name:i===1?'Tren a Barcelona':'Tren a Valladolid',
      start:300,end:1320,busy:true}));
    s.dayPreferences[dates[5]].context='Valladolid';
    s.dayPreferences[dates[6]].context='Valladolid';
    const slots=()=>[...weeklyGymPlan(day()).selected].map(d=>dates.indexOf(d)).sort();
    const available=slots();
    s.dayPreferences[dates[0]].context='De viaje';
    const consecutive=slots();
    s.dayPreferences[dates[6]].context='De viaje';
    return [available,consecutive,slots(),weeklyGymSummary(day()),weeklyGymPlan(datePlus(day(),7)).selected.size];
  })()`);
  assert.deepEqual(result[0],[0,2,3,5]);
  assert.deepEqual(result[1],[2,3,5,6]);
  assert.deepEqual(result[2],[2,3,5]);
  assert.match(result[3],/0 de 4/);
  assert.equal(result[4],4);
});

test('Priorizar el miércoles sin trabajo en ambas viviendas y respetar descansos y compromisos',()=>{
  for (const context of ['Mataró','Valladolid']) {
    const run=engine(14);
    const result=run(`(()=>{
      s.context='${context}';
      const dates=workWeekDates(day()), wed=dates[2];
      const slots=()=>[...weeklyGymPlan(day()).selected].map(d=>dates.indexOf(d)).sort();
      const p={context:s.context,workToday:true};
      s.dayPreferences={[wed]:p};
      const working=slots();
      p.workToday=false;
      const off=slots();
      const work=workBaseMinutes(wed);
      p.training='Hoy descanso';
      const rest=slots();
      p.training='Si encuentro tiempo';
      s.googleAgenda.blocks=[{date:wed,key:'busy',name:'Compromiso',start:300,end:1320,busy:true}];
      return {working,off,rest,work,blocked:slots()};
    })()`);
    assert.deepEqual(result,{working:[0,1,3,4],off:[0,1,2,4],rest:[0,1,3,4],work:0,blocked:[0,1,3,4]});
  }
});

for (const dateNumber of [19,20]) {
  test('Fin de semana '+dateNumber+': sin recuperación automática y con trabajo voluntario contabilizado',()=>{
    const run=engine(dateNumber);
    const result=run(`(()=>{
      const d=day();
      s.dayPreferences={[d]:{workToday:true,training:'Hoy descanso'}};
      buildDay(d,480,1320,dayPreferences(d));
      const p=s.plans[d], before=weeklyWorkStats(d);
      const automatic=s.tasks.filter(t=>t.date===d && isAutoWork(t)).length;
      s.tasks.push({id:'voluntary',date:d,name:'Trabajo voluntario',workFlexible:true,cat:'Trabajo',done:true,doneDate:d});
      p.items.push({taskId:'voluntary',status:'done',start:420,end:465,duration:45});
      return [before.backlog>0,before.recovery,automatic,workTarget(d),weeklyWorkStats(d).actual-before.actual];
    })()`);
    assert.deepEqual(result,[true,0,0,0,45]);
  });
}

test('El exceso del lunes acorta primero el viernes sin modificar lo trabajado',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const d=day(),dates=workWeekDates(d);
    updateWorkDayCorrection(d,540);
    const targets=dates.map(workTarget);
    const panel=workWeekPanel(d);
    s.workClosedDays={[d]:true};
    const friday=workTarget(dates[4]);
    return [targets,friday,weeklyWorkStats(d).actual,panel.includes('viernes'),workTarget(datePlus(d,7))];
  })()`);
  assert.deepEqual(result,[[510,510,510,510,330,0,0],330,540,true,510]);
});
test('Viernes libre y exceso superior al objetivo del viernes',()=>{
  const run=engine(15);
  const result=run(`(()=>{
    const dates=workWeekDates(day());
    updateWorkDayCorrection(dates[0],900);
    const first=dates.slice(1,5).map(workTarget);
    s.dayPreferences={[dates[4]]:{workToday:false}};
    return [first,dates.slice(1,5).map(workTarget)];
  })()`);
  assert.deepEqual(result,[[510,510,480,0],[510,510,120,0]]);
});
test('El exceso compensa primero el retraso y se recalcula al corregir las horas',()=>{
  const run=engine(15);
  const result=run(`(()=>{
    const dates=workWeekDates(day());
    updateWorkDayCorrection(dates[0],450);
    updateWorkDayCorrection(day(),600);
    const first=dates.slice(2,5).map(workTarget);
    updateWorkDayCorrection(day(),570);
    return [first,dates.slice(2,5).map(workTarget)];
  })()`);
  assert.deepEqual(result,[[510,510,330],[510,510,360]]);
});

test('El lunes no se recupera el déficit del viernes y se conservan las horas de la semana anterior',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const monday=day(), friday=datePlus(monday,-3), previous=workWeekDates(friday);
    for(const d of previous.slice(0,4)) updateWorkDayCorrection(d,510);
    updateWorkDayCorrection(friday,240);
    const current=weeklyWorkStats(monday), history=weeklyWorkStats(friday);
    return {history:[history.actual,history.base],backlog:current.backlog,recovery:current.recovery,
      actual:current.actual,targets:workWeekDates(monday).map(workTarget),friday:workActualOn(friday)};
  })()`);
  assert.deepEqual(result,{history:[2280,2400],backlog:0,recovery:0,actual:0,
    targets:[510,510,510,510,360,0,0],friday:240});
});

test('Cierre automático por tiempo efectivo, con reunión futura y corrección posterior',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const d=day();
    s.tasks=[{id:'meet',name:'Reunión',cat:'Trabajo',workMeeting:true,kind:'fixed',date:d,at:780,mins:30,done:false,priority:false}];
    buildDay(d,480,1320,dayPreferences(d));
    const p=s.plans[d];
    updateWorkDayCorrection(d,480);
    reschedule(p,480,d);
    const forecastOnly=workClosed(d);
    updateWorkDayCorrection(d,510);
    reschedule(p,480,d);
    const closed=workClosed(d),minutes=workActualOn(d);
    const meeting=p.items.some(i=>i.taskId==='meet'&&i.start===780);
    const pending=p.items.some(i=>i.status==='pending'&&isAutoWork(s.tasks.find(t=>t.id===i.taskId)));
    updateWorkDayCorrection(d,420);
    reschedule(p,480,d);
    return {forecastOnly,closed,minutes,meeting,pending,reopened:!workClosed(d),valid:valid(s)};
  })()`);
  assert.deepEqual(result,{forecastOnly:false,closed:true,minutes:510,meeting:true,pending:false,reopened:true,valid:true});
});

test('El cierre respeta temporizadores, reapertura voluntaria y cierre manual',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const d=day(),p={items:[{taskId:'active',start:470,run:{}}]};
    s.tasks=[{id:'active',workFlexible:true,name:'Trabajo'}];
    s.plans[d]=p;
    updateWorkDayCorrection(d,510);
    closeCompletedWork(p,d);
    const active=!!p.items[0].run&&!workClosed(d);
    p.items=[];
    closeCompletedWork(p,d);
    const automatic=s.workClosedDays[d]?.automatic;
    delete s.workClosedDays[d];p.voluntaryWork=true;
    closeCompletedWork(p,d);
    const voluntary=!workClosed(d);
    s.workClosedDays[d]={closedAt:480};
    updateWorkDayCorrection(d,0);
    closeCompletedWork(p,d);
    return [active,automatic,voluntary,workClosed(d)];
  })()`);
  assert.deepEqual(result,[true,true,true,true]);
});

for(const [energy,minutes] of [['Media',30],['Baja',15]]) {
  test('Cierre a las 16 h con energía '+energy+': reajustar hoy sin adelantar mañana',()=>{
    const run=engine(14,16);
    const result=run(`(()=>{
      const d=day(),tomorrow=datePlus(d,1);
      s.routineOmissions=["shower","finance"].map(key=>"routine:"+d+":"+key);
      s.optionalDisabled=["poner-una-lavadora"];
      s.routineConfig.enabled=true;
      s.dayPreferences={[d]:{context:'Valladolid',training:'Hoy descanso',energy:'${energy}'}};
      const next={id:'next',date:tomorrow,name:'Limpiar el escritorio',cat:'Casa',kind:'flex',priority:true,mins:10,done:false};
      s.tasks=[next,{...next,id:'today',date:d,name:'Recoger la mesa',mins:5},
        {...next,id:'meeting',date:d,kind:'fixed',name:'Cita',cat:'Organización',at:1035,mins:20}];
      s.restSlots={[d+':960:970']:true};
      buildDay(d,960,1320,dayPreferences(d));
      const p=s.plans[d];
      const leisure=()=>p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':personal');
      const before=leisure()?.from;
      updateWorkDayCorrection(d,510);
      reschedule(p,960,d);
      const personal=leisure();
      return {before,from:personal.from,start:personal.start,end:personal.end,duration:personal.duration,
        priority:p.items.find(i=>i.taskId==='today')?.start,meeting:p.items.find(i=>i.taskId==='meeting')?.start,
        future:p.items.some(i=>i.taskId==='next'),untouched:next.date===tomorrow&&!next.done};
    })()`);
    assert.equal(result.before,1020);
    assert.equal(result.from,960);
    assert.equal(result.duration,minutes);
    assert.ok(result.priority>=970 && result.priority<result.start);
    assert.ok(result.start<1020 && result.end<=1035);
    assert.equal(result.meeting,1035);
    assert.equal(result.future,false);
    assert.equal(result.untouched,true);
  });
}

test('Al cerrar el trabajo no se duplica como sugerencia doméstica una tarea de mañana',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day();
    s.context='Valladolid';
    s.workClosedDays={[d]:{automatic:true,closedAt:960,target:510}};
    const choices=()=>optionalChoices(d,null,90,960,true).filter(x=>x[2]==='Casa'&&x[4]!=='conditional');
    const candidate=choices()[0];
    s.tasks.push({id:'reserved',date:datePlus(d,1),cat:'Casa',name:candidate[1],optionalKey:candidate[0],done:false});
    return choices().some(x=>x[0]===candidate[0]);
  })()`);
  assert.equal(result,false);
});

test('La energía se mantiene tras entrenar y cerrar el trabajo hasta revisarla manualmente',()=>{
  const run=engine(14,18);
  const result=run(`(()=>{
    const d=day(), values={context:'Mataró',energy:'Alta',training:'Sí',start:'07:00',
      workToday:true,workStart:'09:00',workEnd:'18:30'};
    saveRitual(null,values);
    const p=s.plans[d],gym=s.tasks.find(t=>t.routineKey==='routine:'+d+':gym');
    Object.assign(gym,{done:true,doneDate:d});
    const item=p.items.find(i=>i.taskId===gym.id);
    Object.assign(item,{status:'done',start:420,end:590,unscheduled:false});
    reschedule(p,1080,d);
    const trained=dayPreferences(d).energy;
    updateWorkDayCorrection(d,510);
    reschedule(p,1080,d);
    const closed=workClosed(d),afterWork=dayPreferences(d).energy;
    const saved=saveRitual(null,{...values,energy:'Baja'});
    const completed=s.plans[d].items.find(i=>i.taskId===gym.id);
    return [trained,closed,afterWork,saved,dayPreferences(d).energy,
      completed.status,completed.start,completed.end,workActualOn(d)];
  })()`);
  assert.deepEqual(result,['Alta',true,'Alta',true,'Baja','done',420,590,510]);
});

for(const context of ['Valladolid','Mataró']) {
  test(context+' con energía baja encaja varias tareas breves respetando la pausa y la cita',()=>{
    const run=engine(14,16);
    const result=run(`(()=>{
      const d=day();
      s.context='${context}';
      s.dayPreferences={[d]:{context:s.context,energy:'Baja',training:'Hoy descanso',workToday:false}};
      s.restSlots={[d+':980:995']:true};
      s.googleAgenda.blocks=[{date:d,key:'appointment',name:'Cita',start:1020,end:1040,busy:true}];
      s.optionalDisabled=activityCatalog(d).filter(x=>x[2]!=='Casa').map(x=>x[0]);
      const p=s.plans[d]={start:960,end:1070,items:[]};
      fillAutoGaps(p,d,960);
      const extras=p.items.filter(i=>{
        const task=s.tasks.find(t=>t.id===i.taskId);
        return task?.autoGap && task.cat==='Casa' && !travelEssentialActivity([task.optionalKey]);
      });
      return extras.map(i=>[i.start,i.end,i.duration]);
    })()`);
    assert.ok(result.length>=2,JSON.stringify(result));
    assert.ok(result.slice(1).every(([start],i)=>start>=result[i][1]+15));
    assert.ok(result.every(([a,b,n])=>n<=15 && a>=960 && b<=1070 && (b<=980||a>=995) && (b<=1020||a>=1040)));
  });
}

test('Las tareas breves adicionales se limitan a casa y no se añaden en viaje ni con energía agotada',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),used=new Set(['limpiar-el-fregadero']);
    const small=['limpiar-el-lavabo','Limpiar lavabo','Casa',15];
    s.dayPreferences={[d]:{context:'Mataró',energy:'Baja'}};
    const normal=automaticGapAllowance(d,null,used);
    const trip=automaticGapAllowance(d,null,used,true);
    s.dayPreferences[d].energy='Agotada';
    const exhausted=automaticGapAllowance(d,null,used);
    return [normal(small),normal([...small.slice(0,3),16]),normal(['leer','Leer','Hobbies',10]),
      trip(small),exhausted(small),exhausted(['sacar-la-basura','Basura','Casa',5])];
  })()`);
  assert.deepEqual(result,[true,false,false,false,false,true]);
});

test('Las pausas domésticas se ajustan a la energía y se conservan al recalcular',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day(),p={items:[]};
    s.dayPreferences={[d]:{energy:'Baja'}};
    s.tasks=[{id:'a',cat:'Casa',name:'Limpiar'}];
    return ['Baja','Media','Alta'].map((energy,index)=>{
      s.dayPreferences[d].energy=energy;
      p.items=[];
      for(let i=0;i<index;i++)p.items.push({taskId:'a',start:950-i*5,end:955-i*5,status:'done'});
      const early=domesticPause(p,d,955);
      p.items.push({taskId:'a',start:955,end:960,status:'done'});
      const pause=domesticPause(p,d,960);
      return [early,pause.until,domesticPause(p,d,962).offerLeisure,domesticPause(p,d,pause.until)];
    });
  })()`);
  assert.deepEqual(result,[[null,975,false,null],[null,970,false,null],[null,965,false,null]]);
});
test('Alterna tareas, ocio y descanso sin proponer otra obligación durante la pausa',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day();
    s.dayPreferences={[d]:{context:'Valladolid',energy:'Baja',training:'Hoy descanso',workToday:false}};
    const keep=['limpiar-el-fregadero','limpiar-el-lavabo','limpiar-el-inodoro','limpiar-el-espejo-del-bano',
      'escuchar-mis-discos-favoritos','escuchar-musica-sin-hacer-otra-cosa'];
    s.optionalDisabled=activityCatalog(d).filter(x=>!keep.includes(x[0])&&(x[2]!=='Casa'||travelEssentialActivity(x))).map(x=>x[0]);
    const p=s.plans[d]={start:960,end:1040,items:[{taskId:'done',status:'done',start:950,end:960}]};
    s.tasks=[{id:'done',date:d,cat:'Casa',name:'Ordenar el escritorio',done:true}];
    fillAutoGaps(p,d,960);
    return p.items.slice(1).map(i=>[s.tasks.find(t=>t.id===i.taskId).optionalKey,i.start,i.end]);
  })()`);
  assert.match(result[0][0],/^escuchar/);
  assert.ok(result[1][1]>=975);
  assert.ok(result[2][1]>=result[1][2]+15);
});
test('La vista de hoy y el plan respetan el tiempo libre ya empezado tras una tarea doméstica',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day();
    s.dayPreferences={[d]:{context:'Mataró',energy:'Baja',training:'Hoy descanso'}};
    s.tasks=[{id:'house',name:'Ordenar',date:d,cat:'Casa',done:true}];
    const p=s.plans[d]={start:950,end:969,items:[{taskId:'house',start:945,end:955,status:'done'}]};
    const suggestion=gapSuggestion(d,960,969,new Set());
    fillAutoGaps(p,d,960);
    return [suggestion,p.items.length,domesticPause(p,d,960).until];
  })()`);
  assert.deepEqual(result,[null,1,970]);
});

test('Una hora libre se adapta a la antigüedad de cada afición, energía y duración manual',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day(),game='jugar-a-un-videojuego',mini='montar-miniaturas';
    s.context='Valladolid';
    s.dayPreferences={[d]:{context:s.context,energy:'Media',priorities:['Hobbies']}};
    s.optionalDisabled=activityCatalog(d).filter(x=>![game,mini].includes(x[0])).map(x=>x[0]);
    function simulate(age,energy,custom) {
      s.dayPreferences[d].energy=energy;
      s.activityPrefs=custom?{[mini]:{mins:custom}}:{};
      s.tasks=[game,mini].map((key,i)=>({id:'h'+i,name:key,optionalKey:key,done:true,
        date:datePlus(d,i?-age:-1),doneDate:datePlus(d,i?-age:-1)}));
      const p=s.plans[d]={start:960,end:1020,items:[]};
      fillAutoGaps(p,d,960);
      return p.items.map(i=>[s.tasks.find(t=>t.id===i.taskId).optionalKey,i.duration]);
    }
    return [simulate(12,'Media'),simulate(3,'Media'),simulate(3,'Alta'),simulate(12,'Media',25)];
  })()`);
  const game='jugar-a-un-videojuego',mini='montar-miniaturas';
  assert.deepEqual(result,[[[mini,60]],[[mini,30],[game,30]],[[mini,60]],[[mini,25],[game,30]]]);
});

test('La lectura aprovecha el hueco hasta la cita y una película solo se ofrece completa',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day();
    s.context='Valladolid';
    s.dayPreferences={[d]:{energy:'Alta',context:s.context}};
    s.optionalDisabled=activityCatalog(d).filter(a=>a[0]!=='ver-una-pelicula').map(a=>a[0]);
    s.tasks=[{id:'r',name:'Leer',date:d,cat:'Hobbies',routineKey:'routine:'+d+':read',mins:30}];
    const p=s.plans[d]={start:1200,end:1320,items:[{taskId:'r',status:'pending',start:1200,end:1230,duration:30,to:1320}]};
    s.googleAgenda.blocks=[{date:d,key:'event',name:'Cita',start:1250,end:1320,busy:true}];
    fillAutoGaps(p,d,1200);
    const film=mins=>optionalChoices(d,null,mins,960).find(a=>a[0]==='ver-una-pelicula')?.[3]||0;
    return [p.items[0].end,p.items[0].duration,s.tasks[0].mins,film(60),film(100)];
  })()`);
  assert.deepEqual(result,[1250,50,30,0,100]);
});

test('El ocio automático conserva las pausas, la energía baja y las restricciones de Mataró',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day(),game='jugar-a-un-videojuego',mini='montar-miniaturas',book='leer-en-el-kindle';
    s.context='Mataró';
    s.dayPreferences={[d]:{context:s.context,energy:'Alta',priorities:['Hobbies']}};
    s.restSlots={[d+':995:1020']:true};
    const simulate=(energy,keys)=>{
      s.dayPreferences[d].energy=energy;
      s.tasks=[];
      s.optionalDisabled=activityCatalog(d).filter(x=>!keys.includes(x[0])).map(x=>x[0]);
      const p=s.plans[d]={start:960,end:1020,items:[]};
      fillAutoGaps(p,d,960);
      return p.items.map(i=>[s.tasks.find(t=>t.id===i.taskId).optionalKey,executionSteps(i,d)[0].mins]);
    };
    return [simulate('Alta',[game,mini]),simulate('Baja',[game,book]),simulate('Alta',[mini])];
  })()`);
  assert.deepEqual(result,[[['jugar-a-un-videojuego',35]],[['leer-en-el-kindle',15]],[]]);
});

test('Las aficiones siguen ganando prioridad tras un mes y solo se reinician al completarlas',()=>{
  const run=engine(14);
  const scores=run(`(()=>{
    const d=day(),activity=activityCatalog(d).find(a=>a[0]==='montar-miniaturas');
    const score=()=>opportunityScore(activity,d);
    const values=[0,7,28,30,60,120].map(days=>{
      s.tasks=[{id:'old',name:activity[1],leisureKey:activity[0],done:true,doneDate:datePlus(d,-days)}];
      return score();
    });
    s.tasks.push({id:'new',name:activity[1],optionalKey:activity[0],done:false,date:d});
    const pending=score();
    Object.assign(s.tasks[1],{done:true,doneDate:d});
    return {values,pending,completed:score()};
  })()`);
  assert.ok(scores.values.slice(1).every((v,i)=>v>scores.values[i]));
  assert.equal(scores.pending,scores.values.at(-1));
  assert.equal(scores.completed,scores.values[0]);
});

test('El tiempo sin practicar influye sin imponer una afición por encima de las preferencias',()=>{
  const run=engine(14);
  const result=run(`(()=>{
    const d=day(),keys=['jugar-a-un-videojuego','montar-miniaturas'];
    s.context='Valladolid';
    const choices=keys.map(key=>activityCatalog(d).find(a=>a[0]===key));
    s.optionalDisabled=activityCatalog(d).filter(a=>!keys.includes(a[0])).map(a=>a[0]);
    s.tasks=choices.map((a,i)=>({id:'past'+i,name:a[1],optionalKey:a[0],done:true,doneDate:datePlus(d,i?-90:-7)}));
    const pick=()=>chooseGapHobby(choices[0],choices,d,'Media',60,[])[0];
    const older=pick();
    s.activityPrefs={[keys[0]]:{priority:'alta'},[keys[1]]:{priority:'baja'}};
    const preferred=pick();
    const task={id:'personal',date:d,routineKey:'routine:'+d+':personal',name:'Tiempo personal sin obligaciones'};
    s.tasks.push(task);
    choosePersonalLeisure({items:[{taskId:task.id,status:'pending',duration:30}]},d);
    return [older,preferred,task.leisureKey];
  })()`);
  assert.deepEqual(result,['montar-miniaturas','jugar-a-un-videojuego','jugar-a-un-videojuego']);
});

test('Se evita repetir si cabe otra afición y se permite la realizada si es la única compatible',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day(),game='jugar-a-un-videojuego',film='ver-una-pelicula';
    s.context='Valladolid';
    s.dayPreferences={[d]:{context:'Valladolid',energy:'Media',priorities:['Hobbies']}};
    s.optionalDisabled=activityCatalog(d).filter(x=>![game,film].includes(x[0])).map(x=>x[0]);
    s.activityPrefs={[game]:{priority:'alta'}};
    s.tasks=[{id:'played',name:'Jugar a un videojuego',leisureKey:game,done:true,date:d,doneDate:d}];
    const pick=mins=>gapSuggestion(d,960,960+mins,new Set())?.[0]||null;
    const long=pick(120),short=pick(30);
    const p=s.plans[d]={start:960,end:990,items:[]};
    fillAutoGaps(p,d,960);
    const planned=s.tasks.find(t=>t.id===p.items[0]?.taskId)?.optionalKey;
    const pending=pick(30);
    s.tasks=s.tasks.slice(0,1);
    s.activityPrefs[game].freq=2;
    return [long,short,planned,pending,pick(30)];
  })()`);
  assert.deepEqual(result,['ver-una-pelicula','jugar-a-un-videojuego','jugar-a-un-videojuego',null,null]);
});

test('Variar por tema y no tratar el ocio de mañana como realizado hoy',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),english='leer-textos-en-ingles',other='ver-videos-en-ingles',game='jugar-a-un-videojuego';
    s.tasks=[{id:'english',date:d,optionalKey:english,done:true,doneDate:d},
      {id:'tomorrow',date:datePlus(d,1),leisureKey:game}];
    const choices=activityCatalog(d).filter(x=>[other,game].includes(x[0]));
    return [variedHobbies(choices,d).map(x=>x[0]),variedHobbies(choices.filter(x=>x[0]===other),d).length];
  })()`);
  assert.deepEqual(result,[['jugar-a-un-videojuego'],1]);
});

test('El tiempo personal prefiere otra afición, permite volver a jugar y nunca duplica una partida pendiente',()=>{
  const run=engine(14,16);
  const result=run(`(()=>{
    const d=day(),game='jugar-a-un-videojuego',series='continuar-una-serie-empezada';
    s.context='Mataró';
    s.activityPrefs={[game]:{priority:'alta'}};
    const played={id:'played',name:'Jugar a un videojuego',date:d,done:true,doneDate:d,optionalKey:game};
    const pick=keys=>{
      const task={id:'p',date:d,name:'Tiempo personal sin obligaciones',routineKey:'routine:'+d+':personal'};
      s.tasks=[played,task];
      s.optionalDisabled=activityCatalog(d).filter(x=>!keys.includes(x[0])).map(x=>x[0]);
      choosePersonalLeisure({items:[{taskId:'p',status:'pending',duration:30}]},d);
      return task.leisureKey||null;
    };
    const other=pick([game,series]),repeat=pick([game]);
    played.done=false;delete played.doneDate;
    return [other,repeat,pick([game])];
  })()`);
  assert.deepEqual(result,['continuar-una-serie-empezada','jugar-a-un-videojuego',null]);
});

test('Última hora según el fin del día aunque la agenda siga abierta, en ambas viviendas',()=>{
  for (const context of ['Valladolid','Mataró']) {
    const run=engine(14,20);
    const result=run(`(()=>{
      const d=day(),game='jugar-a-un-videojuego',music='escuchar-mis-discos-favoritos';
      s.context='${context}';
      s.dayPreferences={[d]:{context:s.context,end:'23:00',energy:'Alta',priorities:['Hobbies']}};
      s.activityPrefs={[game]:{priority:'alta'},[music]:{priority:'baja'}};
      s.optionalDisabled=activityCatalog(d).filter(x=>![game,music].includes(x[0])).map(x=>x[0]);
      const pick=n=>gapSuggestion(d,n,n+30,new Set())?.[0];
      const choices=[pick(1250),pick(1320),pick(1350),pick(1380)];
      const p=s.plans[d]={openEnded:true,start:1320,end:1440,items:[]};
      fillAutoGaps(p,d,1320);
      return [choices,s.tasks.find(t=>t.id===p.items[0]?.taskId)?.optionalKey];
    })()`);
    const game='jugar-a-un-videojuego',music='escuchar-mis-discos-favoritos';
    assert.deepEqual(result,[[game,music,music,null],music]);
  }
});

test('El tiempo personal nocturno permite leer, mantiene alternativas y respeta la selección manual',()=>{
  const run=engine(14,20);
  const result=run(`(()=>{
    const d=day(),game='jugar-a-un-videojuego',book='leer-en-el-kindle';
    s.context='Valladolid';
    s.dayPreferences={[d]:{end:'22:30',energy:'Media'}};
    const pick=(enabled,locked=false)=>{
      s.optionalDisabled=activityCatalog(d).filter(x=>!enabled.includes(x[0])).map(x=>x[0]);
      const t={id:'p',date:d,name:'Jugar a un videojuego',leisureKey:game,keepDate:locked,routineKey:'routine:'+d+':personal'};
      s.tasks=[t];
      choosePersonalLeisure({items:[{taskId:t.id,status:'pending',start:1290,duration:30}]},d);
      return t.leisureKey;
    };
    return [pick([book,game]),pick([game]),pick([book,game],true)];
  })()`);
  assert.deepEqual(result,['leer-en-el-kindle','jugar-a-un-videojuego','jugar-a-un-videojuego']);
});

for(const context of ['Valladolid','Mataró']) {
  test(context+' protege la última hora y evita que una limpieza empiece justo antes y se solape',()=>{
    const run=engine(14,20);
    const result=run(`(()=>{
      const d=day();
      s.context='${context}';
      s.dayPreferences={[d]:{context:s.context,end:'22:30',training:'Hoy descanso',workToday:false}};
      const base={date:d,cat:'Casa',kind:'window',from:1285,to:1440,priority:false,done:false};
      s.tasks=[{...base,id:'clean',name:'Limpiar cristales',mins:10},
        {...base,id:'fixed',name:'Cita en casa',kind:'fixed',at:1320,mins:10},
        {...base,id:'pet',name:'Comida húmeda de los animales',mins:5,from:1290,routineKey:'routine:'+d+':pet2'},
        {...base,id:'windows',name:'Cerrar ventanas',mins:5,ventilationSource:'open',from:1295}];
      const p=s.plans[d]={start:1285,end:1440,items:s.tasks.map(planItem)};
      allocateDay(p,1285,d,false);
      fillAutoGaps(p,d,1285);
      const scheduled=id=>p.items.some(i=>i.taskId===id&&!i.unscheduled);
      const optional=p.items.filter(i=>!i.unscheduled&&i.end>1290).filter(i=>{
        const t=s.tasks.find(t=>t.id===i.taskId);
        return t?.autoGap&&t.cat==='Casa'&&!nightEssentials.has(t.optionalKey);
      });
      return [scheduled('clean'),scheduled('fixed'),scheduled('pet'),scheduled('windows'),optional.length];
    })()`);
    assert.deepEqual(result,[false,true,true,true,0]);
  });
}
test('El límite se ajusta al horario y permite acabar a tiempo, atender ropa húmeda y dejar la seca',()=>{
  const run=engine(14,20);
  const result=run(`(()=>{
    const d=day();
    s.context='Mataró';
    s.dayPreferences={[d]:{context:s.context,end:'23:00'}};
    const options=n=>optionalChoices(d,'Casa',30,n).map(x=>x[0]);
    const task=activityCatalog(d).find(a=>a[0]==='limpiar-el-inodoro');
    const before=options(1320-task[3]).includes(task[0]),cross=options(1321-task[3]).includes(task[0]);
    const allowed=key=>householdLimit({cat:'Casa',optionalKey:key},1320)>1320;
    return [before,cross,allowed('tender-la-ropa'),allowed('doblar-la-colada'),allowed('fregar-los-platos'),
      eveningHouseholdCutoff({end:'00:00'})];
  })()`);
  assert.deepEqual(result,[true,false,true,false,true,1380]);
});

test('A la hora de dormir se mantienen pendientes, agenda y acciones manuales sin crear obligaciones',()=>{
  const run=engine(14,22);
  const result=run(`(()=>{
    const d=day();
    s.routineConfig.enabled=true;
    s.dayPreferences={[d]:{context:'Mataró',end:'22:00',workToday:true,training:'Sí'}};
    const task={id:'a',name:'Pendiente',cat:'Hobbies',kind:'flex',date:d,mins:10,done:false,priority:false};
    s.tasks=[task,{...task,id:'meeting',name:'Cita',kind:'fixed',at:1380},
      {...task,id:'later',name:'Otra tarea'}];
    const p=s.plans[d]={start:420,end:1320,items:s.tasks.slice(0,2).map(planItem)};
    reschedule(p,1320,d);
    reschedule(p,1320,d);
    const before=[p.items.length,s.tasks.length,p.closedAt==null,p.end,
      p.items.find(i=>i.taskId==='meeting').start,p.items.find(i=>i.taskId==='a').status];
    const manual=addTaskToToday('task:later');
    const suggestion=gapSuggestion(d,1330,1380,new Set());
    const closed=closeDailyPlan(p,1345);
    const reopened=reopenDailyPlan(p,1350,d);
    return {before,added:manual?.taskId,suggestion,closed,reopened,items:p.items.length};
  })()`);
  assert.deepEqual(result,{before:[2,3,true,1440,1380,'pending'],added:'later',suggestion:null,
    closed:true,reopened:true,items:3});
});
test('Las propuestas automáticas terminan antes del descanso aun con agenda abierta',()=>{
  const run=engine(14,21);
  const result=run(`(()=>{
    const d=day();
    s.dayPreferences={[d]:{context:'Valladolid',end:'21:30',training:'Hoy descanso',workToday:false}};
    const p=s.plans[d]={start:1260,end:1440,openEnded:true,items:[]};
    fillAutoGaps(p,d,1260);
    return [p.items.length>0,p.items.every(i=>i.end<=1290),p.end,p.closedAt==null];
  })()`);
  assert.deepEqual(result,[true,true,1440,true]);
});
test('La hora de dormir no corta el temporizador ni afecta al plan de mañana',()=>{
  const run=engine(14,23);
  const result=run(`(()=>{
    const d=day(),next=datePlus(d,1);
    s.dayPreferences={[d]:{context:'Valladolid',end:'22:30',workToday:false}};
    const task={id:'active',name:'Lectura',cat:'Hobbies',kind:'flex',date:d,mins:40,done:false,priority:false};
    s.tasks=[task];
    const i=planItem(task);
    i.run={started:1340,stepStart:1340,index:0,steps:[{name:'Lectura',mins:40}],actual:[],pauses:[]};
    const p=s.plans[d]={start:420,end:1440,openEnded:true,items:[i]};
    reschedule(p,1380,d);
    return [p.items.length,p.items[0].run.started,p.closedAt==null,afterPlannedBedtime(next),dayClosureBlocked(p)];
  })()`);
  assert.deepEqual(result,[1,1340,true,false,true]);
});

test('A medianoche Hoy cambia una sola vez, sin cerrar ayer ni modificar la fecha de Agenda',()=>{
  const run=engine(21,0);
  const result=run(`(()=>{
    const yesterday=datePlus(day(),-1);
    s.plans[yesterday]={openEnded:true,items:[{taskId:'pending',status:'pending'}]};
    renderedTodayDate=yesterday;
    let calls=0;
    globalThis.canUpdateVisibleState=()=>true;
    render=()=>{calls++;renderedTodayDate=planDate();};
    tab='Agenda';agendaDate=yesterday;
    const agenda=refreshTodayAtMidnight();
    tab='Hoy';
    const changed=refreshTodayAtMidnight(),repeat=refreshTodayAtMidnight();
    return [agenda,agendaDate,changed,repeat,calls,renderedTodayDate,s.plans[yesterday].closedAt==null,
      s.plans[yesterday].items[0].status];
  })()`);
  assert.deepEqual(result,[false,'2026-12-20',true,false,1,'2026-12-21',true,'pending']);
});

test('Al volver a Hoy tras varios días se espera a que la pantalla pueda actualizarse',()=>{
  const run=engine(21,8);
  const result=run(`(()=>{
    renderedTodayDate=datePlus(day(),-3);
    globalThis.canUpdateVisibleState=()=>false;
    render=()=>{renderedTodayDate=day();};
    const blocked=refreshTodayAtMidnight(),before=renderedTodayDate;
    globalThis.canUpdateVisibleState=()=>true;
    return [blocked,before,refreshTodayAtMidnight(),renderedTodayDate];
  })()`);
  assert.deepEqual(result,[false,'2026-12-18',true,'2026-12-21']);
});

test('Solo se traslada la tarea prioritaria que cabe y se mantiene el resto en origen',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-1);
    s.context='Valladolid';
    s.dayPreferences={[d]:{context:s.context,workToday:false,training:'Hoy descanso'}};
    const base={name:'Recado',cat:'Organización',kind:'flex',date:prev,mins:10,done:false,priority:false};
    s.tasks=[{...base,id:'a'},{...base,id:'b',priority:true,name:'Importante'},
      {...base,id:'c',priority:true,mins:30},{...base,id:'fixed',kind:'fixed',at:480},
      {...base,id:'ritual',routineKey:'routine:'+prev+':morning'},{...base,id:'later',date:datePlus(d,1)}];
    const old=s.plans[prev]={start:480,end:1320,items:s.tasks.slice(0,5).map(t=>({...planItem(t),start:480,end:480+t.mins}))};
    s.googleAgenda.blocks=[{date:d,key:'appointment',name:'Cita',start:490,end:540,busy:true}];
    const p=s.plans[d]={start:480,end:540,items:[]};
    fillAutoGaps(p,d,480);
    fillAutoGaps(p,d,480);
    return [p.items.map(i=>[i.taskId,i.start,i.end]),old.items.map(i=>i.taskId),s.tasks[1].date,s.tasks[1].done];
  })()`);
  assert.deepEqual(result,[[['b',480,490]],['a','c','fixed','ritual'],'2026-12-21',false]);
});

test('Vuelve a evaluar la vivienda, la energía y el retraso sin perder pendientes al viajar',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-1),older=datePlus(d,-5);
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media'},[prev]:{context:'Valladolid'},[older]:{context:'Valladolid'}};
    const base={name:'Recoger',cat:'Casa',kind:'flex',mins:20,done:false,priority:false};
    s.tasks=[{...base,id:'new',date:prev},{...base,id:'old',date:older,name:'Ordenar el armario'}];
    const p=s.plans[d]={start:480,end:500,items:[]};
    s.optionalDisabled=activityCatalog(d).map(x=>x[0]);
    fillAutoGaps(p,d,480);
    const away=p.items.length;
    s.dayPreferences[d]={context:'Valladolid',energy:'Baja'};
    fillAutoGaps(p,d,480);
    const low=p.items.length;
    s.dayPreferences[d].energy='Media';
    fillAutoGaps(p,d,480);
    return [away,low,p.items.map(i=>i.taskId),s.tasks[1].optionalContext];
  })()`);
  assert.deepEqual(result,[0,0,['old'],'Valladolid']);
});

test('Periodicidad y tareas ya resueltas se comprueban antes de recuperar una tarea doméstica',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-2),key='limpiar-el-inodoro';
    s.context='Valladolid';
    s.activityPrefs={[key]:{freq:7}};
    const t={id:'a',optionalKey:key,name:'Limpiar el inodoro',optionalContext:s.context,date:prev,cat:'Casa',kind:'flex',mins:10,done:false,priority:false};
    s.tasks=[t,{...t,id:'done',done:true,doneDate:datePlus(d,-1)}];
    const p=s.plans[d]={start:480,end:490,items:[]};
    const count=()=>pastMissionCandidates(p,d).length;
    const newer=count();
    s.tasks[1].doneDate=datePlus(d,-4);
    const early=count();
    s.tasks[1].doneDate=datePlus(d,-8);
    return [newer,early,count()];
  })()`);
  assert.deepEqual(result,[0,0,1]);
});

test('Preparar hoy dos veces conserva los conflictos y no duplica el avance parcial de ayer',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-1);
    s.dayPreferences={[d]:{context:'Mataró',training:'Hoy descanso',workToday:false}};
    const base={name:'Recado',cat:'Organización',kind:'flex',date:prev,mins:10,done:false,priority:false};
    s.tasks=[{...base,id:'a',continuation:{records:[{date:prev,elapsed:12}],steps:[{name:'Terminar',mins:10}]}},
      {...base,id:'b',name:'Decidir'}, {...base,id:'c',name:'Pasado',keepDate:true},
      {...base,id:'skipped',name:'Omitida'}];
    const old=s.plans[prev]={start:480,end:1320,items:s.tasks.map(t=>({...planItem(t),start:480,end:490}))};
    Object.assign(old.items[1],{needsDecision:true,unscheduled:true});
    old.items[3].status='skipped';
    for(let i=0;i<2;i++)buildDay(d,480,1320,dayPreferences(d));
    return [old.items.map(i=>i.taskId),s.plans[d].items.filter(i=>i.taskId==='a').length,
      s.tasks.find(t=>t.id==='a').continuation.records[0].elapsed,valid(s)];
  })()`);
  assert.deepEqual(result,[['b','c','skipped'],1,12,true]);
});

test('Los huecos entre citas adelantan el trabajo antes de la limpieza flexible, incluso al recalcular',()=>{
  const run=engine(16,9);
  const result=run(`(()=>{
    const d=day();
    s.weeklyWorkEnabled=false;
    s.routineConfig={enabled:false,work:true,workTarget:510,microbreaks:true,breakMins:5};
    s.dayPreferences={[d]:{training:'Hoy descanso',workToday:true,energy:'Media'}};
    s.googleAgenda={blocks:[
      {date:d,key:'a',name:'Cita',start:635,end:665,busy:true},
      {date:d,key:'b',name:'Otra cita',start:760,end:790,busy:true}
    ]};
    s.tasks=[{id:'home',name:'Ordenar',cat:'Casa',date:d,kind:'window',
      from:540,to:1440,mins:25,done:false,priority:false}];
    s.optionalDisabled=opportunityCatalog.map(x=>x[0]);
    buildDay(d,540,1440,dayPreferences(d));
    const p=s.plans[d];
    function snapshot(){
      const work=p.items.filter(i=>!i.unscheduled&&isAutoWork(s.tasks.find(t=>t.id===i.taskId)))
        .map(i=>[i.start,i.end]).sort((a,b)=>a[0]-b[0]);
      const home=p.items.find(i=>i.taskId==='home');
      return {work,minutes:workMinutes(p,d,1440,true),valid:valid(s),
        home:home && (home.unscheduled||home.start>=work.at(-1)[1])};
    }
    const first=snapshot();
    reschedule(p,540,d);
    return [first,snapshot()];
  })()`);
  assert.deepEqual(result[0],result[1]);
  const {work,minutes,valid,home}=result[0];
  assert.ok(valid && home);
  assert.ok(minutes>=450&&minutes<=510);
  assert.ok(work.at(-1)[1]<=1140);
  assert.ok(work.some(([a,b])=>a>=665&&b<=760&&b>725));
  assert.ok(work.every(([a,b],i)=>b>a&&b-a<=50&&(!i||a-work[i-1][1]>=5)&&
    (b<=635||a>=665)&&(b<=760||a>=790)));
});

test('Hoy recupera una misión protegida una sola vez y conserva el progreso y la vivienda',()=>{
  const run=engine(21);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-2);
    s.dayPreferences={[d]:{context:'Mataró',training:'Hoy descanso',workToday:false}};
    const base={name:'Ordenar',cat:'Casa',date:prev,mins:10,kind:'flex',done:false,
      priority:false,keepDate:true,optionalContext:'Valladolid'};
    s.tasks=[{...base,id:'a',continuation:{records:[{date:prev,elapsed:12}],steps:[{name:'Terminar',mins:10}]}},
      {...base,id:'b',cat:'Organización',name:'Recado'},{...base,id:'omitted'},{...base,id:'decision'}];
    const old=s.plans[prev]={start:480,end:1320,items:s.tasks.map(t=>({...planItem(t),start:480,end:490}))};
    old.items[2].status='skipped';
    Object.assign(old.items[3],{needsDecision:true,unscheduled:true});
    const id=old.items[0].id;
    const away=previousDayTasks(d).map(e=>[e.task.id,e.waiting]);
    const choices=todayTaskChoices(d).pending.map(t=>t.value);
    const blocked=addTaskToToday('task:a')===null;
    s.context=s.dayPreferences[d].context='Valladolid';
    const item=addTaskToToday('task:a');
    return [away,choices.includes('task:b'),blocked,item?.id===id,item?.movedFrom===prev,
      addTaskToToday('task:a')===null,old.items.some(i=>i.taskId==='a'),
      s.plans[d].items.filter(i=>i.taskId==='a').length,s.tasks.find(t=>t.id==='a').continuation.records[0].elapsed];
  })()`);
  assert.deepEqual(result,[[['a','Al volver a Valladolid'],['b','']],true,true,true,true,true,false,1,12]);
});

test('Un nuevo viaje desde Mataró con enlace en Madrid adapta salida, conexión, maleta y llegada',()=>{
  const run=engine(23);
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-1);
    s.dayPreferences={[d]:{context:'Mataró',training:'Hoy descanso',workToday:false}};
    const p=s.plans[d]={items:[],start:480,end:1440};
    s.googleAgenda.blocks=[
      {date:d,key:'a',name:'Train to MADRID-PUERTA DE ATOCHA',start:900,end:1080,busy:true},
      {date:d,key:'b',name:'Train to VALLADOLID-CAMPO GRANDE',start:1170,end:1240,busy:true}
    ];
    syncTripPacking(p,d);syncTripPacking(p,d);
    const blocks=outingPlanSegments(p,d).map(x=>[x.key,x.at,x.duration]);
    const bags=p.items.map(i=>[i.name,i.to]);
    const first=outingSources(p,d)[0];
    s.outingPreferences={[first.preferenceKey]:{type:'none',outbound:75,travel:{arrivalMargin:30,terminal:'Sants',origin:'Casa'}}};
    syncTripPacking(p,d);
    const adjusted=p.items[0].to;
    const arrival=unpackingArrival(d);
    s.googleAgenda.blocks=[];
    syncTripPacking(p,d);
    return [blocks,bags,adjusted,arrival,p.items.length];
  })()`);
  assert.deepEqual(result,[[['outbound',815,60],['travel-buffer',875,25],['connection',1080,90],
    ['return',1240,20]],[['Preparar la maleta',815]],795,1260,0]);
});

test('El trayecto a Sants precisa origen compatible y los tiempos de llegada no se invierten',()=>{
  const run=engine(23);
  const result=run(`(()=>{
    const d=day(),p={items:[]};
    const train={date:d,key:'a',name:'Train to Zaragoza',start:900,end:1080,busy:true};
    s.googleAgenda.blocks=[train];
    const get=()=>outingPreferences(outingSources(p,d)[0]).outbound||0;
    const unknown=get();
    train.departureStation='Barcelona Sants';
    const known=get();
    s.context='Valladolid';
    return [unknown,known,get()];
  })()`);
  assert.deepEqual(result,[0,60,0]);
});

test('Una franja doméstica amplia conserva la fecha sin alargar la jornada ni perder minutos',()=>{
  function simulate(house) {
    const run=engine();
    return run(`(()=>{
      const d=day(),m=workWeekStart(d);
      updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
      s.optionalDisabled=['poner-una-lavadora'];
      const options=${JSON.stringify(house)};
      if(options)s.tasks=[{id:'house',name:'Limpiar la casa',cat:'Casa',date:d,kind:'window',
        keepDate:true,optionalContext:s.context,from:480,to:1320,mins:60,done:false,priority:false,...options}];
      s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Cita',start:520,end:550,busy:true}]};
      buildDay(d,480,1320,dayPreferences(d));
      const p=s.plans[d],item=p.items.find(i=>i.taskId==='house');
      const work=p.items.filter(i=>!i.unscheduled&&workTask(i));
      return {minutes:workMinutes(p,d,1440,true),finish:Math.max(...work.map(i=>i.end)),
        start:item?.start,end:item?.end,scheduled:item && !item.unscheduled,
        clear:work.every(i=>(i.end<=520||i.start>=550)&&(!item||i.end<=item.start||i.start>=item.end)),valid:valid(s)};
    })()`);
  }
  const base=simulate(null), ordinary=simulate({});
  assert.equal(ordinary.minutes,510);
  assert.equal(ordinary.finish,base.finish);
  assert.ok(ordinary.scheduled && ordinary.start>=ordinary.finish && ordinary.end<=1320 && ordinary.clear && ordinary.valid);
  for(const options of [{to:620},{priority:true}]) {
    const protectedDay=simulate(options);
    assert.ok(protectedDay.scheduled && protectedDay.end<=620 && protectedDay.clear && protectedDay.valid);
  }
});

test('Tras la jornada, separar tareas manuales sin perder trabajo ni superar el límite de casa',()=>{
  for (const [energy,expected] of [['Baja',[0,13,0]],['Media',[0,10,0]],['Alta',[0,0,5]]]) {
    const run=engine();
    const result=run(`(()=>{
      const d=day(),m=workWeekStart(d);
      updateWorkDayCorrection(m,510);
      updateWorkDayCorrection(datePlus(m,1),510);
      s.dayPreferences={[d]:{energy:'${energy}',context:'Mataró',training:'Hoy descanso'}};
      s.optionalDisabled=activityCatalog(d).map(x=>x[0]);
      s.tasks=[1,2,3,4].map(j=>({id:'h'+j,name:'Limpieza '+j,cat:'Casa',date:d,
        kind:'flex',mins:25,done:false,priority:false}));
      buildDay(d,480,1380,dayPreferences(d));
      const p=s.plans[d];
      const house=p.items.filter(i=>i.taskId.startsWith('h')&&!i.unscheduled).sort((a,b)=>a.start-b.start);
      return [workMinutes(p,d,1440,true),house.slice(1).map((i,j)=>i.start-house[j].end),
        house.every(i=>i.end-i.start===25 && i.end<=1260),valid(s)];
    })()`);
    assert.deepEqual(result,[510,expected,true,true]);
  }
});

test('El descanso tras una limpieza larga respeta citas, tareas prioritarias y franjas cerradas',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day();
    s.dayPreferences={[d]:{energy:'Media',context:'Mataró'}};
    const w={id:'w',cat:'Organización',workFlexible:true};
    const first={id:'a',cat:'Casa'},second={id:'b',cat:'Casa'};
    s.tasks=[w,first,second];
    const p=s.plans[d]={start:480,end:1320,items:[
      {taskId:'w',start:910,end:960,status:'done',duration:50},
      {taskId:'a',start:960,end:1020,status:'done',duration:60},
      {taskId:'b',start:1020,end:1050,status:'pending',duration:30,kind:'window',from:1020,to:1050}]};
    const item=p.items[2];
    const check=()=>[afterWorkHomeBreaks(p,d,1020).length,item.start];
    const tight=check();
    item.to=1120;second.priority=true;
    const priority=check();
    second.priority=false;
    s.googleAgenda.blocks=[{date:d,key:'appointment',name:'Cita',start:1050,end:1080,busy:true}];
    const fixed=check();
    s.googleAgenda.blocks=[];
    return [tight,priority,fixed,check(),check()];
  })()`);
  assert.deepEqual(result,[[0,1020],[0,1020],[0,1020],[1,1030],[0,1030]]);
});

test('Tiempo personal y lectura alternan sin ocupar el descanso ni ampliar el bloque intercambiado',()=>{
  for (const context of ['Valladolid','Mataró']) {
    const run=engine(14);
    const days=run(`(()=>{
      s.context='${context}';s.routineConfig={enabled:true,work:true};
      s.optionalDisabled=['poner-una-lavadora'];
      const result=[];
      for(let n=0;n<4;n++){
        const d=datePlus(day(),n);
        (s.dayPreferences??={})[d]={context:s.context,energy:'Media',training:'Hoy descanso'};
        (s.restSlots??={})[d+':1140:1170']=true;
        buildDay(d,480,1320,dayPreferences(d));
        const p=s.plans[d];
        const task=key=>s.tasks.find(t=>t.routineKey==='routine:'+d+':'+key);
        const item=key=>p.items.find(i=>i.taskId===task(key).id);
        const personal=item('personal'),read=item('read');
        result.push({group:hobbyGroup(task('personal').leisureKey),
          clear:!p.items.some(i=>!i.unscheduled&&i.status!=='skipped'&&i.start<1170&&i.end>1140),
          fits:[personal,read].every(i=>!i.unscheduled&&i.start>=i.from&&i.end<=i.to&&i.duration>=30),
          lateRead:read.start>=1260 && read.duration===30 && personal.end<=read.start});
      }
      return result;
    })()`);
    assert.ok(days.every(d=>d.clear&&d.fits));
    assert.equal(days[0].group,'music');
    assert.ok(days[1].lateRead && days[1].group!=='music');
    assert.ok(days.some(d=>d.group!=='music'));
    if(context==='Mataró')assert.ok(days.every(d=>!['montar-miniaturas','montar-puzzles'].includes(d.group)));
  }
});

test('Regreso a Valladolid: repartir las pendientes manuales sin duplicar ni perder tareas',()=>{
  const run=engine();
  const result=run(`(()=>{
    const first=day(),prev=datePlus(first,-7);
    s.context='Valladolid';s.dayPreferences={};
    for(let n=-6;n<=2;n++)s.dayPreferences[datePlus(first,n)]={
      context:n<0?'Mataró':'Valladolid',energy:'Alta',training:'Hoy descanso'};
    s.optionalDisabled=activityCatalog(first).map(x=>x[0]);
    s.tasks=Array.from({length:8},(_,j)=>({id:'h'+j,name:'Limpieza '+j,cat:'Casa',date:prev,
      kind:'flex',mins:15,done:false,priority:j===7,optionalContext:'Valladolid'}));
    s.tasks.push({...s.tasks[0],id:'away',optionalContext:'Mataró'});
    const old=s.plans[prev]={start:480,end:1320,items:s.tasks.map(t=>({...planItem(t),start:480,end:495}))};
    const days=[];
    for (let n=0;n<3;n++) {
      const d=datePlus(first,n);
      const instant=Date.parse(d+'T08:00:00');
      Date=class extends Date {
        constructor(...args){super(...(args.length?args:[instant]));}
        static now(){return instant;}
      };
      const p=s.plans[d]={start:480,end:840,items:[]};
      fillAutoGaps(p,d,480);
      for(const i of p.items){
        i.status='done';
        Object.assign(s.tasks.find(t=>t.id===i.taskId),{done:true,doneDate:d});
      }
      fillAutoGaps(p,d,480);
      days.push([domesticUsedMinutes(p,d),p.items.map(i=>i.taskId)]);
    }
    return [days,old.items.map(i=>i.taskId)];
  })()`);
  assert.deepEqual(result,[[[30,['h7','h0']],[45,['h1','h2','h3']],[45,['h4','h5','h6']]],['away']]);
});

test('El catálogo y las pendientes comparten el cupo del regreso sin bloquear prioridades ni atrasos largos',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),prev=datePlus(d,-7);
    s.context='Valladolid';s.dayPreferences={[d]:{context:s.context,energy:'Media'}};
    for(let n=1;n<=3;n++)s.dayPreferences[datePlus(d,-n)]={context:'Mataró'};
    const base={name:'Ordenar',cat:'Casa',kind:'flex',date:prev,mins:15,done:false,optionalContext:s.context};
    const catalog={...base,id:'a',optionalKey:'limpiar-el-inodoro',date:d,mins:20};
    const p=s.plans[d]={start:480,end:900,items:[{...planItem(catalog),start:800,end:820}]};
    s.tasks=[catalog,{...base,id:'small'},{...base,id:'long',mins:60}];
    const place=()=>placePastMission(pastMissionCandidates(p,d),p,d,480,750,1200,false);
    const limited=place();
    s.tasks.push({...base,id:'urgent',priority:true});
    const urgent=place();
    s.tasks[1].done=true;
    p.items=[];
    const first=place();
    s.dayPreferences[datePlus(d,-1)].context='Valladolid';
    s.dayPreferences[datePlus(d,-2)].context='Valladolid';
    return [limited,urgent,first,place()];
  })()`);
  assert.deepEqual(result,[0,495,0,540]);
});

test('Las estancias largas no borran las estimaciones de otra casa al recalcular',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),key='limpiar-el-inodoro';
    s.dayPreferences={};
    for(let n=1;n<=35;n++) {
      const date=datePlus(d,-n),context=n<=32?'Mataró':'Valladolid';
      s.dayPreferences[date]={context};
      const task={id:'t'+n,date,doneDate:date,done:true,name:'Limpiar el inodoro',
        cat:'Casa',optionalContext:context,optionalKey:key};
      const shower={id:'s'+n,date,doneDate:date,done:true,name:'Ducha',routineKey:'routine:'+date+':shower'};
      s.tasks.push(task,shower);
      s.plans[date]={items:[{taskId:task.id,status:'done',actualSteps:[{start:500,end:n<=32?508:520}],
        actualPauses:[{start:502,end:504}]},{taskId:shower.id,status:'done',
        actualSteps:[{name:'Ducharme',start:600,end:n<=32?604:612}]}]};
    }
    const estimate=context=>{
      s.dayPreferences[d]={context};
      return [activityCatalog(d).find(x=>x[0]===key)[3],
        routineSteps('shower',d).find(x=>x[0]==='Ducharme')[1]];
    };
    const away=estimate('Mataró'),home=estimate('Valladolid');
    const p=s.plans[d]={start:480,end:1320,items:[]};
    reschedule(p,480,d);
    const again=estimate('Valladolid');
    s.activityPrefs={[key]:{mins:17}};
    const fixed=estimate('Mataró');
    s.dayPreferences={};
    const unknown=estimate('Valladolid');
    return [away,home,again,fixed,unknown];
  })()`);
  assert.deepEqual(result,[[8,6],[13,10],[13,10],[17,6],[17,8]]);
});

test('Al terminar antes o después se conserva el objetivo, la cita y el descanso elegido',()=>{
  for(const elapsed of [20,50,65]){
    const result=engine(16,15)(`(()=>{
      const d=day(),n=900;
      s.weeklyWorkEnabled=false;
      s.routineConfig={enabled:false,work:true,workTarget:150,microbreaks:true,breakMins:5};
      s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:true}};
      s.optionalDisabled=activityCatalog(d).map(x=>x[0]);
      const t={id:'a',date:d,kind:'flex',name:'Trabajo · concentración',cat:'Organización',
        mins:50,done:false,workPause:10,workFlexible:true,routineKey:'routine:'+d+':work0'};
      s.tasks=[t];
      const i=planItem(t),p=s.plans[d]={start:480,end:1320,items:[i]};
      s.googleAgenda.blocks=[{date:d,key:'appointment',name:'Cita',start:940,end:960,busy:true}];
      s.restSlots={[d+':1030:1040']:true};
      executionStart(p,i,n-${elapsed},d);
      const first=catchUpOverdueRun(),again=catchUpOverdueRun();
      executionAdvance(p,i,n,d);
      reschedule(p,n,d);
      const free=p.items.filter(x=>!x.unscheduled&&workTask(x)).every(x=>
        (x.end<=940||x.start>=960)&&(x.end<=1030||x.start>=1040));
      return [first,again,workMinutes(p,d,n),workMinutes(p,d,1440,true),free];
    })()`);
    assert.deepEqual(result,[elapsed>50,false,elapsed,150,true]);
  }
});

test('Los huecos comparten el historial solo durante la generación del horario',()=>{
  const result=engine()(`(()=>{
    const d=day(), other=datePlus(d,1);
    s.dayPreferences={[d]:{context:'Mataró'},[other]:{context:'Valladolid'}};
    const p=s.plans[d]={start:480,end:810,items:[]};
    const original=recordedHomeDays;
    let reads=0;
    recordedHomeDays=(...args)=>{reads++;return original(...args)};
    const row=freeRow;
    let gaps=0;
    freeRow=(...args)=>{gaps++;return row(...args)};
    const t={id:'fixed',name:'Cita',kind:'fixed',cat:'Casa',date:d,at:600,mins:30,done:false};
    s.tasks.push(t);
    p.items.push({...planItem(t),start:600,end:630});
    planner();
    const counts=[reads,gaps];
    const nested=withOpportunityHistory(d,()=>[dayPreferences(d).context,
      withOpportunityHistory(other,()=>dayPreferences(other).context),dayPreferences(d).context]);
    s.dayPreferences[d].context='Valladolid';
    return [counts,nested,withOpportunityHistory(d,()=>dayPreferences(d).context),opportunityHistoryScope];
  })()`);
  assert.deepEqual(result,[[1,2],['Mataró','Valladolid','Mataró'],'Valladolid',null]);
});

test('Una limpieza antigua no desplaza una prioridad pendiente que cabe en el único hueco',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day();
    function check(mins){
      s=fresh();s.context='Valladolid';s.plans={};s.dayPreferences={};
      for(let n=0;n<28;n++)s.dayPreferences[datePlus(d,-n)]={context:s.context,energy:'Media',priorities:['Casa']};
      const base={cat:'Casa',kind:'flex',mins:15,done:false,optionalContext:s.context};
      s.tasks=[{...base,id:'clean',name:'Limpiar el inodoro',optionalKey:'limpiar-el-inodoro',date:datePlus(d,-20)},
        {...base,id:'urgent',name:'Urgente',date:datePlus(d,-1),priority:true,mins}];
      const p=s.plans[d]={start:540,end:555,items:[]};
      fillAutoGaps(p,d,540);
      return [p.items.map(i=>i.taskId),s.tasks.filter(t=>t.date<d).map(t=>t.id)];
    }
    return [check(15),check(16)];
  })()`);
  assert.deepEqual(result,[[['urgent'],['clean']],[['clean'],['urgent']]]);
});
