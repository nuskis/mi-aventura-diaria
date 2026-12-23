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
    isAutoWork: (task) => !task?.continuation && /:work\d+$/.test(task?.routineKey ?? ''),
    dayPreferences: () => ({ context: taskFields.optionalKey ? 'Valladolid' : 'Viaje', workToday: !!taskFields.routineKey, priorities: [] }),
    routineConfig: () => ({ workTarget: 60, microbreaks: false }),
    ensureRoutine: () => {},
    syncMealSchedule: () => {},
    googleBlocks: () => [],
    datePlus: (source, offset) => {
      const cursor = new Date(source + 'T12:00:00Z');
      cursor.setUTCDate(cursor.getUTCDate() + offset);
      return cursor.toISOString().slice(0, 10);
    },
    googleEvents: () => [],
    optionalChoices: () => [],
    nextDomesticWindow: (date, minute, end) => end,
    domesticAllowanceFilter: () => () => true, // Sin candidatos domésticos en este escenario aislado.
    activityCatalog: () => [['guardar-ropa-en-el-armario', 'Guardar ropa en el armario', 'Casa', 5]],

    routineSteps: () => [['Primer paso', 5], ['Segundo paso', 10]],
    executionEnd: (activity) => activity.end,
  });
  for (const script of ['execution', 'outings', 'continuation', 'household-catalog', 'planning', 'missions', 'dashboard', 'shopping', 'events']) {
    vm.runInContext(readFileSync('js/' + script + '.js', 'utf8'), context);
  }
  return {
    task, item, plan, state,
    controls: () => context.continuationControls(item),
    steps: () => context.executionSteps(item, date),
    saveProgress: (minutes, after) => context.saveContinuation(plan, item, date, minutes, after),
    start: () => context.executionStart(plan, item, 545, date),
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

test('El dormitorio queda pendiente y el vestidor desbloquea su continuación', async () => {
  const quest = scenario('window', {
    optionalKey: 'recoger-objetos-dormitorio', autoGap: true, cat: 'Casa',
  }, { from: 540, to: 570, run: { started: 536, index: 0, steps: [{ name: 'Dormitorio', mins: 30 }], pauses: [{ start: 537, end: 538 }] } });
  assert.equal(quest.saveProgress(7, 'dressing-room'), true);
  quest.replan();
  const prerequisite = quest.plan.items.find((item) => item.name === 'Guardar ropa en el armario');
  assert.equal(quest.item.run, undefined);
  assert.equal(quest.task.continuation.records[0].elapsed, 3);
  assert.equal(quest.item.duration, 7);
  assert.equal(quest.item.unscheduled, true);
  assert.equal(quest.task.done, false);
  assert.equal(quest.start(), false);
  await quest.click('plan-done');
  assert.equal(quest.task.done, false);
  assert.equal(prerequisite.unscheduled, false);
  quest.state.tasks.find((task) => task.id === prerequisite.taskId).done = true;
  prerequisite.status = 'done';
  quest.replan();
  assert.equal(quest.item.unscheduled, false);
  assert.ok(quest.item.start >= prerequisite.end);
  assert.equal(quest.state.tasks.filter((task) => task.id === quest.task.id).length, 1);
});

test('Puede guardar avance sin declarar una dependencia', () => {
  const quest = scenario();
  assert.equal(quest.saveProgress(8, ''), true);
  quest.replan();
  assert.equal(quest.item.status, 'pending');
  assert.equal(quest.item.duration, 8);
  assert.equal(quest.item.start, 541);
});

test('Una rutina puede guardar avance y reanudar solo los pasos pendientes', () => {
  const quest = scenario('window', { routineKey: 'routine:2026-12-07:morning' }, {
    from: 540, to: 700, run: {
      started: 535, index: 1,
      steps: [{ name: 'Primer paso', mins: 5 }, { name: 'Segundo paso', mins: 10 }],
      actual: [{ name: 'Primer paso', start: 535, end: 540 }],
    },
  });
  assert.match(quest.controls(), /Hecho en parte/);
  assert.equal(quest.saveProgress(6, ''), true);
  quest.replan();
  assert.equal(quest.steps().length, 1);
  assert.equal(quest.steps()[0].name, 'Segundo paso');
  assert.equal(quest.steps()[0].mins, 6);
  assert.equal(quest.task.continuation.records[0].steps[0].name, 'Primer paso');
});

test('El trabajo parcial conserva el tiempo efectivo y los minutos pendientes', () => {
  const quest = scenario('window', { routineKey: 'routine:2026-12-07:work0' }, {
    from: 530, to: 700, run: {
      started: 530, index: 0, steps: [{ name: 'Concentración', mins: 30 }],
      pauses: [{ start: 532, end: 534 }],
    },
  });
  assert.equal(quest.saveProgress(20, ''), true);
  quest.replan();
  assert.equal(quest.worked(), 8);
  assert.equal(quest.item.duration, 20);
  assert.equal(quest.item.status, 'pending');
  assert.ok(quest.plan.items.includes(quest.item));
});

test('Un compromiso fijo conserva su reserva al llevar lo pendiente a otro hueco', () => {
  const quest = scenario('fixed', {}, { at: 550, start: 550, end: 580 });
  assert.match(quest.controls(), /Hecho en parte/);
  assert.equal(quest.saveProgress(20, ''), true);
  quest.replan();
  const reservation = quest.plan.items.find((item) => item.reservationOnly);
  assert.equal(reservation.start, 550);
  assert.equal(reservation.end, 580);
  assert.equal(quest.item.start, 580);
  assert.equal(quest.item.kind, 'flex');
  assert.equal(quest.task.done, false);
});
