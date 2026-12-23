import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('js/core.js','utf8');
test('Las alternativas de hueco conservan filtros y diversifican sin repetir',()=>{
 const rows=[['a','A','Hobbies',10],['b','B','Hobbies',10],['c','C','Casa',5],['d','D','Salud',5]];
 const calls=[];
 const ctx=vm.createContext({s:{},nextBreakChore:()=>null,hobbyGroup:()=> 'reading',gapSuggestion:(d,a,b,used,pause)=>{
  calls.push([d,a,b,pause]);
  const row=rows.find(x=>!used.has(x[0]));
  if(row)used.add(row[0]);
  return row;
 }});
 for(const name of ['gapActivityAlternatives','diverseActivityAlternatives']){
  const start=source.indexOf('function '+name+'(');
  const end=source.indexOf('\nfunction ',start+1);
  vm.runInContext(source.slice(start,end),ctx);
 }
 const result=vm.runInContext("gapActivityAlternatives('2026-12-22',600,620,true).map(x=>x[0])",ctx);
 assert.deepEqual(Array.from(result),['a','c','d']);
 assert.ok(calls.every(x=>x[1]===600&&x[2]===620&&x[3]===true));
});
