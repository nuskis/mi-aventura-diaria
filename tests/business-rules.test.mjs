import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Ejecuta las funciones reales de producción con datos sintéticos, sin cuentas ni sincronización.
function loadFunction(path, name, globals = {}) {
  const source = readFileSync(path, 'utf8');
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name);
  const end = source.indexOf('\n}', start);
  assert.ok(end > start);
  const context = vm.createContext(globals);
  vm.runInContext(source.slice(start, end + 2), context);
  return (...args) => {
    const result = context[name](...args);
    return result === undefined ? undefined : JSON.parse(JSON.stringify(result));
  };
}

test('Effective time excludes overlapping pauses', () => {
  const netSpans = loadFunction('js/execution.js', 'netSpans');
  assert.deepEqual(netSpans(0, 60, [{start:10,end:25},{start:20,end:35}]), [[0,10],[35,60]]);
  assert.deepEqual(netSpans(0, 60, [{start:30}]), [[0,30]]);
  assert.deepEqual(netSpans(0, 60, []), [[0,60]]);
});

test('Duration learning requires enough valid samples and limits changes', () => {
  const learn = loadFunction('js/routines-state.js', 'learnedStepMinutes');
  assert.equal(learn([20,20], 10), 10);
  assert.equal(learn([100,100,100], 10), 10);
  assert.equal(learn([20,20,20], 20), 20);
  assert.equal(learn([40,40,40], 20), 25);
  assert.equal(learn([8,8,8], 20), 15);
});

test('Closed work days are recognized', () => {
  const closed = loadFunction('js/planning.js', 'workClosed', {s:{workClosedDays:{'2026-12-04':true}}});
  assert.equal(closed('2026-12-04'), true);
  assert.equal(closed('2026-12-05'), false);
});

test('Finance preserves negative balances and cent precision', () => {
  const state = { balances: { account: 0.1 } };
  const adjust = loadFunction('js/finance.js', 'finAdjust', {
    moneyState: () => state,
    moneyNum: Number,
  });
  // La función modifica el estado y no devuelve un resultado.
  adjust('account', 0.2);
  assert.equal(state.balances.account, 0.3);
  adjust('account', -1);
  assert.equal(state.balances.account, -0.7);
});

test('Transfers preserve total and can be reversed', () => {
  const balances = { source: 100, target: 20 };
  const apply = loadFunction('js/finance.js', 'finApply', {
    moneyNum: Number,
    finAdjust: (key, delta) => { balances[key] += delta; },
  });
  const movement = {type:'transfer', from:'source', to:'target', amount:35};
  apply(movement);
  assert.deepEqual(balances, {source:65,target:55});
  apply(movement, -1);
  assert.deepEqual(balances, {source:100,target:20});
});

test('Migration preserves a paid-off loan and zero savings target', () => {
  const migrate = loadFunction('js/finance.js', 'finMigrate', {
    moneyDefaults2: () => ({balances:{}, budgets:{}, debts:{loan:{balance:100}}, goals:{japan:{target:5000}}}),
    moneyNum: Number,
    finMonth: () => '2026-12',
  });
  const result = migrate({debt:0, japan:0, japanGoal:0, movements:[{type:'expense',amount:12}]});
  assert.equal(result.debts.loan.balance, 0);
  assert.equal(result.goals.japan.target, 0);
  assert.equal(result.movements[0].budgetAmount, 12);
});

test('New finance state contains no personal financial seed amounts', () => {
  const defaults = loadFunction('js/finance.js', 'moneyDefaults2', {
    finMonth: () => '2026-12', day: () => '2026-12-05',
    FIN_ACCOUNTS: {Bank:'bank'}, FIN_CATEGORIES: ['Food'],
  });
  const state = defaults();
  assert.deepEqual(state.balances, {bank:0});
  assert.deepEqual(state.budgets, {Food:0});
  assert.deepEqual(state.bills, []);
  assert.deepEqual(state.incomes, []);
  assert.equal(state.debts.loan.balance, 0);
  assert.equal(state.goals.japan.target, 0);
});

