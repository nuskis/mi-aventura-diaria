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
// Referencia exacta de las cinco funciones modificadas en 0.17.106 (23de45b).
// Permite comparar el mismo motor, datos y reloj sin depender de git ni de la red.
const previousPlanning = new vm.Script("function clearAutoGaps(p, d) {\n  let ids = new Set(\n    p.items\n      .filter(\n        (i) =>\n          i.status === 'pending' &&\n          !i.run &&\n          s.tasks.find((t) => t.id === i.taskId)?.autoGap &&\n          !s.tasks.find((t) => t.id === i.taskId)?.continuation &&\n          !s.tasks.find((t) => t.id === i.taskId)?.carryContinuation &&\n          !s.tasks.some((t) => t.continuation?.after === i.taskId) &&\n          !i.actualSteps?.length && !i.actualPauses?.length && !i.deferUntil &&\n          !s.tasks.find((t) => t.id === i.taskId)?.priority\n      )\n      .map((i) => i.taskId)\n  );\n  p.items = p.items.filter((i) => !ids.has(i.taskId));\n  s.tasks = s.tasks.filter((t) => !ids.has(t.id));\n}\n\nfunction plannedWorkTarget(p, d) {\n  const omitted = p.items\n    .filter((i) => i.status === 'skipped' && isAutoWork(s.tasks.find((t) => t.id === i.taskId)))\n    .reduce((total, i) => total + i.duration, 0);\n  return Math.max(0, workTarget(d) - omitted);\n}\n\nfunction plannedLaundryAttendance(plan, date, occupied = []) {\n  if (typeof laundryAttendanceWindow !== 'function') return [];\n  const washes = plan.items.filter(i => i.status === 'pending' && !i.run && !i.unscheduled)\n    .map(item => ({item,task:s.tasks.find(t=>t.id===item.taskId)}))\n    .filter(({task})=>task?.optionalKey==='poner-una-lavadora');\n  if (!washes.length) return [];\n  const blocks = occupied.concat(plan.items\n    .filter(i => !i.unscheduled && i.status !== 'skipped')\n    .map(i => [i.start,i.end]),\n    treadmillReservedBlocks(plan).map(e => [e.start,e.end]),\n    Object.keys(s.restSlots || {})\n      .filter(k => k.startsWith(date + ':') && s.restSlots[k])\n      .map(k => [+k.split(':')[1],+k.split(':')[2]]));\n  return washes.map(({item,task})=>({\n    item, window:laundryAttendanceWindow(plan,date,item.end,blocks,task.laundryDryingMode)\n  }));\n}\n\nfunction validateFocus20(p, d) {\n  let end = -Infinity,\n    streak = 0;\n  for (let i of p.items\n    .filter((i) => !i.unscheduled && i.status !== 'skipped' && workTask(i))\n    .sort((a, b) => a.start - b.start)) {\n    if (i.start - end >= 5) streak = 0;\n    let t = s.tasks.find((t) => t.id === i.taskId),\n      allowed = Math.max(0, 50 - streak);\n    if (i.status === 'pending' && !i.run && isAutoWork(t) && i.duration > allowed) {\n      if (allowed < 5) {\n        i.unscheduled = true;\n        continue;\n      }\n      i.duration = allowed;\n      i.end = i.start + allowed;\n      t.mins = allowed;\n    }\n    streak += Math.max(0, i.end - Math.max(i.start, end));\n    end = Math.max(end, i.end);\n  }\n}\n\nfunction reschedule(p, start, d = planDate(), includeNeighbors = true) {\n  const previous = new Map(p.items.filter((item) => item.status === 'pending' && !item.run &&\n    Number.isFinite(item.start) && Number.isFinite(item.end))\n    .filter((item) => !s.tasks.some((task) => task.id === item.taskId && (task.autoGap || isAutoWork(task))))\n    .map((item) => [item.id, { start: item.start, end: item.end, unscheduled: item.unscheduled }]));\n  if (d >= day()) {\n    let stale = new Set(\n      p.items\n        .filter(\n          (i) =>\n            i.status === 'pending' &&\n            !i.run &&\n            i.movedFrom &&\n            i.movedFrom < d &&\n            i.kind !== 'fixed' &&\n            workTask(i) &&\n            !s.tasks.find((t) => t.id === i.taskId)?.workMeeting\n        )\n        .map((i) => i.taskId)\n    );\n    p.items = p.items.filter((i) => !stale.has(i.taskId));\n    s.tasks = s.tasks.filter((t) => !stale.has(t.id));\n  }\n  if (d >= day()) {\n    let l = dayPreferences(d);\n    ensureRoutine(d, l, { enabled: l.workToday, start: l.workStart, end: l.workEnd });\n    for (let t of s.tasks.filter(\n      (t) => !t.done && t.routineKey?.startsWith('routine:' + d + ':') && !isAutoWork(t)\n    ))\n      if (!p.items.some((i) => i.taskId === t.id)) p.items.push(planItem(t));\n  }\n  if (d >= day()) {\n    syncMealSchedule(p, d);\n    syncShoppingReview(p);\n    syncOutings(p, d, start);\n  }\n  for (const item of p.items) releasePriorityGap(s.tasks.find((task) => task.id === item.taskId), item);\n  if (d >= day() && typeof retireDomesticProposals === 'function') retireDomesticProposals();\n  clearTreadmillMissions(p,d);\n  clearAutoGaps(p, d);\n  if (d >= day()) syncVentilation(p, d, start);\n  syncLaundryFollowup(p, d);\n  syncTextileReturns(p,d);\n  syncLaundryStart(p, d);\n  restoreBedMakingDuration(p,d);\n  replan(p, start, d);\n  rebuildWork(p, start, d);\n  const missingWork = adjustWorkPauses(p,d,start);\n  if (missingWork > 0) {\n    recoverWorkGaps(p,d,start,missingWork);\n    if (workMinutes(p,d,1440,true) < plannedWorkTarget(p,d)) recoverWorkPriority(p,d,start);\n  }\n  mergeAdjacentFocus(p);\n  validateFocus20(p, d);\n  p.treadmillSlots = treadmillSlots(p, d, Math.max(start, d === day() ? nowMinutes() : p.start));\n  syncTreadmillMissions(p,d);\n  fillAutoGaps(p, d, start);\n  syncBedMaking(p, d);\n  validatePlannedLaundryAttendance(p,d);\n  overflow(p, d);\n  rememberPlanChanges(p, previous);\n  if (includeNeighbors && d >= day()) {\n    rescheduleOutingNeighbors(p, d);\n    const nextDate = datePlus(d, 1);\n    const nextPlan = s.plans?.[nextDate];\n    const laundryScheduled = p.items.some((item) => item.status === 'pending' &&\n      !item.unscheduled && s.tasks.some((task) => task.id === item.taskId &&\n        Object.hasOwn(laundryDependencies, task.optionalKey)));\n    if (nextPlan && !laundryScheduled && dayPreferences(nextDate).context === dayPreferences(d).context &&\n        syncLaundryFollowup(nextPlan, nextDate))\n      reschedule(nextPlan, nextPlan.start, nextDate, false);\n  }\n}", {filename:'planning-0.17.106-reference.js'});
const rebuild = new vm.Script('reschedule(s.plans[day()], 450, day(), false)');
function runScenario(historyDays, scenario, compareMode = null) {
  let id = 0;
  const context = vm.createContext({
    Date: FixedDate, historyDays, scenario, console, structuredClone,
    crypto: { randomUUID: () => 'synthetic-' + (++id) },
    localStorage: { getItem: () => null },
    document: { addEventListener() {}, getElementById: () => null },
    window: {}, alert: message => { throw new Error(message); },
  });
  for (const script of scripts) script.runInContext(context);
  // La comparación mide exclusivamente las optimizaciones 0.17.107, no las funciones de ocio posteriores.
  if (compareMode) vm.runInContext('fitLeisureRoutines = () => {}; choosePersonalLeisure = () => {};', context);
  if (compareMode === 'previous') {
    previousPlanning.runInContext(context);
    // Aplicar la misma regla de pausas a ambos motores antes de validar la concentración.
    vm.runInContext(`
      const legacyMerge = mergeAdjacentFocus;
      mergeAdjacentFocus = plan => {
        legacyMerge(plan);
        compactShortWorkBlocks(plan, day());
      };
    `, context);
  }
  fixture.runInContext(context);
  const started = performance.now();
  build.runInContext(context, { timeout: 120_000 });
  const elapsedMs = performance.now() - started;
  let rebuildMs = null;
  if (compareMode) {
    const rebuildStart = performance.now();
    rebuild.runInContext(context, { timeout: 120_000 });
    rebuildMs = Math.round(performance.now() - rebuildStart);
  }
  const result = inspect.runInContext(context);
  const { serialized, ...metrics } = result;
  return { ...metrics, elapsedMs: Math.round(elapsedMs), bytes: Buffer.byteLength(serialized, 'utf8'), ...(compareMode ? {serialized,rebuildMs} : {}) };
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

// Mismo proceso y fixture, con orden alterno para reducir el sesgo de calentamiento.
for (const [historyDays, scenario] of [[90,'normal'],[365,'omitted']]) {
  test('Equivalencia completa del planificador: '+scenario+', '+historyDays+' días',t=>{
    const order = scenario === 'normal' ? ['previous','current'] : ['current','previous'];
    const results = Object.fromEntries(order.map(mode=>[mode,runScenario(historyDays,scenario,mode)]));
    assert.equal(results.current.serialized,results.previous.serialized);
    for (const result of Object.values(results)) {
      assert.equal(result.valid,true);
      assert.equal(result.overlaps,0);
      assert.equal(result.plannedWork,420);
      assert.equal(result.historyRecords,historyDays*42);
    }
    t.diagnostic(JSON.stringify({comparison:'planning-106',historyDays,scenario,
      beforeBuildMs:results.previous.elapsedMs,afterBuildMs:results.current.elapsedMs,
      beforeRebuildMs:results.previous.rebuildMs,afterRebuildMs:results.current.rebuildMs}));
  });
}
