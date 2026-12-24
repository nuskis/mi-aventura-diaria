import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Motor real con calendario ficticio, reloj controlado y sin datos privados.
const modules=['routines-state','outings','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
const scripts=modules.map(name=>new vm.Script(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
const cases=[
  {name:'weekday',work:true,training:'Sí'},
  {name:'gym-and-pole',work:true,training:'Sí',events:[{name:'Pole dance',start:1110,end:1170}]},
  {name:'early-flight-pending',work:false,training:'Si encuentro tiempo',events:[{name:'Vuelo a Barcelona',start:420,end:510,travel:true}]},
  {name:'early-flight',packed:true,work:false,training:'Si encuentro tiempo',events:[{name:'Vuelo a Barcelona',start:420,end:510,travel:true}]},
  {name:'very-early-flight',work:false,training:'Hoy descanso',events:[{name:'Vuelo a Barcelona',start:380,end:510,travel:true}]},
  {name:'long-travel',work:false,training:'Hoy descanso',events:[{name:'Tren a Mataró',start:690,end:1110,travel:true}]},
  {name:'low-energy',work:false,training:'Si encuentro tiempo',energy:'Agotada'},
  {name:'limited-energy',work:false,training:'Si encuentro tiempo',energy:'Baja'},
  {name:'return-home',work:false,training:'Hoy descanso',returnHome:true},
  {name:'meeting-heavy',work:true,training:'Si encuentro tiempo',events:[{name:'Reunión A',start:540,end:660,work:true},{name:'Reunión B',start:690,end:810,work:true},{name:'Reunión C',start:930,end:1050,work:true}]},
  {name:'overnight-travel',work:false,training:'Hoy descanso',events:[{name:'Tren a Valladolid',start:1350,end:1440,outingEnd:1500,travel:true}]},
  {name:'cancelled-trip',work:false,training:'Hoy descanso',events:[{name:'Tren a Mataró',start:690,end:870,travel:true}],cancel:true},
];
function engine(spec){
  const time=new Date(2026,11,10,5,0).getTime();
  class FixedDate extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  let id=0;
  const box=vm.createContext({Date:FixedDate,spec,console,structuredClone,
    crypto:{randomUUID:()=> 'audit-'+(++id)},localStorage:{getItem:()=>null},
    document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const script of scripts)script.runInContext(box);
  return box;
}
const run=(box,code)=>JSON.parse(JSON.stringify(vm.runInContext(code,box,{timeout:120000})));
function simulate(spec){
  const box=engine(spec);
  return run(box,`(()=>{
    s=fresh();s.plans={};s.routineConfig={work:spec.work,workTarget:420,petMeals:true};
    const today=day(),tomorrow=datePlus(today,1);
    s.dayPreferences={[today]:{training:spec.training,energy:spec.energy||'Media',workToday:spec.work,context:'Valladolid',wake:'05:00',end:'22:00'}};
    if(spec.returnHome)for(let offset=1;offset<=4;offset++)s.dayPreferences[datePlus(today,-offset)]={context:'Mataró'};
    s.googleAgenda={blocks:(spec.events||[]).map((event,index)=>({...event,date:today,key:'audit-event-'+index,busy:true,type:'default'}))};
    s.googleWork={};s.outingPreferences={};
    for(const event of s.googleAgenda.blocks){
      if(event.work)s.googleWork[googlePreferenceKey(event)]=true;
      if(event.travel)s.outingPreferences[googleOutingPreferenceKey(event)]={type:'none',outbound:30,travel:{origin:'Casa',terminal:'Terminal',arrivalMargin:30,destinationContext:event.name.includes('Valladolid')?'Valladolid':'Mataró'}};
    }
    if(spec.packed){
      const yesterday=datePlus(today,-1);
      const old=s.plans[yesterday]={start:300,end:1320,items:[]};
      const id=JSON.stringify(['trip-packing',today]);
      const bag={id,name:'Preparar la maleta',cat:'Organización',date:yesterday,kind:'flex',
        mins:20,optionalKey:'preparar-la-maleta',packingFor:today,done:true,doneDate:yesterday,priority:false};
      s.tasks.push(bag);
      old.items.push({...planItem(bag),start:900,end:920,status:'done'});
    }
    buildDay(today,300,1320,dayPreferences(today));
    buildDay(tomorrow,300,1320,dayPreferences(tomorrow));
    const inspect=date=>{
      const plan=s.plans[date];
      const tasks=new Map(s.tasks.map(t=>[t.id,t]));
      const entries=plan.items.filter(i=>i.status==='pending'&&!i.unscheduled&&!i.reservationOnly)
        .sort((a,b)=>a.start-b.start);
      const collisions=[];
      for(let j=0;j<entries.length;j++)for(let k=j+1;k<entries.length&&entries[k].start<entries[j].end;k++)
        collisions.push([entries[j].name,entries[k].name,entries[j].start,entries[k].start]);
      const calendarCollisions=[];
      for(const i of entries)for(const e of googleBlocks(date))
        if(i.start<e.end&&i.end>e.start)calendarCollisions.push([i.name,e.name,i.start,i.end,e.start,e.end]);
      const homeCutoff=homeTravelCutoff(date);
      const afterDeparture=homeCutoff===undefined?[]:entries.filter(i=>tasks.get(i.taskId)?.cat==='Casa'&&i.kind!=='fixed'&&i.end>homeCutoff).map(i=>i.name);
      const automaticExtras=entries.filter(i=>tasks.get(i.taskId)?.autoGap)
        .filter(i=>!travelEssentialActivity([tasks.get(i.taskId).optionalKey])).map(i=>{
          const task=tasks.get(i.taskId);
          return {category:task.cat,minutes:i.duration,pause:!!task.domesticLeisure};
        });
      const routines=plan.items.filter(i=>['morning','night'].includes(tasks.get(i.taskId)?.routineKey?.split(':').at(-1)))
        .map(i=>({key:tasks.get(i.taskId).routineKey.split(':').at(-1),start:i.start,end:i.end,unscheduled:!!i.unscheduled,
          personal:!!i.travelPersonalRoutine,steps:executionSteps(i,date).map(step=>step.name),
          duration:i.duration,stepMinutes:executionSteps(i,date).reduce((sum,step)=>sum+step.mins,0)}));
      const important=plan.items.filter(i=>{
        const t=tasks.get(i.taskId);
        return t?.routineKey||t?.mealMoment||t?.mealPreparationFor||t?.packingFor||t?.unpackingFor||t?.departureHomeFor||t?.laundryStart;
      }).map(i=>({name:i.name,key:tasks.get(i.taskId)?.routineKey?.split(':').at(-1)||tasks.get(i.taskId)?.optionalKey||'',start:i.start,end:i.end,unscheduled:!!i.unscheduled,status:i.status,notice:i.travelMealNotice}));
      return {context:dayPreferences(date).context,valid:valid(s),collisions,calendarCollisions,
        orphaned:plan.items.filter(i=>!tasks.has(i.taskId)&&!i.reservationOnly).map(i=>i.name),
        outside:entries.filter(i=>i.start<plan.start||i.end>plan.end).map(i=>i.name),
        work:workMinutes(plan,date,1440,true),autoGap:entries.filter(i=>tasks.get(i.taskId)?.autoGap).map(i=>i.name),
        important,automaticExtras,homeCutoff,afterDeparture,routines,taskCount:s.tasks.length};
    };
    const first=inspect(today),following=inspect(tomorrow);
    reschedule(s.plans[today],300,today);
    const repeated=inspect(today);
    let cancelled=null;
    if(spec.cancel){
      replaceGoogleAgenda({...s.googleAgenda,from:today,until:datePlus(today,2),blocks:[]});
      cancelled={today:inspect(today),tomorrow:inspect(tomorrow)};
    }
    return {first,following,repeated,cancelled};
  })()`);
}
for(const spec of cases)test('Auditoría integral: '+spec.name,t=>{
  const result=simulate(spec);
  // Los hallazgos se registran antes de convertirlos en regresiones específicas.
  t.diagnostic('AUDIT '+JSON.stringify({scenario:spec.name,...result}));
  for(const day of [result.first,result.following,result.repeated]){
    assert.equal(day.valid,true,'Estado válido');
    assert.deepEqual(day.orphaned,[],'Misiones sin tarea');
    assert.deepEqual(day.collisions,[],'Sin solapamientos entre misiones');
    assert.deepEqual(day.calendarCollisions,[],'Sin solapamientos con agenda');
  }
  if(spec.name==='early-flight'||spec.name==='long-travel')for(const state of [result.first,result.repeated]){
    assert.ok(Number.isFinite(state.homeCutoff),'Salida reconocida');
    assert.deepEqual(state.afterDeparture,[],'No programa tareas de casa después de salir');
    assert.ok(state.important.filter(i=>/^pet/.test(i.key)).some(i=>i.unscheduled),'Cuidados posteriores quedan pendientes, no se marcan realizados');
  }
  if(['early-flight','early-flight-pending','very-early-flight','long-travel'].includes(spec.name))for(const state of [result.first,result.repeated]){
    const night=state.routines.find(r=>r.key==='night');
    assert.ok(night&&!night.unscheduled&&night.personal,'Rutina de noche adaptada');
    assert.ok(!night.steps.some(name=>/arenero|agua de los animales|ventanas|persianas/i.test(name)));
    assert.ok(night.steps.includes('Cepillarme los dientes y el pelo'));
    const morning=state.routines.find(r=>r.key==='morning');
    assert.ok(morning&&!morning.unscheduled);
    assert.equal(morning.personal,['very-early-flight','early-flight-pending'].includes(spec.name));
    const bags=state.important.filter(i=>i.key==='preparar-la-maleta');
    if(spec.packed)assert.equal(bags.length,0);
    if(spec.name==='early-flight-pending'){
      assert.equal(bags.length,1);
      assert.ok(!bags[0].unscheduled && bags[0].end<=state.homeCutoff && morning.end<=state.homeCutoff);
    }
    for(const routine of state.routines)assert.equal(routine.duration,routine.stepMinutes,'Duración coherente con sus pasos');
  }
  if(spec.cancel)assert.ok(result.cancelled.today.routines.every(r=>!r.personal),'Cancelar recupera rutina completa');
  if(spec.name==='weekday')for(const state of [result.first,result.repeated])
    assert.ok(state.work>=390&&state.work<=420,'Aprovecha la jornada sin superar el objetivo');
  if(spec.name==='gym-and-pole')for(const state of [result.first,result.repeated]){
    assert.ok(state.work>0&&state.work<=420,'Conserva trabajo sin superar el objetivo ni el límite horario');
    assert.ok(state.important.filter(i=>/^work\\d+$/.test(i.key)&&!i.unscheduled).every(i=>i.end<=1140));
    assert.ok(state.important.some(i=>i.key==='gym'&&!i.unscheduled),'Mantiene el gimnasio');
    assert.ok(state.important.some(i=>i.key==='lunch'&&!i.unscheduled),'Mantiene la comida');
  }
  if(spec.name==='meeting-heavy')for(const state of [result.first,result.repeated]){
    const lunch=state.important.find(i=>i.key==='lunch');
    assert.ok(lunch&&!lunch.unscheduled,'La comida recupera un hueco cercano');
    assert.ok(lunch.start>=720&&lunch.end<=960,'Margen máximo de una hora');
  }
  if(spec.name==='low-energy'){
    for(const state of [result.first,result.repeated]){
      assert.deepEqual(state.automaticExtras,[],'Sin obligaciones extra con energía agotada');
      assert.ok(!state.important.some(i=>i.key==='poner-una-lavadora'),'Sin nueva colada automática');
    }
  }
  if(spec.name==='limited-energy')for(const state of [result.first,result.repeated])
  {
    const extras=state.automaticExtras.filter(x=>!x.pause);
    assert.ok(extras.every(x=>x.minutes<=15),'Cada extra con energía baja dura como máximo 15 minutos');
    assert.ok(extras.slice(1).every(x=>x.category==='Casa'),'Solo se añaden tareas domésticas tras el primer extra');
  }
  if(spec.cancel){
    assert.equal(result.cancelled.tomorrow.context,'Valladolid');
    assert.equal(result.cancelled.tomorrow.important.filter(i=>/^pet/.test(i.key)).length,3,'Recupera cuidado animal tras cancelar mediante la importación real');
  }
});

for(const energy of ['Media','Alta']) test('Día libre con energía '+energy+' intercala ocio y descanso',()=>{
  const {first}=simulate({work:false,training:'No',energy});
  assert.deepEqual(first.collisions,[]);
  const hobbies=first.automaticExtras.filter(x=>x.category==='Hobbies');
  assert.ok(hobbies.reduce((sum,x)=>sum+x.minutes,0)>=90);
  assert.ok(hobbies.some(x=>x.minutes>=40),"Una sesión larga en el día libre de referencia");
  assert.ok(first.autoGap.some(name=>/Descansar sin obligaciones|Dedicarme un rato sin móvil/i.test(name)));
});
