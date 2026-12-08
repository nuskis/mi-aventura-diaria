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

test('Una misión recuperada no consume el único margen de atención de una lavadora prevista',()=>{
  const {box,plan,item}=scenario(900,1030);
  item.start=900;item.end=905;item.unscheduled=false;item.to=905;
  const other={id:'other',taskId:'other',status:'pending',kind:'window',from:965,to:1030,duration:65,unscheduled:true};
  box.s.tasks.push({id:'other',name:'Misión flexible',cat:'Casa',date});
  plan.items.push(other);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(other.unscheduled,true);
});
test('Una cita o tarea ya reservada que ocupa todo el margen deja el lavado sin hueco',()=>{
  const {box,plan,item}=scenario(900,1030);
  item.start=900;item.end=905;item.unscheduled=false;item.to=905;
  const other={id:'other',taskId:'other',status:'pending',kind:'fixed',start:965,end:1030,duration:65,unscheduled:false};
  box.s.tasks.push({id:'other',name:'Compromiso',cat:'Organización',date});
  plan.items.push(other);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,true);
  assert.equal(other.unscheduled,false);
});
test('El margen protegido admite otras tareas cortas si todavía queda tiempo para atender la colada',()=>{
  const {box,plan,item}=scenario(900,1030);
  item.start=900;item.end=905;item.unscheduled=false;item.to=905;
  const other={id:'other',taskId:'other',status:'pending',kind:'window',from:965,to:1030,duration:20,unscheduled:true};
  box.s.tasks.push({id:'other',name:'Misión flexible',cat:'Casa',date});
  plan.items.push(other);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(other.unscheduled,false);
});
test('El margen también queda protegido si el lavado se recupera durante el relleno',()=>{
  const {box,plan,item}=scenario(900,1030);
  item.to=905;
  box.s.tasks[0].priority=true;
  const other={id:'other',taskId:'other',status:'pending',kind:'window',from:965,to:1030,duration:65,unscheduled:true};
  box.s.tasks.push({id:'other',name:'Misión flexible',cat:'Casa',date,optionalKey:'test-long-task'});
  plan.items.push(other);
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(other.unscheduled,true);
});

test('Una propuesta automática no llena el único margen de atención',()=>{
  const {box,plan,item}=scenario(900,1030,[{start:905,end:965}]);
  item.start=900;item.end=905;item.unscheduled=false;item.to=905;
  box.optionalChoices=()=>[['long-task','Actividad larga','Hobbies',65,'optional',0]];
  vm.runInContext('fillIndexedAutoGaps(plan,date,plan.start)',box);
  assert.equal(item.unscheduled,false);
  assert.equal(plan.items.length,1);
});
