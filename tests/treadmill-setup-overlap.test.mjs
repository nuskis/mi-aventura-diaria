import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('js/planning.js','utf8');
const date='2026-12-08';
function scenario(end=660,items=[],events=[],restSlots={},slots=[]){
  let count=0;
  const session={id:'session',treadmillSession:true,treadmillPhase:'setup',date};
  const plan={start:600,end,items,treadmillSlots:slots};
  const box=vm.createContext({
    s:{tasks:[session],restSlots},plan,date,
    day:()=>date,nowMinutes:()=>600,dayPreferences:()=>({context:'Valladolid',workToday:true}),
    googleBlocks:()=>events,routineConfig:()=>({microbreaks:false}),uid:()=>String(++count),
  });
  vm.runInContext(source,box);
  vm.runInContext('syncTreadmillMissions(plan,date)',box);
  return {box,plan,session,setup:plan.items.find(i=>i.name==='Colocar caminadora')};
}
test('La colocación pendiente no solapa una cita fija',()=>{
  const {setup}=scenario(660,[{id:'fixed',taskId:'fixed',kind:'fixed',status:'pending',start:600,end:630}]);
  assert.equal(setup.start,630);assert.equal(setup.end,633);assert.equal(setup.unscheduled,false);
});
test('La colocación pendiente respeta Google Calendar y descansos explícitos',()=>{
  const {setup}=scenario(660,[],[{start:600,end:620}],{[date+':620:640']:true});
  assert.equal(setup.start,640);assert.equal(setup.end,643);
});
test('Sin hueco real se conserva la misión sin programar',()=>{
  const {setup,session}=scenario(630,[],[{start:600,end:630}]);
  assert.equal(setup.unscheduled,true);assert.equal(session.treadmillPhase,'setup');
});
test('No se duplica una colocación que ya está en ejecución',()=>{
  const {box,plan,setup}=scenario();
  setup.run={started:600};
  vm.runInContext('syncTreadmillMissions(plan,date)',box);
  assert.equal(plan.items.length,1);assert.equal(setup.run.started,600);
});
