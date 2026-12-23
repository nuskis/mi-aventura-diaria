import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('js/planning.js','utf8');
const date='2026-12-08';
function scenario(forecast,pauses=[15,10],microbreaks=true){
  const tasks=pauses.map((workPause,i)=>({id:'work'+i,workPause,workFlexible:true}));
  tasks.push({id:'manual',workPause:12});
  const plan={items:tasks.map(t=>({taskId:t.id,status:'pending'}))};
  const calls={replans:[],forecasts:0,targets:0};
  const box=vm.createContext({s:{tasks},plan,date,calls,forecast,
    day:()=>date,isAutoWork:t=>Boolean(t?.workFlexible),routineConfig:()=>({microbreaks})});
  vm.runInContext(source,box);
  vm.runInContext(`
    plannedWorkTarget=()=>{calls.targets++;return 100;};
    workMinutes=()=>{calls.forecasts++;return forecast[Math.min(calls.forecasts-1,forecast.length-1)];};
    replan=()=>calls.replans.push(s.tasks.filter(isAutoWork).map(t=>t.workPause));
  `,box);
  return {box,calls,tasks};
}
test('El ajuste termina en la primera pausa que permite alcanzar el objetivo',()=>{
  const {box,calls,tasks}=scenario([85,100]);
  assert.equal(vm.runInContext('adjustWorkPauses(plan,date,480)',box),0);
  assert.deepEqual(JSON.parse(JSON.stringify(calls.replans)),[[15,10],[10,5]]);
  assert.equal(calls.forecasts,2);
  assert.equal(tasks.at(-1).workPause,12);
});
test('Si no alcanza el objetivo, evita repetir pausas mínimas y conserva el déficit final',()=>{
  const {box,calls}=scenario([70]);
  assert.equal(vm.runInContext('adjustWorkPauses(plan,date,480)',box),30);
  assert.deepEqual(JSON.parse(JSON.stringify(calls.replans)),[[15,10],[10,5],[5,5]]);
  assert.equal(calls.forecasts,3);
});
test('Sin bloques laborales se conserva la asignación y una sola consulta de previsión',()=>{
  const {box,calls}=scenario([100],[]);
  assert.equal(vm.runInContext('adjustWorkPauses(plan,date,480)',box),0);
  assert.equal(calls.replans.length,1);
  assert.equal(calls.forecasts,1);
});
test('Con microdescansos desactivados se conserva el mínimo de cero',()=>{
  const {box,calls}=scenario([80,90,100],[10,5],false);
  assert.equal(vm.runInContext('adjustWorkPauses(plan,date,480)',box),0);
  assert.deepEqual(JSON.parse(JSON.stringify(calls.replans)),[[10,5],[5,0],[0,0]]);
});
test('Recuperar huecos puede reutilizar la previsión sin volver a consultarla',()=>{
  const {box,calls}=scenario([100]);
  vm.runInContext('recoverWorkGaps(plan,date,480,0)',box);
  assert.equal(calls.forecasts,0);
  assert.equal(calls.targets,0);
  vm.runInContext('recoverWorkGaps(plan,date,480)',box);
  assert.equal(calls.forecasts,1);
  assert.equal(calls.targets,1);
});

test('Si cambia la estructura al llegar al mínimo se vuelve a calcular',()=>{
  const {box,calls}=scenario([80,100],[5,5]);
  vm.runInContext(`
    const record=replan;
    replan=()=>{record();if(calls.replans.length===1) plan.items.push({taskId:'split',status:'pending'});};
  `,box);
  assert.equal(vm.runInContext('adjustWorkPauses(plan,date,480)',box),0);
  assert.equal(calls.forecasts,2);
});
