import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-09';
function fixture({energy='Alta',context='Valladolid',minutes=30,taskFields={},itemFields={},disabled=[],otherTasks=[],history={}}={}){
  const task={id:'personal',name:'Tiempo personal sin obligaciones',routineKey:'routine:'+date+':personal',date,mins:30,...taskFields};
  const item={id:'p',taskId:task.id,name:task.name,status:'pending',duration:minutes,start:1200,end:1200+minutes,...itemFields};
  const catalog=[
    ['escuchar-mis-discos-favoritos','Escuchar mis discos favoritos','Hobbies',10,'optional',0],
    ['descubrir-nuevos-grupos-de-metal','Descubrir nuevos grupos de metal','Hobbies',10,'optional',0],
    ['continuar-una-serie-empezada','Continuar una serie empezada','Hobbies',20,'optional',0],
    ['montar-puzzles','Montar puzzles','Hobbies',20,'optional',0],
    ['jugar-a-un-videojuego','Jugar a un videojuego','Hobbies',20,'optional',0],
    ['aprender-odoo-studio','Aprender Odoo Studio','Hobbies',20,'optional',0],
    ['leer-en-el-kindle','Leer en el Kindle','Hobbies',10,'priority',1],
  ];
  const s={tasks:[task,...otherTasks],optionalDisabled:disabled};
  const plan={items:[item]};
  const box=vm.createContext({s,plan,day:()=>date,dayPreferences:()=>({context,energy}),
    equivalentActivity:(x,t)=>x[0]===t.leisureKey||x[0]===t.optionalKey||x[1]===t.name,
    withOpportunityHistory:(d,fn)=>fn(),opportunityLast:x=>history[x[0]],opportunityRandom:()=>0});
  vm.runInContext(readFileSync('js/activities.js','utf8'),box);
  box.activityCatalog=()=>catalog;
  return {task,item,s,run:()=>vm.runInContext('choosePersonalLeisure(plan,"'+date+'")',box)};
}
test('Personal time selects a real leisure activity, preserves the existing mission and avoids work and reading',()=>{
  const f=fixture({disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','continuar-una-serie-empezada','montar-puzzles']});
  f.run();assert.equal(f.task.leisureKey,'jugar-a-un-videojuego');assert.equal(f.item.name,'Jugar a un videojuego');
  assert.equal(f.s.tasks.length,1);assert.equal(f.item.duration,30);assert.equal(f.task.id,'personal');
  const previous=JSON.stringify(f.task);f.run();assert.equal(JSON.stringify(f.task),previous);
});
test('Five minutes and low energy work with music; unavailable materials and duplicates are excluded',()=>{
  const f=fixture({energy:'Baja',minutes:5,context:'Mataró',otherTasks:[{id:'m',date,optionalKey:'escuchar-mis-discos-favoritos'}]});
  f.run();assert.equal(f.task.leisureKey,'descubrir-nuevos-grupos-de-metal');
  const g=fixture({context:'De viaje',disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','continuar-una-serie-empezada']});
  g.run();assert.equal(g.task.name,'Tiempo personal sin obligaciones');assert.equal(g.task.leisureKey,undefined);
});
test('History rotates new choices but a valid existing choice stays stable',()=>{
  const f=fixture({history:{'escuchar-mis-discos-favoritos':'2026-12-08','descubrir-nuevos-grupos-de-metal':'2026-12-07',
    'continuar-una-serie-empezada':'2026-12-06','montar-puzzles':'2026-12-05'}});
  f.run();assert.equal(f.task.leisureKey,'jugar-a-un-videojuego');
  f.item.duration=10;f.run();assert.equal(f.task.leisureKey,'descubrir-nuevos-grupos-de-metal');
});
test('Never replace a started, completed, omitted, manually edited or dependency-protected activity',()=>{
  for(const settings of [{itemFields:{run:{started:1200}}},{itemFields:{status:'done'}},{itemFields:{status:'skipped'}},
    {taskFields:{keepDate:true,name:'Mi actividad'}},{taskFields:{continuation:{records:[]}}},
    {otherTasks:[{id:'next',date,continuation:{after:'personal'}}]}]){
    const f=fixture(settings),before=JSON.stringify(f.task);f.run();assert.equal(JSON.stringify(f.task),before);
  }
});
