import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const date='2026-01-03';
const load=(box,file)=>vm.runInContext(readFileSync(new URL('../js/'+file+'.js',import.meta.url),'utf8'),box);
const js=x=>JSON.parse(JSON.stringify(x));
test('Recuperar pendientes históricos conserva omisiones, rutinas y avances',()=>{
  const tasks=[
    {id:'manual',done:false}, {id:'skip',done:false}, {id:'routine',done:false,routineKey:'routine'},
    {id:'running',done:false}, {id:'work',done:false,workFlexible:true},
    {id:'auto',done:false,autoGap:true}, {id:'fixed',done:false}, {id:'done',done:true},
    {id:'carry',done:false,optionalKey:'key',carryContinuation:true,keepDate:true},
  ];
  const items=tasks.map(t=>({taskId:t.id,status:t.id==='skip'?'skipped':'pending',kind:t.id==='fixed'?'fixed':'flex',...(t.id==='running'?{run:{index:0}}:{})}));
  for(const t of tasks)Object.assign(t,{date:'2026-01-01',mins:10,cat:'Organización'});
  for(const i of items)i.duration=10;
  const s={tasks,plans:{'2026-01-01':{items:[...items]},[date]:{items:[]}}};
  const box=vm.createContext({s,date,day:()=>date,dayPreferences:()=>({priorities:[]}),
    optionalActivityHidden:()=>false,laundryDependencies:{},activityCatalog:()=>[],
    poleTaskBounds:()=>({}),isPetFeeding:()=>false});
  load(box,'planning');
  box.activityDependencies=()=>({blocked:false,earliest:0});
  vm.runInContext('const plan=s.plans[date], pending=pastMissionCandidates(plan,date)',box);
  const place=(start,end)=>vm.runInContext('placePastMission(pending,plan,date,'+start+','+end+',1200,false)',box);
  assert.equal(place(300,305),0);
  assert.equal(s.plans['2026-01-01'].items.length,9);
  assert.equal(place(300,310),310);
  assert.equal(place(310,320),320);
  assert.deepEqual(s.plans[date].items.map(i=>i.taskId),['carry','manual']);
  assert.deepEqual(s.plans['2026-01-01'].items.map(x=>x.taskId),['skip','routine','running','work','auto','fixed','done']);
  assert.equal(s.plans[date].items.length,2);
  assert.equal(s.tasks.length,9);
});
test('Intervalos laborales conservan trabajo parcial, reuniones, pausas y omisiones',()=>{
  const s={tasks:[
    {id:'work',workFlexible:true,continuation:{records:[{date,workSpans:[[400,420]]}]}},
    {id:'meeting',cat:'Trabajo',kind:'fixed'}, {id:'skipped',workFlexible:true},
    {id:'notwork',cat:'Casa'}
  ]};
  const plan={items:[
    {taskId:'work',status:'done',start:500,end:550,actualPauses:[{start:520,end:530}]},
    {taskId:'meeting',status:'pending',kind:'fixed',start:550,end:580},
    {taskId:'skipped',status:'skipped',start:580,end:600},
    {taskId:'notwork',status:'done',start:600,end:610},
    {taskId:'unknown',status:'done',start:610,end:620}
  ]};
  const box=vm.createContext({s,plan,date,isAutoWork:()=>false,googleEvents:()=>[],netSpans:(a,b,pauses)=>pauses.length?[[a,pauses[0].start],[pauses[0].end,b]]:[[a,b]]});
  load(box,'planning');
  assert.deepEqual(js(vm.runInContext('workSpans(plan,date,570)',box)),[[400,420],[500,520],[530,550],[550,570]]);
  assert.equal(vm.runInContext('workMinutes(plan,date,570)',box),80);
});
test('Diario de 365 días conserva orden, tareas, hábitos, objetivos y días sin misiones',()=>{
  const s={tasks:[],habits:[{id:'a',days:['2026-01-01','2026-01-02']},{id:'b',days:['2026-01-02']}],goals:[{id:'g',done:true,doneDate:'2026-01-02'},{id:'unfinished',done:false}],logs:{'2024-12-31':{}}};
  for(let n=0;n<365;n++){
    const d=new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10);
    for(let i=0;i<20;i++)s.tasks.push({id:d+':'+i,done:i%3!==0,doneDate:d});
  }
  const box=vm.createContext({s,habitDays:h=>h.days});load(box,'habit-history');
  const result=vm.runInContext('activityHistoryIndex(s.tasks,s.habits,s.goals,s.logs)',box);
  assert.equal(result.dates.size,366);
  assert.equal(result.completed,s.tasks.filter(t=>t.done).length);
  assert.equal(result.habitCount,3);
  assert.equal(result.goalCount,1);
  assert.deepEqual(js(result.dates.get('2026-01-02').tasks),s.tasks.filter(t=>t.done&&t.doneDate==='2026-01-02'));
  assert.deepEqual(js(result.dates.get('2026-01-02').habits),s.habits);
  assert.deepEqual(js(result.dates.get('2024-12-31').tasks),[]);
  assert.equal(s.tasks.length,7300);
});
