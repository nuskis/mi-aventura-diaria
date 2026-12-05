import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Ejecuta el script real con almacenamiento y servidor ficticios, sin red.
function createHarness(remoteRow, pending) {
  const elements = new Map();
  const storage = new Map();
  if (pending) storage.set('test-pending-user', JSON.stringify(pending));
  const element = id => {
    if (!elements.has(id)) elements.set(id, { addEventListener() {}, hidden: false });
    return elements.get(id);
  };
  const writes = [];
  const client = {
    auth: { getSession: async () => ({ data: {} }) },
    from() {
      const query = {
        select() { return this; },
        eq() { return this; },
        update(value) { writes.push(value); return this; },
        insert(value) { writes.push(value); return this; },
        async maybeSingle() { return { data: remoteRow, error: null }; }
      };
      return query;
    }
  };
  const context = vm.createContext({
    window: { supabase: { createClient: () => client }, addEventListener() {} },
    document: { querySelector: () => element('main'), addEventListener() {} },
    $: element, KEY: 'test', s: {}, valid: value => !!value && typeof value === 'object',
    fresh: () => ({}), render() {}, enableAlarms() {}, autoUnlockAlarm() {},
    alarmTick() {}, setInterval() {}, alert() {}, confirm: () => false,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  });
  vm.runInContext(readFileSync('js/sync.js', 'utf8'), context);
  return { context, writes, storage, elements, enter: () => vm.runInContext("enter({user:{id:'user'}})", context) };
}

test('Remote state loads without writing when no pending changes exist', async () => {
  const harness = createHarness({ data: { tasks: ['synthetic'] }, updated_at: 'revision-1' });
  await harness.enter();
  assert.equal(harness.context.s.tasks[0], 'synthetic');
  assert.equal(harness.writes.length, 0);
});

test('Conflicting pending state remains intact and blocks editing and writes', async () => {
  const pending = { data: { tasks: ['local'] }, revision: 'revision-1', dirty: true };
  const harness = createHarness({ data: { tasks: ['remote'] }, updated_at: 'revision-2' }, pending);
  await harness.enter();
  assert.equal(harness.context.s.tasks[0], 'remote');
  assert.equal(harness.elements.get('app').inert, true);
  assert.deepEqual(JSON.parse(harness.storage.get('test-pending-user')), pending);
  vm.runInContext('queueSync()', harness.context);
  assert.equal(harness.writes.length, 0);
});

test('Pending changes with the same revision are restored and sent', async () => {
  const pending = { data: { tasks: ['local'] }, revision: '2026-01-01T00:00:00.000Z', dirty: true };
  const harness = createHarness({ data: { tasks: ['remote'] }, updated_at: pending.revision }, pending);
  await harness.enter();
  assert.equal(harness.context.s.tasks[0], 'local');
  assert.equal(harness.writes.length, 1);
  assert.equal(harness.writes[0].data.tasks[0], 'local');
});

test('Finance-only backups are meaningful', () => {
  const harness = createHarness(null);
  assert.equal(vm.runInContext('meaningful({finance:{accounts:[]}})', harness.context), true);
  assert.ok(!vm.runInContext('meaningful({})', harness.context));
});
