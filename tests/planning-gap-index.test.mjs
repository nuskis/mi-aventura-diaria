import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const source = readFileSync(new URL('../js/planning.js', import.meta.url), 'utf8');
const indexSource = source.slice(source.indexOf('function indexTasksById('), source.indexOf('// Recupera pendientes manuales'));
const clearSource = source.slice(source.indexOf('function clearAutoGaps('), source.indexOf('// Protege el descanso'));
// Referencia anterior: conserva la semántica de la primera coincidencia y cualquier dependencia.
function previous(state, plan) {
  const ids = new Set(plan.items.filter(i =>
    i.status === 'pending' && !i.run &&
    state.tasks.find(t => t.id === i.taskId)?.autoGap &&
    !state.tasks.find(t => t.id === i.taskId)?.continuation &&
    !state.tasks.find(t => t.id === i.taskId)?.carryContinuation &&
    !state.tasks.some(t => t.continuation?.after === i.taskId) &&
    !i.actualSteps?.length && !i.actualPauses?.length && !i.deferUntil &&
    !state.tasks.find(t => t.id === i.taskId)?.priority
  ).map(i => i.taskId));
  plan.items = plan.items.filter(i => !ids.has(i.taskId));
  state.tasks = state.tasks.filter(t => !ids.has(t.id));
}
function compare(history, count) {
  const tasks = Array.from({length:history}, (_,i)=>({id:'history-'+i,done:true}));
  const items = [];
  for(let i=0;i<count;i++){
    const id = 'today-'+i, task = {id,autoGap:true}, item = {taskId:id,status:'pending'};
    switch(i%12){
      case 1: task.continuation = {records:[]}; break;
      case 2: task.carryContinuation = true; break;
      case 3: task.priority = true; break;
      case 4: item.run = {}; break;
      case 5: item.status = 'done'; break;
      case 6: item.actualSteps = ['step']; break;
      case 7: item.actualPauses = [{}]; break;
      case 8: item.deferUntil = 900; break;
      case 9: tasks.push({id:'dependency-'+i,continuation:{after:id}}); break;
      case 10: task.autoGap = false; break;
      case 11: tasks.push({id,autoGap:false}); break;
    }
    tasks.push(task);items.push(item);
  }
  items.push({taskId:'missing',status:'pending'});
  const expected = structuredClone({s:{tasks},p:{items}});
  const actual = structuredClone({s:{tasks},p:{items}});
  let start=performance.now();
  previous(expected.s,expected.p);
  const oldMs=performance.now()-start;
  const context=vm.createContext(actual);
  vm.runInContext(indexSource+'\n'+clearSource,context);
  start=performance.now();
  vm.runInContext('clearAutoGaps(p,"2026-12-09")',context);
  const newMs=performance.now()-start;
  assert.equal(JSON.stringify(actual.s),JSON.stringify(expected.s));
  assert.equal(JSON.stringify(actual.p),JSON.stringify(expected.p));
  assert.equal(actual.s.tasks.filter(t=>t.id.startsWith('history-')).length,history);
  return {history,count,oldMs:Math.round(oldMs*100)/100,newMs:Math.round(newMs*100)/100};
}
for(const history of [0,1260,15330]){
  test('Limpiar huecos automáticos conserva exactamente las reglas con '+history+' tareas históricas',t=>{
    t.diagnostic(JSON.stringify(compare(history,48)));
  });
}


// Compara también el objetivo laboral omitido y el recorte de bloques de concentración.
test('Trabajo: se mantienen las duraciones, prioridades y omisiones con historial acumulado', () => {
  const historical = Array.from({length:15330},(_,i)=>({id:'h'+i,done:true}));
  const tasks = historical.concat([
    {id:'a',auto:true,mins:40},{id:'b',auto:true,mins:30},
    {id:'c',auto:true,mins:20},{id:'d',auto:true,mins:15},
    {id:'meeting',workMeeting:true,mins:20},{id:'e',auto:true,mins:30},
  ]);
  const items = [
    {taskId:'a',status:'done',start:480,end:520,duration:40},
    {taskId:'b',status:'pending',start:520,end:550,duration:30},
    {taskId:'c',status:'pending',start:550,end:570,duration:20},
    {taskId:'d',status:'skipped',start:570,end:585,duration:15},
    {taskId:'meeting',status:'done',start:590,end:610,duration:20},
    {taskId:'e',status:'pending',start:610,end:640,duration:30},
    {taskId:'missing',status:'pending',start:660,end:680,duration:20},
  ];
  const context = vm.createContext({s:{tasks},p:{items},isAutoWork:t=>!!t?.auto,
    isWorkMeeting:t=>!!t?.workMeeting,workTarget:()=>420});
  const extract = name => {
    const start=source.indexOf('function '+name+'(');
    const end=source.indexOf('\nfunction ',start+1);
    return source.slice(start,end);
  };
  vm.runInContext(indexSource+'\n'+['workTask','plannedWorkTarget','validateFocus20'].map(extract).join('\n'),context);
  assert.equal(vm.runInContext('plannedWorkTarget(p,"2026-12-09")',context),405);
  vm.runInContext('validateFocus20(p,"2026-12-09")',context);
  assert.equal(items[1].duration,10);
  assert.equal(items[1].end,530);
  assert.equal(items[2].duration,20); // El hueco liberado permite un bloque nuevo.
  assert.equal(items[5].duration,30);
  assert.equal(tasks.length,15336);
  assert.equal(items[3].duration,15);
});
