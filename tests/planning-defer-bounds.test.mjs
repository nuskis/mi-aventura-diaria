import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date = '2026-12-08';
const source = readFileSync('js/planning.js', 'utf8');
function scenario(tasks, items, blocks = [], planOptions = {}) {
  const box = vm.createContext({
    s: {tasks, restSlots: {}},
    day: () => date, nowMinutes: () => 720,
    googleBlocks: () => blocks, dayPreferences: () => ({priorities: []}),
    isAutoWork: task => Boolean(task?.workFlexible), isPetFeeding: item => Boolean(item?.pet),
    continuationBlocker: () => false, laundryDependencies: {}, date,
    plan: {start: 720, end: 1320, items, ...planOptions},
  });
  vm.runInContext(source, box);
  vm.runInContext('allocateDay(plan, 720, date, false)', box);
  return items;
}
function meal(prepDefer, mealDefer, blocks = [], to = 900) {
  const tasks = [
    {id:'meal',name:'Comida',routineKey:'routine:'+date+':lunch',date},
    {id:'prep',name:'Preparar comida',mealPreparationFor:'meal',date},
  ];
  const items = [
    {id:'meal',taskId:'meal',status:'pending',kind:'window',from:780,to,duration:20,deferUntil:mealDefer},
    {id:'prep',taskId:'prep',status:'pending',kind:'window',from:0,to,duration:15,deferUntil:prepDefer},
  ];
  return scenario(tasks,items,blocks);
}
function assertMeal(items, prepStart, mealStart, unscheduled = false) {
  const [food,prep] = items;
  assert.equal(prep.start,prepStart);
  assert.equal(prep.end,mealStart);
  assert.equal(food.start,mealStart);
  assert.equal(food.end,mealStart+20);
  assert.equal(prep.unscheduled,unscheduled);
  assert.equal(food.unscheduled,unscheduled);
}
test('Aplazar la preparación retrasa también la comida y mantiene la continuidad',()=>{
  assertMeal(meal(825,0),825,840);
});
test('Aplazar la comida permite preparar justo antes, incluso al comienzo de la franja',()=>{
  assertMeal(meal(0,800),785,800);
  assertMeal(meal(0,780),765,780);
});
test('Aplazar ambas fases conserva la cita y encuentra el primer bloque válido',()=>{
  assertMeal(meal(800,830,[{start:825,end:840}]),840,855);
});
test('Si no cabe la preparación aplazada, ambas fases quedan pendientes sin hueco',()=>{
  assertMeal(meal(880,0),880,895,true);
});
test('El aplazamiento individual de trabajo no adelanta el aplazamiento de la jornada',()=>{
  const tasks=[{id:'work',date,workFlexible:true,workPause:5}];
  const [work]=scenario(tasks,[{id:'work',taskId:'work',status:'pending',kind:'window',from:720,to:1000,duration:30,deferUntil:750}],[],{deferWorkUntil:840});
  assert.equal(work.start,840);
  assert.equal(work.unscheduled,false);
});
test('Sin aplazamientos se conserva la asignación habitual de preparación y comida',()=>{
  assertMeal(meal(0,0),765,780);
});
