import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-01-02';
function fixture(context) {
  const box=vm.createContext({s:{tasks:[],plans:{},activityPrefs:{}},date,day:()=>date,
    dayPreferences:()=>({context,energy:'Media',priorities:[]}),
    weatherDay:()=>({rain:0,max:25}),googleBlocks:()=>[],esc:String,
    nowMinutes:()=>600});
  for (const script of ['dwelling-profiles','household-catalog','activities'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  return {box,run:code=>JSON.parse(JSON.stringify(vm.runInContext(code,box)))};
}
test('Collaboration allows basic tasks without importing Valladolid responsibilities',()=>{
  const {run}=fixture('Mataró');
  for(const key of ['hacer-la-cama-colaboracion','limpiar-el-inodoro','poner-una-lavadora','guardar-la-colada','limpiar-el-lavabo'])
    assert.equal(run(`collaborationActivityAllowed('Mataró', '${key}')`),true);
  for(const key of ['limpiar-el-arenero','limpiar-radiadores','organizar-el-armario','planchar-ropa-pendiente','vaciar-secadora','cambiar-las-sabanas','cambiar-las-toallas'])
    assert.equal(run(`collaborationActivityAllowed('Mataró', '${key}')`),false);
  assert.equal(run('domesticDailyAllowance(date)'),20);
  assert.equal(run("collaborationMinutes('Mataró','Baja')"),30);
  assert.equal(run("collaborationMinutes('Mataró','Alta')"),30);
  assert.equal(run("collaborationMinutes('Valladolid','Media')"),null);
});
test('Indoor rack only, no drying mode using a dryer, and no new wash before storing laundry',()=>{
  const {box,run}=fixture('Mataró');
  assert.equal(run('laundryRackRecommendation(date)'),'inside');
  assert.equal(run("laundryRackAvailable('Mataró','outside')"),false);
  assert.equal(run("laundryRackAvailable('Valladolid','outside')"),true);
  assert.equal(run("setLaundryDryingMode({optionalKey:'poner-una-lavadora',optionalContext:'Mataró',laundryType:'towels'},'dryer',true)"),false);
  assert.equal(run("setLaundryDryingMode({optionalKey:'poner-una-lavadora',optionalContext:'Mataró',laundryType:'towels'},'air',true)"),true);
  box.s.laundryRacks={'Mataró':{inside:false,outside:true}};
  assert.equal(run('laundryRackRecommendation(date)'),null);
  box.s.laundryRacks['Mataró'].inside=true;
  box.s.plans[date]={end:900,items:[]};
  const task="{optionalKey:'poner-una-lavadora',optionalContext:'Mataró',mins:10}";
  assert.equal(run(`laundryStartAllowed(${task},date,600)`),true);
  box.s.tasks.push({id:'wash',done:true,doneDate:date,optionalContext:'Mataró',optionalKey:'poner-una-lavadora',laundryDryingMode:'air'});
  assert.equal(run(`laundryStartAllowed(${task},date,600)`),false);
  assert.equal(run('laundryNextPhase(laundryState(date))'),'tender-la-ropa');
});
test('Automatic collaboration excludes personal laundry and active cycle followups',()=>{
  const {run}=fixture('Mataró');
  for(const key of ['sacar-la-basura','hacer-la-cama-colaboracion'])
    assert.equal(run(`countsDomesticAllowance(opportunityCatalog.find(x=>x[0]==='${key}'),date)`),true);
  for(const key of ['poner-una-lavadora','tender-la-ropa'])
    assert.equal(run(`countsDomesticAllowance(opportunityCatalog.find(x=>x[0]==='${key}'),date)`),false);
});


for(const context of ['Valladolid','Mataró']) test(context+' con energía baja descuenta tiempo efectivo y reservas sin margen extra',()=>{
  const {box,run}=fixture(context);
  const extra=['limpiar-el-lavabo','Lavabo','Casa',10];
  const care=['limpiar-el-arenero','Arenero','Casa',10];
  Object.assign(box,{dayPreferences:()=>({context,energy:'Baja'}),datePlus:()=>'',pauseMinutes:()=>5,
    baseActivityCatalog:()=>[extra,care],domesticAdjacentPredecessor:()=>true,
    plan:{items:[{taskId:1,status:'done',start:500,end:520},{taskId:2,status:'pending',duration:10},
      {taskId:3,status:'done',duration:10},{taskId:1,status:'skipped',duration:10}]},care});
  box.s.tasks=[1,2,3].map(id=>({id,optionalKey:id===3?care[0]:extra[0]}));
  assert.equal(run('domesticUsedMinutes(plan,date)'),25);
  assert.equal(run("domesticAllowanceFilter(date,plan,600)(['x','','Casa',5])"),true);
  assert.equal(run("domesticAllowanceFilter(date,plan,600)(['x','','Casa',6])"),false);
  assert.equal(run("domesticAllowanceFilter(date,{items:[]},600)(['x','','Casa',16])"),false);
  assert.equal(run('domesticAllowanceFilter(date,plan,600)(care)'),true);
});
