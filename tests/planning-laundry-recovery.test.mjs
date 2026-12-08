import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=readFileSync('js/planning.js','utf8');
const household=readFileSync('js/household-catalog.js','utf8');
// Se utiliza la función real de disponibilidad sin iniciar toda la aplicación.
const attendance=household.slice(household.indexOf('function laundryAttendanceSlot('),household.indexOf('function laundryStartAllowed('));
const date='2026-12-08';
function scenario(start,end,events=[],mode='air'){
  const task={id:'wash',name:'Poner lavadora',optionalKey:'poner-una-lavadora',optionalContext:'Valladolid',cat:'Casa',date,laundryStart:true,laundryDryingMode:mode};
  const item={id:'wash',taskId:'wash',status:'pending',kind:'window',from:start,to:end,duration:5,unscheduled:true};
  const plan={start,end,items:[item]};
  const box=vm.createContext({
    s:{tasks:[task],restSlots:{}}, date, plan,
    day:()=>date,nowMinutes:()=>start,dayPreferences:()=>({context:'Valladolid',priorities:[]}),
    googleBlocks:()=>events,recentDomesticRoom:()=>null,optionalChoices:()=>[],
    domesticAllowanceFilter:()=>()=>true,clusteredOpportunity:()=>null,isAutoWork:()=>false,
    isPetFeeding:()=>false,continuationBlocker:()=>false,laundryDependencies:{},
    routineConfig:()=>({microbreaks:false}),
  });
  vm.runInContext(source+'\n'+attendance,box);
  return {box,plan,item};
}
test('El relleno no recupera una lavadora cuando termina demasiado cerca del fin del día',()=>{
  const {box,item}=scenario(1140,1200);
  vm.runInContext('allocateDay(plan,plan.start,date,false)',box);
  assert.equal(item.unscheduled,true);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,true);
});
test('Una reserva posterior impide recuperar un lavado sin hueco de atención',()=>{
  const {box,item}=scenario(900,1030,[{start:960,end:1030}]);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,true);
});
test('La recuperación permite una lavadora cuando sí queda tiempo para atenderla',()=>{
  const {box,item}=scenario(900,1140);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(item.start,900);
});
test('Recuperación laboral conserva el límite de atención también en la secadora',()=>{
  const {box,item}=scenario(900,1080,[],'dryer');
  vm.runInContext('recoverWorkGaps=()=>{}; recoverWorkPriority(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,true);
});
