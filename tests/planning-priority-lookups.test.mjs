import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=readFileSync('js/planning.js','utf8');
const date='2026-12-08';
function scenario(){
  const tasks=[
    {id:'ordinary',cat:'Hobbies',date},
    {id:'home1',cat:'Casa',date,optionalKey:'ordenar'},
    {id:'home2',cat:'Casa',date,optionalKey:'limpiar'},
    {id:'health',cat:'Salud',date,optionalKey:'cuidarme'},
    {id:'manual',cat:'Hobbies',date,priority:true},
    {id:'morning',routineKey:'routine:'+date+':morning',cat:'Organización',date},
    {id:'next',continuation:{after:'ordinary'},date},
    {id:'health',cat:'Casa',date}, // La primera coincidencia es la válida.
  ];
  const items=tasks.slice(0,6).map(t=>({id:t.id,taskId:t.id,kind:'window',duration:10}));
  const box=vm.createContext({s:{tasks},items,date,day:()=>date,dayPreferences:()=>({priorities:['Salud']}),
    isAutoWork:()=>false,isPetFeeding:()=>false});
  vm.runInContext(source,box);
  return box;
}
const run=(box,code)=>JSON.parse(JSON.stringify(vm.runInContext(code,box)));
test('El orden optimizado conserva las prioridades, desempates y orden estable',()=>{
  const box=scenario();
  assert.deepEqual(run(box,'sortPlanningItems(items,date).map(i=>i.id)'),
    run(box,'items.slice().sort((a,b)=>comparePlanningPriority(a,b,date)).map(i=>i.id)'));
  assert.deepEqual(run(box,'sortPlanningItems(items,date).map(i=>i.id)'),['morning','manual','ordinary','health','home1','home2']);
});
test('La ordenación calcula una sola prioridad por misión y no cambia el array original',()=>{
  const box=scenario();
  const actual=run(box,`let calls=0; const original=planningPriority;
    planningPriority=i=>{calls++;return original(i);};
    const sorted=sortPlanningItems(items,date);
    ({calls,original:items.map(i=>i.id),sorted:sorted.map(i=>i.id)})`);
  assert.equal(actual.calls,6);
  assert.deepEqual(actual.original,['ordinary','home1','home2','health','manual','morning']);
});
test('Una nueva ordenación recoge los cambios de prioridad y no reutiliza un índice obsoleto',()=>{
  const box=scenario();
  run(box,'sortPlanningItems(items,date)');
  const actual=run(box,"s.tasks[1].priority=true;sortPlanningItems(items,date).map(i=>i.id)");
  assert.deepEqual(actual,run(box,'items.slice().sort((a,b)=>comparePlanningPriority(a,b,date)).map(i=>i.id)'));
  assert.ok(actual.indexOf('home1')<actual.indexOf('ordinary'));
});
