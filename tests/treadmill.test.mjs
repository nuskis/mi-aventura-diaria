import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('js/planning.js','utf8');
const context=vm.createContext({s:{context:'Valladolid',tasks:[]}, day:()=> '2026-12-07', dayPreferences:()=>({context:'Valladolid',workToday:true,energy:'Media'}),uid:()=> 'session',prompt:()=> '0',Date});
vm.runInContext(source.slice(source.indexOf('function treadmillGoal(')),context);
test('Caminadora: objetivo adaptable y ubicación',()=>{assert.equal(vm.runInContext("treadmillGoal({context:'Valladolid',workToday:true,energy:'Media'})",context),90);assert.equal(vm.runInContext("treadmillGoal({context:'Mataró',workToday:true})",context),0);assert.equal(vm.runInContext("treadmillGoal({context:'Valladolid',workToday:false})",context),0);});
test('Caminadora: ciclo paralelo, sin duplicados',()=>{const run=a=>vm.runInContext("treadmillAction('"+a+"',45)",context);assert.equal(run('treadmill-setup'),true);assert.equal(run('treadmill-setup'),false);assert.equal(run('treadmill-start'),true);assert.equal(run('treadmill-stop'),true);assert.equal(run('treadmill-remove'),true);assert.equal(context.s.tasks[0].done,true);});

test('Los registros son persistibles y no son misiones ordinarias',()=>{
const task=context.s.tasks[0];assert.equal(task.priority,false);
const source=readFileSync('js/routines-state.js','utf8');const start=source.indexOf('function eligibleTask(');const end=source.indexOf('\n}',start);
vm.runInContext(source.slice(start,end+2),context);
assert.equal(vm.runInContext("eligibleTask({treadmillSession:true,done:false},day())",context),false);
assert.equal(JSON.parse(JSON.stringify(task)).treadmillPhase,'closed');
});
