import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const date='2026-12-08';
const appointment={name:'Reserva de peluquería',type:'fromGmail',busy:true,start:660,end:690,date};
function environment(event,settings) {
  const box=vm.createContext({
    s:{tasks:[],plans:{},outingPreferences:settings?{'google:reservation':settings}:{}},
    googleEvents:d=>d===date?[event]:[],googleOutingKey:()=> 'google:reservation',
    googleOutingPreferenceKey:()=> 'google:reservation',googleIsWork:e=>!!e.work,
    datePlus:(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),
    esc:String, date,
  });
  vm.runInContext(readFileSync('js/outings.js','utf8'),box);
  return box;
}
const segments=box=>JSON.parse(JSON.stringify(vm.runInContext('outingPlanSegments({items:[]},date)',box)));
test('Las citas importadas de Gmail admiten preparación y desplazamiento',()=>{
  const box=environment(appointment,{type:'basic',outbound:15,return:15});
  assert.equal(vm.runInContext('outingEligible(googleEvents(date)[0])',box),true);
  assert.deepEqual(segments(box).map(x=>[x.key,x.at,x.duration]),[['clothes',635,10],['outbound',645,15],['return',690,15]]);
  assert.match(vm.runInContext('outingButton("google:reservation","Reserva")',box),/Preparación y trayecto/);
});
test('Una reserva sin configurar no inventa tiempos de desplazamiento',()=>{
  assert.deepEqual(segments(environment(appointment)),[]);
});
test('Se conservan exclusiones de reuniones laborales, eventos informativos y especiales',()=>{
  for(const changes of [{work:true},{busy:false},{allDay:true},{continues:true},{type:'focusTime'},{type:'workingLocation'},{type:'outOfOffice'},{type:'birthday'},{end:1380}]){
    const box=environment({...appointment,...changes},{type:'basic',outbound:15,return:15});
    assert.deepEqual(segments(box),[]);
  }
});
test('Un vuelo importado conserva sus reservas específicas',()=>{
  const box=environment({...appointment,name:'Vuelo a Madrid',end:900},{type:'none',outbound:30,travel:{origin:'Casa',terminal:'Aeropuerto',arrivalMargin:60}});
  assert.deepEqual(segments(box).map(x=>[x.key,x.at,x.duration]),[['outbound',570,30],['travel-buffer',600,60]]);
});
