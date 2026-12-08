import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-12-08';
const oldDate='2026-12-07';
const routines=readFileSync('js/routines-state.js','utf8');
const planning=readFileSync('js/planning.js','utf8');
const eligible=routines.slice(routines.indexOf('function eligibleTask('),routines.indexOf('\nfunction ',routines.indexOf('function eligibleTask(')+1));
function scenario(){
  const tasks=Array.from({length:30},(_,i)=>({id:'wash'+i,name:'Poner una lavadora',cat:'Casa',date:oldDate,mins:5,kind:'window',from:480,to:1200,optionalKey:'poner-una-lavadora',optionalContext:'Valladolid',laundryStart:true,priority:true,done:false}));
  const historical={items:tasks.map(t=>({taskId:t.id,status:'skipped'}))};
  const plan={start:420,end:1320,items:[]};
  const box=vm.createContext({s:{tasks,plans:{[oldDate]:historical,[date]:plan}},date,plan,
    day:()=>date,dayPreferences:()=>({context:'Valladolid'}),optionalActivityHidden:()=>false,laundryState:()=>null,laundryClothingEstimate:()=>3,uid:()=> 'new'});
  vm.runInContext(planning+'\n'+eligible,box);
  return {box,tasks,plan,historical};
}
test('Las propuestas antiguas de colada no entran directamente en la jornada actual',()=>{
  const {box}=scenario();
  assert.equal(vm.runInContext('s.tasks.filter(t=>eligibleTask(t,date)).length',box),0);
});
test('El ciclo de colada recupera una sola propuesta y conserva los registros omitidos',()=>{
  const {box,tasks,plan,historical}=scenario();
  vm.runInContext('syncLaundryStart(plan,date);syncLaundryStart(plan,date)',box);
  assert.equal(plan.items.length,1);
  assert.equal(tasks.length,30);
  assert.equal(tasks[0].date,date);
  assert.equal(historical.items.length,30);
  assert.equal(historical.items.every(i=>i.status==='skipped'),true);
});
test('Las misiones de hoy y las continuaciones explícitas conservan su elegibilidad',()=>{
  const {box,tasks}=scenario();
  tasks[0].date=date;
  tasks[1].continuation={};
  tasks[2].laundryStart=false;tasks[2].laundryFollowup=true;tasks[2].optionalKey='tender-la-ropa';
  assert.equal(vm.runInContext('eligibleTask(s.tasks[0],date)',box),true);
  assert.equal(vm.runInContext('eligibleTask(s.tasks[1],date)',box),true);
  assert.equal(vm.runInContext('Boolean(eligibleTask(s.tasks[2],date))',box),false);
});