// Los movimientos se prueban sin persistencia ni conexión a cuentas reales.
test('Finance movement types apply and reverse consistently', () => {
  for (const [type, expected] of [['expense',75],['shared',75],['bill',75],['income',125],['refund',125],['repayment',125]]) {
    let balance = 100;
    const apply = loadFunction('js/finance.js', 'finApply', {
      moneyNum: Number,
      finAdjust: (key, delta) => { assert.equal(key, 'bank'); balance += delta; },
    });
    const movement = {type, from:'bank', amount:25};
    apply(movement);
    assert.equal(balance, expected, type);
    apply(movement, -1);
    assert.equal(balance, 100, type);
  }
});
test('Protected savings transfer preserves total and reverses', () => {
  const balances = {bank:100, protected:20};
  const apply = loadFunction('js/finance.js', 'finApply', {
    moneyNum: Number,
    finAdjust: (key, delta) => { balances[key] += delta; },
  });
  const movement = {type:'saving', from:'bank', to:'protected', amount:25};
  apply(movement);
  assert.deepEqual(balances, {bank:75, protected:45});
  apply(movement, -1);
  assert.deepEqual(balances, {bank:100, protected:20});
});

// Una copia que solo contiene Finanzas también merece conservarse.
test('Finance-only local state is meaningful for migration', () => {
  const meaningful = loadFunction('js/sync.js', 'meaningful');
  assert.ok(meaningful({finance:{version:2, balances:{bank:42}}}));
  assert.ok(!meaningful({finance:{}}));
  assert.ok(!meaningful({}));
  assert.ok(meaningful({tasks:[{}]}));
});

test('Las áreas elegidas en el ritual favorecen las propuestas automáticas', () => {
  const score = loadFunction('js/household-catalog.js', 'opportunityScore', {
    s: {},
    opportunityAge: () => null,
    hobbyHistoryBonus:loadFunction('js/household-catalog.js','hobbyHistoryBonus'),
    dayPreferences: () => ({ priorities: ['Casa', 'Organización'] }),
  });
  const date = '2026-12-05';
  assert.ok(score(['wardrobe', 'Vestidor', 'Casa', 5, 'habitual', 1], date) >
    score(['hobby', 'Afición', 'Hobbies', 5, 'habitual', 1], date));
  assert.ok(score(['organization', 'Pendiente', 'Organización', 10, 'periodic', 0], date) >
    score(['reading', 'Lectura', 'Hobbies', 10, 'periodic', 0], date));
  assert.ok(score(['laundry', 'Tender', 'Casa', 5, 'conditional', 0], date) >
    score(['wardrobe', 'Vestidor', 'Casa', 5, 'habitual', 1], date));
});

// El menú automático sigue el resultado del planificador, no solo el ritual.
test('Automatic meals follow actual gym availability', () => {
  const date = '2026-12-07';
  const state = {plans:{}, tasks:[{id:'gym', routineKey:'routine:' + date + ':gym'}]};
  const training = loadFunction('js/meal-plan.js', 'mealPlanTraining', {
    s:state, trainingExpected:()=>true, dayPreferences:()=>({}),
  });
  assert.equal(training(date), true);
  const gym = {taskId:'gym',status:'pending',unscheduled:true};
  state.plans[date] = {items:[gym]};
  assert.equal(training(date), false);
  gym.unscheduled = false;
  assert.equal(training(date), true);
  gym.status = 'skipped';
  assert.equal(training(date), false);
  gym.status = 'done';
  gym.unscheduled = true;
  assert.equal(training(date), true);
});

// La colada recogida sustituye la propuesta habitual, sin mezclar viviendas.
test('Laundry covers wardrobe maintenance only when collected or pending in the same home', () => {
  const date = '2026-12-07';
  const state = {tasks:[]};
  let phase = 'tender-la-ropa';
  const covers = loadFunction('js/household-catalog.js', 'laundryCoversWardrobe', {
    s:state, dayPreferences:()=>({context:'Valladolid'}), laundryState:()=>({key:phase}),
  });
  assert.equal(covers(date), false);
  phase = 'recoger-la-ropa-seca';
  assert.equal(covers(date), true);
  phase = 'tender-la-ropa';
  state.tasks.push({optionalKey:'guardar-la-colada',optionalContext:'Mataró',date,done:false});
  assert.equal(covers(date), false);
  state.tasks[0].optionalContext = 'Valladolid';
  assert.equal(covers(date), true);
  state.tasks[0].done = true;
  assert.equal(covers(date), false);
});

