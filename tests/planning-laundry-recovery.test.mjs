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
    nextDomesticWindow: (date, minute, end) => end,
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

test('Una actividad posterior no ocupa la atención reservada de una lavadora prioritaria',()=>{
  const {box,plan,item}=scenario(900,1020);
  vm.runInContext(`
    s.tasks[0].priority=true;
    s.tasks.push({id:'read',name:'Leer',date,cat:'Hobbies',routineKey:'routine:'+date+':read'});
    plan.items.push({id:'read',taskId:'read',status:'pending',kind:'window',from:905,to:1020,duration:115});
    allocateDay(plan,plan.start,date,false);
  `,box);
  assert.equal(item.unscheduled,false);
  assert.equal(plan.items[1].unscheduled,true);
  assert.equal(vm.runInContext('plannedLaundryAttendance(plan,date)[0].window!==null',box),true);
});
test('Una lavadora recuperada protege su atención frente a las misiones posteriores del mismo relleno',()=>{
  const {box,plan,item}=scenario(900,1020);
  vm.runInContext(`
    s.tasks[0].priority=true;
    s.tasks.push({id:'read',name:'Leer',date,cat:'Hobbies',routineKey:'routine:'+date+':read'});
    plan.items.push({id:'read',taskId:'read',status:'pending',kind:'window',from:905,to:1020,duration:115,unscheduled:true});
    fillIndexedAutoGaps(plan,date,plan.start);
  `,box);
  assert.equal(item.unscheduled,false);
  assert.equal(plan.items[1].unscheduled,true);
  assert.equal(vm.runInContext('plannedLaundryAttendance(plan,date)[0].window!==null',box),true);
});
test('La validación final conserva pendiente el lavado si otra reserva ocupa su atención',()=>{
  const {box,plan,item}=scenario(900,1020);
  Object.assign(item,{start:900,end:905,unscheduled:false});
  plan.items.push({id:'fixed',taskId:'fixed',status:'pending',kind:'fixed',start:960,end:1020});
  vm.runInContext('validatePlannedLaundryAttendance(plan,date)',box);
  assert.equal(item.unscheduled,true);
  assert.equal(plan.items[1].unscheduled,undefined);
});
test('Una lavadora iniciada no se desprograma ni se altera al validar',()=>{
  const {box,item}=scenario(900,905);
  const run={started:900,index:0};
  Object.assign(item,{start:900,end:905,unscheduled:false,run});
  vm.runInContext('validatePlannedLaundryAttendance(plan,date)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(item.run,run);
});
