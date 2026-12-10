import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('js/sync.js','utf8');
const flush=source.slice(source.indexOf('function browserOffline()'),source.indexOf('function recordConfirmedVersion'));
function scenario(response={data:{updated_at:'r2'}},state={tasks:[{id:'one'}]}){
  const calls={writes:[],versions:[],backups:0,strings:0,status:[]};
  const box=vm.createContext({
    s:state,ready:true,busy:false,conflict:false,dirty:true,revision:'r1',account:'owner',sessionGeneration:1,
    conflictedLocal:null,pendingSession:null,pendingBackupFailed:false,offlineNotice:false,calls,
    JSON:{parse:JSON.parse,stringify:v=>{calls.strings++;return JSON.stringify(v);}},
    valid:()=>true,status:t=>calls.status.push(t),backup:()=>calls.backups++,
    writeCloudSnapshot:async(snapshot,owner,base)=>{calls.writes.push({snapshot,owner,base});return response;},
    recordConfirmedVersion:(snapshot,revision)=>calls.versions.push({snapshot,revision}),
    $:()=>({}),
  });
  vm.runInContext(flush,box);
  return {box,calls};
}
test('La confirmación reutiliza la revisión serializada y conserva copia e historial',async()=>{
  const {box,calls}=scenario();
  await vm.runInContext('flush()',box);
  assert.equal(calls.strings,2);
  assert.equal(calls.backups,1);
  assert.equal(calls.versions.length,1);
  assert.equal(box.dirty,false);
  assert.equal(box.busy,false);
  assert.equal(box.revision,'r2');
});
test('Un cambio durante la petición no se pierde y se envía en la revisión siguiente',async()=>{
  const {box,calls}=scenario();
  box.writeCloudSnapshot=async(snapshot,owner,base)=>{
    calls.writes.push({snapshot,owner,base});
    if(calls.writes.length===1)box.s.tasks.push({id:'two'});
    return {data:{updated_at:calls.writes.length===1?'r2':'r3'}};
  };
  await vm.runInContext('flush()',box);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.writes.length,2);
  assert.equal(calls.writes[0].snapshot.tasks.length,1);
  assert.equal(calls.writes[1].snapshot.tasks.length,2);
  assert.equal(calls.writes[1].base,'r2');
  assert.equal(box.revision,'r3');
  assert.equal(box.dirty,false);
});
test('Si la revisión remota cambia se conserva el conflicto sin confirmar una copia incorrecta',async()=>{
  const {box,calls}=scenario({data:null});
  await vm.runInContext('flush()',box);
  assert.equal(box.conflict,true);
  assert.equal(box.dirty,true);
  assert.equal(box.busy,false);
  assert.equal(calls.versions.length,0);
  assert.equal(box.conflictedLocal.data,box.s);
});
test('Un error de serialización no bloquea la sincronización ni escribe en la nube',async()=>{
  const {box,calls}=scenario();
  box.s.self=box.s;
  await vm.runInContext('flush()',box);
  assert.equal(box.busy,false);
  assert.equal(box.dirty,true);
  assert.equal(calls.writes.length,0);
  assert.equal(calls.versions.length,0);
  assert.match(calls.status.at(-1),/Sin guardar en la nube/);
});
