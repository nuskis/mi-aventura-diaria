import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';

function device() {
  const context = vm.createContext({ crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, structuredClone });
  for (const script of ['js/backup-crypto.js', 'js/finance-vault.js'])
    vm.runInContext(readFileSync(script, 'utf8'), context);
  return context;
}

const owner = 'cuenta-ficticia';
const password = 'frase independiente de prueba';
const original = {
  context: 'Valladolid',
  finance: {
    version: 2,
    balances: { test: 21.75 },
    movements: [{ type: 'expense', amount: 1.25, note: 'Movimiento ficticio' }],
    closes: [{ month: '2026-11', totals: [3, 5] }],
    pin: { salt: 'sal-ficticia', hash: 'hash-ficticio' },
    unknownField: { preserve: true },
  },
};

test('Una segunda instancia recupera una copia independiente y conserva los cambios de agenda', async () => {
  const first = device();
  const second = device();
  const candidate = await first.prepareFinanceMigration(original, owner, password);
  const portableVault = JSON.stringify(candidate.financeVault);
  assert.equal(Object.hasOwn(candidate, 'finance'), false);
  assert.doesNotMatch(portableVault, /Movimiento ficticio|hash-ficticio|frase independiente/);
  const recovered = await second.recoverFinanceMigration(
    { context: 'Mataró' }, owner, password, JSON.parse(portableVault),
  );
  assert.equal(recovered.context, 'Mataró');
  assert.deepEqual(structuredClone(recovered.finance), original.finance);
  assert.equal(Object.hasOwn(recovered, 'financeVault'), false);
  assert.equal(original.context, 'Valladolid');
});

test('El prototipo rechaza PIN corto, contraseña errónea, otra cuenta y copia alterada', async () => {
  const testDevice = device();
  await assert.rejects(testDevice.prepareFinanceMigration(original, owner, '7268'));
  const candidate = await testDevice.prepareFinanceMigration(original, owner, password);
  await assert.rejects(testDevice.recoverFinanceMigration(candidate, owner, 'contraseña equivocada'));
  await assert.rejects(testDevice.recoverFinanceMigration(candidate, 'otra-cuenta', password), /esta cuenta/);
  const damaged = structuredClone(candidate);
  damaged.financeVault.ciphertext[0] ^= 1;
  await assert.rejects(testDevice.recoverFinanceMigration(damaged, owner, password));
  await assert.rejects(testDevice.recoverFinanceMigration(original, owner, password, candidate.financeVault), /ya contiene/);
  assert.equal(Object.hasOwn(candidate, 'finance'), false);
});

test('La migración captura la revisión completa antes de comenzar el cifrado', async () => {
  const testDevice = device();
  const changing = structuredClone(original);
  const pending = testDevice.prepareFinanceMigration(changing, owner, password);
  changing.finance.balances.test = 999;
  changing.context = 'Viaje';
  const candidate = await pending;
  assert.equal(candidate.context, original.context);
  const recovered = await testDevice.recoverFinanceMigration(candidate, owner, password);
  assert.deepEqual(structuredClone(recovered.finance), original.finance);
});

test('Una copia independiente anterior no reemplaza el sobre financiero actual', async () => {
  const testDevice = device();
  const older = await testDevice.prepareFinanceMigration(original, owner, password);
  const current = await testDevice.prepareFinanceMigration({
    ...original, finance: { ...original.finance, balances: { test: 50 } },
  }, owner, password);
  await assert.rejects(testDevice.recoverFinanceMigration(current, owner, password, older.financeVault),
                       /no coincide/);
  const restored = await testDevice.recoverFinanceMigration(current, owner, password);
  assert.equal(restored.finance.balances.test, 50);
});

test('Recuperar una copia independiente solo se ofrece si Dinero está vacío', () => {
  const testDevice = device();
  testDevice.moneyDefaults2 = () => ({
    version: 2, balances: { test: 0 }, movements: [], goals: { test: { target: 0 } },
  });
  vm.runInContext(readFileSync('js/finance-restore.js', 'utf8'), testDevice);
  const canRecover = testDevice.canRecoverEmptyFinance;
  assert.equal(canRecover({}), true);
  assert.equal(canRecover({ finance: {
    pin: { hash: 'ficticio' }, month: '2026-12', updated: '2026-12-05',
    movements: [], balances: { test: 0 }, version: 2,
  } }), true);
  assert.equal(canRecover({ finance: original.finance }), false);
  assert.equal(canRecover({ finance: { version: 2, balances: { test: -1 } } }), false);
  assert.equal(canRecover({ finance: { version: 2, goals: { test: { target: 20 } } } }), false);
  assert.equal(canRecover({ finance: { version: 2, movements: [{ amount: 0 }] } }), false);
  assert.equal(canRecover({ finance: { version: 2, unknownHistory: [] } }), false);
  assert.equal(canRecover({ finance: { version: 1 } }), false);
  assert.equal(canRecover({ financeVault: {} }), false);
});
