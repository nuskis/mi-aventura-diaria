import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const date = '2026-12-05';

function scenario({ imported = [], tasks = [], items = [], preferences = {}, work = {} } = {}) {
  const plan = { start: 420, end: 1440, items };
  const state = {
    tasks, googleAgenda: { blocks: imported }, googleWork: work,
    outingPreferences: preferences, plans: { [date]: plan },
  };
  const context = vm.createContext({
    s: state, day: () => date, nowMinutes: () => 540, planDate: () => date,
    document: { addEventListener() {} },
    datePlus: (source, offset) => {
      const cursor = new Date(source + 'T12:00:00Z');
      cursor.setUTCDate(cursor.getUTCDate() + offset);
      return cursor.toISOString().slice(0, 10);
    },
    isAutoWork: () => false,
    syncMealSchedule: () => {},
    dayPreferences: () => ({}),
    routineSteps: () => [['Ducharme', 8], ['Cuidado facial', 3], ['Peinarme', 3], ['Vestirme', 3]],
    isPetFeeding: (item) => /Comida húmeda/.test(item?.name || ''),
    executionEnd: (item) => item.end,
  });
  for (const script of ['google-calendar', 'outings', 'execution', 'continuation', 'household-catalog', 'planning']) {
    vm.runInContext(readFileSync('js/' + script + '.js', 'utf8'), context);
  }
  return {
    plan, context,
    replan() {
      context.syncOutings(plan, date, 540);
      context.replan(plan, 540, date);
    },
  };
}

test('Planifica una cena manual con cuatro pasos y trayectos en los minutos acordados', () => {
  const dinner = { id: 'dinner', name: 'Cena con amigos', cat: 'Ocio', kind: 'fixed' };
  const { plan, replan } = scenario({
    tasks: [dinner],
    items: [{ taskId: dinner.id, name: dinner.name, kind: 'fixed', at: 1260, duration: 60, status: 'pending' }],
    preferences: { 'manual:dinner': { type: 'full', outbound: 20, return: 15 } },
  });
  replan();
  assert.deepEqual(Array.from(plan.items.filter((i) => i.outing), (i) => [i.name, i.start, i.end]), [
    ['Elegir ropa y vestirme', 1180, 1190],
    ['Peinarme', 1190, 1215],
    ['Maquillarme', 1215, 1225],
    ['Margen y retoques', 1225, 1240],
    ['Desplazamiento de ida', 1240, 1260],
    ['Desplazamiento de vuelta', 1320, 1335],
  ]);
  replan();
  assert.equal(plan.items.length, 7);
});

test('Excluye reuniones, eventos informativos y de día completo y deduplica importaciones', () => {
  const imported = [
    { key: 'social', name: 'Cena con amigos', start: 1260, end: 1320 },
    { key: 'copy', name: 'Cena con amigos', start: 1260, end: 1320 },
    { key: 'work', name: 'Cena con amigos', start: 1000, end: 1080 },
    { key: 'birthday', name: 'Cumpleaños', start: 0, end: 1440, allDay: true, busy: false },
    { key: 'doctor', name: 'Cita médica', start: 600, end: 640 },
  ].map((event) => ({ date, busy: true, ...event }));
  const { plan, context, replan } = scenario({ imported, work: { work: true } });
  replan();
  assert.equal(plan.items.length, 4);
  assert.equal(context.googleBlocks(date).length, 4);
});

test('Detecta solapamientos, reutiliza una ducha reciente y conserva pasos completados tras mover la cita', () => {
  const dinner = { date, key: 'dinner', name: 'Cena con amigos', start: 1260, end: 1320, busy: true };
  const conflict = { date, key: 'busy', name: 'Reunión', start: 1190, end: 1200, busy: true };
  const { plan, replan } = scenario({
    imported: [dinner, conflict],
    tasks: [{ id: 'shower', routineKey: 'routine:' + date + ':shower' }],
    items: [{ taskId: 'shower', status: 'done', start: 1140, end: 1150 }],
    preferences: { 'google:dinner': { type: 'full', outbound: 20, shower: 15 } },
  });
  replan();
  assert.ok(!plan.items.some((i) => i.name === 'Ducharme antes de salir'));
  assert.equal(plan.items.find((i) => i.name === 'Peinarme').unscheduled, true);
  assert.equal(plan.outingConflicts.length, 1);
  const clothes = plan.items.find((i) => i.name === 'Elegir ropa y vestirme');
  clothes.status = 'done';
  dinner.start += 30;
  dinner.end += 30;
  replan();
  assert.equal(clothes.start, 1180);
  assert.equal(plan.items.filter((i) => i.name === clothes.name).length, 1);
  assert.equal(plan.outingConflicts.length, 0);
});

