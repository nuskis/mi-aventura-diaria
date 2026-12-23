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
  const box=vm.createContext({s,plan,day:()=>date,nowMinutes:()=>480,parseClock:()=>1320,
    dayPreferences:()=>({context,energy,priorities:[],end:'22:00'}),
    equivalentActivity:(x,t)=>x[0]===t.leisureKey||x[0]===t.optionalKey||x[1]===t.name,
    withOpportunityHistory:(d,fn)=>fn(),opportunityLast:x=>history[x[0]],opportunityRandom:()=>0,
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)});
  vm.runInContext(readFileSync('js/activities.js','utf8'),box);
  vm.runInContext(readFileSync('js/household-catalog.js','utf8'),box);
  box.domesticFocus=()=>null;
  box.opportunityLast=x=>history[x[0]];
  box.opportunityRandom=()=>0;
  box.withOpportunityHistory=(d,fn)=>fn();
  box.activityCatalog=()=>catalog;
  return {task,item,s,plan,catalog,run:()=>vm.runInContext('choosePersonalLeisure(plan,"'+date+'")',box)};
}
test('Personal time selects a real leisure activity, preserves the existing mission and avoids work and reading',()=>{
  const f=fixture({disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','continuar-una-serie-empezada','montar-puzzles']});
  f.run();assert.equal(f.task.leisureKey,'jugar-a-un-videojuego');assert.equal(f.item.name,'Jugar a un videojuego');
  assert.equal(f.s.tasks.length,1);assert.equal(f.item.duration,30);assert.equal(f.task.id,'personal');
  const previous=JSON.stringify(f.task);f.run();assert.equal(JSON.stringify(f.task),previous);
});
test('Five minutes and low energy work with music; unavailable materials and duplicates are excluded',()=>{
  const f=fixture({energy:'Baja',minutes:5,context:'Mataró',otherTasks:[{id:'m',name:'Escuchar mis discos favoritos',date,optionalKey:'escuchar-mis-discos-favoritos'}]});
  f.run();assert.equal(f.task.leisureKey,'descubrir-nuevos-grupos-de-metal');
  const g=fixture({context:'De viaje',disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','continuar-una-serie-empezada']});
  g.run();assert.equal(g.task.name,'Tiempo personal sin obligaciones');assert.equal(g.task.leisureKey,undefined);
});
test('History rotates new choices but a valid existing choice stays stable',()=>{
  const f=fixture({history:{'escuchar-mis-discos-favoritos':'2026-12-08','descubrir-nuevos-grupos-de-metal':'2026-12-07',
    'continuar-una-serie-empezada':'2026-12-06','montar-puzzles':'2026-12-05','jugar-a-un-videojuego':'2026-11-09'}});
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


test('Daily variety avoids yesterday’s planned leisure even without completion',()=>{
  const f=fixture({otherTasks:[{id:'yesterday',date:'2026-12-08',
    routineKey:'routine:2026-12-08:personal',leisureKey:'escuchar-mis-discos-favoritos'}]});
  f.run();assert.equal(f.task.leisureKey,'descubrir-nuevos-grupos-de-metal');
  const previous=JSON.stringify(f.task);f.run();assert.equal(JSON.stringify(f.task),previous);
});
test('Daily variety avoids other completed leisure yesterday and ignores tomorrow',()=>{
  const f=fixture({otherTasks:[
    {id:'yesterday',done:true,doneDate:'2026-12-08',date:'2026-12-08',optionalKey:'escuchar-mis-discos-favoritos'},
    {id:'tomorrow',date:'2026-12-10',routineKey:'routine:2026-12-10:personal',leisureKey:'descubrir-nuevos-grupos-de-metal'}]});
  f.run();assert.equal(f.task.leisureKey,'descubrir-nuevos-grupos-de-metal');
});
test('Repeating a compatible activity is allowed when all other options are unavailable',()=>{
  const f=fixture({energy:'Baja',minutes:5,disabled:['descubrir-nuevos-grupos-de-metal'],
    otherTasks:[{id:'yesterday',date:'2026-12-08',routineKey:'routine:2026-12-08:personal',leisureKey:'escuchar-mis-discos-favoritos'}]});
  f.run();assert.equal(f.task.leisureKey,'escuchar-mis-discos-favoritos');
});

test('Respetar durante todo el día la hora elegida y las aficiones descartadas',()=>{
  const game='jugar-a-un-videojuego',series='continuar-una-serie-empezada';
  const f=fixture({disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','montar-puzzles']});
  f.s.autoGapDismissed={[date]:[game]};
  f.s.activityPrefs={[series]:{time:'morning'}};
  f.run();
  assert.equal(f.task.leisureKey,undefined);
  assert.equal(f.item.name,'Tiempo personal sin obligaciones');
});

test('Nunca intercambiar una lectura protegida o una actividad con avance',()=>{
  for(const flags of [{keepDate:true},{priority:true},{manualMinutes:true},{deferUntil:1220},{actualSteps:[{mins:5}]}]) {
    const f=fixture({otherTasks:[{id:'y',routineKey:'routine:2026-12-08:personal',
      date:'2026-12-08',leisureKey:'escuchar-mis-discos-favoritos'}]});
    const read={id:'r',date,name:'Leer',routineKey:'routine:'+date+':read',...flags};
    f.s.tasks.push(read);
    Object.assign(f.item,{kind:'window',from:1020,to:1320,start:1270,end:1300});
    f.plan.items.push({taskId:'r',kind:'window',status:'pending',duration:30,start:1230,end:1260,
      from:1200,to:1320,deferUntil:flags.deferUntil,actualSteps:flags.actualSteps});
    f.run();
    assert.equal(f.item.start,1270);
    assert.equal(f.plan.items[1].start,1230);
  }
});

test('Una afición sin estrenar entra en la rotación sin sustituir una prioridad alta',()=>{
  const options={disabled:['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','continuar-una-serie-empezada'],
    history:{'jugar-a-un-videojuego':'2026-11-09'}};
  const f=fixture(options);
  f.run();assert.equal(f.task.leisureKey,'montar-puzzles');
  const g=fixture(options);
  g.s.activityPrefs={'jugar-a-un-videojuego':{priority:'alta'}};
  g.run();assert.equal(g.task.leisureKey,'jugar-a-un-videojuego');
});

test('Tiempo breve respeta mínimos, energía, frecuencia, descartes y duración manual',()=>{
  function choose(minutes,key,base,energy='Media',prefs={},disabled=false){
    const f=fixture({minutes,energy,disabled:disabled?[key]:[],history:{[key]:'2026-12-08'}});
    f.catalog.splice(0,f.catalog.length,[key,key,'Hobbies',base,'optional',0]);
    f.s.activityPrefs={[key]:prefs};
    f.run();
    assert.equal(f.item.duration,minutes);
    return f.task.leisureKey;
  }
  const rest='dedicarme-un-rato-sin-movil',write='escribir-como-me-siento',books='comentar-libros-con-amigas';
  assert.equal(choose(5,rest,10,'Baja'),rest);
  assert.equal(choose(5,rest,10,'Media',{mins:10}),undefined);
  assert.equal(choose(5,'escuchar-mis-discos-favoritos',10,'Media',{mins:10}),undefined);
  assert.equal(choose(5,write,10),undefined);
  assert.equal(choose(10,write,10),write);
  assert.equal(choose(10,write,10,'Agotada'),undefined);
  assert.equal(choose(15,books,15),books);
  assert.equal(choose(15,books,15,'Media',{freq:3}),undefined);
  assert.equal(choose(15,books,15,'Media',{},true),undefined);
  assert.equal(choose(30,books,15),undefined);
});
