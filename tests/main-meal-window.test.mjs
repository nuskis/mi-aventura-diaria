import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const box=vm.createContext({});
const source=readFileSync('js/planning.js','utf8');
const start=source.indexOf('function alternativeMainMealSlot(');
vm.runInContext(source.slice(start,source.indexOf('\n}',start)+2),box);
const task={routineKey:'routine:2026-12-10:lunch',from:780,to:900};
const item={kind:'window',from:780,to:900,duration:30};
const plan={start:300,end:1320};
const find=(busy,options={})=>box.alternativeMainMealSlot({...item,...options.item},{...task,...options.task},
  options.prep||{},options.prepDuration??30,options.earliest??300,options.limit??900,busy,{...plan,...options.plan});
test('Meal preparation and lunch remain together after a meeting and animal feeding',()=>{
  assert.equal(find([[300,810],[840,845]]),845);
});
test('Alternative uses the least displacement from the usual window',()=>{
  assert.equal(find([[750,840]]),840);
});
test('No slot or explicit edit leaves the meal pending',()=>{
  assert.equal(find([[300,960]]),null);
  assert.equal(find([],{task:{manualMinutes:true}}),null);
  assert.equal(find([],{task:{keepDate:true}}),null);
});
test('Both independent postponements are honored',()=>{
  assert.equal(find([],{item:{deferUntil:890},prep:{deferUntil:880}}),880);
});
test('End of day and maximum extension are respected',()=>{
  assert.equal(find([[300,900]],{plan:{end:930}}),null);
  assert.equal(find([[300,910]],{limit:960}),null);
});
