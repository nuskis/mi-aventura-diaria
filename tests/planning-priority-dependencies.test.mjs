import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-08';
const source=readFileSync('js/planning.js','utf8');
function scenario(tasks,items=[]){
  const plan={start:360,end:660,items};
  const box=vm.createContext({
    s:{tasks,restSlots:{}}, date,plan,
    day:()=>date,nowMinutes:()=>360,googleBlocks:()=>[],
    dayPreferences:()=>({priorities:[]}),isAutoWork:()=>false,
    isPetFeeding:()=>false,continuationBlocker:()=>false,laundryDependencies:{},
  });
  vm.runInContext(source,box);
  return {box,plan};
}
const routine=(key,extra={})=>({id:key,name:key,date,routineKey:'routine:'+date+':'+key,...extra});
const item=(id,duration,from=360,to=660)=>({id,taskId:id,status:'pending',kind:'window',from,to,duration});
test('Una continuación no degrada la prioridad de su rutina de mañana',()=>{
  const {box,plan}=scenario([
    routine('morning'),routine('breakfast'),{id:'manual',priority:true,date},
    {id:'continuation',continuation:{after:'morning'},date}
  ],[item('morning',30,360,420),item('breakfast',20),item('manual',60)]);
  vm.runInContext('allocateDay(plan,360,date,false)',box);
  assert.equal(plan.items[0].unscheduled,false);
  assert.equal(plan.items[0].start,360);
  assert.equal(plan.items[1].start,390);
});
test('Marcar aseo y desayuno posterior como prioritarios conserva el orden del entrenamiento',()=>{
  const {box,plan}=scenario([
    routine('morning'),routine('prebreakfast'),routine('gym'),
    routine('shower',{priority:true}),routine('postbreakfast',{priority:true}),routine('teeth')
  ],[item('shower',15),item('postbreakfast',20),item('teeth',5),item('gym',60),item('prebreakfast',10),item('morning',20)]);
  vm.runInContext('allocateDay(plan,360,date,false)',box);
  const by=Object.fromEntries(plan.items.map(i=>[i.id,i]));
  for(const entry of plan.items)assert.equal(entry.unscheduled,false);
  for(const [a,b] of [['morning','prebreakfast'],['prebreakfast','gym'],['gym','shower'],['shower','postbreakfast'],['postbreakfast','teeth']])assert.ok(by[a].end<=by[b].start);
});
test('Una continuación eleva una misión ordinaria sin reducir una prioridad manual',()=>{
  const {box}=scenario([
    {id:'ordinary',name:'Leer',date,cat:'Hobbies'},
    {id:'manual',priority:true,date},
    {id:'c1',continuation:{after:'ordinary'},date},{id:'c2',continuation:{after:'manual'},date}
  ]);
  assert.equal(vm.runInContext("planningPriority({taskId:'ordinary',kind:'flex'})",box),92);
  assert.equal(vm.runInContext("planningPriority({taskId:'manual',kind:'flex'})",box),96);
});

test('Una prioridad con plazo reserva su hueco antes que otra flexible sin desplazar la cita',()=>{
  for (const reverse of [false,true]) {
    const items=[{...item('flex',30),kind:'flex'},item('early',15,360,375)];
    if(reverse)items.reverse();
    const {box,plan}=scenario([{id:'flex',priority:true,date},{id:'early',priority:true,date}],items);
    box.googleBlocks=()=>[{start:375,end:400}];
    plan.end=430;
    vm.runInContext('allocateDay(plan,360,date,false)',box);
    const byId=Object.fromEntries(plan.items.map(i=>[i.id,[i.start,i.end,i.unscheduled]]));
    assert.deepEqual(byId,{early:[360,375,false],flex:[400,430,false]});
  }
});
