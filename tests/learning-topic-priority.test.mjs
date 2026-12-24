import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-09';
function fixture(tasks=[],preferences={},workToday=false){
  const s={tasks,activityPrefs:preferences};
  const box=vm.createContext({s,dayPreferences:()=>({context:'Valladolid',priorities:[],workToday})});
  vm.runInContext(readFileSync('js/household-catalog.js','utf8'),box);
  const run=expr=>vm.runInContext(expr,box);
  const activity=key=>run('opportunityCatalog.find(x=>x[0]==='+JSON.stringify(key)+')');
  return {s,run,activity,bonus:key=>box.learningTopicBonus(activity(key),date),score:key=>box.opportunityScore(activity(key),date)};
}
const catalan='aprender-vocabulario-en-catalan',english='practicar-gramatica-inglesa',culture='aprender-historia-universal';
test('All learning topic mappings refer to existing catalog entries, without overlap',()=>{
  const f=fixture();
  const result=f.run('({keys:Object.values(learningTopics).flat(),catalog:opportunityCatalog.map(x=>x[0])})');
  assert.equal(new Set(result.keys).size,result.keys.length);
  for(const key of result.keys)assert.ok(result.catalog.includes(key),key);
});
test('Learning priority grows with time since any exercise in the same topic',()=>{
  const f=fixture([
    {name:'Escuchar contenido en catalán',optionalKey:'escuchar-contenido-en-catalan',done:true,doneDate:'2026-12-08'},
    {name:'Leer textos en inglés',optionalKey:'leer-textos-en-ingles',done:true,doneDate:'2026-11-25'}
  ]);
  assert.equal(f.bonus(catalan),8);assert.equal(f.bonus(english),112);
  assert.ok(f.score(english)>f.score(catalan));
  assert.equal(f.bonus(culture),75);
  assert.equal(f.bonus('montar-puzzles'),0);
  assert.equal(f.bonus('leer-en-el-kindle'),0);
});
test('A pending or future exercise does not count, but a completed named exercise does',()=>{
  const f=fixture([
    {name:'Leer textos en catalán',done:true,doneDate:'2026-12-01'},
    {name:'Escuchar contenido en catalán',optionalKey:'escuchar-contenido-en-catalan',done:false,doneDate:date},
    {name:'Escribir mensajes en catalán',done:true,doneDate:'2026-12-10'},
  ]);
  assert.equal(f.bonus(catalan),64);
  f.s.tasks.push({name:'Escuchar contenido en catalán',done:true,doneDate:date});
  assert.equal(f.bonus(catalan),0);
});
test('Topic bonus is bounded and does not override explicit high priority or conditional dependencies',()=>{
  const f=fixture([{name:'Aprender historia de España',done:true,doneDate:'2025-01-01'}],{[catalan]:{priority:'alta'}});
  assert.equal(f.bonus(culture),120);
  assert.ok(f.score(catalan)>f.score(culture));
  assert.equal(f.run('opportunityScore(["test","Dependencia","Casa",5,"conditional",0],"2026-12-09")'),100000);
});


test('Professional learning favours actual workdays without blocking rest days or overriding explicit priority',()=>{
  const key='aprender-odoo-studio';
  const work=fixture([],{},true),rest=fixture([],{},false);
  assert.equal(work.score(key)-rest.score(key),130);
  assert.equal(work.score(catalan),rest.score(catalan));
  assert.equal(work.score('montar-puzzles'),rest.score('montar-puzzles'));
  const priority={ [key]:{priority:'alta'} };
  assert.equal(fixture([],priority,true).score(key),fixture([],priority,false).score(key));
  assert.ok(Number.isFinite(rest.score(key)));
});

test('Rotación automática por jornadas, tema y vivienda sin alterar prioridades manuales',()=>{
  const f=fixture([{name:'Catalán',optionalKey:catalan,autoGap:true,cat:'Hobbies',done:true,doneDate:'2026-12-08'}]);
  f.s.dayPreferences=Object.fromEntries(Array.from({length:8},(_,i)=>['2026-12-0'+(i+1),{context:'Mataró'}]));
  const bonus=(key,category='Hobbies')=>f.run(`withOpportunityHistory('${date}',()=>{
    opportunityHistoryScope.rotation=new Map();
    return varietyBonus(['${key}','Actividad','${category}',10,'optional'],'${date}');
  })`);
  assert.ok(bonus(english)>bonus('leer-textos-en-catalan'));
  assert.ok(bonus('leer-textos-en-catalan')>bonus(catalan));
  assert.ok(bonus('gestion','Organización')>bonus(english));
  assert.equal(bonus('salon-clear-table','Casa'),0);
  f.s.activityPrefs[english]={priority:'baja'};
  assert.equal(bonus(english),0);
});
