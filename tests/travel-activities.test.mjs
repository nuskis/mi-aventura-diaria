import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const date='2026-10-10';
const trip={name:'Train to Ciudad A',start:600,end:780,busy:true,type:'fromGmail'};
function fixture({events=[trip],items=[],tasks=[],energy='Media',now=620}={}){
  const plan={end:1440,items};
  const state={tasks,plans:{[date]:plan}};
  const choices=[
    ['leer-en-el-kindle','Leer en el Kindle','Hobbies',10],
    ['leer-textos-en-ingles','Leer en inglés','Hobbies',10],
    ['escuchar-mis-discos-favoritos','Música','Hobbies',10],
    ['montar-puzzles','Puzles','Hobbies',20],
    ['limpiar-la-casa','Limpiar','Casa',20]
  ];
  let id=0;
  const box=vm.createContext({s:state,day:()=>date,nowMinutes:()=>now,
    googleBlocks:()=>events.filter(e=>e.busy!==false),googleIsWork:e=>!!e.work,
    isAutoWork:()=>false,workTask:()=>false,
    dayPreferences:()=>({context:'Mataró',energy,priorities:[]}),
    uid:()=>String(++id),planItem:t=>({id:'i'+t.id,taskId:t.id,name:t.name,duration:t.mins,status:'pending',kind:t.kind}),
    executionStart:(p,i,n)=>{i.run={started:n};return true;},clock:String,esc:String,durationText:String});
  for(const name of ['outings','activities','dashboard'])vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  box.optionalChoices=(_date,cat,minutes)=>choices.filter(a=>a[2]===cat&&a[3]<=minutes&&!state.optionalDisabled?.includes(a[0]));
  box.leisureSessionMinutes=(a)=>a[3];
  return {box,plan,state,slot:(n=now)=>box.currentTravelSlot(plan,date,n),choices:(n=now)=>box.travelActivityChoices(plan,date,n),
    start:(key,itemId,n=now)=>box.startTravelActivity(plan,date,n,key,itemId)};
}
test('Recognizes current travel, never the gap between connections or the departure preparation',()=>{
  const f=fixture({events:[trip,{name:'Train to Ciudad B',start:840,end:900,type:'fromGmail'}]});
  assert.equal(f.slot(599),null);assert.equal(f.slot(780),null);
  assert.equal(f.slot(800),null);assert.equal(f.slot().until,770);
  assert.equal(f.slot(845).until,890);
  assert.equal(f.choices(767).length,0);
});
test('Only portable choices, no obligation generated on render; respects energy and disabled activities',()=>{
  const f=fixture();
  const before=JSON.stringify(f.state);
  assert.ok(f.choices().some(c=>c.key==='leer-textos-en-ingles'));
  assert.ok(!f.choices().some(c=>c.key==='montar-puzzles'||c.key==='limpiar-la-casa'));
  assert.match(f.box.currentTravelCard(f.plan,date,f.slot()),/EN VIAJE/);
  assert.equal(JSON.stringify(f.state),before);
  f.state.optionalDisabled=['leer-en-el-kindle'];
  assert.ok(!f.choices().some(c=>c.key==='leer-en-el-kindle'));
  assert.ok(fixture({energy:'Baja'}).choices().every(c=>c.key!=='leer-textos-en-ingles'));
});
test('Conflicting fixed reservation limits suggestions; flight and manual rail are recognized',()=>{
  const other={name:'Meeting',start:625,end:635,work:true};
  const f=fixture({events:[trip,other]});
  assert.equal(f.slot().until,625);assert.equal(f.choices().length,0);
  assert.equal(fixture({events:[{...trip,name:'Flight to Ciudad C'}]}).slot().travel,'flight');
  assert.equal(fixture({events:[],items:[{name:'Tren a Ciudad A',kind:'fixed',status:'pending',at:600,duration:180}]}).slot().travel,'train');
  for(const changes of [{busy:false},{work:true},{allDay:true},{name:'Reunión'},{type:'workingLocation'}])
    assert.equal(fixture({events:[{...trip,...changes}]}).slot(),null);
});
test('Start validates again, creates one normal timed hobby, and does not change train or commitments',()=>{
  const f=fixture();
  assert.equal(f.start('montar-puzzles'),false);
  assert.equal(f.start('leer-textos-en-ingles','',766),false);
  assert.equal(f.start('leer-textos-en-ingles'),true);
  assert.equal(f.plan.items.length,1);assert.equal(f.plan.items[0].run.started,620);
  assert.equal(f.plan.items[0].run.travel.name,trip.name);
  assert.equal(f.box.runTravelSlot(f.plan,date,f.plan.items[0].run).until,770);
  assert.equal(f.state.tasks[0].cat,'Hobbies');
  assert.equal(f.slot().end,780);
  assert.equal(f.start('escuchar-mis-discos-favoritos'),false);
});
test('Reuses existing reading routine without duplicating and protects explicitly changed routines',()=>{
  const task={id:'read',name:'Leer',routineKey:'routine:'+date+':read'};
  const item={id:'r',taskId:'read',kind:'window',status:'pending',duration:30,name:'Leer'};
  const f=fixture({items:[item],tasks:[task]});
  assert.equal(f.choices()[0].itemId,'r');
  assert.equal(f.start('leer-en-el-kindle','r'),true);
  assert.equal(f.state.tasks.length,1);
  assert.equal(item.run.travel.end,780);
  const g=fixture({items:[{...item,run:undefined}],tasks:[{...task,priority:true}]});
  assert.ok(!g.choices().some(c=>c.itemId));
});