test('Una ocurrencia duplicada conserva sus ajustes si cambia de hora', () => {
  const first = { date, key: 'original', occurrence: 'single-event', name: 'Cena con amigos',
    start: 1260, end: 1320, busy: true };
  const duplicate = { ...first, key: 'duplicate' };
  const { context, plan, replan } = scenario({
    imported: [first, duplicate],
    work: { original: true },
    preferences: { 'google:original': { type: 'full', outbound: 20 } },
  });
  context.preserveGooglePreferences([first, duplicate]);
  assert.equal(context.googleEvents(date).length, 1);
  first.start = duplicate.start = 1200;
  first.end = duplicate.end = 1260;
  first.key = 'new-time';
  assert.equal(context.googleIsWork(context.googleEvents(date)[0]), true);
  replan();
  assert.equal(plan.items.length, 0);
  assert.equal(context.outingPreferences({ key: 'google:single-event' }).outbound, 20);
});

test('Una vuelta atraviesa medianoche en dos tramos incluso fuera del horario ordinario', () => {
  const dinner = { id: 'late', name: 'Cena con amigos', cat: 'Ocio', kind: 'fixed' };
  const { plan, context, replan } = scenario({
    tasks: [dinner],
    items: [{ taskId: dinner.id, name: dinner.name, kind: 'fixed', at: 1380, duration: 50, status: 'pending' }],
    preferences: { 'manual:late': { type: 'none', return: 30 } },
  });
  const tomorrow = { start: 420, end: 1320, items: [] };
  context.s.plans['2026-12-06'] = tomorrow;
  plan.end = 1320;
  replan();
  context.syncOutings(tomorrow, '2026-12-06', tomorrow.start);
  const first = plan.items.find((item) => item.outing);
  const second = tomorrow.items.find((item) => item.outing);
  assert.deepEqual([first.start, first.end, first.unscheduled], [1430, 1440, false]);
  assert.deepEqual([second.start, second.end, second.unscheduled], [0, 20, false]);
  assert.equal(first.outing, second.outing);
  assert.equal(context.findOutingEvent(second.outing, '2026-12-06').sourceDate, date);
  // Cambiar la duración retira el tramo pendiente sobrante sin duplicar la reserva.
  context.s.outingPreferences['manual:late'].return = 10;
  replan();
  context.syncOutings(tomorrow, '2026-12-06', tomorrow.start);
  assert.equal(tomorrow.items.length, 0);
});

test('Calendar conserva el final real de un evento nocturno y detecta un choque en la vuelta', () => {
  const { context } = scenario();
  const tomorrow = '2026-12-06';
  context.s.googleAgenda.blocks = Array.from(context.googleEventBlocks({
    id: 'nocturno', summary: 'Cena con amigos',
    start: { dateTime: '2026-12-05T23:00:00' }, end: { dateTime: '2026-12-06T00:30:00' },
  }, date, '2026-12-07'));
  const [event] = context.googleEvents(date);
  assert.equal(event.end, 1440);
  assert.equal(event.outingEnd, 1470);
  context.s.outingPreferences['google:' + event.occurrence] = { type: 'none', return: 20 };
  const next = { start: 420, end: 1320, items: [
    { taskId: 'fixed', name: 'Compromiso', kind: 'fixed', at: 40, duration: 10, status: 'pending' },
  ] };
  context.s.plans[tomorrow] = next;
  context.syncOutings(next, tomorrow, next.start);
  const arrival = next.items.find((item) => item.outing);
  assert.deepEqual([arrival.start, arrival.end, arrival.unscheduled], [30, 50, true]);
  assert.equal(next.outingConflicts.length, 1);
});

