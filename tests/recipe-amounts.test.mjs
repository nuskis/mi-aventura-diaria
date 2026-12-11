import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const box = vm.createContext({esc:String});
for (const name of ['recipes','weekly-recipes']) vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
const run = code => JSON.parse(JSON.stringify(vm.runInContext(code,box)));
const parse = amount => run('parseRecipeAmount('+JSON.stringify(amount)+')');

test('Distingue cantidades exactas, rangos, fracciones y unidades sin convertirlas a peso',()=>{
  assert.deepEqual(parse('90 g en seco'),{sourceText:'90 g en seco',min:90,max:90,unit:'g',kind:'exact',states:['dry'],qualifier:'en seco'});
  assert.equal(parse('100–200 ml').kind,'range');
  assert.equal(parse('100–200 ml').max,200);
  assert.equal(parse('½ unidad').min,0.5);
  assert.equal(parse('¼ unidad orientativa').kind,'estimated');
  assert.equal(parse('2 unidades').unit,'unidad');
  assert.equal(parse('1 cucharada de postre').unit,'cucharada de postre');
  assert.equal(parse('1,5 g').min,1.5);
});
test('Conserva estados explícitos y no presupone crudo, cocinado o pesos netos',()=>{
  assert.deepEqual(parse('150 g cocidos escurridos').states,['cooked','drained']);
  assert.deepEqual(parse('125 g precocinado').states,['cooked']);
  assert.deepEqual(parse('150 g').states,[]);
  assert.deepEqual(parse('100 g congelados').states,['frozen']);
  assert.equal(parse('1 unidad').unit,'unidad');
});
test('No convierte aclaraciones, rangos inválidos y cantidades al gusto en cantidades exactas',()=>{
  for(const amount of ['Al gusto','Hasta 10 g para la patata; aliño al gusto','Al gusto (50 g orientativos)','200–100 g','0 g','10 kg','1½ unidad']){
    assert.equal(parse(amount).min,null,amount);
    assert.equal(parse(amount).kind,'unspecified',amount);
  }
  assert.equal(parse('80 g aprox.').kind,'estimated');
  assert.equal(parse('1 taza (leche al gusto)').kind,'qualified');
  assert.equal(parse('1 unidad (mín. 10 g de proteína)').kind,'qualified');
});
test('Todas las fichas del catálogo conservan sus cantidades, orden y aclaraciones originales',()=>{
  assert.equal(run(`Object.values(recipesByMoment).flat().every(recipe => {
    const structured = recipeIngredients(recipe);
    return structured.length === recipe[3].length && structured.every((item,i) =>
      item.product === recipe[3][i][0] && item.sourceText === recipe[3][i][1] &&
      recipeDetails(recipe).includes(item.sourceText));
  })`),true);
  assert.deepEqual(run('recipeIngredients(undefined)'),[]);
});
