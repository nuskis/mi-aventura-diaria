import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=readFileSync('js/planning.js','utf8');
const date='2026-12-08';
function scenario(sheetsStatus='skipped',active=false){
  const morning={id:'morning',taskId:'morning',status:'pending',kind:'window',from:650,to:720,start:650,end:660,duration:10,bedMakingCovered:true,...(active?{run:{started:650}}:{})};
  const sheets={id:'sheets',taskId:'sheets',status:sheetsStatus,kind:'window',start:700,end:720,from:700,to:720,duration:20,unscheduled:false};
  const plan={start:650,end:750,items:[morning,sheets]};
  const box=vm.createContext({
    s:{tasks:[{id:'morning',name:'Rutina de mañana',routineKey:'routine:'+date+':morning',date},
      {id:'sheets',name:'Cambiar las sábanas',date}],restSlots:{}},plan,date,
    day:()=>date,nowMinutes:()=>650,dayPreferences:()=>({priorities:[]}),
    googleBlocks:()=>[{start:660,end:690}],isAutoWork:()=>false,isPetFeeding:()=>false,
    continuationBlocker:()=>false,laundryDependencies:{},
    executionSteps:item=>[{name:'Vestirme',mins:10},...(!item.bedMakingCovered?[{name:'Hacer la cama',mins:5}]:[])],
  });
  vm.runInContext(source,box);
  return {box,plan,morning};
}
test('Restaurar hacer la cama antes de asignar evita invadir una cita',()=>{
  const {box,morning}=scenario();
  vm.runInContext('restoreBedMakingDuration(plan,date);allocateDay(plan,650,date,false);syncBedMaking(plan,date)',box);
  assert.equal(morning.bedMakingCovered,false);
  assert.equal(morning.duration,15);
  assert.equal(morning.start,690);
  assert.equal(morning.end,705);
  assert.equal(morning.unscheduled,false);
});
test('Si se cambian las sábanas se conserva la reducción sin ampliar el bloque asignado',()=>{
  const {box,plan,morning}=scenario('done');
  Object.assign(plan.items[1],{start:720,end:740});
  vm.runInContext('restoreBedMakingDuration(plan,date);allocateDay(plan,650,date,false);syncBedMaking(plan,date)',box);
  assert.equal(morning.bedMakingCovered,true);
  assert.equal(morning.duration,10);
  assert.equal(morning.unscheduled,false);
  assert.equal(morning.start,690);
  assert.equal(morning.end,700);
});
test('No modifica la duración ni los pasos de una rutina en ejecución',()=>{
  const {box,morning}=scenario('skipped',true);
  vm.runInContext('restoreBedMakingDuration(plan,date);syncBedMaking(plan,date)',box);
  assert.equal(morning.bedMakingCovered,true);
  assert.equal(morning.duration,10);
  assert.equal(morning.run.started,650);
});