test('El trayecto de ida se divide si la salida es el día anterior', () => {
  const { plan, context, replan } = scenario({
    items: [{ taskId: 'early', name: 'Vuelo', kind: 'fixed', at: 10, duration: 60, status: 'pending' }],
    preferences: { 'manual:early': { type: 'none', outbound: 30 } },
  });
  const previous = { start: 420, end: 1320, items: [] };
  context.s.plans['2026-12-04'] = previous;
  replan();
  context.syncOutings(previous, '2026-12-04', previous.start);
  const morning = plan.items.find((item) => item.outing);
  const evening = previous.items.find((item) => item.outing);
  assert.deepEqual([evening.start, evening.end], [1420, 1440]);
  assert.deepEqual([morning.start, morning.end], [0, 10]);
});

test('Los ajustes del formato anterior siguen a una cita que cambia de día', () => {
  const { context } = scenario();
  const tomorrow = '2026-12-06';
  const event = {
    id: 'moved', iCalUID: 'moved@example.test', calendarKey: 'fixture', summary: 'Cena con amigos',
    start: { dateTime: '2026-12-05T21:00:00' }, end: { dateTime: '2026-12-05T22:00:00' },
  };
  const [stored] = context.googleEventBlocks(event, date, '2026-12-07');
  delete stored.identity;
  context.s.googleWork = { ['occurrence:' + stored.occurrence]: true };
  context.s.googleOverrides = { ['occurrence:' + stored.occurrence]: false };
  context.s.outingPreferences['google:' + stored.occurrence] = { type: 'full', shower: 15, outbound: 20 };
  const [moved] = context.googleEventBlocks({ ...event,
    start: { dateTime: '2026-12-06T21:00:00' }, end: { dateTime: '2026-12-06T22:00:00' },
  }, date, '2026-12-07');
  context.preserveGooglePreferences([stored, moved]);
  context.s.googleAgenda.blocks = [moved];
  const [reimported] = context.googleEvents(tomorrow);
  assert.equal(reimported.busy, false);
  assert.equal(context.googleIsWork(reimported), true);
  assert.equal(context.s.outingPreferences[context.googleOutingPreferenceKey(reimported)].outbound, 20);
  assert.notEqual(context.googleOutingKey(stored), context.googleOutingKey(moved));
});

test('Mover una instancia recurrente no traslada las preferencias a otra', () => {
  const { context } = scenario();
  const base = { iCalUID: 'recurring@example.test', summary: 'Cena con amigos',
    start: { dateTime: '2026-12-06T21:00:00+01:00' }, end: { dateTime: '2026-12-06T22:00:00+01:00' } };
  const firstOriginal = { dateTime: '2026-12-05T21:00:00+01:00' };
  const [first] = context.googleEventBlocks({ ...base, originalStartTime: firstOriginal }, date, '2026-12-08');
  const [same] = context.googleEventBlocks({ ...base, originalStartTime: { dateTime: '2026-12-05T20:00:00Z' } },
    date, '2026-12-08');
  const [different] = context.googleEventBlocks({ ...base, originalStartTime: { dateTime: '2026-12-06T21:00:00+01:00' } },
    date, '2026-12-08');
  assert.equal(context.googlePreferenceKey(first), context.googlePreferenceKey(same));
  assert.notEqual(context.googlePreferenceKey(first), context.googlePreferenceKey(different));
});

test('Reutilizar la preparación conserva la ducha adicional y los trayectos configurados', () => {
  const { plan, replan } = scenario({
    items: [{ taskId: 'second', name: 'Tomar algo', kind: 'fixed', at: 1080, duration: 30, status: 'pending' }],
    preferences: { 'manual:second': { type: 'full', reusePreparation: true, shower: 10, outbound: 20, return: 15 } },
  });
  replan();
  assert.deepEqual(Array.from(plan.items.filter((item) => item.outing), (item) => [item.name, item.start, item.end]), [
    ['Ducharme antes de salir', 1050, 1060],
    ['Desplazamiento de ida', 1060, 1080],
    ['Desplazamiento de vuelta', 1110, 1125],
  ]);
});

