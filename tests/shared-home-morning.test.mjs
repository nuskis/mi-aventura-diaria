import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date = '2026-01-02';
function fixture(context) {
  const box = vm.createContext({localStorage:{getItem:()=>null},alert:()=>{},date});
  for (const script of ['routines-state','dwelling-profiles','household-catalog','activities'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  box.context = context;
  vm.runInContext("s.context = context; s.dayPreferences = {[date]:{context}}",box);
  return code => JSON.parse(JSON.stringify(vm.runInContext(code,box)));
}

test('Morning collaboration avoids bed, restricts ventilation and keeps closure', () => {
  const run = fixture('Mataró');
  const steps = run("baseRoutineSteps('morning',date)");
  assert.ok(!steps.some(x=>x[0]==='Hacer la cama'));
  assert.ok(steps.some(x=>x[0]==='Abrir ventanas para ventilar estancias libres'));
  assert.ok(steps.some(x=>x[0]==='Cerrar ventanas abiertas'));
  assert.ok(steps.some(x=>x[0]==='Abrir persianas de estancias libres'));
  assert.ok(!steps.some(x=>x[0].includes('animales')));
  const bed = run("opportunityCatalog.find(x=>x[0]==='hacer-la-cama-colaboracion')");
  assert.deepEqual(bed.slice(2),['Casa',3,'optional',0]);
  assert.equal(run("activityTime(opportunityCatalog.find(x=>x[0]==='hacer-la-cama-colaboracion'))"),'day');
});

test('Valladolid and travel keep their prior morning steps', () => {
  for (const context of ['Valladolid','De viaje','Otro']) {
    const run = fixture(context);
    const steps = run("baseRoutineSteps('morning',date)");
    assert.ok(steps.some(x=>x[0]==='Hacer la cama'));
    assert.ok(steps.some(x=>x[0]==='Abrir ventanas para ventilar'));
    assert.ok(steps.some(x=>x[0]==='Cerrar ventanas'));
    assert.equal(run("isCollaborativeDwelling(context)"),false);
  }
});
