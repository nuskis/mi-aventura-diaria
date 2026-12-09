import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

// Motor real, sin interfaz, red, credenciales ni datos de usuario.
const modules = [
  'routines-state', 'outings', 'planning', 'execution', 'household-catalog',
  'weather', 'activities', 'adventure', 'missions', 'habit-history', 'alarms',
  'activity-library', 'dashboard', 'core', 'interface', 'state-validation',
  'google-calendar', 'continuation', 'today-tasks', 'shopping', 'recipes',
  'weekly-recipes', 'meal-plan', 'meal-schedule',
];
const scripts = modules.map(name => new vm.Script(
  readFileSync(new URL('../js/' + name + '.js', import.meta.url), 'utf8'),
  { filename: 'js/' + name + '.js' },
));
const fixedTime = new Date(2026, 11, 8, 7, 0).getTime();
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [fixedTime])); }
  static now() { return fixedTime; }
}
const fixture = new vm.Script(
  's = fresh(); s.plans = {}; s.routineConfig = { work: true, workTarget: 420 };' +
  's.dayPreferences = { [day()]: { training: "Hoy descanso", workToday: true } };' +
  'for (let offset = historyDays; offset > 0; offset--) {' +
  '  const date = datePlus(day(), -offset), items = [];' +
  '  for (let index = 0; index < 42; index++) {' +
  '    const skipped = scenario === "omitted" && index === 0;' +
  '    const task = { id: "history-" + date + "-" + index,' +
  '      name: skipped ? "Poner una lavadora" : "Misión ficticia " + index,' +
  '      cat: "Casa", mins: 5, kind: "flex", date, done: !skipped, priority: false };' +
  '    if (skipped) Object.assign(task, { kind: "window", from: 480, to: 1200,' +
  '      optionalKey: "poner-una-lavadora", optionalContext: "Valladolid", laundryStart: true });' +
  '    else task.doneDate = date;' +
  '    s.tasks.push(task);' +
  '    items.push({ ...planItem(task), id: "item-" + task.id, status: skipped ? "skipped" : "done",' +
  '      start: 480 + index * 5, end: 485 + index * 5 });' +
  '  }' +
  '  s.plans[date] = { start: 420, end: 1320, items };' +
  '}'
);
const build = new vm.Script('buildDay(day(), 420, 1320, dayPreferences(day()))');
const inspect = new vm.Script(
  '(() => {' +
  ' const plan = s.plans[day()];' +
  ' const tasks = new Map(s.tasks.map(task => [task.id, task]));' +
  ' const active = plan.items.filter(item => item.status === "pending");' +
  ' const scheduled = active.filter(item => !item.unscheduled && !item.reservationOnly &&' +
  '   Number.isFinite(item.start) && Number.isFinite(item.end)).sort((a,b) => a.start-b.start);' +
  ' const history = Object.entries(s.plans).filter(([date]) => date < day()).flatMap(([,p]) => p.items);' +
  ' return { valid: valid(s), uniqueTasks: tasks.size === s.tasks.length,' +
  '   historyRecords: history.length, omittedRecords: history.filter(i => i.status === "skipped").length,' +
  '   activeWash: active.filter(i => tasks.get(i.taskId)?.optionalKey === "poner-una-lavadora").length,' +
  '   overlaps: scheduled.filter((item,index) => index > 0 && scheduled[index-1].end > item.start).length,' +
  '   plannedWork: workMinutes(plan,day(),1440,true), taskCount: s.tasks.length,' +
  '   serialized: JSON.stringify(s) };' +
  '})()'
);
function runScenario(historyDays, scenario) {
  let id = 0;
  const context = vm.createContext({
    Date: FixedDate, historyDays, scenario, console, structuredClone,
    crypto: { randomUUID: () => 'synthetic-' + (++id) },
    localStorage: { getItem: () => null },
    document: { addEventListener() {}, getElementById: () => null },
    window: {}, alert: message => { throw new Error(message); },
  });
  for (const script of scripts) script.runInContext(context);
  fixture.runInContext(context);
  const started = performance.now();
  build.runInContext(context, { timeout: 120_000 });
  const elapsedMs = performance.now() - started;
  const result = inspect.runInContext(context);
  const { serialized, ...metrics } = result;
  return { ...metrics, elapsedMs: Math.round(elapsedMs), bytes: Buffer.byteLength(serialized, 'utf8') };
}

// Se registran tiempos, no se imponen límites de milisegundos dependientes de la máquina.
for (const scenario of ['normal', 'omitted']) {
  for (const historyDays of [0, 30, 90, 365]) {
    test('Historial acumulado: ' + scenario + ', ' + historyDays + ' días', t => {
      const result = runScenario(historyDays, scenario);
      t.diagnostic(JSON.stringify({ scenario, historyDays, ...result }));
      assert.equal(result.valid, true);
      assert.equal(result.uniqueTasks, true);
      assert.equal(result.historyRecords, historyDays * 42);
      assert.equal(result.omittedRecords, scenario === 'omitted' ? historyDays : 0);
      assert.ok(result.activeWash <= 1, 'No deben acumularse lavadoras antiguas en el horario');
    });
  }
}
