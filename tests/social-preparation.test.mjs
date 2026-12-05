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
    isAutoWork: () => false,
    executionEnd: (item) => item.end,
  });
  for (const script of ['google-calendar', 'outings', 'continuation', 'planning']) {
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