// Solo una dependencia recuperable se presenta como espera, no una prioridad imposible.
test('Waiting distinguishes laundry context, drying, and genuine lack of time', () => {
  const date = '2026-12-07';
  const task = {id:'laundry', optionalKey:'guardar-la-colada', optionalContext:'Valladolid'};
  const state = {tasks:[task]};
  const item = {taskId:task.id,status:'pending',unscheduled:true,kind:'window',duration:5};
  let phase = 'recoger-la-ropa-seca', earliest = 500;
  const waiting = loadFunction('js/core.js', 'activityWaitingReason', {
    s:state, day:()=>date, nowMinutes:()=>600, dayPreferences:()=>({context:'Valladolid'}),
    mandatoryActivity:()=>false, isAutoWork:()=>false, continuationBlocker:()=>null,
    laundryDependencies:{'tender-la-ropa':{previous:'poner-una-lavadora'},'recoger-la-ropa-seca':{previous:'tender-la-ropa'},'guardar-la-colada':{previous:'recoger-la-ropa-seca'}},
    laundryState:()=>({key:phase}), laundryEarliest:()=>earliest,
    activityCatalog:()=>[['recoger-la-ropa-seca','Recoger la ropa seca']],
  });
  const plan = {start:420,end:1320};
  assert.equal(waiting(plan,item,date),'');
  task.optionalContext = 'Mataró';
  assert.match(waiting(plan,item,date), /Mataró/);
  task.optionalContext = 'Valladolid'; phase = 'tender-la-ropa'; earliest = null;
  assert.match(waiting(plan,item,date), /Recoger la ropa seca/);
  task.optionalKey = 'recoger-la-ropa-seca'; earliest = 1400;
  assert.match(waiting(plan,item,date), /secando/);
  item.unscheduled = false;
  assert.equal(waiting(plan,item,date),'');
});

// Las pausas breves no se rellenan con obligaciones, pero se aprovechan huecos largos.
test('Work breaks protect short gaps and preserve longer domestic opportunities', () => {
  const date = '2026-12-07';
  const state = {tasks:[{id:'a',workPause:5},{id:'b',workPause:5}]};
  let enabled = true;
  const protect = loadFunction('js/planning.js', 'protectedWorkGap', {
    s:state, routineConfig:()=>({microbreaks:enabled}), workTask:()=>true,
  });
  const plan = {items:[{taskId:'a',status:'done',start:480,end:530},{taskId:'b',status:'pending',start:540,end:590}]};
  assert.equal(protect(plan,date,530,540),540);
  assert.equal(protect(plan,date,533,540),540);
  plan.items[1].start = 560;
  assert.equal(protect(plan,date,530,560),535);
  assert.equal(protect(plan,date,540,560),540);
  enabled = false;
  assert.equal(protect(plan,date,530,540),530);
});

// Agrupación por habitación sin cambiar la jerarquía de necesidades.
test('Room grouping prefers comparable chores and preserves higher priority', () => {
  const cluster = loadFunction('js/household-catalog.js','clusteredOpportunity',{
    domesticRoom:x=>x[0].split('-')[0], opportunityTier:(x,p)=>x[4]==='conditional'?2:Number(p.includes(x[2])),
    opportunityScore:x=>x[5],
  });
  const date='2026-12-07', kitchen=['cocina-platos','Platos','Casa',5,'habitual',480],
    bedroom=['dormitorio-orden','Orden','Casa',5,'habitual',510], urgent=['dormitorio-urgente','Urgente','Casa',5,'habitual',700],
    dependency=['cocina-lavado','Lavado','Casa',5,'conditional',100000];
  assert.deepEqual(cluster([bedroom,kitchen],date,'cocina',['Casa']),kitchen);
  assert.equal(cluster([urgent,kitchen],date,'cocina',['Casa']),null);
  assert.equal(cluster([dependency,kitchen],date,'cocina',['Casa']),null);
  assert.equal(cluster([bedroom,kitchen],date,'',['Casa']),null);
});

// Las sesiones parciales se suman sin contar pausas ni inventar tiempos sin cronómetro.
test('Domestic learning includes timed continuations and rejects incomplete timing',()=>{
  const netSpans=loadFunction('js/execution.js','netSpans');
  const duration=loadFunction('js/activities.js','completedActivityMinutes',{netSpans});
  const item={actualSteps:[{start:100,end:115}],actualPauses:[{start:105,end:110}]};
  assert.equal(duration({continuation:{records:[{elapsed:8},{elapsed:7}]}},item),25);
  assert.equal(duration({continuation:{records:[{elapsed:null}]}},item),null);
  assert.equal(duration({},item),10);
  assert.equal(duration({},{}),null);
});
test('First periodic domestic proposals are staggered without changing history',()=>{
  const ready=loadFunction('js/household-catalog.js','domesticFirstProposalReady',{
    s:{activityPrefs:{}},homeCareActivity:()=>false,opportunityLast:()=>null,
    floorPredecessorDue:()=>false,surfacePredecessorDue:()=>false,opportunityRandom:()=>0.5
  });
  const activity=['salon-clean-lights','Lámparas','Casa',10,'periodic',90];
  const dates=Array.from({length:7},(_,i)=>'2026-12-0'+(i+1));
  assert.equal(dates.filter(date=>ready(activity,date,[])).length,1);
  assert.equal(dates.filter(date=>ready(['daily','Diaria','Casa',5,'periodic',2],date,[])).length,7);
});

