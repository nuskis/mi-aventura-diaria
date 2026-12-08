import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=readFileSync('js/interface.js','utf8');
function scenario(){
  let writes=0,html='';
  const nav={get innerHTML(){return html;},set innerHTML(value){writes++;html=value;}};
  const box=vm.createContext({nav,tabs:['Hoy','Agenda','Mundo'],navIcons:{Hoy:'☀',Agenda:'◷',Mundo:'✦'}});
  vm.runInContext(source,box);
  return {box,nav,writes:()=>writes};
}
test('Actualizar la misma pantalla conserva los nodos de navegación',()=>{
  const {box,nav,writes}=scenario();
  vm.runInContext("renderNavigation(nav,'Hoy');renderNavigation(nav,'Hoy');",box);
  assert.equal(writes(),1);
  assert.match(nav.innerHTML,/data-tab="Hoy" class="active" aria-current="page"/);
});
test('Cambiar de sección actualiza el indicador activo y la accesibilidad',()=>{
  const {box,nav,writes}=scenario();
  vm.runInContext("renderNavigation(nav,'Hoy');renderNavigation(nav,'Agenda');",box);
  assert.equal(writes(),2);
  assert.match(nav.innerHTML,/data-tab="Agenda" class="active" aria-current="page"/);
  assert.match(nav.innerHTML,/data-tab="Hoy" class=""/);
});
test('Cambiar entre apartados del mismo grupo no reconstruye el menú principal',()=>{
  const {box,nav,writes}=scenario();
  vm.runInContext("renderNavigation(nav,'Objetivos','Mundo');renderNavigation(nav,'Recompensas','Mundo');",box);
  assert.equal(writes(),1);
  assert.match(nav.innerHTML,/data-tab="Mundo" class="active" aria-current="page"/);
});
test('Un nuevo elemento de navegación se inicializa aunque la sección no cambie',()=>{
  const {box,nav,writes}=scenario();
  vm.runInContext("renderNavigation(nav,'Hoy');",box);
  const replacement={innerHTML:''};
  box.replacement=replacement;
  vm.runInContext("renderNavigation(replacement,'Hoy');",box);
  assert.equal(writes(),1);
  assert.equal(replacement.innerHTML,nav.innerHTML);
});