test('La alimentación cabe dentro de su franja aunque haya preparación antes de salir', () => {
  const pet = { id: 'food', name: 'Comida húmeda de los animales', kind: 'window', cat: 'Casa' };
  const meal = { taskId: pet.id, name: pet.name, kind: 'window', status: 'pending', from: 780, to: 785, duration: 5 };
  const { plan, replan } = scenario({
    tasks: [pet],
    items: [{ taskId: 'lunch', name: 'Comer con las chicas', kind: 'fixed', at: 840, duration: 120, status: 'pending' }, meal],
    preferences: { 'manual:lunch': { type: 'full', outbound: 40 } },
  });
  replan();
  assert.deepEqual([meal.start, meal.end, meal.unscheduled], [780, 785, false]);
  const steps = plan.items.filter((item) => item.outing);
  assert.equal(steps.length, 5);
  assert.equal(steps.filter((item) => item.unscheduled).length, 0);
  assert.ok(steps.find((item) => item.name === 'Maquillarme').end <= meal.start);
  assert.ok(steps.find((item) => item.name === 'Margen y retoques').start >= meal.end);
  assert.equal(steps.find((item) => item.name === 'Desplazamiento de ida').start, 800);
  assert.equal(plan.items.find((item) => item.taskId === 'lunch').start, 840);
});

test('Si la cita y la ida cubren toda la franja, la comida queda antes de salir', () => {
  const name = 'Comida húmeda de los animales';
  const meal = { taskId: 'food', name, kind: 'window', status: 'pending', from: 780, to: 870, duration: 5 };
  const { plan, replan } = scenario({
    tasks: [{ id: 'food', name, cat: 'Casa' }],
    items: [{ taskId: 'lunch', name: 'Comer fuera', kind: 'fixed', at: 770, duration: 180, status: 'pending' }, meal],
    preferences: { 'manual:lunch': { type: 'full', outbound: 10, return: 20 } },
  });
  replan();
  assert.deepEqual([meal.start, meal.end, meal.unscheduled, meal.outsideMealWindow], [755, 760, false, true]);
  assert.equal(plan.items.find((item) => item.name === 'Desplazamiento de ida').start, 760);
  assert.equal(plan.items.find((item) => item.name === 'Desplazamiento de vuelta').start, 950);
  assert.equal(plan.outingConflicts.length, 0);
});

test('Si ya pasó la franja, se busca después de lo que está ocupado', () => {
  const name = 'Comida húmeda de los animales';
  const meal = { taskId: 'food', name, kind: 'window', status: 'pending', from: 450, to: 500, duration: 5 };
  const { replan } = scenario({
    tasks: [{ id: 'food', name, cat: 'Casa' }],
    items: [{ taskId: 'meeting', name: 'Reunión', kind: 'fixed', at: 520, duration: 40, status: 'pending' }, meal],
  });
  replan();
  assert.deepEqual([meal.start, meal.end, meal.unscheduled, meal.outsideMealWindow], [560, 565, false, true]);
});

test('Si no hay hueco real en todo el día, la comida queda pendiente sin pisar el compromiso', () => {
  const name = 'Comida húmeda de los animales';
  const meal = { taskId: 'food', name, kind: 'window', status: 'pending', from: 780, to: 870, duration: 5 };
  const { plan, replan } = scenario({
    tasks: [{ id: 'food', name, cat: 'Casa' }],
    items: [{ taskId: 'fixed', name: 'Compromiso', kind: 'fixed', at: 540, duration: 900, status: 'pending' }, meal],
  });
  replan();
  assert.equal(meal.unscheduled, true);
  assert.equal(meal.outsideMealWindow, undefined);
  assert.equal(plan.items[0].start, 540);
});

test('La ducha del evento reemplaza solo el paso de ducharse, y retirarla devuelve la rutina original', () => {
  const task = { id: 'daily', name: 'Ducha y arreglo personal', cat: 'Salud',
    routineKey: 'routine:' + date + ':shower' };
  const routine = { taskId: task.id, name: task.name, kind: 'window', status: 'pending', from: 420, to: 1440, duration: 17 };
  const { plan, context, replan } = scenario({
    tasks: [task],
    items: [{ taskId: 'dinner', name: 'Cena con amigos', kind: 'fixed', at: 1260, duration: 60, status: 'pending' }, routine],
    preferences: { 'manual:dinner': { type: 'full', shower: 15, outbound: 20 } },
  });
  replan();
  assert.equal(routine.name, 'Arreglo personal');
  assert.equal(routine.duration, 9);
  assert.deepEqual(Array.from(context.executionSteps(routine, date), (step) => step.name),
    ['Cuidado facial', 'Peinarme', 'Vestirme']);
  assert.ok(plan.items.some((item) => item.outingStep === 'shower' && !item.unscheduled));
  replan();
  assert.equal(routine.duration, 9);

  context.s.outingPreferences['manual:dinner'].shower = 0;
  replan();
  assert.equal(routine.name, 'Ducha y arreglo personal');
  assert.equal(routine.duration, 17);
  assert.equal(context.executionSteps(routine, date)[0].name, 'Ducharme');
});

