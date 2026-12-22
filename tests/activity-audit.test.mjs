import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
vm.runInContext(readFileSync('js/household-catalog.js','utf8'),ctx);
vm.runInContext(readFileSync('js/weather.js','utf8'),ctx);
test('Auditoría: nuevas actividades únicas y aficiones sin frecuencia obligatoria',()=>{
 const rows=vm.runInContext('opportunityCatalog',ctx);
 const additions=vm.runInContext('auditActivityAdditions',ctx);
 assert.equal(new Set(rows.map(x=>x[0])).size,rows.length);
 for(const x of additions) {
   assert.equal(rows.filter(y=>y[0]===x[0]).length,1);
   if(x[2]==='Hobbies') assert.equal(x[5],0);
 }
 for(const key of ['probar-peinados-diferentes','dedicarme-un-rato-sin-movil','descansar-sin-obligaciones']) {
   const row=rows.find(x=>x[0]===key);
   assert.equal(row[2],'Hobbies');
   assert.equal(row[5],0);
 }
});
test('Fotografía urbana y exploración urbana se consideran exteriores',()=>{
 for(const key of ['fotografia-urbana','exploracion-urbana']) {
   ctx.key=key;
   assert.equal(vm.runInContext('outdoorActivity([key])',ctx),true);
 }
});
