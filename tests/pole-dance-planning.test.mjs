import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-08';
const lesson={name:'Pole dance',start:1110,end:1170,date,busy:true,type:'default'};
function scenario(city='Valladolid',events=[lesson]) {
  const box=vm.createContext({
    s:{tasks:[],plans:{[date]:{items:[]}},outingPreferences:{}},
    date, day:()=>date, nowMinutes:()=>720,
    dayPreferences:()=>({context:city,priorities:[]}),
    googleEvents:d=>d===date?events:[], googleBlocks:d=>d===date?events.filter(e=>e.busy!==false):[],
    googleIsWork:e=>!!e.work, googleOutingKey:e=>'google:'+e.start,
    googleOutingPreferenceKey:e=>'google:'+e.start,
    datePlus:(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),
    esc:String, continuationBlocker:()=>false, isAutoWork:()=>false,
    isPetFeeding:()=>false, laundryDependencies:{}, workTask:()=>false,
  });
  for (const script of ['outings','planning','execution'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  return box;
}
const run=(box,code)=>JSON.parse(JSON.stringify(vm.runInContext(code,box)));
test('Pole dance a las 18:30 reserva preparación normal, ida, margen y vuelta por ciudad',()=>{
  for (const [city,leave,back] of [['Valladolid',1075,1200],['Mataró',1090,1185]]) {
    const box=scenario(city);
    assert.deepEqual(run(box,'poleSchedule(date)'),{leave,back});
    assert.deepEqual(run(box,'outingPlanSegments({items:[]},date).map(s=>[s.key,s.at,s.duration])'),[
      ['clothes',leave-10,10],['outbound',leave,1105-leave],['travel-buffer',1105,5],
      ['return',1170,back-1170],
    ]);
  }
});
test('Eventos informativos, laborales y de día completo no activan pole dance',()=>{
  for(const changes of [{busy:false},{work:true},{allDay:true},{continues:true},{type:'focusTime'}])
    assert.equal(run(scenario('Valladolid',[{...lesson,...changes}]),'poleSchedule(date)'),null);
  assert.deepEqual(run(scenario('Otro'),'poleSchedule(date)'),{leave:1105,back:1170});
});
test('Dos clases protegen la ducha antes de la primera y los productos después de la última',()=>{
  const box=scenario('Valladolid',[{...lesson,start:900,end:960},lesson]);
  assert.deepEqual(run(box,'poleSchedule(date)'),{leave:865,back:1200});
  assert.deepEqual(run(box,"poleTaskBounds({routineKey:'routine:'+date+':shower'},date)"),{latest:865});
  assert.deepEqual(run(box,"poleTaskBounds({optionalKey:'hidratar-los-pies'},date)"),{earliest:1200});
  assert.deepEqual(run(box,"poleTaskBounds({optionalKey:'lavarme-el-pelo'},date)"),{latest:865});
  assert.deepEqual(run(box,"poleTaskBounds({routineKey:'routine:'+date+':gym'},date)"),{});
});
test('No se duplican cuidados completados antes de decidir ir; cancelar conserva los trasladados',()=>{
  const box=scenario();
  assert.equal(run(box,'poleCareNeeded(date)'),true);
  assert.deepEqual(run(box,"poleShowerSteps(date,[['Ducharme',8],...poleCareSteps,['Peinarme',3]])"),[['Ducharme',8],['Peinarme',3]]);
  vm.runInContext("s.tasks.push({id:'shower',routineKey:'routine:'+date+':shower',done:true})",box);
  assert.equal(run(box,'poleCareNeeded(date)'),false);
  vm.runInContext("s.tasks[0].poleCareDeferred=true",box);
  assert.equal(run(box,'poleCareNeeded(date,null)'),true);
  vm.runInContext("s.tasks.push({id:'care',routineKey:'routine:'+date+':polecare',done:true})",box);
  assert.equal(run(box,'poleCareNeeded(date)'),false);
});
test('La asignación flexible limita la ducha y el pelo y reserva el cuidado después de clase',()=>{
  const box=scenario();
  const result=run(box,`(()=>{
    const tasks=[
      {id:'shower',routineKey:'routine:'+date+':shower',name:'Ducha',date},
      {id:'care',routineKey:'routine:'+date+':polecare',name:'Cuidado',date},
      {id:'hair',optionalKey:'lavarme-el-pelo',name:'Pelo',date},
      {id:'feet',optionalKey:'hidratar-los-pies',name:'Pies',date},
    ];
    s.tasks=tasks;
    const plan={start:720,end:1320,items:tasks.map(t=>({id:t.id,taskId:t.id,name:t.name,status:'pending',kind:'window',from:720,to:1320,duration:20}))};
    allocateDay(plan,720,date,false);
    return plan.items.map(i=>({id:i.id,start:i.start,end:i.end,unscheduled:i.unscheduled}));
  })()`);
  for(const i of result) {
    assert.equal(i.unscheduled,false);
    if(['shower','hair'].includes(i.id)) assert.ok(i.end<=1075);
    else assert.ok(i.start>=1200);
  }
  const late=run(box,`(()=>{const plan={start:1080,end:1320,items:[{id:'shower',taskId:'shower',status:'pending',kind:'window',from:0,to:1440,duration:20}]};allocateDay(plan,1080,date,false);return plan.items[0].unscheduled})()`);
  assert.equal(late,true);
});
