import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Ejecuta el script real con almacenamiento y servidor ficticios, sin red.
function createHarness(remoteRow, pending, options = {}) {
  const elements = new Map();
  const storage = new Map();
  if (pending) storage.set('test-pending-user', JSON.stringify(pending));
  const element = id => {
    if (!elements.has(id)) elements.set(id, { addEventListener() {}, hidden: false });
    return elements.get(id);
  };
  const writes = [];
  const reads = [];
  let writeFailuresRemaining = options.writeFailures ?? 0;
  const client = {
    auth: { getSession: async () => ({ data: {} }) },
    from() {
      const query = {
        operation: 'read',
        select() { return this; },
        eq() { return this; },
        update(value) { this.operation = 'write'; writes.push(value); return this; },
        insert(value) { this.operation = 'write'; writes.push(value); return this; },
        async maybeSingle() {
          if (this.operation === 'read') {
            reads.push(true);
            return options.readError
              ? { data: null, error: options.readError }
              : { data: remoteRow, error: null };
          }
          if (writeFailuresRemaining > 0) {
            writeFailuresRemaining--;
            return { data: null, error: { message: 'Simulated network failure' } };
          }
          return { data: { updated_at: '2026-01-02T00:00:00.000Z' }, error: null };
        }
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
  return { context, writes, reads, storage, elements, enter: () => vm.runInContext("enter({user:{id:'user'}})", context) };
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

test('Read failures keep the login closed and avoid writes', async () => {
  const harness = createHarness(null, null, { readError: { message: 'Simulated outage' } });
  await harness.enter();
  assert.equal(harness.elements.get('main').hidden, true);
  assert.match(harness.elements.get('authmsg').textContent, /Simulated outage/);
  assert.equal(harness.writes.length, 0);
});

test('Failed writes preserve a pending backup and succeed when retried', async () => {
  const pending = { data: { tasks: ['offline'] }, revision: '2026-01-01T00:00:00.000Z', dirty: true };
  const harness = createHarness(
    { data: { tasks: ['remote'] }, updated_at: pending.revision },
    pending,
    { writeFailures: 1 }
  );
  await harness.enter();
  // La primera escritura falla. La copia local debe quedar marcada como pendiente.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(harness.writes.length, 1);
  assert.equal(JSON.parse(harness.storage.get('test-pending-user')).dirty, true);
  assert.equal(harness.elements.get('syncstatus').textContent.includes('Sin guardar'), true);
  await vm.runInContext('flush()', harness.context);
  assert.equal(harness.writes.length, 2);
  assert.equal(JSON.parse(harness.storage.get('test-pending-user')).dirty, false);
  assert.equal(harness.context.s.tasks[0], 'offline');
});
