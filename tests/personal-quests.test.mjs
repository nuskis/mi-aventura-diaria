import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const today='2026-12-16';
function fixture(){
  const s={tasks:[],habits:[],plans:{}};
  const box=vm.createContext({s,day:()=>today,datePlus:d=>d,uid:()=>String(s.tasks.length),
    cats:['Casa','Salud','Hobbies'],habitRewardDays:h=>h.days});
  vm.runInContext(readFileSync('js/adventure.js','utf8'),box);
  return box;
}
test('Retos semanales por días distintos, sin duplicar experiencia ni exigir una racha',()=>{
  const {s,weeklyQuests}=fixture();
  const add=(cat,doneDate,props={})=>s.tasks.push({cat,doneDate,done:true,...props});
  add('Hobbies','2026-12-13');
  add('Hobbies','2026-12-14');
  add('Hobbies','2026-12-14');
  add('Hobbies',today,{optionalKey:'descansar-sin-obligaciones'});
  add('Casa',today,{noReward:true});
  add('Casa','2026-12-17');
  s.habits.push({cat:'Salud',days:[today]});
  const counts=()=>Array.from(weeklyQuests('2026-12-14',today),r=>r[2]);
  assert.deepEqual(counts(),[2,1,1]);
  add('Hobbies',today);add('Casa',today);
  const original=JSON.stringify(s);
  assert.deepEqual(counts(),[3,2,1]);
  assert.equal(JSON.stringify(s),original);
  assert.deepEqual(Array.from(weeklyQuests('2026-12-21','2026-12-27'),r=>r[2]),[0,0,0]);
});
test('Un proyecto conserva su historial y permite solo un paso pendiente',()=>{
  const {s,schedulePersonalStep:add}=fixture();
  const step={date:today,project:'Libro',name:'Capítulo 1',mins:20};
  assert.equal(add(step),true);
  assert.equal(add({...step,project:' libro '}),false);
  s.tasks[0].done=true;
  assert.equal(add({...step,name:'Capítulo 2'}),true);
  assert.equal(s.tasks.length,2);
  assert.equal(add({...step,project:'Otro',date:'2026-12-15'}),false);
  s.plans[today]={closedAt:700};
  assert.equal(add({...step,project:'Otro'}),false);
});

test('Los paisajes se desbloquean por XP y el fondo elegido no cambia el rango',()=>{
  const {s,lunarStage,activeLandscape,avatarOrnaments}=fixture();
  for(const [xp,id] of [[0,'pines'],[299,'pines'],[300,'spire'],[799,'spire'],[800,'aurora'],[1599,'aurora'],[1600,'eclipse']]){
    assert.equal(lunarStage(xp).id,id);
    assert.equal(activeLandscape(xp).id,id);
  }
  s.lunarLandscape='aurora';
  assert.equal(activeLandscape(300).id,'spire');
  assert.equal(activeLandscape(1600).id,'aurora');
  assert.equal(lunarStage(1600).id,'eclipse');
  s.equipped=['Cristal de la aurora'];
  assert.equal(avatarOrnaments(149),'');
  assert.match(avatarOrnaments(150),/42ddcd/);
});