test('Si la ducha del evento no cabe, se conserva la ducha diaria', () => {
  const task = { id: 'daily', name: 'Ducha y arreglo personal', cat: 'Salud',
    routineKey: 'routine:' + date + ':shower' };
  const routine = { taskId: task.id, name: task.name, kind: 'window', status: 'pending', from: 420, to: 1440, duration: 17 };
  const { plan, replan } = scenario({
    tasks: [task],
    items: [{ taskId: 'dinner', name: 'Cena con amigos', kind: 'fixed', at: 580, duration: 60, status: 'pending' }, routine],
    preferences: { 'manual:dinner': { type: 'full', shower: 15 } },
  });
  replan();
  assert.equal(routine.name, 'Ducha y arreglo personal');
  assert.equal(routine.duration, 17);
  assert.ok(plan.items.some((item) => item.outingStep === 'shower' && item.unscheduled));
});


test('Con ducha se elige la ropa antes y se combina el peinado con vestirse', () => {
  const { plan, replan } = scenario({
    items: [{ taskId: 'dinner', name: 'Cena con amigos', kind: 'fixed', at: 1260, duration: 60, status: 'pending' }],
    preferences: { 'manual:dinner': { type: 'full', shower: 15, outbound: 20 } },
  });
  replan();
  assert.deepEqual(Array.from(plan.items.filter((item) => item.outing), (item) => [item.name, item.start, item.end]), [
    ['Elegir y dejar lista la ropa', 1165, 1175],
    ['Ducharme antes de salir', 1175, 1190],
    ['Peinarme y vestirme', 1190, 1215],
    ['Maquillarme', 1215, 1225],
    ['Margen y retoques', 1225, 1240],
    ['Desplazamiento de ida', 1240, 1260],
  ]);
  const clothes = plan.items.find((item) => item.outingStep === 'clothes');
  clothes.status = 'done';
  replan();
  assert.equal(plan.items.find((item) => item.outingStep === 'clothes'), clothes);
  assert.equal(plan.items.find((item) => item.outingStep === 'shower').start, 1175);
});

test('La preparación básica separa la ropa de la ducha dentro de los diez minutos habituales', () => {
  const { plan, replan } = scenario({
    items: [{ taskId: 'errands', name: 'Recados', kind: 'fixed', at: 720, duration: 30, status: 'pending' }],
    preferences: { 'manual:errands': { type: 'basic', shower: 10 } },
  });
  replan();
  assert.deepEqual(Array.from(plan.items.filter((item) => item.outing), (item) => [item.name, item.start, item.end]), [
    ['Elegir y dejar lista la ropa', 700, 705],
    ['Ducharme antes de salir', 705, 715],
    ['Vestirme', 715, 720],
  ]);
});

test('Una salida ya iniciada conserva la secuencia guardada', () => {
  const key = 'manual:dinner';
  const step = (stepKey, name, at, duration, status) => ({
    taskId: JSON.stringify(['outing', date, key, stepKey]), outing: key,
    outingStep: stepKey, name, kind: 'fixed', at, start: at, end: at + duration, duration, status,
  });
  const shower = step('shower', 'Ducharme antes de salir', 1165, 15, 'done');
  const clothes = step('clothes', 'Elegir ropa y vestirme', 1180, 10, 'pending');
  const { plan, replan } = scenario({
    items: [{ taskId: 'dinner', name: 'Cena con amigos', kind: 'fixed', at: 1260, duration: 60, status: 'pending' },
      shower, clothes],
    preferences: { [key]: { type: 'full', shower: 15, outbound: 20 } },
  });
  replan();
  assert.equal(plan.items.find((item) => item.outingStep === 'shower'), shower);
  const pending = plan.items.find((item) => item.outingStep === 'clothes');
  assert.deepEqual([pending.name, pending.start, pending.unscheduled], [clothes.name, shower.end, false]);
});
