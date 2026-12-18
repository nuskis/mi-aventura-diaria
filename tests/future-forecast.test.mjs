import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const modules=['routines-state','dwelling-profiles','outings','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard','future-forecast',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
function engine(){
  const time=new Date(2026,11,18,8).getTime();
  class FixedDate extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  let id=0;
  const box=vm.createContext({Date:FixedDate,console,structuredClone,crypto:{randomUUID:()=> 'fake-'+(++id)},
    localStorage:{getItem:()=>null},document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const name of modules)vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  vm.runInContext(`s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false};s.tasks=[];s.plans={};s.googleAgenda={blocks:[]};`,box);
  return code=>JSON.parse(JSON.stringify(vm.runInContext(code,box)));
}

test('Disponibilidad une bloqueos y distingue margen total del hueco seguido',()=>{
  const run=engine();
  assert.deepEqual(run('forecastFreeCapacity([{start:10,end:30},{start:20,end:40},{start:70,end:90}],0,100)'),
    {total:50,longest:30});
});
test('Siete fechas sin crear planes, no avisar por mantenimiento, ni por fecha posterior',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(), last=datePlus(d,7), beyond=datePlus(d,8);
    s.tasks=[
      {id:'ordinary',name:'Limpiar polvo',date:last,kind:'window',from:550,to:551,mins:45,optionalKey:'limpiar-polvo',priority:true},
      {id:'futureA',name:'A',date:beyond,kind:'fixed',at:600,mins:60},
      {id:'futureB',name:'B',date:beyond,kind:'fixed',at:620,mins:60}
    ];
    const before=JSON.stringify(s), risks=futureForecastRisks(d), panel=futureForecastPanel(d);
    return {risks,panel,unchanged:before===JSON.stringify(s)};
  })()`);
  assert.deepEqual(result,{risks:[],panel:'',unchanged:true});
});
test('Detecta compromisos coincidentes aun sin generar la jornada y propone revisión',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=datePlus(day(),7);
    s.tasks=[{id:'a',name:'Cita A',date:d,kind:'fixed',at:600,mins:60},
      {id:'b',name:'Cita B',date:d,kind:'fixed',at:620,mins:60}];
    s.googleAgenda={blocks:[{key:'copy',name:'Cita A',date:d,start:600,end:660,busy:true},
      {key:'info',name:'Informativo',date:d,start:610,end:640,busy:false}]};
    const before=JSON.stringify(s), risks=futureForecastRisks(day()), panel=futureForecastPanel(day());
    return {risks,panel,unchanged:before===JSON.stringify(s)};
  })()`);
  assert.equal(result.risks.length,1);
  assert.match(result.risks[0].name,/Cita A y Cita B/);
  assert.match(result.panel,/Sugerencia/);
  assert.match(result.panel,/Revisar actividad/);
  assert.equal(result.unchanged,true);
});
test('Aviso de alimentación de animales en su vivienda, no en la otra',()=>{
  const run=engine();
  const result=run(`(()=>{
    s.context='Valladolid';s.routineConfig.petMeals=true;
    const d=datePlus(day(),1);
    s.googleAgenda={blocks:[{date:d,key:'a',name:'Compromiso',start:500,end:580,busy:true}]};
    const first=futureForecastRisks(day());
    s.dayPreferences={[d]:{context:'Mataró',contextConfirmed:true}};
    return {first,other:futureForecastRisks(day())};
  })()`);
  assert.ok(result.first.some(r=>r.name.includes('animales')));
  assert.equal(result.other.length,0);
});
test('Detecta preparación de viaje manual antes de la fecha de salida',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=datePlus(day(),2), prior=datePlus(d,-1);
    s.tasks=[{id:'trip',name:'Tren a Valladolid',date:d,kind:'fixed',at:420,mins:120}];
    s.googleAgenda={blocks:[{date:prior,key:'busy',name:'Compromiso largo',start:300,end:1320,busy:true}]};
    const before=JSON.stringify(s), risks=futureForecastRisks(day());
    return {risks,unchanged:before===JSON.stringify(s),prior};
  })()`);
  assert.ok(result.risks.some(r=>r.name.includes('Preparativos del viaje')&&r.date===result.prior));
  assert.equal(result.unchanged,true);
});
test('Un hueco recuperado elimina el aviso y no cambia la actividad',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=datePlus(day(),1);
    s.tasks=[{id:'must',name:'Entregar documento',date:d,kind:'window',from:600,to:630,mins:30,keepDate:true}];
    s.googleAgenda={blocks:[{date:d,key:'busy',name:'Cita',start:600,end:630,busy:true}]};
    const before=futureForecastRisks(day());
    s.googleAgenda.blocks=[];
    const state=JSON.stringify(s), after=futureForecastRisks(day());
    return {before,after,unchanged:state===JSON.stringify(s)};
  })()`);
  assert.equal(result.before.length,1);
  assert.equal(result.before[0].taskId,'must');
  assert.equal(result.after.length,0);
  assert.equal(result.unchanged,true);
});
test('La atención de una colada fechada solo avisa en su vivienda',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=datePlus(day(),1);
    s.tasks=[{id:'wet',name:'Tender la ropa',date:d,kind:'window',from:600,to:630,mins:10,
      laundryFollowup:true,optionalKey:'tender-la-ropa',optionalContext:'Mataró'}];
    s.googleAgenda={blocks:[{date:d,key:'busy',name:'Cita',start:600,end:630,busy:true}]};
    const first=futureForecastRisks(day());
    s.dayPreferences={[d]:{context:'Valladolid',contextConfirmed:true}};
    return {first,other:futureForecastRisks(day())};
  })()`);
  assert.equal(result.first.length,1);
  assert.match(result.first[0].suggestion,/colada/);
  assert.equal(result.other.length,0);
});
test('Trabajo: solo un déficit imposible de recuperar en el margen conjunto genera aviso',()=>{
  const run=engine();
  const result=run(`(()=>{
    s.routineConfig.work=true;s.routineConfig.workTarget=420;
    const dates=Array.from({length:7},(_,i)=>datePlus(day(),i+1)).filter(d=>workTarget(d)>0);
    s.googleAgenda={blocks:dates.map((date,i)=>({date,key:'busy'+i,name:'Compromiso',start:300,end:1320,busy:true}))};
    const crowded=futureForecastRisks(day());
    s.googleAgenda.blocks=s.googleAgenda.blocks.slice(0,1);
    const relieved=futureForecastRisks(day());
    return {crowded,relieved};
  })()`);
  assert.ok(result.crowded.some(r=>r.name.includes('Trabajo previsto')));
  assert.ok(!result.relieved.some(r=>r.name.includes('Trabajo previsto')));
});
