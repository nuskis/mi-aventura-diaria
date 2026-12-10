import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('js/planning.js','utf8');
const date='2026-12-10';
function fixture({events=[],restSlots={},end=660,microbreaks=true}={}){
  const tasks=[{id:'work1',name:'Trabajo · concentración',mins:30,workFlexible:true,workPause:5,date},
    {id:'work2',name:'Trabajo · concentración',mins:50,workFlexible:true,workPause:10,date},
    {id:'lunch',name:'Comida',mins:30,date}];
  const items=[
    {id:'i1',taskId:'work1',status:'pending',kind:'window',start:480,end:510,duration:30},
    {id:'i2',taskId:'work2',status:'pending',kind:'window',start:510,end:560,duration:50},
    {id:'i3',taskId:'lunch',status:'pending',kind:'window',start:600,end:630,duration:30}
  ];
  let id=0;
  const s={tasks,restSlots};
  const plan={items,start:480,end};
  const box=vm.createContext({s,plan,date,day:()=>date,nowMinutes:()=>480,uid:()=> 'recovery-'+(++id),
    dayPreferences:()=>({priorities:[]}),routineConfig:()=>({microbreaks}),
    googleBlocks:()=>events,googleIsWork:e=>!!e.work,isAutoWork:t=>!!t?.workFlexible,isWorkMeeting:()=>false});
  vm.runInContext(source,box);
  return {s,plan,box,run:code=>vm.runInContext(code,box)};
}
test('Recover minutes lost after focus validation without extending existing blocks',()=>{
  const f=fixture();
  f.run('validateFocus20(plan,date)');
  assert.equal(f.plan.items[1].duration,20);
  f.run('recoverWorkGaps(plan,date,480,30,true);validateFocus20(plan,date)');
  const added=f.plan.items.filter(i=>i.taskId.startsWith('recovery-'));
  assert.equal(added.reduce((n,i)=>n+i.duration,0),30);
  assert.equal(added[0].start,540);
  assert.equal(f.plan.items[1].end,530);
  assert.equal(f.plan.items[2].start,600);
  assert.ok(added.every(i=>!i.unscheduled));
});
test('Validated recovery leaves rest, calendar reservations and existing focus intact',()=>{
  const f=fixture({events:[{start:540,end:600,work:false}],restSlots:{[date+':630:660']:true}});
  f.run('validateFocus20(plan,date);recoverWorkGaps(plan,date,480,30,true)');
  assert.equal(f.plan.items.length,3);
  assert.equal(f.plan.items[1].duration,20);
});
test('A later work commitment retains at least five minutes of separation',()=>{
  const f=fixture({events:[{start:570,end:600,work:true}],end:630,microbreaks:false});
  f.run('validateFocus20(plan,date);recoverWorkGaps(plan,date,480,30,true);validateFocus20(plan,date)');
  const added=f.plan.items.filter(i=>i.taskId.startsWith('recovery-'));
  assert.equal(added.length,1);
  assert.equal(added[0].start,540);
  assert.equal(added[0].end,565);
});
