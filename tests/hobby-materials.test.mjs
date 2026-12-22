import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('Material de aficiones por vivienda: desconocido no bloquea, ausencia explícita sí',()=>{
 const source=readFileSync('js/activities.js','utf8');
 const start=source.indexOf('function hobbyMaterialPreferences(');
 const end=source.indexOf('function activityTime(',start);
 const ctx=vm.createContext({s:{activityPrefs:{}}});
 vm.runInContext(source.slice(start,end),ctx);
 assert.equal(vm.runInContext("hobbyMaterialAvailable(['art','Arte','Hobbies'],'Valladolid')",ctx),true);
 vm.runInContext("s.activityPrefs.art=hobbyMaterialPreferences({material:'Pinturas',material0:'available',material1:'missing'})",ctx);
 assert.equal(vm.runInContext("hobbyMaterialAvailable(['art','Arte','Hobbies'],'Valladolid')",ctx),true);
 assert.equal(vm.runInContext("hobbyMaterialAvailable(['art','Arte','Hobbies'],'Mataró')",ctx),false);
 assert.equal(vm.runInContext("hobbyMaterialAvailable(['art','Arte','Casa'],'Mataró')",ctx),true);
});
