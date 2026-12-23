import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/planning.js','utf8');
test('Agenda muestra actividad o descanso activo en pausa protegida',()=>{
 const ctx=vm.createContext({planDate:()=> '2026-12-23',day:()=> '2026-12-22',s:{plans:{},restSlots:{}},protectedWorkGap:()=>605,gapSuggestion:(d,a,b,u,pause)=>pause?['walk','Caminar','Salud',5]:null,clock:String,durationText:String,esc:String,opportunityReason:()=>''});
 vm.runInContext(src.slice(src.indexOf('function freeRow('),src.indexOf('function taskColor(')),ctx);
 assert.match(vm.runInContext('freeRow(600,605).html',ctx),/Caminar/);
 ctx.gapSuggestion=()=>null;
 assert.match(vm.runInContext('freeRow(600,605).html',ctx),/Descanso activo/);
});
test('Planificador amplía una pausa de cinco a diez minutos',()=>{
 const tasks=[{id:'a',workPause:5},{id:'b',workPause:5}];
 const p={end:900,items:[{taskId:'a',status:'pending',start:550,end:600},{taskId:'b',status:'pending',start:605,end:655}]};
 const ctx=vm.createContext({indexTasksById:list=>new Map(list.map(t=>[t.id,t])),s:{tasks},p,routineConfig:()=>({}),gapSuggestion:(d,a,b)=>b-a>=10?['idea']:null,isAutoWork:t=>!!t,googleBlocks:()=>[],replan:()=>{}});
 vm.runInContext(src.slice(src.indexOf('function fitPlannedWorkBreakActivities('),src.indexOf('function adjustWorkPauses(')),ctx);
 vm.runInContext("fitPlannedWorkBreakActivities(p,'2026-12-23',550)",ctx);
 assert.equal(tasks[0].workPause,10);
});
