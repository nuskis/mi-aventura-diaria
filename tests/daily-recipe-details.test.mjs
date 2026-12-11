import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-09';
function scenario(training=false){
  const box=vm.createContext({
    s:{tasks:[],plans:{},mealPlanLength:1},
    day:()=>date,datePlus:(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),
    dayPreferences:()=>({}),trainingExpected:()=>training,
    shoppingProductKey:name=>name.toLowerCase(),esc:String,spanishDate:String,
  });
  for(const name of ['recipes','weekly-recipes','meal-plan','meal-schedule'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  return box;
}
const run=(box,code)=>JSON.parse(JSON.stringify(vm.runInContext(code,box)));
test('Todas las recetas disponibles tienen cantidades y pasos visibles en la ficha diaria',()=>{
  const box=scenario();
  assert.equal(run(box,`Object.values(recipesByMoment).flat().every(r=>r[3].length>0 &&
    r[3].every(([product,amount])=>product && typeof amount==='string' && amount.trim()) &&
    r[4].length>0 && scheduledMealIngredients({mealRecipe:r[0]}).includes('<ol>') &&
    scheduledMealIngredients({mealRecipe:r[0]}).includes('Preparación'))`),true);
});
test('Las opciones semanales conservan sus índices previos y las tostadas guardadas conservan su plato',()=>{
  const box=scenario();
  assert.deepEqual(run(box,'weeklyRecipes.map(e=>e.index)'),[4,4,4,4,4,5,5,2]);
  assert.equal(run(box,'recipesByMoment.dinner[2][0]'),'Tostadas de salmón ahumado y queso fresco');
  assert.equal(run(box,'recipesByMoment.dinner[2][3].some(([name])=>name==="Queso fresco de Burgos")'),true);
  assert.equal(run(box,'recipesByMoment.dinner.at(-1)[0]'),'Tostadas de jamón serrano y salmón ahumado');
});
test('La selección automática prioriza las fichas de referencia y conserva elecciones expresas',()=>{
  for(const training of [true,false]){
    const box=scenario(training);
    assert.equal(run(box,`proposedMealPlan()[0].meals.filter(m=>['before','after','breakfast','lunch','dinner'].includes(m.moment))
      .every(m=>m.selected.recipe[5].startsWith('Referencia 1.0'))`),true);
    vm.runInContext(`s.mealPlan={[day()]:{meals:{lunch:3,dinner:2}}}`,box);
    assert.deepEqual(run(box,`proposedMealPlan()[0].meals.filter(m=>['lunch','dinner'].includes(m.moment)).map(m=>m.selected.index)`),[3,2]);
  }
});
test('Las cantidades de referencia se muestran en la preparación y en la comida',()=>{
  const box=scenario();
  vm.runInContext(`s.tasks.push({id:'prep',mealPreparationFor:'meal'})`,box);
  const title='Lubina con patatas y tomate';
  const meal=run(box,`scheduledMealIngredients({mealRecipe:${JSON.stringify(title)}})`);
  const preparation=run(box,`scheduledMealIngredients({taskId:'prep',name:${JSON.stringify('Preparar · '+title)}})`);
  assert.equal(meal,preparation);
  assert.match(meal,/Patatas · 300 g/);
  assert.match(meal,/Preparación/);
  assert.match(meal,/Yogur bífidus/);
  assert.equal(run(box,`mealPlanMarkup(proposedMealPlan(),new Set()).includes('Preparación')`),true);
});


test('Las recetas automáticas persisten al avanzar el horizonte y cambiar prioridades de ingredientes',()=>{
  const box=scenario();
  vm.runInContext("s.mealPlanLength=3;rememberMealPlan(proposedMealPlan())",box);
  const before=run(box,"s.mealPlanAutomatic");
  box.day=()=> '2026-12-10';
  vm.runInContext("s.mealPlanUseFirst=['plátano'];rememberMealPlan(proposedMealPlan())",box);
  const after=run(box,"s.mealPlanAutomatic");
  assert.deepEqual(after['2026-12-10'],before['2026-12-10']);
  assert.deepEqual(after['2026-12-11'],before['2026-12-11']);
  assert.ok(after['2026-12-12']);assert.equal(after[date],undefined);
});
test('La consulta es pura; el menú adopta una receta ya planificada y conserva elecciones manuales',()=>{
  const box=scenario();
  vm.runInContext("s.tasks=[{id:'meal',routineKey:'routine:'+day()+':lunch'}];s.plans[day()]={items:[{taskId:'meal',status:'pending',mealRecipe:recipesByMoment.lunch[3][0]}]}",box);
  assert.equal(run(box,"proposedMealPlan()[0].meals.find(m=>m.moment==='lunch').selected.index"),3);
  assert.equal(vm.runInContext("s.mealPlanAutomatic",box),undefined);
  vm.runInContext("s.mealPlan={[day()]:{meals:{lunch:2}}};rememberMealPlan(proposedMealPlan())",box);
  assert.equal(run(box,"proposedMealPlan({regenerate:true})[0].meals.find(m=>m.moment==='lunch').selected.index"),2);
});
test('Una comida preparada o realizada conserva su receta incluso al cambiar entreno y no exige otra compra',()=>{
  const box=scenario(true);
  vm.runInContext("s.tasks=[{id:'meal',routineKey:'routine:'+day()+':lunch'},{id:'prep',date:day(),mealPreparationFor:'meal',done:true}];s.plans[day()]={items:[{taskId:'meal',status:'pending',mealRecipe:recipesByMoment.lunch[3][0]}]};s.mealPlan={[day()]:{meals:{lunch:2}}}",box);
  const selected=run(box,"proposedMealPlan({regenerate:true})[0].meals.find(m=>m.moment==='lunch')");
  assert.equal(selected.locked,true);assert.equal(selected.selected.index,3);
  assert.deepEqual(run(box,"mealPlanIngredients([{meals:[proposedMealPlan()[0].meals.find(m=>m.moment==='lunch')]}])"),[]);
  assert.match(run(box,"mealPlanMarkup(proposedMealPlan(),new Set())"),/data-meal-field="lunch" disabled/);
});


test('Desayuno habitual completo ya registrado: entrenar después no añade pre ni postentreno',()=>{
  const box=scenario(true);
  vm.runInContext("s.tasks=[{id:'b',routineKey:'routine:'+day()+':breakfast',done:true}];s.plans[day()]={items:[{taskId:'b',status:'done',mealRecipe:recipesByMoment.breakfast[0][0]}]}",box);
  const meals=run(box,"proposedMealPlan()[0].meals");
  assert.deepEqual(meals.map(m=>m.moment),['breakfast','brunch','lunch','snack','dinner']);
  assert.equal(meals[0].locked,true);assert.equal(meals[0].selected.index,0);
});
test('El desayuno de respaldo registrado bajo postentreno conserva su receta de descanso',()=>{
  const box=scenario(true);
  vm.runInContext("s.tasks=[{id:'b',routineKey:'routine:'+day()+':postbreakfast',done:true}];s.plans[day()]={items:[{taskId:'b',status:'done',name:'Desayuno',mealRecipe:recipesByMoment.breakfast[0][0]}]}",box);
  const meals=run(box,"proposedMealPlan()[0].meals");
  assert.deepEqual(meals.map(m=>m.moment),['after','brunch','lunch','snack','dinner']);
  assert.equal(meals[0].selected.recipe[0],'Porridge de plátano y crema de cacahuete');
  assert.equal(meals[0].locked,true);
});
test('Cancelar después de preparar el postentreno conserva la toma y no propone desayuno duplicado',()=>{
  const box=scenario(false);
  vm.runInContext("s.tasks=[{id:'b',routineKey:'routine:'+day()+':postbreakfast'},{id:'p',date:day(),mealPreparationFor:'b',done:true}];s.plans[day()]={items:[{taskId:'b',status:'pending',mealRecipe:recipesByMoment.after[0][0]}]}",box);
  const meals=run(box,"proposedMealPlan()[0].meals");
  assert.deepEqual(meals.map(m=>m.moment),['after','brunch','lunch','snack','dinner']);
  assert.equal(meals[0].locked,true);
});


test('No reaparece el preentreno tras completar el desayuno posterior sin preentreno registrado',()=>{
  const box=scenario(true);
  vm.runInContext("s.tasks=[{id:'b',routineKey:'routine:'+day()+':postbreakfast',done:true}];s.plans[day()]={items:[{taskId:'b',status:'done',mealRecipe:recipesByMoment.after[0][0]}]}",box);
  assert.deepEqual(run(box,"proposedMealPlan()[0].meals.map(m=>m.moment)"),['after','brunch','lunch','snack','dinner']);
});

test('El desayuno de referencia usa medio plátano con preentreno y uno entero sin él, sin modificar el catálogo',()=>{
  const box=scenario(true);
  const amount=()=>run(box,"recipeBananaUnits(proposedMealPlan()[0].meals.find(m=>m.moment==='after').selected.recipe)");
  assert.equal(amount(),0.5);
  vm.runInContext("s.mealPlan={[day()]:{meals:{before:1}}}",box);
  assert.equal(amount(),1);
  assert.match(run(box,"mealPlanMarkup(proposedMealPlan(),new Set())"),/Añade un plátano entero y la canela/);
  vm.runInContext("s.mealPlan[day()].meals.before='none'",box);
  assert.equal(amount(),1);
  assert.equal(run(box,"recipeBananaUnits(recipesByMoment.after[0])"),0.5);
  vm.runInContext("s.mealPlan[day()].meals.before=0",box);
  assert.equal(amount(),0.5);
});
test('Si se omite el preentreno registrado, el desayuno pendiente utiliza un plátano entero',()=>{
  const box=scenario(true);
  vm.runInContext("s.tasks=[{id:'p',routineKey:'routine:'+day()+':prebreakfast'}];s.plans[day()]={items:[{taskId:'p',status:'skipped',mealRecipe:recipesByMoment.before[0][0]}]}",box);
  assert.equal(run(box,"proposedMealPlan()[0].meals.find(m=>m.moment==='after').selected.bananaUnits"),1);
});
test('Cancelar el gimnasio después del preentreno mantiene medio plátano en el desayuno pendiente y no lo añade a la compra dos veces',()=>{
  const box=scenario(false);
  vm.runInContext("s.tasks=[{id:'p',routineKey:'routine:'+day()+':prebreakfast',done:true}];s.plans[day()]={items:[{taskId:'p',status:'done',mealRecipe:recipesByMoment.before[0][0]}]}",box);
  assert.equal(run(box,"proposedMealPlan()[0].meals.find(m=>m.moment==='breakfast').selected.bananaUnits"),0.5);
  assert.deepEqual(run(box,"[...mealPlanIngredients([{meals:proposedMealPlan()[0].meals.filter(m=>['before','breakfast'].includes(m.moment))}]).find(i=>i.product==='Plátano').amounts]"),[['½ unidad',1]]);
});
test('Cambiar el preentreno conserva una receta posterior elegida y el desayuno ya preparado',()=>{
  const box=scenario(true);
  vm.runInContext("s.mealPlan={[day()]:{meals:{before:0,after:1}}}",box);
  assert.equal(run(box,"proposedMealPlan()[0].meals.find(m=>m.moment==='after').selected.index"),1);
  vm.runInContext("s.tasks=[{id:'b',routineKey:'routine:'+day()+':postbreakfast'},{id:'p',date:day(),mealPreparationFor:'b',done:true}];s.plans[day()]={items:[{taskId:'b',status:'pending',mealRecipe:recipesByMoment.after[0][0],mealBananaUnits:1},{taskId:'p',status:'done',mealBananaUnits:1}]}",box);
  assert.equal(run(box,"proposedMealPlan()[0].meals.find(m=>m.moment==='after').selected.bananaUnits"),1);
});
test('Menú, agenda y preparación comparten cantidades y la firma cambia aunque no cambie el título',()=>{
  const box=scenario(true);
  box.uid=()=> 'prep-new';box.nowMinutes=()=>480;
  box.planItem=t=>({taskId:t.id,name:t.name,duration:t.mins,status:'pending'});
  vm.runInContext("s.tasks=[{id:'b',name:'Desayuno después de entrenar',date:day(),routineKey:'routine:'+day()+':postbreakfast',to:720}];s.plans[day()]={items:[{taskId:'b',status:'pending'}]};s.mealPlan={[day()]:{meals:{before:0,brunch:'none',snack:'none'}}};syncMealSchedule(s.plans[day()],day())",box);
  const signature=run(box,"s.plans[day()].mealSignature");
  assert.equal(run(box,"s.plans[day()].items[0].mealBananaUnits"),0.5);
  vm.runInContext("s.mealPlan[day()].meals.before=1;syncMealSchedule(s.plans[day()],day())",box);
  assert.notEqual(run(box,"s.plans[day()].mealSignature"),signature);
  assert.equal(run(box,"s.plans[day()].items[0].mealBananaUnits"),1);
  assert.equal(run(box,"s.plans[day()].items[1].mealBananaUnits"),1);
  assert.match(run(box,"scheduledMealIngredients(s.plans[day()].items[0])"),/Plátano · 1 unidad/);
  assert.equal(run(box,"scheduledMealIngredients(s.plans[day()].items[0])"),run(box,"scheduledMealIngredients(s.plans[day()].items[1])"));
  vm.runInContext("s.plans[day()].items[1].status='done';s.mealPlan[day()].meals.before=0;syncMealSchedule(s.plans[day()],day())",box);
  assert.equal(run(box,"s.plans[day()].items[0].mealBananaUnits"),1);
});
