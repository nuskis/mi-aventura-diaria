'use strict';
// Cálculo semanal sin modificar historial ni crear jornadas futuras.
// Caché estrictamente local a un reajuste síncrono: nunca persiste entre cambios de usuario.
let weeklyWorkCalculationCache=null;
function withWeeklyWorkCalculation(callback) {
  const previous=weeklyWorkCalculationCache;
  weeklyWorkCalculationCache={base:new Map(),allocation:new Map(),capacity:new Map()};
  try{return callback();}finally{weeklyWorkCalculationCache=previous;}
}
function workWeekStart(date) {
  return datePlus(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
}
function workWeekDates(date) {
  return Array.from({length:7},(_,i)=>datePlus(workWeekStart(date),i));
}
function workDayCorrection(date) {
  const value=s.workDayCorrections?.[date];
  return {manual:value?.manual||0,waived:value?.waived||0,zeroed:value?.zeroed===true};
}
function workBaseMinutes(date) {
  const cache=weeklyWorkCalculationCache?.base;
  if(cache?.has(date))return cache.get(date);
  const wd=new Date(date+'T12:00:00').getDay();
  const result=!dayPreferences(date).workToday?0:wd>=1&&wd<=4?510:wd===5?360:0;
  cache?.set(date,result);
  return result;
}
function workActualOn(date) {
  return date>day()?0:workMinutes(s.plans?.[date],date,date===day()?nowMinutes():1440);
}
// Las reducciones del saldo se aplican antes del día elegido, no a obligaciones futuras.
function workPriorNet(date,includeCurrentAdjustment=true) {
  let balance=0;
  for(const d of workWeekDates(date)) {
    if(d>date)break;
    if(d<date||includeCurrentAdjustment)balance-=Math.min(Math.max(0,balance),s.workWeekCorrections?.[d]||0);
    if(d===date)break;
    balance+=workBaseMinutes(d)-workActualOn(d)-workDayCorrection(d).waived;
  }
  return balance;
}
function workPriorBalance(date,includeCurrentAdjustment=true) {
  return Math.max(0,workPriorNet(date,includeCurrentAdjustment));
}
function workDayCapacity(date) {
  const cache=weeklyWorkCalculationCache?.capacity;
  if(cache?.has(date))return cache.get(date);
  const value=calculateWorkDayCapacity(date);cache?.set(date,value);return value;
}
function calculateWorkDayCapacity(date) {
  const prefs=dayPreferences(date),p=s.plans?.[date];
  const start=Math.max(parseClock(prefs.wake),p?.start||0,date===day()?nowMinutes():0);
  const end=Math.min(p?.end??parseClock(prefs.end),p?.voluntaryWork?1440:1140);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return 0;
  const actual=date===day()?workActualOn(date):0;
  // Para fechas futuras, reservar las necesidades conocidas sin crear jornadas.
  // Los bloques de reuniones cuentan como trabajo, no como tiempo de concentración disponible.
  if(date>day()&&typeof futureForecastDay==='function') {
    const forecast=futureForecastDay(date,false);
    if(!forecast)return 0;
    const blocks=forecast.blocks.concat(Object.keys(s.restSlots||{}).filter(k=>k.startsWith(date+':')&&s.restSlots[k])
      .map(k=>({start:+k.split(':')[1],end:+k.split(':')[2],work:false})));
    const nonwork=forecastFreeCapacity(blocks.filter(b=>!b.work),start,end).total;
    const free=forecastFreeCapacity(blocks,start,end).total;
    const meetings=Math.max(0,nonwork-free);
    const reservedIds=new Set(forecast.needs.map(n=>n.taskId).filter(Boolean));
    const extra=s.tasks.filter(t=>t.date===date&&!reservedIds.has(t.id)&&forecastPendingTask(t,date)&&
      !isAutoWork(t)&&t.kind!=='fixed'&&
      (t.mealPreparationFor||t.outing||t.routineKey?.endsWith(':gym')));
    const gym=trainingExpected(date,prefs)&&!s.tasks.some(t=>t.routineKey==='routine:'+date+':gym')
      && !s.routineOmissions?.includes('routine:'+date+':gym')
      ? (prefs.gymMins||90)+(prefs.gymOut??20)+(prefs.gymBack??20)+(prefs.gymDress??10) : 0;
    const reserve=forecast.needs.reduce((sum,n)=>sum+n.minutes,0)+
      extra.reduce((sum,t)=>sum+t.mins,0)+gym;
    const concentration=Math.max(0,free-reserve);
    // Estimación prudente: bloques de hasta 50 minutos con la pausa adaptativa.
    const pause=adaptiveWorkPause(routineConfig(),prefs,50);
    return meetings+Math.floor(concentration*50/(50+pause));
  }
  const busy=[
    ...googleBlocks(date).filter(e=>!googleIsWork(e)).map(e=>[e.start,e.end]),
    ...s.tasks.filter(t=>t.date===date&&t.kind==='fixed'&&!t.done&&!isWorkMeeting(t)).map(t=>[t.at,t.at+t.mins])
  ].map(([a,b])=>[Math.max(start,a),Math.min(end,b)]).filter(([a,b])=>b>a);
  // El planificador de hoy valida realmente los huecos; aquí solo se estima el margen.
  return Math.max(0,actual+end-start-unionWorkMinutes(busy));
}
function workRecoveryCapacity(date) {
  return Math.max(0,workDayCapacity(date)-workBaseMinutes(date));
}
// Saldo real de la semana: las jornadas cerradas o no laborables no aportan margen.
function weeklyTrainingRecovery(date,forecast) {
  if(!s.weeklyWorkEnabled||date!==day())return null;
  const net=workPriorNet(date)+workBaseMinutes(date)-workDayCorrection(date).waived-forecast;
  const needed=Math.max(0,net);
  const margin=workWeekDates(date).filter(d=>d>date&&workBaseMinutes(d)>0).reduce((sum,d)=>{
    const target=Math.max(0,workBaseMinutes(d)-workDayCorrection(d).waived);
    const capacity=workClosed(d)||workDayCorrection(d).zeroed||s.plans?.[d]?.closedAt!=null?0:workDayCapacity(d);
    return sum+capacity-target;
  },0);
  return {needed,margin,shortfall:Math.max(0,net-margin)};
}
function gymWorkCompatible(date,forecast,target,baseline) {
  if(forecast>=Math.min(target,baseline))return true;
  const recovery=weeklyTrainingRecovery(date,forecast);
  return !!recovery&&recovery.shortfall===0;
}
function workRecoveryAllocation(date) {
  return Object.fromEntries(Object.entries(workTargetAdjustments(date)).filter(([,n])=>n>=0));
}
function workTargetAdjustments(date) {
  const cache=weeklyWorkCalculationCache?.allocation,key=workWeekStart(date);
  if(cache?.has(key))return cache.get(key);
  const result=calculateWorkTargetAdjustments(date);
  cache?.set(key,result);
  return result;
}
function calculateWorkTargetAdjustments(date) {
  const today=day(),monday=workWeekStart(date);
  let anchor=today>monday?today:monday;
  if(workWeekStart(anchor)!==monday)return {};
  if(anchor===today&&(workClosed(today)||workDayCorrection(today).zeroed||s.plans?.[today]?.closedAt!=null))anchor=datePlus(anchor,1);
  if(workWeekStart(anchor)!==monday)return {};
  const prior=workPriorNet(anchor);
  let debt=Math.max(0,prior);
  // El saldo de jornadas cerradas ya está en prior. Solo añadir el exceso de la jornada abierta.
  const extra=anchor===today ? Math.max(0,workActualOn(today)-workBaseMinutes(today)+workDayCorrection(today).waived) : 0;
  const result={};
  if(!prior&&!extra)return result;
  const days=workWeekDates(date).filter(d=>d>=anchor&&workBaseMinutes(d)>0&&!workClosed(d)&&!workDayCorrection(d).zeroed&&s.plans?.[d]?.closedAt==null);
  const capacities=Object.fromEntries(days.map(d=>[d,debt ? workRecoveryCapacity(d) : 0]));
  for(const group of [days.filter(d=>new Date(d+'T12:00:00').getDay()!==5),days.filter(d=>new Date(d+'T12:00:00').getDay()===5)]) {
    const total=group.reduce((sum,d)=>sum+capacities[d],0);
    const assigned=Math.min(debt,total);
    let remaining=assigned,available=total;
    for(const d of group) {
      const cap=capacities[d],share=available?Math.min(cap,Math.round(remaining*cap/available)):0;
      result[d]=share;remaining-=share;available-=cap;
    }
    debt-=assigned;
  }
  // Lo recuperado hoy por encima del reparto previsto ya no se exige otro día.
  let recovered=Math.max(0,Math.min(extra,Math.max(0,prior))-(result[today]||0)-debt);
  let credit=Math.max(0,extra-prior);
  for(const d of [...days].reverse()) {
    if(d===today) credit=Math.min(credit,Math.max(0,-prior));
    if(d!==today && recovered>0) {
      const paid=Math.min(recovered,result[d]||0);
      result[d]-=paid;
      recovered-=paid;
    }
    if(credit>0) {
      const reduction=Math.min(credit,Math.max(0,workBaseMinutes(d)-workDayCorrection(d).waived));
      result[d]-=reduction;
      credit-=reduction;
    }
  }
  return result;
}
function weeklyWorkTarget(date) {
  if(workClosed(date)||workDayCorrection(date).zeroed||!workBaseMinutes(date))return 0;
  const recovery=date>=day()?(workTargetAdjustments(date)[date]||0):0;
  return Math.max(0,workBaseMinutes(date)+recovery-workDayCorrection(date).waived);
}
function weeklyWorkStats(date) {
  const days=workWeekDates(date);
  return {base:days.reduce((a,d)=>a+workBaseMinutes(d),0),
    actual:days.reduce((a,d)=>a+workActualOn(d),0),
    backlog:workPriorBalance(date),recovery:workRecoveryAllocation(date)[date]||0};
}
function updateWorkDayCorrection(date,manual,waived=workDayCorrection(date).waived,zeroed=workDayCorrection(date).zeroed) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>day()||!Number.isInteger(manual)||Math.abs(manual)>1440||
    !Number.isInteger(waived)||waived<0||waived>1440)return false;
  const automatic=unionWorkMinutes(workSpans(s.plans?.[date],date,date===day()?nowMinutes():1440,false));
  if(automatic+manual<0||automatic+manual>1440)return false;
  (s.workDayCorrections??={})[date]={manual,waived,zeroed};
  return true;
}
function updateWorkWeekCorrection(date,reduction) {
  if(date!==day()||!Number.isInteger(reduction)||reduction<0||reduction>workPriorBalance(date,false))return false;
  (s.workWeekCorrections??={})[date]=reduction;
  return true;
}
// Propuesta voluntaria: solo dispensar saldo previo o trabajo pendiente de hoy.
let declinedWorkReduction='';
function weeklyReductionProposal(date) {
  const p=s.plans?.[date];
  if(!s.weeklyWorkEnabled||date!==day()||!p||workClosed(date)||p.closedAt!=null)return null;
  const forecast=workMinutes(p,date,1440,true);
  const risk=weeklyTrainingRecovery(date,forecast);
  if(!risk||risk.shortfall<=0)return null;
  const prior=Math.min(workPriorBalance(date),Math.ceil(risk.shortfall));
  const today=Math.min(Math.max(0,workBaseMinutes(date)-workDayCorrection(date).waived-forecast),
    Math.max(0,Math.ceil(risk.shortfall)-prior));
  const reduction=prior+today;
  return reduction>0?{prior,today,reduction,key:date+':'+reduction}:null;
}
function acceptWeeklyReduction(date) {
  const proposal=weeklyReductionProposal(date);
  if(!proposal)return false;
  const c=workDayCorrection(date);
  if(proposal.today&&!updateWorkDayCorrection(date,c.manual,c.waived+proposal.today,c.zeroed))return false;
  if(proposal.prior&&!updateWorkWeekCorrection(date,(s.workWeekCorrections?.[date]||0)+proposal.prior))return false;
  return true;
}
function weeklyReductionNotice(date) {
  const p=weeklyReductionProposal(date);
  if(!p||p.key===declinedWorkReduction)return '';
  return '<div class="notice"><strong>⚠️ Ajustar objetivo semanal</strong><p>Según la planificación, puedes reducir el objetivo en '+durationText(p.reduction)+' sin registrar horas ficticias.</p><button data-action="work-reduction-accept">Aceptar reducción</button><button data-action="work-reduction-decline">Mantener objetivo</button></div>';
}
function workWeekPanel(date) {
  if(!s.weeklyWorkEnabled)return date===day()?'<details><summary>Objetivo semanal</summary><p>40 h de lunes a viernes, con ajustes manuales. Activar no modifica el historial.</p><button data-action="work-week-enable">Activar objetivo semanal</button></details>':'';
  if(date>day())return '';
  const c=workDayCorrection(date),stats=weeklyWorkStats(date);
  const minutes=durationText;
  const reductions=date===day()?Object.entries(workTargetAdjustments(date)).filter(([,n])=>n<0)
    .map(([d,n])=>['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][new Date(d+'T12:00:00').getDay()]+
      ' · '+minutes(-n)+' menos (objetivo '+minutes(weeklyWorkTarget(d))+')'):[];
  const week=date===day()?'<p><strong>Semana: <span data-week-work-actual>'+minutes(stats.actual)+' / '+minutes(stats.base)+'</span></strong></p><p>Retraso acumulado: <strong data-week-work-backlog>'+minutes(stats.backlog)+'</strong>'+(stats.recovery?' · Recuperación prevista hoy: '+minutes(stats.recovery):'')+'</p>'+
    (reductions.length?'<p>Por tiempo ya trabajado, '+reductions.join(' / ')+'</p>':'')+
    '<form data-form="work-week-adjust"><label>Reducir retraso acumulado (minutos)<input name="reduction" type="number" step="1" min="0" max="'+workPriorBalance(date,false)+'" value="'+Math.min(workPriorBalance(date,false),s.workWeekCorrections?.[date]||0)+'" required></label><button>Guardar ajuste semanal</button></form>'+
    '<button data-action="work-week-zero">Poner retraso semanal a cero</button>':'';
  return '<details><summary>Horas y ajustes laborales</summary>'+week+
    '<p>Corrección de tiempo registrado: '+(c.manual>=0?'+':'')+c.manual+' min · Objetivo dispensado: '+minutes(c.waived)+'</p>'+
    '<form data-form="work-day-adjust" data-date="'+esc(date)+'"><label>Ajuste de tiempo real (minutos +/−)<input name="manual" type="number" min="-1440" max="1440" step="1" value="'+c.manual+'" required></label><button>Guardar tiempo trabajado</button></form>'+
    (date===day()?'<button data-action="work-day-zero">Poner pendiente de hoy a cero</button>':'')+
    (c.zeroed?'<button data-action="work-day-clear" data-date="'+esc(date)+'">Restaurar objetivo diario</button>':'')+
    '<small>Las reducciones de objetivo no cuentan como horas trabajadas.</small></details>';
}
