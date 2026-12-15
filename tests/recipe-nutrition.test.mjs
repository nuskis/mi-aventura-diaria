import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function fixture(){
  const box=vm.createContext({s:{tasks:[],mealPlanLength:7},day:()=> '2026-12-15',
    datePlus:(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10),
    dayPreferences:()=>({context:'Mataró'}),trainingExpected:date=>Number(date.slice(-2))%2===1,esc:String});
  for(const name of ['shopping','recipes','weekly-recipes','recipe-options','recipe-nutrition','meal-shopping-priority','meal-plan','food-catalog','food-inventory','food-needs','food-consumption','meal-batches'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}

test('Four complete benchmarks and eight comparable alternatives',()=>{
  const run=fixture();
  assert.equal(run('nutritionByTitle.size'),12);
  assert.equal(run('Object.values(recipesByMoment).flat().filter(balancedAlternative).length'),8);
  assert.ok(run("Object.values(mealBenchmarks).every(ref=>ref.totals.every(Number.isFinite))"));
  assert.ok(run("!closeMealProfile([500,5,50,5],[500,40,50,5])&&!closeMealProfile([700,40,50,5],[500,40,50,5])"));
  assert.equal(run("nutrientTotals([['Sin ficha','50 g']],[50])"),null);
  assert.equal(run("mealBenchmarks.dinnerRest.totals.map(Math.round).join()"),'692,50,63,26');
  assert.ok(run("!nutritionDetails(recipesByMoment.snack[0])&&nutritionDetails(findRecipeByTitle(pizzaTitle)).includes('803 kcal')"));
});

test('Planned products beat variety and do not leak across homes',()=>{
  const run=fixture();
  run(`
    const title='Arroz salteado con lentejas, pollo y queso fresco';
    const recipe=findRecipeByTitle(title);
    s.shoppingList=recipe[3].map(([name])=>({name,home:'Mataró',checked:false}));
    dayPreferences=date=>({context:date===day()?'Mataró':'Valladolid'});
    const baskets=menuProductsByHome(mealPlanDates(),true);
  `);
  assert.equal(run("extraShoppingProducts(recipe,day(),baskets.get('Mataró'))"),0);
  assert.ok(run("extraShoppingProducts(recipe,datePlus(day(),1),baskets.get('Valladolid'))>0"));
  assert.equal(run("proposedMealPlan()[0].meals.find(m=>m.moment==='lunch').selected.recipe[0]"),'Arroz salteado con lentejas, pollo y queso fresco');
});
test('Week reuses products while retaining manual choices and exclusions',()=>{
  const run=fixture();
  run(`
    const lunches=()=>proposedMealPlan().map(d=>d.meals.find(m=>m.moment==='lunch').selected.recipe[0]);
    const original=lunches();
    s.mealPlan={[day()]:{meals:{lunch:1}}};
  `);
  assert.ok(run("new Set(original).size<7&&lunches()[0]===recipesByMoment.lunch[1][0]"));
  assert.ok(run("s.recipePreferences={[original[2]]:'discarded'};!lunches().slice(1).includes(original[2])"));
});
test('A weekly suggestion chosen for one date does not spread to tomorrow',()=>{
  const run=fixture();
  assert.ok(run(`
    trainingExpected=()=>true;
    const weekly=weeklyRecipes.find(entry=>entry.id==='chickpea-pot');
    s.savedWeeklyRecipes=[weekly.id];
    s.mealPlan={[day()]:{meals:{lunch:weekly.index,dinner:'none'}}};
    proposedMealPlan().filter(d=>d.meals.some(m=>m.moment==='lunch'&&m.selected?.index===weekly.index)).length===1
  `));
});
test('Do not repeatedly count an opened package already allocated to another day',()=>{
  const run=fixture();
  run(`
    const entry=ensureInventoryProduct('Mataró','Fresas'),remaining=new Map();
    entry.availability='available';
    entry.lots=[{id:'one',quantity:100,unit:'g',state:'',storage:'fridge',expiry:'',opened:true}];
    const dish=findRecipeByTitle('Yogur con fresas');
  `);
  assert.equal(run('openedPackScore(dish,day(),remaining,true)'),1);
  assert.equal(run('openedPackScore(dish,datePlus(day(),1),remaining)'),0);
  assert.equal(run('entry.lots[0].quantity'),100);
});
