import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const context=vm.createContext({KEY:'test',dailyVersions:7,safetyVersions:4,
  valid:data=>!!data&&typeof data==='object'});
vm.runInContext(readFileSync('js/recovery-primary.js','utf8'),context);
const merge=(...groups)=>{
  context.groups=groups;
  return JSON.parse(JSON.stringify(vm.runInContext('mergePrimaryRecoveryVersions(...groups)',context)));
};
const daily=(n,revision,date=revision)=>({id:'daily:2026-01-'+String(n).padStart(2,'0'),kind:'daily',
  revision,date,data:{tasks:[revision]}});
const copy=(id,date)=>({id,kind:'previous',date,data:{tasks:[id]}});

test('La importación conserva las revisiones nuevas y no reescribe las idénticas',()=>{
  const existing=daily(2,'2026-01-02T10:00:00Z');
  const same=daily(2,existing.revision,'2026-01-02T12:00:00Z');
  const older=daily(2,'2026-01-02T09:00:00Z','2026-01-02T13:00:00Z');
  assert.deepEqual(merge([existing],[same],[older]),[existing]);
  const newer=daily(2,'2026-01-02T11:00:00Z');
  assert.deepEqual(merge([existing],[newer]),[newer]);
});
test('La retención de siete días y cuatro copias no depende del orden de importación',()=>{
  const days=Array.from({length:10},(_,i)=>daily(i+1,'2026-01-'+String(i+1).padStart(2,'0')+'T10:00:00Z'));
  const safety=Array.from({length:6},(_,i)=>copy('copy-'+i,'2026-01-0'+(i+1)+'T10:00:00Z'));
  const records=merge(days.slice(5),safety.slice(2),days.slice(0,5),safety.slice(0,2));
  assert.deepEqual(records.map(e=>e.id),[...days.slice(3).reverse(),...safety.slice(2).reverse()].map(e=>e.id));
});
test('Una colisión de identificadores de seguridad no descarta copias silenciosamente',()=>{
  const a=copy('same','2026-01-01T10:00:00Z');
  assert.throws(()=>merge([a],[{...a,data:{tasks:['different']}}]),/mismo identificador/);
  assert.throws(()=>merge([{id:'invalid',data:null}]),/incompatible/);
});

test('Solo se omite la escritura si se conservan las mismas entradas y originales',()=>{
  const a=daily(1,'2026-01-01'),b=daily(2,'2026-01-02');
  const previous={versions:[b,a],legacy:null,retiredSource:null};
  const same=patch=>context.unchangedPrimaryArchive(previous,{...previous,...patch});
  assert.ok(same({versions:[b,a]}));
  assert.ok(!same({versions:[a,b]}));
  assert.ok(!same({versions:[b]}));
  assert.ok(!same({versions:[{...b,revision:'2026-01-03'},a]}));
  assert.ok(!same({legacy:'original'}));
  assert.ok(!same({retiredSource:'[]'}));
});
