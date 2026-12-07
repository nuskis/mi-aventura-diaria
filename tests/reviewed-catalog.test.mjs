import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});
vm.runInContext(readFileSync('js/household-catalog.js','utf8'),context);
test('Catálogo revisado: claves únicas, ocho habitaciones y fases pendientes protegidas',()=>{
const result=vm.runInContext('({all:opportunityCatalog.map(x=>x[0]),reviewed:reviewedRoomActivities.map(x=>[x[0],domesticRoom(x)]),pending:[...pendingRoomActivityKeys],retired:[...retiredRoomActivityKeys]})',context);
assert.equal(new Set(result.all).size,result.all.length);
assert.equal(new Set(result.reviewed.map(x=>x[1])).size,8);
for(const key of [...result.pending,...result.retired]) assert.ok(!result.all.includes(key),key);
assert.ok(result.all.includes('guardar-ropa-en-el-armario'));
});
