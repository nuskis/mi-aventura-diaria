import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('Pausa amplía hasta actividad compatible sin invadir compromiso',()=>{
 const source=readFileSync('js/core.js','utf8');
 const context=vm.createContext({day:()=> '2026-12-22',currentGap:()=>({a:600,b:610}),protectedWorkGap:()=>610,
 s:{tasks:[{id:'work',auto:true}]},isAutoWork:t=>!!t?.auto,googleBlocks:()=>[],
 gapActivityAlternatives:(d,a,b)=>b>=615?[['idea']]:[],
 plan:{end:1200,items:[{taskId:'work',status:'pending',start:610}]}});
 vm.runInContext(source.slice(source.indexOf('function currentWorkBreak('),source.indexOf('function gapActivityAlternatives(')),context);
 assert.equal(vm.runInContext("currentWorkBreak(plan,day(),600).b",context),615);
 context.googleBlocks=()=>[{start:612,end:650}];
 assert.equal(vm.runInContext("currentWorkBreak(plan,day(),600).b",context),610);
});
test('Propuesta no modifica el objetivo hasta aceptar',()=>{
 const date='2026-12-22',s={weeklyWorkEnabled:true,plans:{[date]:{}},workWeekCorrections:{}};
 const calls=[];
 const ctx=vm.createContext({s,day:()=>date,workClosed:()=>false,workMinutes:()=>420,
 weeklyTrainingRecovery:()=>({shortfall:60}),workPriorBalance:()=>20,workBaseMinutes:()=>510,
 workDayCorrection:()=>({manual:0,waived:0,zeroed:false}),
 updateWorkDayCorrection:(...a)=>{calls.push(a);return true;},updateWorkWeekCorrection:(...a)=>{calls.push(a);return true;}});
 const source=readFileSync('js/weekly-work.js','utf8');
 vm.runInContext(source.slice(source.indexOf('let declinedWorkReduction='),source.indexOf('function workWeekPanel(')),ctx);
 assert.equal(vm.runInContext('weeklyReductionProposal(day()).reduction',ctx),60);
 assert.equal(calls.length,0);
 assert.equal(vm.runInContext('acceptWeeklyReduction(day())',ctx),true);
 assert.equal(calls[0][2],40);
 assert.equal(calls[1][1],20);
});
