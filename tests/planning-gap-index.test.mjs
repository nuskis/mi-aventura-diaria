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
