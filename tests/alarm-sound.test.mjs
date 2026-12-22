import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const date='2026-10-10';
const source=readFileSync('js/alarms.js','utf8');
function fixture(preference){
  let tones=0,stops=0,contexts=0;
  const banner={hidden:true,querySelector:()=>({textContent:''})};
  const item={id:'test',status:'pending',run:{started:600,index:0,steps:[{name:'Leer',mins:10}]}};
  const state={plans:{[date]:{items:[item]}}};
  if(preference!==undefined)state.alarmSoundEnabled=preference;
  class AudioContext {
    state='running';currentTime=0;destination={};
    constructor(){contexts++;}
    resume(){return Promise.resolve();}
    createOscillator(){return {frequency:{},connect(){},start(){tones++;},stop(){stops++;}};}
    createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
  }
  const box=vm.createContext({s:state,ready:true,conflict:false,day:()=>date,nowMinutes:()=>611,
    runDeadline:()=>610,window:{AudioContext},esc:String,
    document:{getElementById:()=>banner,querySelectorAll:()=>[]}});
  vm.runInContext(source,box);
  return {box,state,item,banner,tones:()=>tones,stops:()=>stops,contexts:()=>contexts};
}
test('Existing account defaults to silent and shows visual alarm without an audio context',async()=>{
  const f=fixture();
  assert.equal(await f.box.enableAlarms(),false);
  f.box.autoUnlockAlarm();
  f.box.alarmTick();
  assert.equal(f.contexts(),0);
  assert.equal(f.tones(),0);
  assert.equal(f.banner.hidden,false);
  assert.match(f.box.alarmPanel(),/Sonido desactivado/);
  f.box.stopAlarm();
  f.box.alarmTick();
  assert.equal(f.banner.hidden,true);
});
test('Sound is opt-in and silencing stops active notes without dismissing the visual alert',async()=>{
  const f=fixture();
  f.box.setAlarmSound(true);await f.box.enableAlarms();
  f.box.alarmTick();
  assert.equal(f.tones(),3);
  assert.equal(f.banner.hidden,false);
  const oldStops=f.stops();
  f.box.setAlarmSound(false);
  assert.ok(f.stops()>oldStops);
  assert.equal(f.state.alarmSoundEnabled,false);
  assert.equal(f.banner.hidden,false);
  f.box.repeatAlarm(Date.now()+5000);
  assert.equal(f.tones(),3);
  assert.match(f.box.alarmPanel(),/Activar sonido/);
  assert.doesNotMatch(f.box.alarmPanel(),/alarm-test/);
});
test('A remote mute preference also prevents further tones without removing timer notice',async()=>{
  const f=fixture(true);
  await f.box.enableAlarms();
  f.box.alarmTick();
  const oldStops=f.stops();
  f.state.alarmSoundEnabled=false;
  f.box.alarmTick();
  assert.ok(f.stops()>oldStops);
  assert.equal(f.banner.hidden,false);
  assert.equal(f.box.alarmTone(),false);
});
test('Unstarted or paused activities never trigger the visual or audible alarm',async()=>{
  const f=fixture();
  f.item.run.pausedAt=609;
  f.box.alarmTick();
  assert.equal(f.banner.hidden,true);
  delete f.item.run;
  f.box.alarmTick();
  assert.equal(f.banner.hidden,true);
});
