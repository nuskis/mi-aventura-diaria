import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('js/execution.js','utf8');
const date='2026-12-08';
function scenario(confirmCompletion=true){
  const task={id:'routine'};
  const item={id:'routine',taskId:'routine',status:'pending',name:'Rutina',duration:10};
  const plan={items:[item]};
  const steps=[{name:'Primero',mins:4},{name:'Segundo',mins:6}];
  const calls={steps:0};
  const box=vm.createContext({s:{tasks:[task]},item,plan,date,steps,calls,
    continuationBlocker:()=>false,laundryTaskReady:()=>true,
    confirmLaundryCompletion:()=>confirmCompletion});
  vm.runInContext(source,box);
  vm.runInContext('executionSteps=()=>{calls.steps++;return steps;}',box);
  return {box,item,task,calls};
}
test('Iniciar reutiliza los pasos validados sin repetir la consulta al historial',()=>{
  const {box,item,calls}=scenario();
  assert.equal(vm.runInContext('executionStart(plan,item,480,date,executionSteps(item,date))',box),true);
  assert.equal(calls.steps,1);
  assert.equal(item.end,490);
  assert.equal(item.run.index,0);
});
test('Las llamadas sin pasos preparados conservan su comportamiento',()=>{
  const {box,item,calls}=scenario();
  assert.equal(vm.runInContext('executionStart(plan,item,480,date)',box),true);
  assert.equal(calls.steps,1);
  assert.equal(item.end,490);
});
test('Terminar un paso conserva el registro y reajusta el final previsto',()=>{
  const {box,item,task}=scenario();
  vm.runInContext('executionStart(plan,item,480,date)',box);
  assert.equal(vm.runInContext('executionAdvance(plan,item,482,date)',box),false);
  assert.equal(item.run.index,1);
  assert.equal(item.run.actual[0].end,482);
  assert.equal(item.end,488);
  assert.equal(task.done,undefined);
  assert.equal(vm.runInContext('executionAdvance(plan,item,490,date)',box),true);
  assert.equal(task.done,true);
  assert.equal(task.doneDate,date);
  assert.equal(item.actualSteps.length,2);
});
test('Si se cancela la confirmación final la misión no se marca terminada',()=>{
  const {box,item,task}=scenario(false);
  vm.runInContext('executionStart(plan,item,480,date);executionAdvance(plan,item,484,date)',box);
  assert.equal(vm.runInContext('executionAdvance(plan,item,490,date)',box),false);
  assert.equal(item.run.index,1);
  assert.equal(item.run.actual.length,1);
  assert.equal(task.done,undefined);
});
