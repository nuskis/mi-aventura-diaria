import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function scenario(kind = 'flex', taskFields = {}, itemFields = {}) {
  const date = '2026-12-07';
  const task = { id: 'quest', name: 'Actividad de prueba', date, kind, mins: 30, done: false, ...taskFields };
  const item = { id: 'slot', taskId: task.id, name: task.name, kind, status: 'pending', start: 540, end: 570, duration: 30, ...itemFields };
  const plan = { start: 540, end: 700, items: [item] };
  const state = { tasks: [task], habits: [], goals: [], rewards: [], plans: { [date]: plan } };
  const handlers = {};
  let saves = 0;
  let nextId = 0;
  const context = vm.createContext({
    document: { addEventListener: (event, handler) => { handlers[event] = handler; } },
    s: state,
    day: () => date,
    planDate: () => date,
    nowMinutes: () => 540,
    planNow: () => 540,
    plan: plan,
    getPlan: () => plan,
    save: () => { saves++; },
    valid: () => true,
    render: () => {},
    alert: () => {},
    esc: String,
    uid: () => String(++nextId),
    isPetFeeding: (activity) => !!activity?.pet,
    isAutoWork: (task) => /:work\d+$/.test(task?.routineKey ?? ''),
    dayPreferences: () => ({ context: 'Viaje', workToday: !!taskFields.routineKey, priorities: [] }),
    routineConfig: () => ({ workTarget: 60, microbreaks: false }),
    ensureRoutine: () => {},
    googleBlocks: () => [],
    googleEvents: () => [],
    laundryState: () => null,
    optionalChoices: () => [],
    executionEnd: (activity) => activity.end,
  });
  for (const script of ['execution', 'outings', 'planning', 'dashboard', 'events']) {
    vm.runInContext(readFileSync('js/' + script + '.js', 'utf8'), context);
  }
  return {
    task, item, plan,
    options: () => context.currentActivityOptions(item),
    click: (action) => handlers.click({ target: { closest: () => ({ dataset: { action, id: item.id } }) } }),
    saves: () => saves,
    replan: () => context.reschedule(plan, 540, date),
    worked: () => context.workMinutes(plan, date, 700),
  };
}

test('Omitir conserva el registro, libera el hueco y permite recuperar la actividad', async () => {
  const quest = scenario();
  assert.match(quest.options(), /data-action="plan-omit"/);
  await quest.click('plan-omit');
  assert.equal(quest.saves(), 1);
  assert.equal(quest.item.status, 'skipped');
  assert.equal(quest.task.done, false);
  assert.equal(quest.task.doneDate, undefined);
  quest.replan();
  assert.deepEqual(quest.plan.items, [quest.item]);
  await quest.click('plan-restore');
  assert.equal(quest.item.status, 'pending');
  assert.equal(quest.item.start, 540);
});

test('Aplazar mantiene la actividad pendiente y reserva una nueva hora', async () => {
  const quest = scenario();
  assert.match(quest.options(), /data-action="plan-defer"/);
  await quest.click('plan-defer');
  assert.equal(quest.item.status, 'pending');
  assert.equal(quest.item.start, 600);
  assert.equal(quest.item.unscheduled, false);
});

test('El trabajo automático omitido no cuenta como realizado ni se genera de nuevo', async () => {
  const quest = scenario('window', { routineKey: 'routine:2026-12-07:work0' }, { from: 540, to: 700 });
  await quest.click('plan-omit');
  quest.replan();
  assert.equal(quest.item.status, 'skipped');
  assert.equal(quest.worked(), 0);
  assert.equal(quest.plan.items.filter((item) => item.status === 'pending').reduce((total, item) => total + item.duration, 0), 30);
});

test('Las actividades fijas, en ejecución y de alimentación conservan sus protecciones', async () => {
  for (const quest of [scenario('fixed'), scenario('flex', {}, { run: {} }), scenario('window', { pet: true })]) {
    assert.doesNotMatch(quest.options(), /plan-omit/);
    await quest.click('plan-omit');
    assert.equal(quest.item.status, 'pending');
    assert.equal(quest.saves(), 0);
  }
});
