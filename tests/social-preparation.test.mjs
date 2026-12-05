import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../js/planning.js', import.meta.url), 'utf8'), context);
test('Reserva una hora para cenas y excluye reuniones y gimnasio', () => {
  const blocks = context.socialPreparationBlocks([
    {name:'Cena con amigos',start:1260,end:1380},
    {name:'Reunión cliente',start:600,end:660},
    {name:'Gimnasio',start:420,end:480}
  ]);
  assert.equal(blocks.length,1);
  assert.equal(blocks[0].start,1200);
  assert.equal(blocks[0].end,1260);
});