// El límite es acumulado y las ubicaciones desconocidas no simulan una vuelta.
test('Domestic allowance adapts to energy and at least three recorded days away',()=>{
  let preferences={context:'Valladolid',energy:'Alta'};
  const state={logs:{},dayPreferences:{}};
  const datePlus=(date,offset)=>new Date(Date.parse(date)+offset*86400000).toISOString().slice(0,10);
  const allowance=loadFunction('js/activities.js','domesticDailyAllowance',{s:state,dayPreferences:()=>preferences,datePlus});
  assert.equal(allowance('2026-12-07'),90);
  state.logs['2026-12-06']={morning:{context:'Mataró'}};
  assert.equal(allowance('2026-12-07'),90); // Solo una noche fuera.
  state.dayPreferences['2026-12-05']={context:'De viaje'};
  assert.equal(allowance('2026-12-07'),90); // Dos días no activan el regreso.
  state.logs['2026-12-04']={morning:{context:'Otro'}};
  assert.equal(allowance('2026-12-07'),30);
  state.logs['2026-12-07']={morning:{context:'Valladolid'}};
  assert.equal(allowance('2026-12-08'),45);
  state.dayPreferences['2026-12-08']={context:'Valladolid'};
  assert.equal(allowance('2026-12-09'),90);
  preferences.energy='Media';
  assert.equal(allowance('2026-12-07'),30);
  preferences.energy='Baja';
  assert.equal(allowance('2026-12-07'),30);
  preferences.energy='Agotada';
  assert.equal(allowance('2026-12-07'),0);
  preferences={context:'Valladolid',energy:'Alta'};
  delete state.dayPreferences['2026-12-05'];
  assert.equal(allowance('2026-12-07'),90); // No inferimos una ubicación desconocida.
  state.dayPreferences['2026-12-05']={context:'Mataró'};
  state.logs['2026-12-05']={morning:{context:'Valladolid'}};
  assert.equal(allowance('2026-12-07'),90); // El registro de mañana prevalece.
  state.logs['2026-12-05'].morning.context='Viaje';
  assert.equal(allowance('2026-12-07'),30);
  preferences.context='Mataró';
  assert.equal(allowance('2026-12-07'),90); // Solo se aplica al regresar a casa.
});
test('Domestic extras count scheduled and completed chores but not essential care',()=>{
  const discretionary=loadFunction('js/activities.js','discretionaryDomestic');
  const chore=['salon-clean-lights','Lámparas','Casa',10,'periodic',90];
  const litter=['cambiar-la-arena-completamente','Arena','Casa',25,'periodic',3];
  const state={tasks:[{id:'one',optionalKey:chore[0]},{id:'pet',optionalKey:litter[0]}]};
  const counts=loadFunction('js/activities.js','countsDomesticAllowance',{discretionaryDomestic:discretionary});
  const used=loadFunction('js/activities.js','domesticUsedMinutes',{s:state,countsDomesticAllowance:counts,
    baseActivityCatalog:()=>[chore,litter],pauseMinutes:()=>0});
  const box=vm.createContext({s:state,dayPreferences:()=>({energy:'Media'}),discretionaryDomestic:discretionary,domesticUsedMinutes:used,domesticDailyAllowance:()=>15});
  vm.runInContext(readFileSync('js/activities.js','utf8'),box);
  // El catálogo sintético contiene únicamente las actividades de este escenario.
  box.baseActivityCatalog=()=>[chore,litter];
  box.domesticUsedMinutes=used;
  box.domesticDailyAllowance=()=>15;
  const fits=(...args)=>box.domesticExtraFits(...args);
  const plan={items:[{taskId:'one',status:'done',duration:10,start:100,end:110},{taskId:'pet',status:'pending',duration:25}]};
  assert.equal(fits(chore,'2026-12-07',plan),false);
  assert.equal(fits(litter,'2026-12-07',plan),true);
  plan.items[0].status='skipped';
  assert.equal(fits(chore,'2026-12-07',plan),true);
});
