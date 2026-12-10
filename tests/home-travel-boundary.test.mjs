import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const date='2026-12-10';
function fixture({events=[],context='Valladolid',destination='Mataró',outbound=30,margin=30}={}){
  const s={tasks:[],plans:{},outingPreferences:{'google:trip':{type:'none',outbound,travel:{arrivalMargin:margin,destinationContext:destination}}}};
  const box=vm.createContext({s,date,day:()=>date,dayPreferences:()=>({context}),googleEvents:d=>events.filter(e=>e.date===d),
    googleIsWork:e=>!!e.work,googleOutingKey:()=> 'google:trip',googleOutingPreferenceKey:()=> 'google:trip',
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),workTask:()=>false});
  vm.runInContext(readFileSync('js/outings.js','utf8'),box);
  return {s,box,run:code=>vm.runInContext(code,box)};
}
const flight=(changes={})=>({date,name:'Vuelo a Barcelona',start:420,end:510,busy:true,type:'default',...changes});
test('Known departure limits housing tasks but not personal activities',()=>{
  const f=fixture({events:[flight()]});
  assert.equal(f.run('homeTravelCutoff(date)'),360);
  assert.equal(f.run("homeTravelTaskLatest({cat:'Casa',kind:'window'},date)"),360);
  assert.equal(f.run("homeTravelTaskLatest({cat:'Salud',kind:'window'},date)"),undefined);
  assert.equal(f.run("homeTravelTaskLatest({cat:'Casa',kind:'fixed'},date)"),undefined);
});
test('Cancellation, non-busy events and return to the same context do not create an absence',()=>{
  assert.equal(fixture().run('homeTravelCutoff(date)'),undefined);
  assert.equal(fixture({events:[flight({busy:false})]}).run('homeTravelCutoff(date)'),undefined);
  assert.equal(fixture({events:[flight()],destination:'Valladolid'}).run('homeTravelCutoff(date)'),undefined);
});
test('A departure before midnight for the following morning limits the previous day',()=>{
  const f=fixture({events:[flight({date:'2026-12-11',start:30,end:120})]});
  assert.equal(f.run('homeTravelCutoff(date)'),1410);
});
