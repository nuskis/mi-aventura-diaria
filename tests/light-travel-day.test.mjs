import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-12-10';
function fixture(events=[{date,name:'Vuelo a Barcelona',start:600,end:690,busy:true,type:'fromGmail'}]){
  const s={tasks:[],plans:{},routineConfig:{petMeals:true}};
  const box=vm.createContext({fixtureState:s,date,localStorage:{getItem:()=>null},nowMinutes:()=>420,
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    googleEvents:d=>events.filter(e=>e.date===d),googleBlocks:d=>events.filter(e=>e.date===d&&e.busy!==false),
    googleIsWork:e=>!!e.work,googleOutingKey:()=> 'google:flight',googleOutingPreferenceKey:()=> 'google:flight',
    isAutoWork:()=>false});
  for(const name of ['outings','meal-schedule','routines-state'])vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  vm.runInContext("s=fixtureState;routineDuration=()=>15;trainingExpected=()=>true;parseClock=()=>1320;",box);
  box.preferences={context:'Valladolid',energy:'Media',training:'Sí',end:'22:00',gymMins:90,gymOut:20,gymBack:20,gymDress:10,gymFrom:'07:00',gymTo:'09:00'};
  return {s,box,keys:()=>JSON.parse(JSON.stringify(vm.runInContext('routineTemplates(date,preferences).map(x=>x[0])',box)))};
}
test('Travel day reduces only dispensable automatic routines',()=>{
  const f=fixture();const keys=f.keys();
  for(const key of ['tidy','finance','social'])assert.ok(!keys.includes(key),key);
  for(const key of ['morning','teeth','gym','shower','pet0','pet1','pet2','kitchen','prebreakfast','postbreakfast','lunch','dinner','night','read','personal'])assert.ok(keys.includes(key),key);
  const normal=fixture([]).keys();
  for(const key of ['tidy','finance','social'])assert.ok(normal.includes(key),key);
});
test('Selected or started routines survive the lighter travel day',()=>{
  const f=fixture();
  f.s.tasks.push({id:'finance',routineKey:'routine:'+date+':finance',priority:true},
    {id:'tidy',routineKey:'routine:'+date+':tidy'});
  f.s.plans[date]={items:[{taskId:'tidy',status:'pending',run:{started:500}}]};
  assert.ok(f.keys().includes('finance'));assert.ok(f.keys().includes('tidy'));
  assert.ok(!f.keys().includes('social'));
});
test('Travel-day recognition requires a busy personal flight or train',()=>{
  for(const changes of [{busy:false},{work:true},{name:'Reunión'},{allDay:true}]){
    const f=fixture([{date,name:'Vuelo a Barcelona',start:600,end:690,busy:true,type:'fromGmail',...changes}]);
    assert.equal(vm.runInContext('lightTravelDay(date)',f.box),false);
  }
  assert.equal(vm.runInContext('lightTravelDay(date)',fixture().box),true);
});
test('Automatically filled gaps retain essential animal care but exclude extra learning and cleaning',()=>{
  const f=fixture();
  for(const key of ['limpiar-el-arenero','revisar-comida-y-agua-de-los-animales','fregar-los-platos'])
    assert.equal(vm.runInContext('travelEssentialActivity('+JSON.stringify([key])+')',f.box),true);
  for(const key of ['aprender-odoo-studio','aspirar-el-dormitorio','poner-una-lavadora','montar-puzzles'])
    assert.equal(vm.runInContext('travelEssentialActivity('+JSON.stringify([key])+')',f.box),false);
});
