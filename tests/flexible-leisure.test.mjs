import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=readFileSync(new URL('../js/planning.js',import.meta.url),'utf8');
const extract=name=>{
  const start=source.indexOf('function '+name+'(');
  const end=source.indexOf('\n}',start)+2;
  assert.ok(start>=0&&end>start);
  return source.slice(start,end);
};
const date='2026-12-09';
function fixture({busy=[],read={},personal={},readTask={},personalTask={},rest=[],now=1200,work=[],treadmill=[],laundry=[]}={}){
  const tasks=[
    {id:'read',routineKey:'routine:'+date+':read',mins:30,...readTask},
    {id:'personal',routineKey:'routine:'+date+':personal',mins:30,...personalTask},
    ...work.map((entry,i)=>({id:'work'+i,work:true,workPause:entry.pause||0}))
  ];
  const items=[
    {id:'r',taskId:'read',status:'pending',kind:'window',from:1200,to:1320,duration:30,unscheduled:true,...read},
    {id:'p',taskId:'personal',status:'pending',kind:'window',from:1200,to:1320,duration:30,unscheduled:true,...personal},
    ...work.map((entry,i)=>({id:'w'+i,taskId:'work'+i,status:'pending',start:entry.start,end:entry.end,duration:entry.end-entry.start}))
  ];
  const p={start:420,end:1320,items};
  const s={tasks,restSlots:Object.fromEntries(rest.map(([a,b])=>[date+':'+a+':'+b,true]))};
  const context=vm.createContext({s,p,day:()=>date,nowMinutes:()=>now,
    googleBlocks:()=>busy.map(([start,end])=>({start,end})),
    workTask:i=>i.taskId.startsWith('work'),routineConfig:()=>({microbreaks:true}),
    treadmillReservedBlocks:()=>treadmill.map(([start,end])=>({start,end})),
    laundryAttentionBlocks:()=>laundry.map(([start,end])=>({start,end})),
    activityDependencies:(p,item)=>({blocked:!!item.blocked,earliest:0})});
  vm.runInContext(['indexTasksById','protectedWorkGap','fitLeisureRoutines'].map(extract).join('\n'),context);
  return {tasks,items,run:()=>vm.runInContext('fitLeisureRoutines(p,"'+date+'",1200)',context)};
}
test('Both leisure routines fit as shorter blocks rather than losing one',()=>{
  const f=fixture({busy:[[1200,1295]],read:{unscheduled:false,start:1290,end:1320,duration:30}});
  // El plan previo válido tenía un único bloque, en un hueco de 30 minutos.
  f.items[0].start=1295;f.items[0].end=1320;f.items[0].duration=25;
  f.run();
  const [a,b]=f.items;
  assert.equal(a.unscheduled,false);assert.equal(b.unscheduled,false);
  assert.equal(a.duration+b.duration,25);
  assert.equal(Math.min(a.duration,b.duration),10);
  assert.ok(a.end<=b.start||b.end<=a.start);
  assert.equal(f.tasks[0].mins,30);assert.equal(f.tasks[1].mins,30);
});
test('Full durations are recovered when space returns; no overlapping reservations',()=>{
  const f=fixture({busy:[[1230,1260]],rest:[[1290,1320]],
    read:{unscheduled:false,start:1200,end:1210,duration:10},
    personal:{unscheduled:false,start:1210,end:1220,duration:10}});
  f.run();
  assert.equal(f.items[0].duration,30);assert.equal(f.items[1].duration,30);
  assert.ok(f.items[0].end<=f.items[1].start||f.items[1].end<=f.items[0].start);
  for(const item of f.items) assert.ok(item.end<=1230||item.start>=1260&&item.end<=1290);
});
test('Preserve active, explicitly prioritised, deferred and dependency-blocked routines',()=>{
  const f=fixture({read:{run:{started:1200},unscheduled:false,start:1200,end:1230},
    personal:{deferUntil:1310}});
  const before=JSON.stringify(f.items[0]);f.run();
  assert.equal(JSON.stringify(f.items[0]),before);
  assert.equal(f.items[1].start,1310);assert.equal(f.items[1].duration,10);
  const g=fixture({readTask:{priority:true},personal:{blocked:true}});
  const prior=JSON.stringify(g.items);g.run();assert.equal(JSON.stringify(g.items),prior);
});
test('No leisure placement invades work pauses, fixed events, treadmill or laundry attendance',()=>{
  const f=fixture({busy:[[1230,1250]],work:[{start:1200,end:1220,pause:10}],
    treadmill:[[1250,1270]],laundry:[[1270,1300]],rest:[[1300,1317]]});
  f.run();assert.ok(f.items.slice(0,2).every(i=>i.unscheduled));
});
test('A last five-minute gap is usable without inventing time for both',()=>{
  const f=fixture({now:1315});f.run();
  const scheduled=f.items.filter(i=>!i.unscheduled);
  assert.equal(scheduled.length,1);assert.equal(scheduled[0].duration,5);
});


test('Social media yields its reservation to both leisure routines when needed',()=>{
  const f=fixture({busy:[[1200,1300]],read:{from:1300},personal:{from:1300}});
  f.tasks.push({id:'social',routineKey:'routine:'+date+':social',mins:15});
  f.items.push({id:'social',taskId:'social',status:'pending',kind:'window',
    from:1200,to:1320,duration:15,start:1300,end:1315,unscheduled:false});
  f.run();
  assert.ok(f.items.slice(0,2).every(i=>!i.unscheduled && i.duration===10));
  assert.equal(f.items[2].unscheduled,true);
  assert.equal(f.items[2].status,'pending');
});
test('Started or explicitly prioritised social media is not displaced',()=>{
  for(const protectedTask of [true,false]){
    const f=fixture({busy:[[1200,1300]],read:{from:1300},personal:{from:1300}});
    f.tasks.push({id:'social',routineKey:'routine:'+date+':social',mins:15,priority:protectedTask});
    const item={id:'social',taskId:'social',status:'pending',kind:'window',
      from:1200,to:1320,duration:15,start:1300,end:1315,unscheduled:false,
      ...(protectedTask?{}:{run:{started:1300}})};
    f.items.push(item);
    const previous=JSON.stringify(item);
    f.run();
    assert.equal(JSON.stringify(item),previous);
    assert.equal(f.items.slice(0,2).filter(i=>!i.unscheduled).length,1);
  }
});
test('Social media remains scheduled when both leisure blocks already fit',()=>{
  const f=fixture({read:{unscheduled:false,start:1200,end:1230},personal:{unscheduled:false,start:1230,end:1260}});
  f.tasks.push({id:'social',routineKey:'routine:'+date+':social',mins:15});
  const item={id:'social',taskId:'social',status:'pending',kind:'window',
    from:1200,to:1320,duration:15,start:1260,end:1275,unscheduled:false};
  f.items.push(item);const previous=JSON.stringify(item);f.run();
  assert.equal(JSON.stringify(item),previous);
});
