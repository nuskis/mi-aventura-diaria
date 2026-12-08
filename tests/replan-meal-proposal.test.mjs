import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-12-08';
const source=readFileSync('js/planning.js','utf8');
const meals=readFileSync('js/meal-schedule.js','utf8');
function scenario(initial, outcomes, hasGym=true){
  const gym={id:'gym',taskId:'gym',status:'pending'};
  const plan={items:hasGym?[gym]:[],mealSignature:initial};
  const calls={allocation:[],proposals:0,sync:[]};
  const box=vm.createContext({
    s:{tasks:hasGym?[{id:'gym',routineKey:'routine:'+date+':gym'}]:[]},plan,date,
    day:()=>date,calls,
    proposedMealPlan:()=>{calls.proposals++;return [{date,meals:[{moment:'lunch',selected:{recipe:[gym.unscheduled?'Descanso':'Entreno']}}]}];},
    outcomes,gym,
  });
  vm.runInContext(source+'\n'+meals,box);
  vm.runInContext(`
    allocateDay=(p,start,d,deferred)=>{calls.allocation.push(deferred);if(!deferred)gym.unscheduled=outcomes.shift()??false;};
    const originalSync=syncMealSchedule;
    syncMealSchedule=function(...args){calls.sync.push(args[2]?.meals[0].selected.recipe[0]);return originalSync(...args);};
    replan(plan,480,date);
  `,box);
  return {calls,plan};
}
const signature=name=>JSON.stringify([['lunch',name]]);
test('Menú ya actualizado: consulta única sin volver a asignar',()=>{
  const {calls}=scenario(signature('Entreno'),[false]);
  assert.deepEqual(calls,{allocation:[false],proposals:1,sync:[]});
});
test('Gimnasio sin hueco: reutiliza la propuesta de descanso',()=>{
  const {calls,plan}=scenario(signature('Entreno'),[true]);
  assert.deepEqual(calls,{allocation:[false,true],proposals:1,sync:['Descanso']});
  assert.equal(plan.mealSignature,signature('Descanso'));
});
test('Si la segunda asignación cambia la disponibilidad, vuelve a consultar el menú',()=>{
  const {calls,plan}=scenario(signature('Descanso'),[false,true]);
  assert.deepEqual(calls,{allocation:[false,false,true],proposals:2,sync:['Entreno','Descanso']});
  assert.equal(plan.mealSignature,signature('Descanso'));
});
test('La actualización de un menú sin gimnasio no añade consultas duplicadas',()=>{
  const {calls}=scenario('[]',[false,false],false);
  assert.deepEqual(calls,{allocation:[false,false],proposals:1,sync:['Entreno']});
});
test('La llamada directa sigue calculando el menú; una propuesta ausente explícita no lo recalcula',()=>{
  let count=0;
  const box=vm.createContext({s:{tasks:[]},plan:{items:[]},date,day:()=>date,
    proposedMealPlan:()=>{count++;return [];}});
  vm.runInContext(meals,box);
  vm.runInContext('syncMealSchedule(plan,date);syncMealSchedule(plan,date,undefined)',box);
  assert.equal(count,1);
});
