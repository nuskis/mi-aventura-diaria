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
  let mockDay = '2026-01-02';
  let nextId = 0;
  let writeFailuresRemaining = options.writeFailures ?? 0;
  const client = {
    auth: { getSession: async () => ({ data: {} }) },
    from() {
      const query = {
        operation: 'read',
        select(columns) { this.columns = columns; return this; },
        eq() { return this; },
        update(value) { this.operation = 'write'; writes.push(value); return this; },
        insert(value) { this.operation = 'write'; writes.push(value); return this; },
        async maybeSingle() {
          if (this.operation === 'read') {
            reads.push(this.columns);
            const response = options.read ? await options.read(this.columns) :
              options.readError ? { data: null, error: options.readError } : { data: remoteRow, error: null };
            if (this.columns === 'updated_at' && response.data)
              return { ...response, data: { updated_at: response.data.updated_at } };
            return response;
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
  const networkEvents = new Map();
  const navigator = {onLine:true};
  const context = vm.createContext({
    navigator, googleBlocks: () => [],
    window: { supabase: { createClient: () => client }, addEventListener(name,listener) { networkEvents.set(name,listener); } },
    document: { querySelector: (selector) => selector === 'main' ? element('main') : null, getElementById: () => null, addEventListener() {} },
    $: element, KEY: 'test', s: {}, valid: value => !!value && typeof value === 'object',
    fresh: () => ({}), render() {}, ritualEditing: false, ritualStep: 0,
    uid: () => 'copy-' + ++nextId, day: () => mockDay, enableAlarms() {}, autoUnlockAlarm() {},
    alarmTick() {}, setInterval() {}, alert() {}, confirm: () => false,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  });
  for (const script of ['recovery', 'sync']) {
    vm.runInContext(readFileSync('js/' + script + '.js', 'utf8'), context);
  }
  // Este banco de pruebas simula exclusivamente localStorage; IndexedDB se prueba en Chromium.
  vm.runInContext('useIndexedPending = () => false', context);
  context.catchUpOverdueRun = () => false;
  context.save = () => vm.runInContext('queueSync()', context);
  return { context, writes, reads, storage, elements, setConnection: online => { navigator.onLine=online; return networkEvents.get(online?'online':'offline')?.(); }, setDay: (day) => { mockDay = day; }, enter: () => vm.runInContext("enter({user:{id:'user'}})", context) };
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
  assert.equal(harness.elements.get('authbox').hidden, false);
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

test('Las copias automáticas conservan siete días y se aíslan por cuenta', async () => {
  const harness = createHarness({ data: { tasks: ['remota'] }, updated_at: 'revision-1' });
  await harness.enter();
  for (let day = 3; day <= 10; day++) {
    harness.setDay('2026-01-' + String(day).padStart(2, '0'));
    vm.runInContext("recordConfirmedVersion(s, 'revision-1')", harness.context);
  }
  const versions = JSON.parse(harness.storage.get('test-versions-user'));
  assert.equal(versions.length, 7);
  assert.equal(versions[0].id, 'daily:2026-01-10');
  assert.equal(versions.at(-1).id, 'daily:2026-01-04');
  assert.equal(vm.runInContext("recoveryVersions('otra-cuenta').length", harness.context), 0);
});

test('Resolver un conflicto archiva ambas versiones sin sobrescribir la nube', async () => {
  const harness = createHarness(
    { data: { tasks: ['remota'] }, updated_at: 'revision-2' },
    { data: { tasks: ['local'] }, revision: 'revision-1', dirty: true },
  );
  await harness.enter();
  assert.equal(harness.elements.get('retrySync').hidden, false);
  await vm.runInContext('resolveWithCloud()', harness.context);
  const versions = JSON.parse(harness.storage.get('test-versions-user'));
  assert.deepEqual(versions.map(({ kind, data }) => [kind, data.tasks[0]]), [
    ['remote', 'remota'], ['local', 'local'],
  ]);
  assert.equal(harness.elements.get('app').inert, false);
  assert.equal(JSON.parse(harness.storage.get('test-pending-user')).dirty, false);
  assert.equal(harness.writes.length, 0);
});

test('El conflicto permanece recuperable si no se puede guardar el historial', async () => {
  const pending = { data: { tasks: ['local'] }, revision: 'revision-1', dirty: true };
  const harness = createHarness({ data: { tasks: ['remota'] }, updated_at: 'revision-2' }, pending);
  await harness.enter();
  harness.context.localStorage.setItem = () => { throw Error('Cuota agotada'); };
  await vm.runInContext('resolveWithCloud()', harness.context);
  assert.equal(harness.elements.get('app').inert, true);
  assert.deepEqual(JSON.parse(harness.storage.get('test-pending-user')), pending);
  assert.equal(harness.writes.length, 0);
});

test('Restaurar conserva la versión actual y sincroniza la elegida', async () => {
  const harness = createHarness({ data: { tasks: ['actual'] }, updated_at: '2026-01-01T00:00:00.000Z' });
  await harness.enter();
  vm.runInContext("restoreVersion({tasks:['anterior']})", harness.context);
  await new Promise((resolve) => setImmediate(resolve));
  const versions = JSON.parse(harness.storage.get('test-versions-user'));
  assert.equal(versions.find(({ kind }) => kind === 'previous').data.tasks[0], 'actual');
  assert.equal(harness.writes[0].data.tasks[0], 'anterior');
});

test('Una lectura tardía no sustituye una revisión recibida mientras esperaba', async () => {
  const responses = [];
  const harness = createHarness(null, null, {
    read: () => new Promise((resolve) => responses.push(resolve)),
  });
  const session = harness.enter();
  responses.shift()({ data: { data: { tasks: ['inicial'] }, updated_at: 'revision-1' } });
  await session;
  const slow = vm.runInContext('refresh()', harness.context);
  const fast = vm.runInContext('refresh()', harness.context);
  responses.pop()({ data: { updated_at: 'revision-3' } });
  // La consulta de metadatos inicia una segunda lectura con el contenido.
  await new Promise(resolve => setImmediate(resolve));
  responses.pop()({ data: { data: { tasks: ['actual'] }, updated_at: 'revision-3' } });
  await fast;
  responses.pop()({ data: { data: { tasks: ['anterior'] }, updated_at: 'revision-2' } });
  await slow;
  assert.equal(harness.context.s.tasks[0], 'actual');
});

test('Una revisión remota anterior no sustituye el estado ni el historial actual', async () => {
  let row = { data: { tasks: ['actual'] }, updated_at: '2026-01-03T08:00:00.000Z' };
  const harness = createHarness(null, null, { read: async () => ({ data: row }) });
  await harness.enter();
  row = { data: { tasks: ['anterior'] }, updated_at: '2026-01-03T07:00:00.000Z' };
  await vm.runInContext('refresh()', harness.context);
  assert.equal(harness.context.s.tasks[0], 'actual');
  const records = JSON.parse(harness.storage.get('test-versions-user'));
  assert.equal(records[0].data.tasks[0], 'actual');
  assert.equal(harness.writes.length, 0);
});

test('Una revisión sin cambios no descarga los datos completos', async () => {
  const harness = createHarness({ data: { tasks: ['historial'] }, updated_at: '2026-01-03T08:00:00.000Z' });
  await harness.enter();
  for (let i=0; i<10; i++) await vm.runInContext('refresh()', harness.context);
  assert.deepEqual(harness.reads, ['data,updated_at', ...Array(10).fill('updated_at')]);
  assert.equal(harness.writes.length, 0);
});

test('Una revisión nueva descarga el estado una vez y actualiza la copia local', async () => {
  let row = {data:{tasks:['anterior']},updated_at:'2026-01-03T08:00:00.000Z'};
  const harness = createHarness(null, null, {read: async () => ({data:row})});
  await harness.enter();
  row = {data:{tasks:['nuevo']},updated_at:'2026-01-03T08:01:00.000Z'};
  await vm.runInContext('refresh()', harness.context);
  await vm.runInContext('refresh()', harness.context);
  assert.deepEqual(harness.reads, ['data,updated_at','updated_at','data,updated_at','updated_at']);
  assert.equal(harness.context.s.tasks[0], 'nuevo');
  assert.equal(JSON.parse(harness.storage.get('test-pending-user')).data.tasks[0], 'nuevo');
  assert.equal(harness.writes.length, 0);
});

test('Una modificación local durante la consulta de revisión impide descargar y sustituir el estado', async () => {
  let release;
  const harness = createHarness(null,null,{read: columns => columns === 'updated_at'
    ? new Promise(resolve => { release=resolve; })
    : Promise.resolve({data:{data:{tasks:['inicial']},updated_at:'2026-01-01T00:00:00.000Z'}})});
  await harness.enter();
  const waiting = vm.runInContext('refresh()',harness.context);
  harness.context.s.tasks.push('local');
  vm.runInContext('queueSync()',harness.context);
  await new Promise(resolve=>setImmediate(resolve));
  release({data:{updated_at:'2026-01-03T00:00:00.000Z'}});
  await waiting;
  assert.deepEqual(harness.reads,['data,updated_at','updated_at']);
  assert.equal(harness.context.s.tasks.at(-1),'local');
  assert.equal(harness.writes.length,1);
});


test('La misma revisión diaria no reescribe el historial y una anterior no lo reemplaza', async () => {
  const harness = createHarness({data:{tasks:['original']},updated_at:'2026-01-02T08:00:00.000Z'});
  await harness.enter();
  let writes = 0;
  const set = harness.context.localStorage.setItem;
  harness.context.localStorage.setItem = (key,value) => { if(key.includes('-versions-')) writes++; set(key,value); };
  vm.runInContext("recordConfirmedVersion(s, '2026-01-02T08:00:00.000Z')",harness.context);
  vm.runInContext("recordConfirmedVersion({tasks:['older']}, '2026-01-02T07:00:00.000Z')",harness.context);
  assert.equal(writes,0);
  assert.equal(JSON.parse(harness.storage.get('test-versions-user'))[0].data.tasks[0],'original');
  vm.runInContext("recordConfirmedVersion({tasks:['newer']}, '2026-01-02T09:00:00.000Z')",harness.context);
  assert.equal(writes,1);
  assert.equal(JSON.parse(harness.storage.get('test-versions-user'))[0].data.tasks[0],'newer');
});

test('El aviso de copia pendiente permanece si la nube confirma pero falla el almacenamiento local', async () => {
  const harness = createHarness({data:{tasks:['initial']},updated_at:'2026-01-01T00:00:00.000Z'});
  await harness.enter();
  const set=harness.context.localStorage.setItem;
  harness.context.localStorage.setItem=(key,value)=>{if(key.includes('-pending-'))throw Error('Cuota');set(key,value);};
  vm.runInContext("s.tasks.push('new');queueSync()",harness.context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(harness.writes.length,1);
  assert.match(harness.elements.get('syncstatus').textContent,/Sincronizado/);
  assert.match(harness.elements.get('syncstatus').textContent,/No se pudo guardar la copia local pendiente/);
  harness.context.localStorage.setItem=set;
  vm.runInContext("s.tasks.push('next');queueSync()",harness.context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.doesNotMatch(harness.elements.get('syncstatus').textContent,/No se pudo guardar la copia local pendiente/);
});


test('Una confirmación perdida no crea conflicto si todo el contenido ya está en la nube',async()=>{
  const pending={data:{tasks:[{id:'one',name:'Misión'}],context:'Valladolid'},revision:'2026-01-01T00:00:00.000Z',dirty:true};
  const row={data:{context:'Valladolid',tasks:[{name:'Misión',id:'one'}]},updated_at:'2026-01-02T00:00:00.000Z'};
  const h=createHarness(row,pending);
  await h.enter();
  assert.equal(vm.runInContext('ready&&!conflict&&!dirty',h.context),true);
  assert.equal(h.writes.length,0);
  assert.deepEqual(JSON.parse(h.storage.get('test-pending-user')),{data:row.data,revision:row.updated_at,dirty:false});
});
test('Igualdad confirmada exige mismos valores, campos y orden de listas',()=>{
  const h=createHarness(null);
  const equal=(a,b)=>{h.context.left=a;h.context.right=b;return vm.runInContext('sameConfirmedState(left,right)',h.context);};
  assert.equal(equal({a:1,b:[{c:null,d:2}]},{b:[{d:2,c:null}],a:1}),true);
  assert.equal(equal({a:[1,2]},{a:[2,1]}),false);
  assert.equal(equal({a:1},{a:'1'}),false);
  assert.equal(equal({a:null},{}),false);
  assert.equal(equal([1],{0:1}),false);
  assert.equal(equal({a:{x:1}},{a:{x:2}}),false);
});
test('Si no se confirma la copia limpia se conserva la pendiente y no se escribe en la nube',async()=>{
  const pending={data:{tasks:['guardada']},revision:'r1',dirty:true};
  const h=createHarness({data:{tasks:['guardada']},updated_at:'r2'},pending);
  const set=h.context.localStorage.setItem;
  h.context.localStorage.setItem=(key,value)=>{if(key==='test-pending-user')throw Error('Cuota agotada');set(key,value);};
  await h.enter();
  assert.equal(vm.runInContext('ready',h.context),false);
  assert.equal(h.writes.length,0);
  assert.deepEqual(JSON.parse(h.storage.get('test-pending-user')),pending);
});


test('La sesión abierta guarda ediciones sin red y sincroniza al recuperar conexión',async()=>{
  const h=createHarness({data:{tasks:['original']},updated_at:'2026-01-01T00:00:00.000Z'});
  await h.enter();
  h.setConnection(false);
  assert.match(h.elements.get('syncstatus').textContent,/Sin conexión/);
  h.context.s.tasks.push('primera');vm.runInContext('queueSync()',h.context);
  h.context.s.tasks.push('segunda');vm.runInContext('queueSync()',h.context);
  await vm.runInContext('refresh()',h.context);
  assert.equal(h.writes.length,0);assert.equal(h.reads.length,1);
  assert.deepEqual(JSON.parse(h.storage.get('test-pending-user')).data.tasks,['original','primera','segunda']);
  assert.equal(vm.runInContext('dirty&&!busy',h.context),true);
  h.setConnection(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.writes.length,1);
  assert.deepEqual(h.writes[0].data.tasks,['original','primera','segunda']);
  assert.equal(vm.runInContext('!dirty&&!busy&&!conflict',h.context),true);
  assert.match(h.elements.get('syncstatus').textContent,/Sincronizado/);
});
test('Reconectar sin ediciones comprueba la revisión y retira el aviso de desconexión',async()=>{
  const h=createHarness({data:{tasks:['original']},updated_at:'2026-01-01T00:00:00.000Z'});
  await h.enter();
  h.setConnection(false);
  h.setConnection(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.writes.length,0);
  assert.deepEqual(h.reads,['data,updated_at','updated_at']);
  assert.match(h.elements.get('syncstatus').textContent,/Sincronizado/);
});
