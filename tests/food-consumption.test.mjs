import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function fixture(){
  let next=0;
  const box=vm.createContext({s:{},uid:()=>String(++next),structuredClone,dayPreferences:()=>({context:'Mataró'})});
  for(const name of ['shopping','recipes','weekly-recipes','food-catalog','food-inventory','food-needs','food-consumption','execution'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run(`
    const date='2026-12-15',home='Mataró',title='Yogur con fresas';
    const meal={id:'m',date,mealMoment:'snack'},prep={id:'p',date,mealPreparationFor:'m',name:'Preparar · '+title};
    s.tasks=[meal,prep];
    const food={taskId:'m',mealRecipe:title},cook={taskId:'p',name:prep.name};
    const lot={unit:'g',storage:'fridge',state:'',quantity:150};
    for(const place of [home,'Valladolid']){
      ensureInventoryProduct(place,'Fresas');
      for(const expiry of ['2026-12-20','2026-12-16','2026-12-14'])
        saveInventoryLot(place,'fresas',{...lot,expiry});
    }
    const fruit=()=>inventoryProduct(home,'fresas');
    const before=JSON.stringify(s.foodInventory);
  `);
  return run;
}
test('Two portions, earliest usable expiry first, no double deduction, undo',()=>{
  const run=fixture();
  run("meal.foodPortions={title,count:2};recordFoodConsumption(prep,cook,date);recordFoodConsumption(meal,food,date)");
  assert.equal(run("fruit().lots.map(l=>l.quantity).join()"),'100,150');
  assert.equal(run("inventoryAt('Valladolid')[0].lots.length"),3);
  assert.equal(run("meal.foodReceipt.review.length"),1);
  assert.ok(run("undoFoodConsumption(meal)&&meal.foodReceipt&&undoFoodConsumption(prep)&&JSON.stringify(s.foodInventory)===before"));
});
test('Leftovers and incompatible states leave stock intact',()=>{
  const run=fixture();
  assert.ok(run("meal.foodPortions={title,count:0};recordFoodConsumption(meal,food,date);JSON.stringify(s.foodInventory)===before"));
  assert.ok(run("undoFoodConsumption(meal);delete meal.foodPortions;fruit().lots.forEach(l=>l.state='frozen');recordFoodConsumption(meal,food,date);!meal.foodReceipt.changes.length"));
});
test('Subsequent inventory changes are protected',()=>{
  const run=fixture();
  assert.ok(run("recordFoodConsumption(meal,food,date);fruit().lots[0].quantity=87;!undoFoodConsumption(meal)&&fruit().lots[0].quantity===87"));
});
test('Timer completion, persisted receipt and partial stock',()=>{
  const run=fixture();
  run("meal.foodPortions={title,count:4};cook.run={actual:[],steps:[{name:'Preparar'}],index:0,started:1,stepStart:1};executionAdvance({},cook,10,date)");
  assert.ok(run("prep.done&&fruit().lots.length===1&&meal.foodReceipt.review.some(note=>note.includes('100 g'))"));
  assert.ok(run("s=JSON.parse(JSON.stringify(s));undoFoodConsumption(s.tasks[1])&&JSON.stringify(s.foodInventory)===before"));
});
test('Shopping scales portions and excludes leftovers',()=>{
  const run=fixture();
  run("const mealPlanProgress=()=>({task:meal}),days=[{date,meals:[{moment:'snack',selected:{recipe:findRecipeByTitle(title)}}]}];meal.foodPortions={title,count:3}");
  assert.equal(run("collectFoodNeeds(days).find(row=>row.id==='fresas').demands[0].max"),300);
  assert.equal(run("meal.foodPortions.count=0;collectFoodNeeds(days).length"),0);
});
test('Serving totals reflect exact amounts without altering the source recipe',()=>{
  const run=fixture();
  assert.ok(run("const esc=String,recipe=findRecipeByTitle(title);portionTotals(recipe,2).includes('200 g')&&recipeIngredients(recipe)[1].max===100"));
});
test('Use the interval midpoint per serving, capped at recorded stock',()=>{
  const run=fixture();
  run(`
    fruit().lots=[{...lot,id:'only',quantity:70}];
    const receipt={changes:[],review:[]};
    consumeIngredient(home,date,{product:'Fresas',...parseRecipeAmount('60–80 g')},2,receipt);
  `);
  assert.ok(run("receipt.estimates[0].includes('140 g')&&receipt.review[0].includes('70 g')&&!fruit().lots.length"));
  assert.equal(run("fruit().availability"),'unknown');
});
test('A 100 g recipe deducts only 70 g and reports the missing 30 g',()=>{
  const run=fixture();
  run("fruit().lots=[{...lot,id:'only',quantity:70}];recordFoodConsumption(meal,food,date)");
  assert.ok(run("!fruit().lots.length&&meal.foodReceipt.review.some(note=>note.includes('30 g'))"));
});
test('Use opened packs on equal expiry and mark the next partially used pack',()=>{
  const run=fixture();
  run(`
    fruit().lots=[{...lot,id:'sealed',packaged:true,quantity:300},{...lot,id:'open',quantity:50,opened:true}];
    recordFoodConsumption(meal,food,date);
  `);
  assert.ok(run("fruit().lots.length===1&&fruit().lots[0].quantity===250&&fruit().lots[0].opened"));
  assert.ok(run("undoFoodConsumption(meal)&&!fruit().lots[0].opened&&fruit().lots[1].opened"));
  assert.ok(run("fruit().lots[0].expiry=date;recordFoodConsumption(meal,food,date);fruit().lots[0].quantity===200&&fruit().lots[1].quantity===50"));
});
