import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-12-10';
function fixture({start=750,end=1050,recipeName='Manzana y frutos secos',busy=true,prep=false}={}){
  const flight={name:'Vuelo a Barcelona',start,end,date,busy,type:'fromGmail'};
  const task={id:'meal',name:'Comida',date,routineKey:'routine:'+date+':lunch',kind:'window',from:780,to:900,mins:30};
  const item={id:'meal',taskId:'meal',status:'pending',kind:'window',from:780,to:900,duration:30,unscheduled:true,mealRecipe:recipeName};
  const plan={start:420,end:1320,items:[item]};
  const s={tasks:[task],plans:{[date]:plan},outingPreferences:{'google:flight':{outbound:30,travel:{arrivalMargin:30}}}};
  let id=0;
  const box=vm.createContext({s,plan,date,task,item,day:()=>date,nowMinutes:()=>480,uid:()=>'prep-'+(++id),
    googleEvents:d=>d===date?[flight]:[],googleBlocks:d=>d===date&&busy?[flight]:[],googleIsWork:()=>false,
    googleOutingKey:()=> 'google:flight',googleOutingPreferenceKey:()=> 'google:flight',
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    planItem:t=>({id:t.id,taskId:t.id,name:t.name,duration:t.mins,status:'pending',kind:t.kind,from:t.from,to:t.to}),
    protectedWorkGap:(p,d,a,b)=>a,treadmillReservedBlocks:()=>[],laundryAttentionBlocks:()=>[],
    esc:String});
  for(const name of ['outings','recipes','meal-schedule'])vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  if(prep){
    const t={id:'existing',date,name:'Preparar · '+recipeName,mealPreparationFor:'meal',kind:'window',mins:15,done:false};
    s.tasks.push(t);plan.items.push({id:t.id,taskId:t.id,name:t.name,status:'pending',duration:15,unscheduled:true});
  }
  return {s,plan,task,item,box,adapt:()=>vm.runInContext("adaptTravelMealWindow(item,task,'lunch',findRecipeByTitle(item.mealRecipe),plan,travelMealBlocks(date))",box),
    pack:()=>vm.runInContext('fitTravelMealPacking(plan,date,480)',box)};
}
test('Travel meals keep the original window when enough time remains',()=>{
  const f=fixture({start:850,end:920});f.adapt();
  // Departure at 790 leaves only ten minutes; an earlier land-based slot is offered.
  assert.equal(f.item.from,720);assert.equal(f.item.to,960);
  const g=fixture({start:1000,end:1100});g.adapt();
  assert.equal(g.item.from,780);assert.equal(g.item.to,900);
});
test('A long trip reuses the selected recipe and adds only one preparation before departure',()=>{
  const f=fixture();f.adapt();f.pack();f.pack();
  assert.equal(f.s.tasks.length,2);
  const p=f.plan.items.find(i=>i.taskId!=='meal');
  assert.equal(p.duration,5);assert.equal(p.end,690);assert.equal(p.unscheduled,false);
  assert.match(p.travelMealNotice,/Preparar para llevar/);
  assert.equal(f.item.mealRecipe,'Manzana y frutos secos');
  assert.equal(f.item.unscheduled,true);
  assert.match(f.item.travelMealNotice,/Para llevar/);
});
test('Existing cooking preparation is reused rather than duplicated',()=>{
  const f=fixture({recipeName:'Lubina con patatas y tomate',prep:true});f.pack();
  assert.equal(f.s.tasks.length,2);assert.equal(f.plan.items[1].taskId,'existing');
  assert.ok(f.plan.items[1].end<=690);
  assert.match(f.plan.items[1].travelMealNotice,/conservar/);
});
test('An already scheduled meal or informational travel does not generate packing',()=>{
  const f=fixture();f.item.unscheduled=false;f.pack();assert.equal(f.s.tasks.length,1);
  const g=fixture({busy:false});g.adapt();g.pack();
  assert.equal(g.s.tasks.length,1);assert.equal(g.item.from,780);
});
test('No space before departure gives a warning, not an overlapping task',()=>{
  const f=fixture({start:540,end:1050});f.pack();
  assert.equal(f.s.tasks.length,1);assert.match(f.item.travelMealNotice,/No queda hueco/);
});
test('A preparation that is underway is not rescheduled',()=>{
  const f=fixture({prep:true});f.plan.items[1].run={started:500};f.pack();
  assert.equal(f.s.tasks.length,2);assert.equal(f.plan.items[1].unscheduled,true);
});
