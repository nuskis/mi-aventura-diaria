import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function fixture(){
  const box=vm.createContext({s:{tasks:[],mealPlanLength:1},day:()=> '2026-12-15',datePlus:d=>d,
    dayPreferences:()=>({context:'Mataró'}),trainingExpected:()=>true,esc:String});
  for(const name of ['shopping','recipes','weekly-recipes','recipe-options','meal-plan','food-catalog','food-inventory','food-needs'])
    vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run(`
    const meal=moment=>proposedMealPlan()[0].meals.find(row=>row.moment===moment);
    const alternatives=moment=>planAlternatives(meal(moment),day());
    const variants=Object.values(recipesByMoment).flat().filter(recipe=>recipe[5]?.includes('Variante.'));
  `);
  return run;
}
test('Ten variants keep distinct titles and complete ingredients',()=>{
  const run=fixture();
  assert.equal(run('variants.length'),10);
  assert.ok(run('variants.every(r=>findRecipeByTitle(r[0])===r&&r[3].length&&r[4].length&&planRecipe(r))'));
  assert.ok(run('weeklyRecipes.every(e=>recipesByMoment[e.moment][e.index]===e.recipe)'));
});
test('Three reference alternatives for each main meal on both types of day',()=>{
  const run=fixture();
  for(const mode of ['training','rest']){
    run("s.mealPlan={[day()]:{mode:'"+mode+"'}}");
    for(const moment of ['lunch','dinner']){
      const rows=run("alternatives('"+moment+"')");
      assert.equal(rows.length,3);
      assert.ok(rows.every(row=>row.recipe[1]===mode));
    }
  }
});
test('Favourites increase priority among equally stocked options and locked meals are protected',()=>{
  const run=fixture();
  run("s.mealPlan={[day()]:{mode:'rest',meals:{dinner:1}}};const favorite=alternatives('dinner')[2].recipe[0];s.recipePreferences={[favorite]:'favorite'}");
  assert.ok(run("alternatives('dinner')[0].recipe[0]===favorite"));
  assert.equal(run("planAlternatives({...meal('dinner'),locked:true},day()).length"),0);
});
test('Stock is evaluated in the right home and respects frozen ingredients',()=>{
  const run=fixture();
  run(`
    const r=findRecipeByTitle('Dorada con patatas y tomate');
    const product=ensureInventoryProduct('Mataró','Dorada');
    product.availability='available';
    product.lots=[{id:'one',quantity:1,unit:'unidad',state:'',storage:'freezer',expiry:''}];
  `);
  assert.equal(run("recipeStockScore(r,day())"),0);
  assert.ok(run("product.lots[0].storage='fridge';recipeStockScore(r,day())>0"));
  assert.equal(run("dayPreferences=()=>({context:'Valladolid'});recipeStockScore(r,day())"),0);
});
test('Exclusion replaces pending manual and automatic choices but preserves preparation',()=>{
  const run=fixture();
  run(`
    const date=day(),recipe=recipesByMoment.lunch[0],title=recipe[0];
    s.mealPlan={[date]:{meals:{lunch:0}}};
    s.mealPlanAutomatic={[date]:{lunch:title}};
    s.recipePreferences={[title]:'discarded'};
    replacePendingRecipe('lunch',recipe);
  `);
  assert.ok(run("meal('lunch').selected.recipe[0]!==title&&s.mealPlan[date].meals.lunch===undefined&&!s.mealPlanAutomatic[date].lunch"));
  run(`
    s.mealPlan[date].meals.lunch=0;
    s.tasks=[{id:'m',routineKey:'routine:'+date+':lunch'},{id:'p',date,mealPreparationFor:'m',name:'Preparar · '+title}];
    s.plans={[date]:{items:[{taskId:'m',mealRecipe:title},{taskId:'p',run:{}}]}};
    replacePendingRecipe('lunch',recipe);
  `);
  assert.ok(run("meal('lunch').locked&&meal('lunch').selected.recipe[0]===title&&s.mealPlan[date].meals.lunch===0"));
});
test('Excluding all reference choices never falls back to an unverified dish',()=>{
  const run=fixture();
  assert.ok(run("s.recipePreferences=Object.fromEntries(recipesByMoment.lunch.filter(planRecipe).map(r=>[r[0],'discarded']));!meal('lunch').selected&&noRecipeNotice(meal('lunch'),day())"));
});
