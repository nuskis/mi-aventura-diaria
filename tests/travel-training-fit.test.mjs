import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const date='2026-12-10';
function scenario(from=400,to=600,travel=true){
  const flight={name:'Vuelo a Barcelona',start:600,end:690,date,busy:true,type:'fromGmail'};
  const box=vm.createContext({
    s:{tasks:[],plans:{},outingPreferences:{'google:flight':{type:'none',outbound:30,travel:{arrivalMargin:30,origin:'Casa',terminal:'Aeropuerto'}}}},
    date,from,to,day:()=>date,nowMinutes:()=>360,
    dayPreferences:()=>({context:'Valladolid',priorities:[]}),
    googleEvents:d=>d===date&&travel?[flight]:[],googleBlocks:d=>d===date&&travel?[flight]:[],
    googleIsWork:()=>false,googleOutingKey:()=> 'google:flight',googleOutingPreferenceKey:()=> 'google:flight',
    datePlus:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    continuationBlocker:()=>false,isAutoWork:()=>false,isPetFeeding:()=>false,laundryDependencies:{},
  });
  for(const name of ['outings','planning','execution'])vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  return JSON.parse(JSON.stringify(vm.runInContext(`(()=>{
    const gym={id:'gym',taskId:'gym',status:'pending',kind:'window',from,to,duration:120};
    const shower={id:'shower',taskId:'shower',status:'pending',kind:'window',from:0,to:1440,duration:20};
    const p={start:360,end:1320,items:[gym,shower]};
    s.tasks=[{id:'gym',name:'Ir al gimnasio',routineKey:'routine:'+date+':gym',date},
      {id:'shower',name:'Ducha y arreglo personal',routineKey:'routine:'+date+':shower',date}];
    for(const segment of outingPlanSegments(p,date)){
      const id='outing-'+segment.key;
      p.items.push({id,taskId:id,name:segment.name,outing:true,kind:'fixed',status:'pending',at:segment.at,duration:segment.duration});
      s.tasks.push({id,date,name:segment.name,outing:true});
    }
    s.plans[date]=p;
    replan(p,360,date);
    return {gym,shower,items:p.items};
  })()`,box)));
}
test('Travel training retains the full duration, preparation and shower before departure',()=>{
  const {gym,shower}=scenario();
  assert.equal(gym.unscheduled,false);assert.equal(gym.duration,120);
  assert.equal(gym.start,400);assert.equal(gym.end,520);
  assert.equal(shower.start,520);assert.equal(shower.end,540);assert.equal(shower.unscheduled,false);
});
test('Training alone is not enough if the shower cannot fit before departure',()=>{
  const {gym,shower}=scenario(410,600);
  assert.equal(gym.unscheduled,true);assert.equal(gym.duration,120);
  assert.equal(shower.unscheduled,false);
});
test('A later compatible training window can accommodate training and shower after the flight',()=>{
  const {gym,shower}=scenario(410,900);
  assert.equal(gym.unscheduled,false);assert.equal(gym.start,690);
  assert.equal(gym.end,810);assert.equal(shower.start,810);assert.equal(shower.end,830);
});
test('Normal days retain the existing independent shower scheduling',()=>{
  const {gym,shower}=scenario(410,600,false);
  assert.equal(gym.unscheduled,false);assert.equal(gym.duration,120);assert.equal(shower.unscheduled,false);
});
