import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('Hoy mantiene el orden y descarta misiones ya incluidas en cualquier jornada',()=>{
  const tasks=Array.from({length:500},(_,id)=>({id,done:id%5===0}));
  const plans=Object.fromEntries(Array.from({length:60},(_,n)=>[n,{items:[{taskId:n+1},{taskId:n+100,status:'skipped'}]}]));
  const box=vm.createContext({s:{tasks,plans},eligibleTask:t=>!t.done});
  vm.runInContext(readFileSync('js/dashboard.js','utf8'),box);
  const expected=tasks.filter(t=>!t.done&&!Object.values(plans).some(p=>p.items.some(i=>i.taskId===t.id)));
  assert.deepEqual(box.tasksWithoutPlan('2026-12-24'),expected);
});
test('Las tres primeras misiones se muestran antes de preparar las acciones del resto',()=>{
  const source=readFileSync('js/core.js','utf8');
  const box=vm.createContext({s:{tasks:[]},nowMinutes:()=>480,googleBlocks:()=>[],fold:(title,body)=>title+body});
  vm.runInContext(source.slice(source.indexOf('function roomMissions('),source.indexOf('function nextFixedPanel(')),box);
  let expand,called=0;
  box.upcomingActivityRow=i=>{called++;return i.name};
  const items=Array.from({length:40},(_,i)=>({name:'Fila '+i,start:500+i*10,end:510+i*10,status:'pending'}));
  const visible=new Set();
  box.nextActivity({items},null,'2026-12-24',null,f=>{expand=f},visible);
  assert.deepEqual([...visible],items.slice(0,3));
  assert.equal(called,3);
  assert.match(expand(),/Fila 39/);
  assert.equal(called,40);
});
