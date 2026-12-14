import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-01-02';
function fixture(context) {
  const box=vm.createContext({localStorage:{getItem:()=>null},alert:()=>{},date,
    googleEvents:()=>[],googleBlocks:()=>[]});
  for(const script of ['routines-state','dwelling-profiles','household-catalog','activities','outings'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  box.context=context;
  vm.runInContext("s.context=context;s.dayPreferences={[date]:{context,energy:'Media'}}",box);
  return {box,run:code=>JSON.parse(JSON.stringify(vm.runInContext(code,box)))};
}
test('Only automatic facial care is removed, with body care and hygiene retained',()=>{
  const {run}=fixture('Mataró');
  assert.ok(!run("baseRoutineSteps('shower',date)").some(x=>x[0]==='Cuidado facial'));
  assert.deepEqual(run("baseRoutineSteps('polecare',date)"),[['Crema corporal y desodorante',3]]);
  assert.ok(run("baseRoutineSteps('morning',date)").some(x=>x[0]==='Lavarme la cara'));
  const primary=fixture('Valladolid').run;
  assert.ok(primary("baseRoutineSteps('shower',date)").some(x=>x[0]==='Cuidado facial'));
  assert.equal(primary("baseRoutineSteps('polecare',date)").length,2);
});
test('Profiles preserve available hobbies, exclude unavailable materials and distinguish plant care',()=>{
  const {run}=fixture('Mataró');
  for(const key of ['montar-miniaturas','montar-puzzles','personalizar-mis-espacios','disenar-rincones-verdes'])
    assert.equal(run(`dwellingAutomaticActivityAllowed('Mataró', opportunityCatalog.find(x=>x[0]==='${key}'))`),false);
  for(const key of ['jugar-a-un-videojuego','leer-textos-en-catalan','aprender-sobre-mis-plantas','propagar-plantas'])
    assert.equal(run(`dwellingAutomaticActivityAllowed('Mataró', opportunityCatalog.find(x=>x[0]==='${key}'))`),true);
  assert.equal(run("dwellingPlantHobby('Mataró', ['revisar-el-estado-de-las-plantas','','Casa'])"),false);
  assert.equal(run("dwellingPlantHobby('Mataró', ['aprender-sobre-mis-plantas','','Hobbies'])"),true);
  assert.equal(run("dwellingPersonalLeisure('Mataró','jugar-a-un-videojuego')"),true);
  assert.equal(run("dwellingPersonalLeisure('De viaje','jugar-a-un-videojuego')"),false);
  assert.equal(run("dwellingAutomaticActivityAllowed('Valladolid',['montar-puzzles','','Hobbies'])"),true);
});
test('Available standalone care still respects pole timing',()=>{
  const {run}=fixture('Mataró');
  assert.equal(run("dwellingStandaloneCare('Mataró','lavarme-el-pelo')"),true);
  assert.equal(run("dwellingStandaloneCare('Mataró','hidratar-el-cuerpo')"),false);
  assert.equal(run("dwellingAutomaticActivityAllowed('Mataró',['aplicar-serum','','Salud'])"),false);
  assert.equal(run("dwellingAutomaticActivityAllowed('Mataró',['cuidar-piercing','','Salud'])"),false);
  assert.deepEqual(run("poleTaskBounds({optionalKey:'aplicar-mascarilla-capilar'},date,{leave:600,back:720})"),{latest:600});
  assert.deepEqual(run("poleTaskBounds({optionalKey:'maquillarme-ligeramente'},date,{leave:600,back:720})"),{earliest:1200});
  assert.deepEqual(fixture('Valladolid').run("poleTaskBounds({optionalKey:'aplicar-mascarilla-capilar'},date,{leave:600,back:720})"),{});
});
