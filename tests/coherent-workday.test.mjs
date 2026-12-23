import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/planning.js','utf8');
test('Trabajo automático termina a las 19 y conserva jornadas más cortas',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(src.slice(src.indexOf('function automaticWorkEnd('),src.indexOf('function rebuildWork(')),ctx);
 assert.equal(vm.runInContext('automaticWorkEnd({end:1440})',ctx),1140);
 assert.equal(vm.runInContext('automaticWorkEnd({end:1080})',ctx),1080);
 assert.equal(vm.runInContext('automaticWorkEnd({end:1440,voluntaryWork:true})',ctx),1440);
});
