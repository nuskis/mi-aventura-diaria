import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const date='2026-01-03';
test('Mataró has independent defaults and distinguishes a weekly proposal from a recorded decision',()=>{
  const box=vm.createContext({localStorage:{getItem:()=>null},alert:()=>{},date,Date:class extends Date{constructor(...a){super(...(a.length?a:[2026,0,3,6]))}}});
  for(const script of ['routines-state','dwelling-profiles'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run("s.context='Mataró'");
  assert.equal(run("dayPreferences(date).gymMins"),120);
  assert.equal(run("dayPreferences(date).gymTo"),'12:00');
  assert.equal(run("dayPreferences(date).gymDecisionRecorded"),false);
  run("s.dayPreferences={[date]:{context:'Mataró',training:'Si encuentro tiempo'}}");
  assert.equal(run("dayPreferences(date).gymDecisionRecorded"),true);
  assert.equal(run("trainingExpected(date,dayPreferences(date))"),true);
  run("s.dayPreferences[date].gymMins=80");
  assert.equal(run("dayPreferences(date).gymMins"),80);
  run("s.dayPreferences[date]={context:'Valladolid'}");
  assert.equal(run("dayPreferences(date).gymMins"),90);
});
test('Legacy ritual defaults are not treated as explicit Mataró gym settings',()=>{
  const box=vm.createContext({localStorage:{getItem:()=>null},alert:()=>{},date,Date});
  for(const script of ['routines-state','dwelling-profiles'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  run("s.logs[date]={morning:{context:'Mataró',training:'Sí',gymMins:90,gymTo:'09:00'}}");
  assert.equal(run("dayPreferences(date).gymMins"),120);
  assert.equal(run("dayPreferences(date).gymTo"),'12:00');
  assert.equal(run("trainingExpected(date,dayPreferences(date))"),true);
});
test('Treadmill availability and active sessions are separated by location',()=>{
  const box=vm.createContext({s:{context:'Mataró',tasks:[]},date,day:()=>date,
    dayPreferences:()=>({context:'Mataró',workToday:true,energy:'Media'}),uid:()=> 'new'});
  for(const script of ['dwelling-profiles','planning'])
    vm.runInContext(readFileSync('js/'+script+'.js','utf8'),box);
  const run=code=>vm.runInContext(code,box);
  assert.equal(run("treadmillGoal(dayPreferences(date))"),90);
  assert.equal(run("treadmillGoal({context:'De viaje',workToday:true})"),0);
  run("s.tasks.push({id:'old',treadmillSession:true,treadmillPhase:'setup'})");
  assert.equal(run("treadmillOpen()"),undefined);
  assert.equal(run("treadmillAction('treadmill-setup',45)"),true);
  assert.equal(run("treadmillOpen().treadmillLocation"),'Mataró');
  assert.equal(run("treadmillOpen('Valladolid').id"),'old');
  assert.equal(run("treadmillAction('treadmill-setup',45)"),false);
  assert.equal(run("treadmillMissionAllowed({treadmillMission:'setup',treadmillLocation:'Valladolid'},date)"),false);
});
