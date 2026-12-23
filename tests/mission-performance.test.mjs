import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const date = '2026-12-08';
const context = 'Valladolid';
function environment(state) {
  const box = vm.createContext({
    s: state, day: () => date,
    datePlus: (source, offset) => new Date(Date.parse(source+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10),
    dayPreferences: () => ({ context, energy: 'Media', priorities: [] }),
    netSpans: (start, end) => [[start, end]],
    pauseMinutes: () => 0,
    learnedStepMinutes: samples => samples.join(','),
  });
  for (const file of ['household-catalog', 'activities']) {
    vm.runInContext(readFileSync(new URL('../js/' + file + '.js', import.meta.url), 'utf8'), box);
  }
  return box;
}

test('El índice temporal conserva coincidencias por nombre, clave, fecha, ubicación y alias de colada', () => {
  const s = {tasks: [
    {id:'1', name:'Limpiar', optionalKey:'clean', done:true, doneDate:'2026-12-01', optionalContext:'Valladolid'},
    {id:'2', name:'LIMPIAR', optionalKey:'old', done:true, doneDate:'2026-12-03'},
    {id:'3', name:'Limpiar', optionalKey:'clean', done:true, doneDate:'2026-12-05', optionalContext:'Mataró'},
    {id:'4', name:'Limpiar', optionalKey:'clean', done:true, doneDate:'2026-12-09'},
    {id:'5', name:'Limpiar', optionalKey:'clean', done:false, doneDate:'2026-12-08'},
    {id:'6', name:'Colada', optionalKey:'guardar-la-colada', leisureKey:'second-key', done:true, doneDate:'2026-12-07'},
  ]};
  const box = environment(s);
  const x = [['clean','Limpiar','Casa'],['clean','Limpiar','Ocio'],['guardar-ropa-en-el-armario','Guardar ropa','Casa'],['unknown','Nada','Casa'],['second-key','Otro nombre','Ocio']];
  box.activities = x;
  const old = vm.runInContext('activities.map(x => opportunityLast(x, day()))', box);
  const indexed = vm.runInContext('withOpportunityHistory(day(), () => activities.map(x => opportunityLast(x, day())))', box);
  assert.deepEqual(Array.from(indexed), Array.from(old));
  assert.deepEqual(Array.from(indexed), ['2026-12-03','2026-12-05','2026-12-07',undefined,'2026-12-07']);
  s.tasks[4].done = true;
  assert.equal(vm.runInContext('withOpportunityHistory(day(), () => opportunityLast(activities[0], day()))', box), date);
  assert.throws(() => vm.runInContext('withOpportunityHistory(day(), () => { throw Error("test"); })', box));
  assert.equal(vm.runInContext('opportunityHistoryScope', box), null);
});

test('El aprendizaje agrupado respeta orden reciente, ubicación, duplicados y muestras incompletas', () => {
  const s = {tasks: [], plans: {}};
  const add = (id, key, day, minutes, location='Valladolid', outcome) => {
    s.tasks.push({id, name:key, optionalKey:key, done:true, doneDate:day, optionalContext:location});
    (s.plans[day] ??= {items:[]}).items.push({taskId:id,status:'done',actualSteps:[{start:0,end:minutes,outcome}]});
  };
  add('a','clean','2026-12-02',8);
  add('b','clean','2026-12-04',9);
  add('c','other','2026-12-04',11);
  add('d','clean','2026-12-05',12,'Mataró');
  add('e','clean','2026-12-06',15,'Valladolid','skipped');
  add('f','clean',date,20);
  s.plans['2026-12-04'].items.push({...s.plans['2026-12-04'].items[0]});
  const box = environment(s);
  assert.equal(vm.runInContext('learnedActivityMinutes("clean",10,day())',box),'9,8');
  assert.equal(vm.runInContext('learnedActivityMinutes("other",10,day())',box),'11');
  assert.equal(vm.runInContext('learnedActivityMinutes("none",10,day())',box),'');
});

test('El filtro de presupuesto conserva los minutos efectivos y se renueva en cada tanda', () => {
  const s = {tasks:[{id:'a',optionalKey:'cocina-clean-skirting'}],plans:{}};
  const box = environment(s);
  box.plan = {items:[{taskId:'a',status:'done',start:10,end:40,duration:40}]};
  box.choices = [['x','X','Casa',15,'periodic',3],['y','Y','Casa',16,'periodic',3],['z','Z','Ocio',60,'periodic',3]];
  assert.deepEqual(Array.from(vm.runInContext('choices.filter(domesticAllowanceFilter(day(),plan)).map(x=>x[0])',box)),['x','z']);
  box.plan.items[0].end=45;
  assert.deepEqual(Array.from(vm.runInContext('choices.filter(domesticAllowanceFilter(day(),plan)).map(x=>x[0])',box)),['z']);
});
