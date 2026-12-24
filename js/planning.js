'use strict';
// ===== RECUPERACIÓN DE MISIONES
// Índice de consulta temporal: conserva la primera coincidencia igual que Array.find.
function indexTasksById(tasks) {
  const index = new Map();
  for (const task of tasks) if (!index.has(task.id)) index.set(task.id, task);
  return index;
}
// Las tareas con fecha anterior se evalúan contra huecos reales, no al crear la jornada.
function automaticDayCandidate(task,date) {
  return (!task.date || task.date>=date) && eligibleTask(task,date);
}
function pastMissionCandidates(plan,date,review=false) {
  if (date!==day() || s.plans?.[date]!==plan) return [];
  const prefs=dayPreferences(date);
  const assigned=new Map();
  for (const [source,old] of Object.entries(s.plans||{})) {
    for (const item of old.items) {
      const blocked=source>=date || item.status!=='pending' || item.run || item.needsDecision ||
        item.reservationOnly || item.actualSteps?.length || item.actualPauses?.length;
      assigned.set(item.taskId,blocked || assigned.has(item.taskId) ? null : {old,item,source});
    }
  }
  let catalog;
  const candidates=[];
  for(const task of s.tasks) {
    if (!task.date || task.date>=date || task.done || task.autoGap || task.routineKey ||
        task.kind==='fixed' || task.mealMoment || task.mealPreparationFor || task.treadmillMission ||
        task.ventilationSource || task.textileReturnSource || task.packingFor || task.unpackingFor ||
        task.departureHomeFor || task.outing || task.laundryStart || task.laundryFollowup ||
        task.workMeeting || task.workFlexible || task.cat==='Trabajo' || task.treadmillSession ||
        task.conflictOmittedThrough>=date || optionalActivityHidden(task)) continue;
    const previous=assigned.get(task.id);
    if (previous===null || previous?.item.kind==='fixed') continue;
    const partial=task.continuation || task.carryContinuation;
    // Recuperar también lo aplazado al volver a casa, sin bonificarlo como avance.
    const recoverable=partial || task.postponedHome;
    if (task.optionalKey && Object.hasOwn(laundryDependencies,task.optionalKey)) continue;
    const origin=task.optionalContext || s.logs?.[task.date]?.morning?.context || s.dayPreferences?.[task.date]?.context;
    const away=task.cat==='Casa' && ((origin && origin!==prefs.context) || !['Valladolid','Mataró'].includes(prefs.context));
    // Las misiones con fecha protegida solo se mueven por decisión expresa.
    // Una propuesta del catálogo sin progreso sigue su propia periodicidad.
    if (review) {
      if (!previous || (task.optionalKey && !recoverable) || task.optionalKey==='poner-una-lavadora') continue;
      const blocker=continuationBlocker(previous.item);
      const waiting=away ? (origin ? 'Al volver a '+origin : 'Al volver a casa') :
        blocker ? 'Después de '+blocker.name : '';
      candidates.push({task,previous,origin,waiting});
      continue;
    }
    if (away || (task.keepDate&&!recoverable)) continue;
    const entry=task.optionalKey ? (catalog??=activityCatalog(date)).find(a=>a[0]===task.optionalKey) : null;
    if (task.optionalKey==='poner-una-lavadora') continue;
    // Una continuación manual conserva su vivienda aunque se retire la actividad del catálogo.
    if (task.optionalKey && !recoverable && (!entry ||
        !dwellingAutomaticActivityAllowed(prefs.context,entry))) continue;
    if (task.optionalKey && !recoverable && (entry[2]!=='Casa' || entry[4]==='conditional')) continue;
    if (entry && !recoverable) {
      const last=opportunityLast(entry,date);
      if ((last && (last>=task.date || datePlus(last,Number(entry[5])||0)>date)) ||
          s.autoGapDismissed?.[date]?.includes(task.optionalKey) ||
          (isCollaborativeDwelling(prefs.context) && !collaborationActivityAllowed(prefs.context,task.optionalKey))) continue;
    }
    const age=Math.max(1,(Date.parse(date)-Date.parse(previous?.item.movedFrom || task.date))/86400000);
    const score=(partial?500:0)+(prefs.priorities.includes(task.cat)?100:0)+
      (entry?opportunityScore(entry,date):0)+Math.min(90,age*3);
    candidates.push({task,previous,entry,origin,score});
  }
  if (review) return candidates.sort((a,b)=>a.previous.source.localeCompare(b.previous.source));
  // La antigüedad ordena dentro del nivel, sin desplazar una prioridad expresa.
  return candidates.sort((a,b)=>Number(!!b.task.priority)-Number(!!a.task.priority) ||
    b.score-a.score || a.task.date.localeCompare(b.task.date));
}
function placePastMission(candidates,plan,date,start,end,houseEnd,lightTravel) {
  if (!candidates.length) return 0;
  const prefs=dayPreferences(date);
  let used, allowance, returning;
  for(const [index,{task,previous,entry,origin}] of candidates.entries()) {
    const item=previous?.item || planItem(task);
    const finish=start+item.duration;
    if (finish>end || finish>householdLimit(task,houseEnd) ||
        (item.kind==='window' && (start<item.from || finish>item.to))) continue;
    if (task.cat==='Casa') {
      const essential=householdLimit(task,houseEnd)===Infinity;
      if ((prefs.energy==='Baja' || (prefs.context==='Valladolid' && !task.priority)) && !essential &&
          (!entry || countsDomesticAllowance(entry,date))) {
        used ??= domesticUsedMinutes(plan,date);
        allowance ??= domesticDailyAllowance(date);
        // Tras los dos días de regreso, permitir una tarea indivisible como única extra.
        if (used + item.duration > allowance) {
          returning ??= Number.isFinite(domesticDailyAllowance(date,true));
          if (returning || used > 0 || !allowance) continue;
        }
      } else if (prefs.energy!=='Baja' && entry && prefs.context!=='Valladolid' &&
                 !domesticAllowanceFilter(date,plan,start)(entry)) continue;
      if (finish>(departureHomeLatest(task,date)??Infinity)) continue;
      if (!essential && (lightTravel || prefs.energy==='Agotada' ||
          (prefs.energy==='Baja' && item.duration>15) || domesticPause(plan,date,start))) continue;
    }
    if (entry && (!activityFitsTime(entry,start) || !weatherAllows(entry,date,start) ||
        s.tasks.some(t=>t!==task && t.date===date && (!t.optionalContext||t.optionalContext===prefs.context) &&
          equivalentActivity(entry,t)))) continue;
    const dep=activityDependencies(plan,item,date,false,start);
    if (dep.blocked || dep.earliest>start || finish>(poleTaskBounds(task,date).latest??Infinity)) continue;
    // Confirmar el traslado solo tras comprobar que cabe. Mantener el identificador y el progreso.
    if (previous) previous.old.items=previous.old.items.filter(i=>i!==item);
    item.movedFrom??=previous?.source || task.date;
    task.date=date;
    if (task.cat==='Casa') task.optionalContext=origin || prefs.context;
    delete item.deferUntil;
    Object.assign(item,{start,end:finish,unscheduled:false});
    plan.items.push(item);
    candidates.splice(index,1);
    return finish;
  }
  return 0;
}
function normalizePlans() {
  const seen = new Set();
  const entries = Object.entries(s.plans || {}).sort(([a], [b]) => a.localeCompare(b));
  // Conserva primero los registros completados y después la aparición pendiente más reciente.
  for (const [d, p] of entries)
    for (const i of p.items) if (i.status === 'done') seen.add(i.taskId);
  const keptDone = new Set();
  for (const [d, p] of entries)
    p.items = p.items.filter((i) => {
      if (i.status !== 'done') return true;
      if (keptDone.has(i.taskId)) return false;
      keptDone.add(i.taskId);
      return true;
    });
  for (const [d, p] of entries.slice().reverse())
    p.items = p.items.filter((i) => {
      if (i.status !== 'pending') return true;
      if (seen.has(i.taskId)) return false;
      seen.add(i.taskId);
      return true;
    });
}
function getOrCreateDayPlan(date) {
  const preferences = dayPreferences(date);
  const start = date === day() ? nowMinutes() : parseClock(preferences.wake);
  return ((s.plans ??= {})[date] ??= {
    start, end: Math.max(start, parseClock(preferences.end)), items: [],
  });
}

// Una ventana creada para rellenar un hueco se puede mover al dar prioridad a la misión.
function releasePriorityGap(task, item) {
  if (!task?.priority || !task.autoGap || item.status !== 'pending' || item.run) return;
  delete task.autoGap;
  if (task.kind === 'window' && task.to - task.from === task.mins) {
    task.kind = item.kind = 'flex';
    delete task.from;
    delete task.to;
    delete item.from;
    delete item.to;
  }
}

// Las misiones sin hueco permanecen en su fecha hasta una decisión expresa.
function manualConflictTask(item, task) {
  return !!(task && !item.reservationOnly && !item.outing && item.kind !== 'fixed' &&
    !task.routineKey && !task.optionalKey && !task.autoGap && !task.mealMoment &&
    !task.mealPreparationFor && !task.ventilationSource && !task.treadmillMission &&
    !mandatoryActivity(item) && !workTask(item, task));
}
function overflow(p, d) {
  if (d < day()) return;
  const tasks = indexTasksById(s.tasks);
  for (const item of p.items) {
    if (item.status !== 'pending' || item.run || !item.unscheduled || item.gymMealDeferred) {
      delete item.needsDecision;
      continue;
    }
    const task = tasks.get(item.taskId);
    // Las misiones que antes se trasladaban automáticamente necesitan una decisión.
    if (!item.deferUntil && manualConflictTask(item,task) && !task.keepDate && !task.priority)
      item.needsDecision = true;
  }
}

// ===== TRABAJO EFECTIVO
// Cuenta intervalos laborales sin duplicar solapamientos y descuenta pausas.
function isWorkMeeting(t) {
  return !!(t && (t.workMeeting || (t.cat === 'Trabajo' && t.kind === 'fixed')));
}
function workTask(i, t = s.tasks.find((t) => t.id === i.taskId)) {
  return (
    isAutoWork(t) ||
    isWorkMeeting(t) ||
    t?.workFlexible ||
    (t?.noReward && t?.name?.startsWith('Trabajo ·'))
  );
}
// Calcula minutos efectivos o previstos mediante la unión de intervalos laborales.
function workSpans(p, d, n, forecast = false, walking = null) {
  const spans = [];
  const tasksById = new Map();
  // Mantener la primera coincidencia por id y sumar avances en la misma pasada.
  for (const task of s.tasks) {
    if (!tasksById.has(task.id)) tasksById.set(task.id, task);
    if (!task.continuation?.records) continue;
    for (const record of task.continuation.records) {
      if (record.date !== d || !record.workSpans) continue;
      for (const [start, end] of record.workSpans) {
        const until = forecast ? end : Math.min(end, n);
        if (until > start) spans.push([start, until]);
      }
    }
  }
  for (let i of p?.items || []) {
    if (i.unscheduled || i.status === 'skipped') continue;
    const t = tasksById.get(i.taskId);
    if (!t || !workTask(i, t)) continue;
    if (i.status === 'done' || forecast || i.run || (i.kind === 'fixed' && isWorkMeeting(t))) {
      let a = i.start ?? i.at,
        b = i.end ?? a + i.duration;
      if (!forecast) b = i.run ? n : Math.min(b, n);
      if (Number.isFinite(a) && b > a) {
        let pauses = i.run?.pauses || i.actualPauses || [];
        if (forecast && i.run?.pausedAt != null)
          pauses = pauses.map((p) => (p.end == null ? { ...p, end: nowMinutes() } : p));
        spans.push(...netSpans(a, b, pauses));
      }
    }
  }
  for (let e of googleEvents(d))
    if (!walking && googleIsWork(e) && e.busy !== false) {
      let b = forecast ? e.end : Math.min(e.end, n);
      if (b > e.start) spans.push([e.start, b]);
    }
  return walking ? treadmillFilterMeetings(spans,p,d,walking,n,forecast) : spans;
}
function workMinutes(p,d,n,forecast=false) {
  const spans=workSpans(p,d,n,forecast);
  const automatic=unionWorkMinutes(spans);
  return s.weeklyWorkEnabled && d<=day() ? Math.max(0,automatic+workDayCorrection(d).manual) : automatic;
}
function unionWorkMinutes(spans) {
  let sum = 0,
    end = -1;
  for (let [a, b] of spans.sort((x, y) => x[0] - y[0])) {
    sum += Math.max(0, b - Math.max(a, end));
    end = Math.max(end, b);
  }
  return sum;
}
function workClosed(date) {
  return !!s.workClosedDays?.[date];
}
function workTarget(d) {
  if(s.weeklyWorkEnabled)return weeklyWorkTarget(d);
  return workClosed(d)
    ? 0
    : dayPreferences(d).workToday
      ? Math.max(0, Math.min(720, Number(routineConfig().workTarget ?? 420)))
      : 0;
}
// Descuenta del trabajo por programar los bloques omitidos, sin sumarlos al trabajo efectivo.
function plannedWorkTarget(p, d) {
  const tasksById = indexTasksById(s.tasks);
  const omitted = p.items
    .filter((i) => i.status === 'skipped' && isAutoWork(tasksById.get(i.taskId)))
    .reduce((total, i) => total + i.duration, 0);
  return Math.max(0, workTarget(d) - omitted);
}
function workPauseUntil(p, n, mins = 20) {
  return Math.min(p.end, n + Math.max(5, mins));
}
// Las pausas son separación del trabajo, no obligaciones de descanso.
function adaptiveWorkPause(config, preferences, minutes) {
  if (config.microbreaks === false) return 0;
  const base = Math.max(5, Math.min(20, Number(config.breakMins) || 5));
  const energy = preferences.energy === 'Agotada' ? 10 : preferences.energy === 'Baja' ? 5 : 0;
  const length = minutes >= 40 ? 5 : 0;
  return Math.min(20, Math.max(5, base + energy + length));
}
// Reconstruye los bloques de trabajo pendientes sin alterar los ya ejecutados.
function automaticWorkEnd(p) {
  return Math.min(p.end,p.voluntaryWork ? p.end : 1140);
}
function rebuildWork(p, start, d) {
  if (d < day()) return;
  let remove = new Set(
    p.items
      .filter(
        (i) =>
          i.status === 'pending' && !i.run && isAutoWork(s.tasks.find((t) => t.id === i.taskId))
      )
      .map((i) => i.taskId)
  );
  p.items = p.items.filter((i) => !remove.has(i.taskId));
  s.tasks = s.tasks.filter((t) => !remove.has(t.id));
  let target = plannedWorkTarget(p, d);
  if (!target) return;
  let remain = Math.max(0, target - workMinutes(p, d, start, true));
  let c = routineConfig(),
    l = dayPreferences(d),
    focus = 50;
  const completed = p.items.filter(item => item.status === 'done' && !item.unscheduled &&
    workTask(item)).sort((a,b)=>b.end-a.end)[0];
  const completedTask = completed && s.tasks.find(task=>task.id===completed.taskId);
  const completedPause = completed && c.microbreaks!==false
    ? Math.max(5,Math.min(20,completedTask?.workPause || adaptiveWorkPause(c,l,completed.end-completed.start))) : 0;
  const reservedUntil = completed ? completed.end + completedPause : 0;
  let begin = Math.max(start, p.start, d === day() ? nowMinutes() : 0, p.deferWorkUntil || 0, reservedUntil),
    end = automaticWorkEnd(p);
  let used = new Set(s.tasks.filter((t) => t.date === d).map((t) => t.routineKey));
  let k = 0;
  while (remain > 0) {
    while (used.has('routine:' + d + ':work' + k)) k++;
    let mins = Math.min(50, remain, focus),
      t = {
        id: uid(),
        name: 'Trabajo · concentración',
        cat: 'Organización',
        mins,
        done: false,
        priority: false,
        date: d,
        kind: 'window',
        from: begin,
        to: end,
        routineKey: 'routine:' + d + ':work' + k,
        noReward: true,
        workFlexible: true,
        workPause: adaptiveWorkPause(c, l, mins),
      };
    used.add(t.routineKey);
    s.tasks.push(t);
    p.items.push(planItem(t));
    remain -= mins;
    k++;
  }
}
function workProgress(p, d) {
  let target = workTarget(d),
    actual = workMinutes(p, d, d === day() ? nowMinutes() : d < day() ? 1440 : 0),
    planned = workMinutes(p, d, 1440, true);
  return {
    target,
    actual,
    planned,
    left: Math.max(0, target - actual),
    percent: target ? Math.min(100, Math.round((actual / target) * 100)) : 0,
    missing: Math.max(0, target - planned),
  };
}
function workForecastText(w,d) {
  const prefix='Previsto: '+durationText(w.planned);
  if(!w.missing)return prefix+' · Objetivo cubierto';
  const recovery=typeof weeklyTrainingRecovery==='function'?weeklyTrainingRecovery(d,w.planned):null;
  if(recovery&&!recovery.shortfall)return prefix+' · Recuperación semanal estimada';
  if(recovery)return prefix+' · ⚠️ Riesgo semanal: faltan '+durationText(recovery.shortfall)+
    '. Revisa los compromisos o ajusta el objetivo.';
  return prefix+' · ⚠️ Faltan '+durationText(w.missing)+' por encajar';
}
function workSummary(p, d) {
  if (!p) return '';
  if (workClosed(d)) {
    let actual = workMinutes(p, d, d === day() ? nowMinutes() : d < day() ? 1440 : 0);
    return (
      '<div class="notice work-progress work-closed" data-closed-work="' +
      esc(d) +
      '"><div class="work-progress-head"><strong>✓ Jornada laboral cerrada</strong></div><strong class="work-actual" data-closed-actual>' +
      durationText(actual) +
      '</strong><small>Trabajo registrado · Sin objetivo pendiente. Las reuniones fijas se conservan.</small>' +
      (d === day() ? '<button data-action="work-reopen">'+(s.workClosedDays[d].automatic ? 'Reabrir para seguir trabajando' : 'Reabrir jornada')+'</button>' : '') + treadmillPanel(d) + (typeof workWeekPanel==='function'?workWeekPanel(d):'') +
      '</div>'
    );
  }
  if (!workTarget(d)) return typeof workWeekPanel==='function' && d<=day() && (s.weeklyWorkEnabled||routineConfig().work) ? '<div class="notice work-progress">'+workWeekPanel(d)+'</div>' : '';
  let w = workProgress(p, d);
  return (
    '<div class="notice work-progress" data-work-progress="' +
    esc(d) +
    '"><div class="work-progress-head"><strong>Trabajo efectivo</strong><small data-work-percent>' +
    w.percent +
    '%</small></div><div class="work-progress-head"><strong class="work-actual" data-work-actual>' +
    durationText(w.actual) +
    ' / ' +
    durationText(w.target) +
    '</strong><small data-work-left>' +
    (w.left ? 'Quedan ' + durationText(w.left) : 'Objetivo alcanzado ✓') +
    '</small></div><progress data-work-bar max="' +
    w.target +
    '" value="' +
    Math.min(w.target, w.actual) +
    '" aria-label="Progreso de trabajo efectivo"></progress><small data-work-forecast>' +
    esc(workForecastText(w,d)) +
    '</small>' + (typeof weeklyReductionNotice==='function'?weeklyReductionNotice(d):'') +
    (d === day()
      ? '<button class="work-close-button" data-action="work-close">Dar por terminada mi jornada laboral</button>'
      : '') +
    treadmillPanel(d) + (typeof workWeekPanel==='function'?workWeekPanel(d):'') + '</div>'
  );
}
function updateWorkProgress() {
  if (!ready || conflict) return;
  let d = day(),
    p = s.plans?.[d];
  if (!p) return;
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  const closed = document.querySelectorAll('[data-closed-work="' + d + '"] [data-closed-actual]');
  if (closed.length) {
    const actual = durationText(workMinutes(p,d,nowMinutes()));
    for (const el of closed) write(el,actual);
  }
  if (s.weeklyWorkEnabled) {
    const totals = document.querySelectorAll('[data-week-work-actual]');
    const backlog = document.querySelectorAll('[data-week-work-backlog]');
    if (totals.length || backlog.length) {
      const stats = weeklyWorkStats(d);
      for (const el of totals) write(el,durationText(stats.actual)+' / '+durationText(stats.base));
      for (const el of backlog) write(el,durationText(stats.backlog));
    }
  }
  let els = document.querySelectorAll('[data-work-progress="' + d + '"]');
  if (!els.length) return;
  const w = workProgress(p,d);
  const forecast = workForecastText(w,d);
  for (const el of els) {
    write(el.querySelector('[data-work-percent]'), w.percent + '%');
    write(el.querySelector('[data-work-actual]'), durationText(w.actual) + ' / ' + durationText(w.target));
    write(el.querySelector('[data-work-left]'), w.left ? 'Quedan ' + durationText(w.left) : 'Objetivo alcanzado ✓');
    const bar = el.querySelector('[data-work-bar]');
    if (bar.max !== (w.target || 1)) bar.max = w.target || 1;
    const value = Math.min(w.target, w.actual);
    if (!bar.hasAttribute('value') || bar.value !== value) bar.value = value;
    write(el.querySelector('[data-work-forecast]'), forecast);
  }
}

// ===== RELLENO DE HUECOS Y RECUPERACIÓN DE TRABAJO
// Los huecos disponibles se asignan según prioridad, duración y restricciones.
function clearAutoGaps(p, d) {
  const tasksById = indexTasksById(s.tasks);
  const continuationSources = new Set(s.tasks.map(task => task.continuation?.after));
  const ids = new Set(
    p.items
      .filter((item) => {
        if (item.status !== 'pending' || item.run) return false;
        const task = tasksById.get(item.taskId);
        return task?.autoGap && !task.continuation && !task.carryContinuation &&
          !continuationSources.has(item.taskId) &&
          !item.roomInProgress && !item.actualSteps?.length && !item.actualPauses?.length && !item.deferUntil &&
          !task.priority;
      })
      .map(item => item.taskId)
  );
  p.items = p.items.filter(item => !ids.has(item.taskId));
  s.tasks = s.tasks.filter(task => !ids.has(task.id));
}
// Protege el descanso al terminar trabajo y los huecos breves entre bloques.
function protectedWorkGap(plan, date, start, end) {
  if (!plan || routineConfig().microbreaks === false) return start;
  const work = plan.items.filter((item) => !item.unscheduled && item.status !== 'skipped' && workTask(item));
  const previous = work.filter((item) => item.end <= start).sort((a,b) => b.end - a.end)[0];
  const next = work.find((item) => item.start === end);
  if (!previous) return start;
  const previousTask=s.tasks.find(task=>task.id===previous.taskId);
  const fallback=typeof adaptiveWorkPause==='function'&&typeof dayPreferences==='function'
    ? adaptiveWorkPause(routineConfig(),dayPreferences(date),previous.end-previous.start) : 5;
  const pause = Math.max(5, Math.min(20, previousTask?.workPause || fallback));
  const restUntil = Math.min(end, Math.max(start, previous.end + pause));
  // Un hueco residual muy corto entre bloques no debe convertirse en otra obligación.
  if (next && end - previous.end <= 20 && end - restUntil < 10) return end;
  return restUntil;
}
// Las tareas ya asignadas también necesitan las pausas que se aplican al catálogo.
// Desplazar solo la cadena afectada, sin perder tareas ni alargar la jornada laboral.
function afterWorkHomeBreaks(plan, date, start) {
  const breaks = [];
  if (typeof domesticPause !== 'function' || (typeof lightTravelDay === 'function' && lightTravelDay(date))) return breaks;
  const tasks = indexTasksById(s.tasks);
  const items = plan.items.filter(i => !i.unscheduled && i.status !== 'skipped')
    .sort((a,b) => a.start - b.start);
  const lastWork = items.findLast(i => workTask(i,tasks.get(i.taskId)));
  if (!lastWork) return breaks;
  const cutoff = Math.min(plan.end, eveningHouseholdCutoff(dayPreferences(date)),
    typeof plannedBedtime === 'function' ? plannedBedtime(date) : Infinity);
  const blocked = [...googleBlocks(date), ...treadmillReservedBlocks(plan), ...laundryAttentionBlocks(plan,date)];
  for (const [key, active] of Object.entries(s.restSlots || {})) {
    const [dayKey,a,b] = key.split(':');
    if (active && dayKey === date) blocked.push({start:+a,end:+b});
  }
  function movable(i) {
    const t = tasks.get(i.taskId);
    return i.status === 'pending' && !i.run && i.kind !== 'fixed' && !i.reservationOnly &&
      t?.cat === 'Casa' && !t.priority && !t.routineKey && !t.outing && !t.shoppingStore &&
      !t.mealPreparationFor && !t.mealMoment && !t.packingFor && !t.departureHomeFor &&
      !t.ventilationSource && !t.textileReturnSource && !t.laundryStart && !t.laundryFollowup &&
      !t.continuation && !t.carryContinuation && !mandatoryActivity(i) &&
      !nightEssentials.has(t.optionalKey) && !Object.hasOwn(laundryDependencies,t.optionalKey) &&
      !s.tasks.some(next => !next.done && next.continuation?.after === t.id);
  }
  function tryShift(j, until) {
    const moves = [];
    let cursor = until;
    for (let k=j; k<items.length && items[k].start<cursor; k++) {
      const item = items[k], end = cursor + item.duration;
      const task = tasks.get(item.taskId);
      if (!movable(item) || end > cutoff || (item.kind === 'window' && end > item.to) ||
          blocked.some(e => e.start < end && e.end > item.start) ||
          (task.optionalKey && (!activityFitsTime([task.optionalKey],cursor) ||
            !weatherAllows([task.optionalKey,task.name,task.cat,item.duration],date,cursor)))) {
        return [];
      }
      moves.push({item,start:cursor,end});
      cursor = end;
    }
    return moves;
  }
  for (let j = items.indexOf(lastWork)+1; j < items.length; j++) {
    const first = items[j];
    if (first.start < start || !movable(first)) continue;
    const pause = domesticPause(plan,date,first.start,true);
    if (!pause) continue;
    let until = pause.until;
    let moves = tryShift(j,until);
    // Si la tarde está ajustada, aprovechar al menos cinco minutos tras una tanda larga.
    const previous = items[j-1];
    if (!moves.length && (previous.duration >= 50 ||
        (items[j-2]?.end === previous.start && tasks.get(items[j-2].taskId)?.cat === 'Casa'))) {
      while (!moves.length && until - first.start > 5) moves = tryShift(j,--until);
    }
    if (!moves.length) continue;
    breaks.push({start:first.start,end:until});
    for (const move of moves) Object.assign(move.item,{start:move.start,end:move.end});
  }
  return breaks;
}

function fillAutoGaps(p, d, start, breaks = []) {
  if (d < day()) return;
  return withOpportunityHistory(d, () => fillIndexedAutoGaps(p, d, start, breaks));
}
// Las fases de recuperación también deben respetar la disponibilidad posterior de la colada.
function laundryFitsPlanningSlot(plan, date, task, finish, occupied) {
  return task?.optionalKey !== 'poner-una-lavadora' ||
    typeof laundryAttendanceSlot !== 'function' ||
    laundryAttendanceSlot(plan, date, finish, occupied, task.laundryDryingMode);
}
// Se calcula desde el plan, no se guarda una misión ni una fase ficticia de la colada.
function plannedLaundryAttendance(plan, date, occupied = [], includeTreadmill = true) {
  if (typeof laundryAttendanceWindow !== 'function') return [];
  const tasksById = indexTasksById(s.tasks);
  const washes = plan.items.filter(i => i.status === 'pending' && !i.run && !i.unscheduled)
    .map(item => ({item,task:tasksById.get(item.taskId)}))
    .filter(({task})=>task?.optionalKey==='poner-una-lavadora');
  if (!washes.length) return [];
  const blocks = occupied.concat(plan.items
    .filter(i => !i.unscheduled && i.status !== 'skipped')
    .map(i => [i.start,i.end]),
    includeTreadmill ? treadmillReservedBlocks(plan).map(e => [e.start,e.end]) : [],
    Object.keys(s.restSlots || {})
      .filter(k => k.startsWith(date + ':') && s.restSlots[k])
      .map(k => [+k.split(':')[1],+k.split(':')[2]]));
  return washes.map(({item,task})=>({
    item, window:laundryAttendanceWindow(plan,date,item.end,blocks,task.laundryDryingMode)
  }));
}
function laundryAttentionBlocks(plan,date,occupied=[],includeTreadmill=true) {
  return plannedLaundryAttendance(plan,date,occupied,includeTreadmill).flatMap(({window}) => window ? [{start:window[0],end:window[1]}] : []);
}
function validatePlannedLaundryAttendance(plan,date) {
  // Si las reservas posteriores impiden la atención, conserva la misión pendiente.
  for (const {item,window} of plannedLaundryAttendance(plan,date))
    if (!window) item.unscheduled = true;
}
// En una jornada abierta no reanudar la limpieza al pasar la hora prevista de dormir.
function eveningHouseholdCutoff(preferences) {
  if (!preferences?.end) return Infinity;
  const end=parseClock(preferences.end);
  return Number.isFinite(end) ? Math.max(0,(end===0?1440:end)-60) : Infinity;
}
const nightEssentials=new Set([
  'revisar-comida-y-agua-de-los-animales','limpiar-el-arenero','limpiar-comederos-y-bebederos',
  'sacar-la-basura','fregar-los-platos','tender-la-ropa','poner-secadora-y-tender'
]);
function householdLimit(task,cutoff) {
  if (task?.cat!=='Casa' || task.kind==='fixed' || task.ventilationSource || task.textileReturnSource ||
      task.departureHomeFor || task.packingFor || task.mealPreparationFor || task.outing ||
      isPetFeeding(task) || task.routineKey?.endsWith(':kitchen') || nightEssentials.has(task.optionalKey))
    return Infinity;
  return cutoff;
}
function fillIndexedAutoGaps(p, d, start, breaks = []) {
  const householdEnd=eveningHouseholdCutoff(dayPreferences(d));
  const lightTravel=typeof lightTravelDay==='function'&&lightTravelDay(d);
  const past=pastMissionCandidates(p,d);
  const balanceLeisure=!lightTravel && ['Media','Alta'].includes(dayPreferences(d).energy);
  let extraMinutes=0, preferRest=true;
  if (balanceLeisure && typeof opportunityHistoryScope!=='undefined' && opportunityHistoryScope)
    opportunityHistoryScope.rotation=new Map();
  const attendance = laundryAttentionBlocks(p,d);
  let cursor = Math.max(p.start, start, d === day() ? nowMinutes() : 0),
    priorities = dayPreferences(d).priorities,
    used = new Set(),
    blocks = [
      ...googleBlocks(d),
      ...treadmillReservedBlocks(p),
      ...attendance,
      ...breaks,
      ...p.items
        .filter((i) => !i.unscheduled && i.status !== 'skipped')
        .map((i) => ({ start: i.start, end: i.end })),
      ...Object.keys(s.restSlots || {})
        .filter((k) => k.startsWith(d + ':') && s.restSlots[k])
        .map((k) => ({ start: +k.split(':')[1], end: +k.split(':')[2] })),
    ]
      .filter((e) => Number.isFinite(e.start) && Number.isFinite(e.end))
      .sort((a, b) => a.start - b.start),
    gaps = [];
  for (let e of blocks) {
    if (e.start > cursor) gaps.push([cursor, Math.min(e.start, p.end)]);
    cursor = Math.max(cursor, e.end);
  }
  if (cursor < p.end) gaps.push([cursor, p.end]);
  const bedtime=typeof plannedBedtime==='function' ? plannedBedtime(d) : p.end;
  for (let [a, b] of gaps) {
    b=Math.min(b,bedtime);
    if (a>=b) break;
    let n = protectedWorkGap(p, d, a, b),
      lastCat = '',
      room = recentDomesticRoom(p, d, n),
      roomStreak = 0,
      count = 0;
    while (b - n >= 5 && count++ < 30) {
      if (s.gapRest?.[d] >= b) break;
      // Una lavadora recuperada puede reservar un hueco dentro de los huecos ya calculados.
      const reservation = attendance.filter(e=>e.end>n && e.start<b).sort((a,b)=>a.start-b.start)[0];
      if (reservation && reservation.start<=n) {n=reservation.end;continue;}
      const slotEnd = reservation ? reservation.start : b;
      if (slotEnd-n<5) {if(reservation){n=reservation.end;continue;}break;}
      let pending = p.items
        .filter(
          (i) =>
            i.unscheduled &&
            !i.gymMealDeferred &&
            i.status === 'pending' &&
            !i.mealRecipe &&
            !s.tasks.some((task) => task.id === i.taskId && (task.ventilationSource || task.mealPreparationFor)) &&
            !i.run &&
            i.kind !== 'fixed' &&
            !workTask(i) &&
            !/:(teeth|postbreakfast|prebreakfast|gym|shower)$/.test(
              s.tasks.find((t) => t.id === i.taskId)?.routineKey || ''
            ) &&
            i.duration <= slotEnd - n &&
            (!i.deferUntil || n >= i.deferUntil) &&
            (i.kind !== 'window' || Math.max(n, i.from) + i.duration <= Math.min(slotEnd, i.to))
        )
        .filter((item) => {
          const dependency = activityDependencies(p, item, d, false, n);
          const task = s.tasks.find(t => t.id === item.taskId);
          const limit = Math.min(typeof poleTaskBounds === 'function' ? poleTaskBounds(task,d).latest ?? Infinity : Infinity,
            typeof departureHomeLatest === 'function' ? departureHomeLatest(task,d) ?? Infinity : Infinity);
          const finish = Math.max(n,item.kind === 'window' ? item.from : 0) + item.duration;
          return !dependency.blocked && dependency.earliest <= n && finish <= limit && finish <= householdLimit(task,householdEnd) &&
            (task?.optionalKey !== 'poner-una-lavadora' || laundryFitsPlanningSlot(p,d,task,finish,p.items
              .filter(i => !i.unscheduled && i.status !== 'skipped')
              .map(i => [i.start,i.end]).concat(blocks.map(e => [e.start,e.end]))));
        });
      pending = sortPlanningItems(pending,d);
      if (pending.length) {
        const i = pending[0];
        const q = Math.max(n, i.kind === 'window' ? i.from : 0);
        i.start = q;
        i.end = q + i.duration;
        i.unscheduled = false;
        const task=s.tasks.find(t=>t.id===i.taskId);
        if(task?.optionalKey==='poner-una-lavadora' && typeof laundryAttendanceWindow==='function') {
          const reserved=plannedLaundryAttendance(p,d,blocks.map(e=>[e.start,e.end])).find(e=>e.item===i)?.window;
          if(reserved) {const block={start:reserved[0],end:reserved[1]};attendance.push(block);blocks.push(block);}
        }
        n = i.end;
        room = recentDomesticRoom(p, d, n);
        roomStreak = 0;
        continue;
      }
      const recoveredEnd=placePastMission(past,p,d,n,slotEnd,householdEnd,lightTravel);
      if (recoveredEnd) { n=recoveredEnd; continue; }
      if (!lightTravel && n===a && typeof extendLeisureIntoGap==='function') {
        const after=extendLeisureIntoGap(p,d,n,slotEnd);
        if (after>n) { n=after; continue; }
      }
      const context = dayPreferences(d).context;
      const pause = !lightTravel && typeof domesticPause==='function' && domesticPause(p,d,n);
      const available = optionalChoices(d, null, slotEnd - n, n, false, p).filter(
          (x) => !used.has(x[0]) && !s.autoGapDismissed?.[d]?.includes(x[0])
        ).filter(domesticAllowanceFilter(d, p, n));
      let candidates = available.filter(typeof automaticGapAllowance==='function'?automaticGapAllowance(d,p,used,lightTravel):x=>!lightTravel||travelEssentialActivity(x)),
        choices = candidates.filter(
          (x) =>
            x[4] !== 'conditional' &&
            !/regar-las-plantas|recoger-la-ropa-seca|hacer-la-compra|comprar-/.test(x[0]) &&
            x[0] !== 'poner-una-lavadora'
        );
      if (typeof variedHobbies==='function') choices=variedHobbies(choices,d);
      if (typeof eveningHobbies==='function') choices=eveningHobbies(choices,dayPreferences(d),n);
      let ready = candidates.find(
        (x) => Object.hasOwn(laundryDependencies, x[0]) && laundryReady(x, d, n)
      );
      const preferred = choices[0];
      const alternate = preferred && choices.find((candidate) =>
        opportunityTier(candidate, priorities) === opportunityTier(preferred, priorities) &&
        candidate[2] !== lastCat &&
        opportunityScore(candidate, d) >= opportunityScore(preferred, d) - 100
      );
      const cluster = roomStreak < 2 ? clusteredOpportunity(choices, d, room, priorities) : null;
      // Una dependencia ya reservada puede completarse a continuación sin convertirla en
      // una misión única ni ocupar un compromiso o descanso.
      const dependent = typeof domesticAdjacentPredecessor === 'function' &&
        choices.find(candidate => domesticAdjacentPredecessor(candidate,d,p,n) &&
          (!preferred || opportunityTier(candidate,priorities) >= opportunityTier(preferred,priorities)));
      let x = ready || dependent || cluster || alternate || preferred;
      if (!lightTravel && !pause && !ready && !dependent && typeof timeOfDayChoice==='function' &&
          (n<14*60 ? extraMinutes<30 : lastCat!=='Hobbies'))
        x=timeOfDayChoice(x,choices,dayPreferences(d),n);
      // Alternar dentro de los huecos sin desplazar cuidados ni prioridades del día.
      let recovery;
      // Aprovechar los huecos amplios con una afición que pueda mantenerse sin cortes.
      if (balanceLeisure && !dayPreferences(d).workToday && slotEnd-n>=40 && !pause && !ready && !dependent && x &&
          (x[2]==='Hobbies' || (extraMinutes>=30 && !preferRest)) &&
          s.activityPrefs?.[x[0]]?.mins==null && typeof extendedHobbies!=='undefined' && !lastLeisureHour(dayPreferences(d),n) &&
          !(typeof travelEssentialActivity==='function' && travelEssentialActivity(x)) &&
          !['descansar-sin-obligaciones','dedicarme-un-rato-sin-movil'].includes(x[0])) {
        const session=choices.find(a=>extendedHobbies.has(a[0]) &&
          opportunityTier(a,priorities)>=opportunityTier(x,priorities) &&
          leisureSessionMinutes(a,d,dayPreferences(d).energy,slotEnd-n)>=40);
        if (session) {
          recovery=session;
          x=session.slice();
          x[3]=leisureSessionMinutes(x,d,dayPreferences(d).energy,slotEnd-n);
          preferRest=true;
        }
      }
      if (balanceLeisure && extraMinutes>=30 && !pause && !ready && !dependent && x && x[2]!=='Hobbies' &&
          !opportunityTier(x,priorities) &&
          !(typeof travelEssentialActivity==='function' && travelEssentialActivity(x))) {
        const hobbies=choices.filter(a=>a[2]==='Hobbies');
        const rest=candidates.find(a=>a[0]==='descansar-sin-obligaciones') ||
          candidates.find(a=>a[0]==='dedicarme-un-rato-sin-movil');
        recovery=(preferRest && rest) || hobbies.find(a=>a[3]>=20) || hobbies[0];
        if (recovery) {
          x=recovery.slice();
          if (typeof leisureSessionMinutes==='function')
            x[3]=leisureSessionMinutes(x,d,dayPreferences(d).energy,slotEnd-n);
          if (recovery===rest && s.activityPrefs?.[x[0]]?.mins==null)
            x[3]=Math.max(x[3],Math.min(20,Math.floor((slotEnd-n)/5)*5));
          preferRest=recovery!==rest;
        }
      }
      if (!recovery && !pause && !lightTravel && x?.[2]==='Hobbies' && typeof chooseGapHobby==='function')
        x=chooseGapHobby(x,choices,d,dayPreferences(d).energy,slotEnd-n,priorities,n);
      let leisure = false;
      if (pause && !ready && !(x && typeof travelEssentialActivity==='function' && travelEssentialActivity(x))) {
        const relaxing=available.filter(a=>a[4]!=='conditional' && a[3]<=pause.until-n && domesticLeisureChoice(a,pause.energy));
        x = pause.offerLeisure && eveningHobbies(variedHobbies(relaxing,d),dayPreferences(d),n)[0];
        if (!x) {
          n=Math.min(slotEnd,pause.until);
          roomStreak=0;
          continue;
        }
        leisure=true;
      }
      if (!x) {
        // Revalidar duración, preferencias y dependencias al abrir la siguiente franja.
        const next = nextDomesticWindow(d, n, slotEnd, used);
        if (next < slotEnd) { n = next; continue; }
        if (reservation) { n = reservation.end; continue; }
        break;
      }
      let t = {
        id: uid(),
        name: x[1],
        cat: x[2],
        mins: x[3],
        date: d,
        kind: 'window',
        from: n,
        to: n + x[3],
        optionalKey: x[0],
        ...(leisure ? {domesticLeisure:true} : {}),
        optionalContext: context,
        ...(x[0] === 'poner-una-lavadora' ? {laundryDryingMode:'air'} : {}),
        autoGap: true,
        done: false,
        priority: false,
      };
      s.tasks.push(t);
      let i = planItem(t);
      Object.assign(i, { start: n, end: n + x[3], unscheduled: false });
      p.items.push(i);
      if (x[0] === 'poner-una-lavadora') {
        const window = plannedLaundryAttendance(p,d,blocks.map(e=>[e.start,e.end])).find(e=>e.item===i)?.window;
        if (window) {const block={start:window[0],end:window[1]};attendance.push(block);blocks.push(block);}
      }
      used.add(x[0]);
      extraMinutes=x[2]==='Hobbies' ? 0 : extraMinutes+x[3];
      lastCat = x[2];
      const nextRoom = domesticRoom(x);
      roomStreak = nextRoom && nextRoom === room ? roomStreak + 1 : 0;
      room = nextRoom;
      n += x[3];
    }
  }
}
function recoverWorkGaps(p, d, start, missing = plannedWorkTarget(p, d) - workMinutes(p, d, 1440, true), validated = false) {
  if (missing <= 0) return;
  let l = dayPreferences(d),
    cfg = routineConfig(),
    end = automaticWorkEnd(p),
    cursor = Math.max(start, p.start, d === day() ? nowMinutes() : 0, p.deferWorkUntil || 0),
    pause = validated || cfg.microbreaks !== false ? 5 : 0;
  let blocks = [
    ...googleBlocks(d).map(e=>validated&&typeof googleIsWork==='function'&&googleIsWork(e)
      ? {...e,start:e.start-pause,end:e.end+pause}:e),
    ...p.items
      .filter((i) => !i.unscheduled && i.status !== 'skipped')
      .map((i) => {
        const work=workTask(i);
        const reserved=validated&&work
          ? Math.max(pause,s.tasks.find(t=>t.id===i.taskId)?.workPause||0)
          : work?pause:0;
        return {start:i.start-(validated&&work?pause:0),end:i.end+reserved};
      }),
    ...Object.keys(s.restSlots || {})
      .filter((k) => k.startsWith(d + ':') && s.restSlots[k])
      .map((k) => ({ start: +k.split(':')[1], end: +k.split(':')[2] })),
  ]
    .filter((e) => Number.isFinite(e.start) && Number.isFinite(e.end))
    .sort((a, b) => a.start - b.start);
  const attention = laundryAttentionBlocks(p,d,blocks.map(e=>[e.start,e.end]));
  blocks.push(...attention);
  blocks.sort((a,b)=>a.start-b.start);
  let gaps = [];
  for (let e of blocks) {
    if (e.start > cursor) gaps.push([cursor, Math.min(e.start, end)]);
    cursor = Math.max(cursor, e.end);
    if (cursor >= end) break;
  }
  if (cursor < end) gaps.push([cursor, end]);
  let used = new Set(s.tasks.map((t) => t.routineKey)),
    k = 0,
    focus = 50;
  for (let [a, b] of gaps) {
    while (missing > 0 && b - a >= 20 && missing >= 5) {
      let mins = Math.min(focus, missing, b - a);
      while (used.has('routine:' + d + ':work' + k)) k++;
      let t = {
        id: uid(),
        name: 'Trabajo · concentración',
        cat: 'Organización',
        mins,
        done: false,
        priority: false,
        date: d,
        kind: 'window',
        from: a,
        to: b,
        routineKey: 'routine:' + d + ':work' + k,
        noReward: true,
        workFlexible: true,
        workPause: pause,
      };
      used.add(t.routineKey);
      s.tasks.push(t);
      let i = planItem(t);
      Object.assign(i, { start: a, end: a + mins, unscheduled: false });
      p.items.push(i);
      missing -= mins;
      a += mins + pause;
    }
  }
  if (missing > 0 && !validated) {
    for (let i of p.items.filter(
      (i) =>
        i.status === 'pending' &&
        !i.run &&
        !i.unscheduled &&
        isAutoWork(s.tasks.find((t) => t.id === i.taskId))
    )) {
      let t = s.tasks.find((t) => t.id === i.taskId),
        next = Math.min(
          end,
          i.to ?? end,
          ...googleBlocks(d).concat(attention)
            .filter((e) => e.start >= i.end)
            .map((e) => e.start),
          ...p.items
            .filter((x) => x !== i && !x.unscheduled && x.status !== 'skipped' && x.start >= i.end)
            .map((x) => x.start),
          ...Object.keys(s.restSlots || {})
            .filter((k) => k.startsWith(d + ':') && s.restSlots[k] && +k.split(':')[1] >= i.end)
            .map((k) => +k.split(':')[1])
        );
      let extra = Math.min(
        missing,
        Math.max(0, next - i.end - pause),
        Math.max(0, 50 - i.duration)
      );
      if (extra > 0) {
        i.end += extra;
        i.duration += extra;
        t.mins = i.duration;
        missing -= extra;
      }
      if (missing <= 0) break;
    }
  }
  if (missing > 0 && !validated) {
    for (let i of p.items
      .filter(
        (i) =>
          i.status === 'pending' &&
          !i.run &&
          !i.unscheduled &&
          isAutoWork(s.tasks.find((t) => t.id === i.taskId))
      )
      .sort((a, b) => a.start - b.start)) {
      let t = s.tasks.find((t) => t.id === i.taskId),
        pause = cfg.microbreaks === false ? 0 : adaptiveWorkPause(cfg, l, i.duration),
        next = Math.min(
          end,
          ...googleBlocks(d).concat(attention)
            .filter((e) => e.start >= i.end)
            .map((e) => e.start),
          ...p.items
            .filter((x) => x !== i && !x.unscheduled && x.status !== 'skipped' && x.start >= i.end)
            .map((x) => x.start),
          ...Object.keys(s.restSlots || {})
            .filter((k) => k.startsWith(d + ':') && s.restSlots[k] && +k.split(':')[1] >= i.end)
            .map((k) => +k.split(':')[1])
        );
      let add = Math.min(missing, Math.max(0, next - i.end - pause), Math.max(0, 50 - i.duration));
      if (add > 0) {
        i.end += add;
        i.duration += add;
        t.mins = i.duration;
        i.to = Math.max(i.to, i.end);
        t.to = i.to;
        missing -= add;
      }
      if (missing <= 0) break;
    }
  }
  if (missing <= 0) {
    let ids = new Set(
      p.items
        .filter(
          (i) =>
            i.unscheduled &&
            i.status === 'pending' &&
            !i.run &&
            isAutoWork(s.tasks.find((t) => t.id === i.taskId))
        )
        .map((i) => i.taskId)
    );
    p.items = p.items.filter((i) => !ids.has(i.taskId));
    s.tasks = s.tasks.filter((t) => !ids.has(t.id));
  }
}
// Recupera tiempo laboral desplazando actividades de menor prioridad cuando procede.
function recoverWorkPriority(p, d, start) {
  const householdEnd=eveningHouseholdCutoff(dayPreferences(d));
  let lower = p.items.filter(
      (i) => i.status === 'pending' && !i.run && i.kind !== 'fixed' && planningPriority(i) < 85
    ),
    ids = new Set(lower.map((i) => i.id));
  if (!lower.length) return;
  p.items = p.items.filter((i) => !ids.has(i.id));
  recoverWorkGaps(p, d, start);
  let occupied = [
    ...googleBlocks(d).map((e) => [e.start, e.end]),
    ...p.items
      .filter((i) => !i.unscheduled && i.status !== 'skipped')
      .map((i) => [
        i.start,
        i.end +
          (workTask(i) && i.status === 'pending'
            ? s.tasks.find((t) => t.id === i.taskId)?.workPause || 0
            : 0),
      ]),
    ...Object.keys(s.restSlots || {})
      .filter((k) => k.startsWith(d + ':') && s.restSlots[k])
      .map((k) => [+k.split(':')[1], +k.split(':')[2]]),
  ];
  occupied.push(...laundryAttentionBlocks(p,d,occupied).map(e=>[e.start,e.end]));
  for (let i of sortPlanningItems(lower,d)) {
    let dep = activityDependencies(p, i, d);
    let c = Math.max(
        start,
        p.start,
        d === day() ? nowMinutes() : 0,
        i.deferUntil || 0,
        dep.earliest,
        i.kind === 'window' ? i.from : 0
      ),
      limit = Math.min(p.end, i.kind === 'window' ? i.to : p.end,
        householdLimit(s.tasks.find(t=>t.id===i.taskId),householdEnd),
        typeof poleTaskBounds === 'function' ? poleTaskBounds(s.tasks.find(t=>t.id===i.taskId),d).latest ?? p.end : p.end,
        typeof departureHomeLatest === 'function' ? departureHomeLatest(s.tasks.find(t=>t.id===i.taskId),d) ?? p.end : p.end);
    for (let [a, b] of occupied.slice().sort((x, y) => x[0] - y[0]))
      if (c < b && c + i.duration > a) c = b;
    i.start = c;
    i.end = c + i.duration;
    i.unscheduled = dep.blocked || i.end > limit ||
      !laundryFitsPlanningSlot(p,d,s.tasks.find(t=>t.id===i.taskId),i.end,occupied);
    if (!i.unscheduled) {
      occupied.push([c, i.end]);
      const task = s.tasks.find(t=>t.id===i.taskId);
      if (task?.optionalKey === 'poner-una-lavadora' && typeof laundryAttendanceWindow === 'function') {
        const window = laundryAttendanceWindow(p,d,i.end,occupied,task.laundryDryingMode);
        if (window) occupied.push(window);
      }
    }
    p.items.push(i);
  }
}
function mergeAdjacentFocus(p, tasksById = indexTasksById(s.tasks)) {
  let items = p.items
      .filter(
        (i) =>
          i.status === 'pending' &&
          !i.run &&
          !i.unscheduled &&
          isAutoWork(tasksById.get(i.taskId))
      )
      .sort((a, b) => a.start - b.start),
    removed = new Set();
  for (let j = 0; j < items.length - 1; j++) {
    let a = items[j],
      b = items[j + 1];
    if (a.end !== b.start || b.end - a.start > 50) continue;
    let t = tasksById.get(a.taskId),
      u = tasksById.get(b.taskId);
    a.end = b.end;
    a.duration = a.end - a.start;
    a.to = Math.max(a.to, b.to, a.end);
    t.mins = a.duration;
    t.to = a.to;
    t.workPause = u.workPause;
    removed.add(b.taskId);
    items.splice(j + 1, 1);
    j--;
  }
  if (!removed.size) return;
  p.items = p.items.filter((i) => !removed.has(i.taskId));
  s.tasks = s.tasks.filter((t) => !removed.has(t.id));
}
// Une bloques automáticos cortos separados únicamente por una pausa artificial.
function compactShortWorkBlocks(p,d, tasksById = indexTasksById(s.tasks)) {
  const items=p.items.filter(i=>!i.unscheduled&&i.status!=='skipped').sort((a,b)=>a.start-b.start);
  const events=googleBlocks(d);
  const removed=new Set();
  for(let j=0;j<items.length-1;j++){
    const a=items[j],b=items[j+1],t=tasksById.get(a.taskId),u=tasksById.get(b.taskId);
    if(!isAutoWork(t)||!isAutoWork(u)||a.run||b.run||a.status!=='pending'||b.status!=='pending')continue;
    const gap=b.start-a.end;
    if(gap<0||gap>20||a.duration+b.duration>50||events.some(e=>e.start<b.end&&e.end>a.start))continue;
    if(Object.keys(s.restSlots||{}).some(k=>{const [date,x,y]=k.split(':');return date===d&&s.restSlots[k]&&+x<b.end&&+y>a.start;}))continue;
    // Adelantar el segundo tramo sin convertir la pausa en tiempo trabajado.
    if (gap && (a.end < (b.deferUntil || 0) || a.end < (b.from || 0))) continue;
    a.duration += b.duration;
    a.end = a.start + a.duration;
    a.to = Math.max(a.to,b.to,a.end);
    t.mins=a.duration;t.to=a.to;t.workPause=u.workPause;
    removed.add(b.taskId);items.splice(j+1,1);j--;
  }
  if (!removed.size) return;
  p.items=p.items.filter(i=>!removed.has(i.taskId));
  s.tasks=s.tasks.filter(t=>!removed.has(t.id));
}
function varyActualBreaks(p, d) {
  if (routineConfig().microbreaks === false) return;
  let items = p.items
      .filter((i) => !i.unscheduled && i.status !== 'skipped')
      .sort((a, b) => a.start - b.start),
    events = googleBlocks(d),
    rests = Object.keys(s.restSlots || {})
      .filter((k) => k.startsWith(d + ':') && s.restSlots[k])
      .map((k) => ({ start: +k.split(':')[1], end: +k.split(':')[2] }));
  let j = 0;
  for (let n = 0; n < items.length - 1; n++) {
    let a = items[n],
      b = items[n + 1],
      t = s.tasks.find((t) => t.id === a.taskId),
      u = s.tasks.find((t) => t.id === b.taskId);
    if (
      !isAutoWork(t) ||
      !isAutoWork(u) ||
      a.run ||
      b.run ||
      a.status !== 'pending' ||
      b.status !== 'pending'
    )
      continue;
    let gap = b.start - a.end;
    if (gap < 5 || events.concat(rests).some((e) => e.start < b.end && e.end > a.start)) continue;
    let desired = [5, 10, 5, 15, 5, 20][j++ % 6],
      extra = Math.min(Math.max(0, desired - gap), Math.max(0, b.duration - 10));
    if (
      extra &&
      b.end + extra <= Math.min(b.to ?? p.end, p.end) &&
      !items.some((x) => x !== b && x !== a && x.start < b.end + extra && x.end > b.end) &&
      !events.concat(rests).some((e) => e.start < b.end + extra && e.end > b.end)
    ) {
      b.start += extra;
      b.end += extra;
      gap += extra;
    }
    t.workPause = Math.min(20, gap);
  }
}
function validateFocus20(p, d) {
  const tasksById = indexTasksById(s.tasks);
  let end = -Infinity,
    streak = 0;
  for (let i of p.items
    .filter((i) => !i.unscheduled && i.status !== 'skipped' && workTask(i, tasksById.get(i.taskId) ?? null))
    .sort((a, b) => a.start - b.start)) {
    if (i.start - end >= 5) streak = 0;
    let t = tasksById.get(i.taskId),
      allowed = Math.max(0, 50 - streak);
    if (i.status === 'pending' && !i.run && isAutoWork(t) && i.duration > allowed) {
      if (allowed < 5) {
        i.unscheduled = true;
        continue;
      }
      i.duration = allowed;
      i.end = i.start + allowed;
      t.mins = allowed;
    }
    streak += Math.max(0, i.end - Math.max(i.start, end));
    end = Math.max(end, i.end);
  }
}

// ===== CICLO DE LAVANDERÍA
// Cada fase requiere que termine la anterior en la misma ubicación.
// Evalúa si corresponde iniciar un nuevo ciclo de lavado.
function syncLaundryStart(p, d) {
  let ctx = dayPreferences(d).context;
  // No iniciar automáticamente nuevos ciclos en jornadas de viaje.
  if((dayPreferences(d).energy==='Agotada'||(typeof lightTravelDay==='function'&&lightTravelDay(d)))&&
    !s.tasks.some(t=>!t.done&&t.date===d&&t.optionalKey==='poner-una-lavadora'&&t.optionalContext===ctx))return;
  if (!['Valladolid', 'Mataró'].includes(ctx) || s.optionalDisabled?.includes('poner-una-lavadora')) return;
  let last = laundryState(d);
  if (last && last.key !== 'guardar-la-colada') return;
  let washed = s.tasks
      .filter(
        (t) =>
          t.done &&
          t.doneDate &&
          t.optionalKey === 'poner-una-lavadora' &&
          t.optionalContext === ctx &&
          t.doneDate <= d
      )
      .map((t) => t.doneDate)
      .sort()
      .at(-1),
    age = typeof laundryClothingEstimate==='function'?laundryClothingEstimate(d,ctx):(washed ? Math.round((Date.parse(d) - Date.parse(washed)) / 86400000) : 3);
  const textile=typeof textileLaundryProposal==='function'?textileLaundryProposal(d,ctx):null;
  if (age < 2 && !textile) return;
  if(p.end<555) return;
  let t = s.tasks.find(
    (t) => !t.done && t.optionalKey === 'poner-una-lavadora' && t.optionalContext === ctx
  );
  if (t) {
    if (
      t.date < d &&
      !Object.values(s.plans || {}).some((plan) =>
        plan.items.some((i) => i.taskId === t.id && i.run)
      )
    ) {
      for (let plan of Object.values(s.plans || {}))
        plan.items = plan.items.filter((i) => i.taskId !== t.id || i.status !== 'pending');
      Object.assign(t, { date: d, from: 480, to: Math.min(p.end-70, 1200) });
    }
    if (t.date === d) {
      t.laundryStart = true;
      delete t.autoGap;
      t.priority = age >= 3 || !!textile;
      if(!t.laundryDryingMode)t.laundryDryingMode='air';
      if(textile&&!t.laundryType&&!Object.values(s.plans||{}).some(plan=>plan.items.some(i=>i.taskId===t.id&&i.run))) {
        t.laundryType=textile.type;t.laundrySources=textile.sources;t.name='Poner lavadora · '+laundryTypeNames[textile.type];
        for(const plan of Object.values(s.plans||{})) for(const item of plan.items) if(item.taskId===t.id&&item.status==='pending') item.name=t.name;
      }
      if (!p.items.some((i) => i.taskId === t.id)) p.items.push(planItem(t));
    }
    return;
  }
  t = {
    id: uid(),
    name: textile?'Poner lavadora · '+laundryTypeNames[textile.type]:'Poner una lavadora',
    ...(textile?{laundryType:textile.type,laundrySources:textile.sources}:{}),
    cat: 'Casa',
    mins: 5,
    date: d,
    kind: 'window',
    from: 480,
    to: Math.min(p.end, 1200),
    optionalKey: 'poner-una-lavadora',
    optionalContext: ctx,
    done: false,
    priority: age >= 3 || !!textile,
    laundryStart: true,
    laundryDryingMode:'air',
  };
  s.tasks.push(t);
  p.items.push(planItem(t));
}
// Programa la siguiente fase del ciclo existente cuando se cumplen sus dependencias.
function syncLaundryFollowup(p, d) {
  let last = laundryState(d);
  if (!last || !last.date) return;
  const key = laundryNextPhase(last);
  if (!key) return;
  const [, name, , mins] = activityCatalog(d).find((entry) => entry[0] === key);
  const ctx = dayPreferences(d).context;
  const ready = laundryEarliest(key, d, last);
  if (ready === null || ready + mins > p.end) return;
  let existing = s.tasks.find((t) => !t.done && t.optionalKey === key && t.optionalContext === ctx);
  if (existing) {
    if (existing.date > d || p.items.some((i) => i.taskId === existing.id)) return;
    if (existing.date < d) {
      if (
        Object.entries(s.plans || {}).some(([date, plan]) =>
          plan.items.some((item) => item.taskId === existing.id && item.status === 'pending' &&
            (item.run || (date >= day() && !item.unscheduled)))
        )
      )
        return;
      for (let plan of Object.values(s.plans || {}))
        plan.items = plan.items.filter((i) => i.taskId !== existing.id || i.status !== 'pending');
      Object.assign(existing, { date: d, from: Math.max(0, ready), to: p.end });
    }
  }
  let t = existing || {
    id: uid(),
    name,
    cat: 'Casa',
    mins,
    date: d,
    kind: 'window',
    from: Math.max(0, ready),
    to: p.end,
    optionalKey: key,
    optionalContext: ctx,
    done: false,
    priority: true,
    laundryFollowup: true,
  };
  if (!existing) s.tasks.push(t);
  p.items.push(planItem(t));
  return true;
}

// La ventilación independiente se cierra donde se abrió. El ritual ya incluye su propio cierre.
const ventilationKey = 'ventilar-las-habitaciones';
const windowClosingKey = 'cerrar-ventanas-tras-ventilar';
const windowClosingMinutes = 2;
const preferredVentilationMinutes = 15;

function syncVentilation(plan, date, now) {
  const context = date === day() ? s.context : dayPreferences(date).context;
  plan.items = plan.items.filter((item) => {
    const task = s.tasks.find((task) => task.id === item.taskId);
    return !task?.ventilationSource || item.status !== 'pending' || item.run ||
      (task.optionalContext === context && s.tasks.some((source) =>
        source.id === task.ventilationSource && source.done));
  });
  if (!['Valladolid', 'Mataró'].includes(context) || date !== day()) return;
  const openings = s.tasks.filter((task) => task.done && task.doneDate === date &&
    task.optionalKey === ventilationKey && task.optionalContext === context);
  const latest = openings.map((task) => ({
    task, end: plan.items.find((item) => item.taskId === task.id && item.status === 'done')?.end ?? task.manualEnd,
  })).filter((record) => Number.isFinite(record.end)).sort((a, b) => b.end - a.end)[0];
  const pending = s.tasks.find((task) => !task.done && task.ventilationSource &&
    task.optionalContext === context &&
    s.tasks.some((source) => source.id === task.ventilationSource && source.done));
  let task = pending;
  if (!task && latest && !s.tasks.some((task) => task.ventilationSource === latest.task.id)) {
    task = { id: uid(), name: 'Cerrar ventanas', cat: 'Casa', mins: windowClosingMinutes,
      kind: 'window', optionalKey: windowClosingKey, optionalContext: context,
      ventilationSource: latest.task.id, priority: true, done: false };
    s.tasks.push(task);
  }
  if (!task) return;
  if (Object.values(s.plans || {}).some((other) =>
    other.items.some((item) => item.taskId === task.id && item.run))) return;

  const from = latest?.end ?? plan.start;
  const departure = outingSources(plan, date).map((event) => {
    const preferences = outingPreferences(event);
    return { start: event.start - (preferences.outbound ? outingLeadMinutes(preferences) : NaN),
      returnAt: event.end + (preferences.return || 0) };
  }).filter((outing) => outing.start >= from && outing.returnAt > now)
    .reduce((first, outing) => Math.min(first, outing.start), plan.end);

  for (const other of Object.values(s.plans || {})) {
    if (other !== plan)
      other.items = other.items.filter((item) => item.taskId !== task.id || item.status !== 'pending');
  }
  Object.assign(task, { date, from, to: departure });
  const item = plan.items.find((item) => item.taskId === task.id && item.status === 'pending');
  if (item) Object.assign(item, { kind: 'window', from, to: departure });
  else plan.items.push(planItem(task));
}

// Recuperar la duración completa antes de asignar horas, no después de rellenar huecos.
function restoreBedMakingDuration(plan, date) {
  const morning = plan.items.find(item => item.bedMakingCovered && item.status === 'pending' &&
    !item.run && s.tasks.some(task => task.id === item.taskId &&
      task.routineKey === 'routine:' + date + ':morning'));
  if (!morning) return;
  morning.bedMakingCovered = false;
  morning.duration = executionSteps(morning,date).reduce((total,step)=>total+step.mins,0);
}

// Cambiar las sábanas ya deja la cama hecha. Se conserva la rutina si no está previsto.
function syncBedMaking(plan, date) {
  const morning = plan.items.find((item) => item.status === 'pending' && !item.run &&
    s.tasks.some((task) => task.id === item.taskId && task.routineKey === 'routine:' + date + ':morning'));
  if (!morning) return;
  const sheetsPlanned = plan.items.some((item) => item.status !== 'skipped' && !item.unscheduled &&
    s.tasks.some((task) => task.id === item.taskId &&
      (task.optionalKey === 'cambiar-las-sabanas' || /^cambiar (?:las )?s[aá]banas$/i.test(task.name))));
  const changed = morning.bedMakingCovered !== sheetsPlanned;
  if (!changed && !sheetsPlanned) return;
  morning.bedMakingCovered = sheetsPlanned;
  const duration = executionSteps(morning, date).reduce((total, step) => total + step.mins, 0);
  morning.duration = duration;
  if (!morning.unscheduled) morning.end = morning.start + duration;
}

// ===== ORQUESTACIÓN DEL PLAN
// Punto de entrada del reajuste: coordina rutinas, trabajo, dependencias y huecos.
// Recupera el tiempo transcurrido mientras la aplicación estaba en segundo plano.
function catchUpOverdueRun() {
  const date = day();
  const plan = s.plans?.[date];
  const active = plan?.items.find((item) => item.run && item.status === 'pending');
  if (!active || active.run.pausedAt != null) return false;
  const now = nowMinutes();
  if (now <= runDeadline(active.run) || executionEnd(active, now) <= active.end) return false;
  reschedule(plan, now, date);
  return true;
}

const recentPlanChanges = new WeakMap();

function rememberPlanChanges(plan, previous) {
  const changes = [];
  for (const item of plan.items) {
    const old = previous.get(item.id);
    if (!old || item.status !== 'pending' || item.run || item.gymMealDeferred) continue;
    if (item.unscheduled && !old.unscheduled) {
      if (!item.deferUntil && !item.reservationOnly) item.needsDecision = true;
      changes.push({ item, kind: 'lost' });
    }
    else if (!item.unscheduled && old.unscheduled) changes.push({ item, kind: 'found' });
    else if (!item.unscheduled && (item.start !== old.start || item.end !== old.end))
      changes.push({ item, kind: 'moved', start: old.start, end: old.end });
  }
  if (changes.length) recentPlanChanges.set(plan, changes);
  else recentPlanChanges.delete(plan);
}

// Ampliar una pausa solo si abre una oportunidad compatible.
function fitPlannedWorkBreakActivities(p,d,start) {
  if(routineConfig().microbreaks===false||typeof gapSuggestion!=='function')return;
  const tasksById=indexTasksById(s.tasks);
  const used=new Set();
  const items=p.items.filter(i=>!i.unscheduled&&i.status!=='skipped').sort((a,b)=>a.start-b.start);
  let changed=false;
  for(let j=0;j<items.length-1;j++){
    const i=items[j],next=items[j+1],task=tasksById.get(i.taskId);
    if(i.status!=='pending'||i.run||i.end<start||!isAutoWork(task)||
      !isAutoWork(tasksById.get(next.taskId)))continue;
    const a=i.end,b=next.start;
    if(b-a<5||b-a>20)continue;
    if (i.duration + next.duration <= 50 || gapSuggestion(d,a,b,used,true)) continue;
    const hardEnd=Math.min(p.end,a+20,
      ...googleBlocks(d).filter(e=>e.end>a).map(e=>Math.max(a,e.start)),
      ...items.filter(x=>x.start>=b&&!isAutoWork(tasksById.get(x.taskId))).map(x=>x.start));
    for(let end=b+5;end<=hardEnd;end+=5){
      if(!gapSuggestion(d,a,end,used,true))continue;
      task.workPause=end-a;changed=true;break;
    }
  }
  if(changed)replan(p,start,d);
  return changed;
}
function adjustWorkPauses(p,d,start) {
  const tasksById = indexTasksById(s.tasks);
  const work = p.items.filter(i=>i.status==='pending'&&!i.run)
    .map(i=>tasksById.get(i.taskId)).filter(t=>isAutoWork(t));
  const min = routineConfig().microbreaks === false ? 0 : 5;
  const original = work.map(t=>t.workPause);
  let missing;
  for (let cut=0;cut<=25;cut+=5) {
    const count = p.items.length;
    work.forEach((task,j)=>{task.workPause=Math.max(min,original[j]-cut);});
    replan(p,start,d);
    missing=plannedWorkTarget(p,d)-workMinutes(p,d,1440,true);
    if(missing<=0||!work.length) break;
    // Si la asignación dividió un bloque, repetir con la nueva estructura.
    // Con todas las pausas al mínimo, el siguiente recorte sería idéntico.
    if (p.items.length === count && work.every((task,j) =>
      task.workPause === min && original[j] - cut <= min)) break;
  }
  return fitPlannedWorkBreakActivities(p,d,start) ? plannedWorkTarget(p,d)-workMinutes(p,d,1440,true) : missing;
}
// Recupera lectura y tiempo personal en huecos reales, sin desplazar otras actividades.
// Prioriza conservar ambos bloques; después, la suma y el equilibrio de sus duraciones.
function fitLeisureRoutines(p, d, start) {
  if (d < day()) return;
  const tasksById = indexTasksById(s.tasks);
  const candidates = p.items.filter(item => {
    const task = tasksById.get(item.taskId);
    return item.status === 'pending' && !item.run && item.kind === 'window' &&
      ['routine:' + d + ':read', 'routine:' + d + ':personal'].includes(task?.routineKey) &&
      Number.isFinite(task.mins) && task.mins >= 5 && task.mins <= 30 &&
      !task.priority && !task.keepDate && !task.continuation && !task.carryContinuation &&
      !item.actualSteps?.length && !item.actualPauses?.length &&
      !s.tasks.some(other => !other.done && other.continuation?.after === task.id);
  }).map(item => ({item, target:tasksById.get(item.taskId).mins}));
  // Si vuelve a existir espacio, recupera el objetivo ordinario sin cambiar el dato de la misión.
  if (!candidates.length || candidates.length > 2 || candidates.every(({item,target}) => !item.unscheduled && item.duration >= target)) return;
  // Las redes sociales ordinarias ceden ante la lectura y el tiempo personal.
  const social = p.items.find(item => {
    const task = tasksById.get(item.taskId);
    return item.status === 'pending' && !item.run && !item.unscheduled &&
      item.kind === 'window' && task?.routineKey === 'routine:' + d + ':social' &&
      !task.priority && !task.continuation && !task.carryContinuation &&
      !item.actualSteps?.length && !item.actualPauses?.length &&
      !s.tasks.some(other=>!other.done&&other.continuation?.after===task.id);
  });
  const ids = new Set(candidates.map(({item})=>item.id));
  if (social) ids.add(social.id);
  const occupied = [
    ...googleBlocks(d).map(e=>[e.start,e.end]),
    ...p.items.filter(i=>!ids.has(i.id) && !i.unscheduled && i.status !== 'skipped')
      .map(i=>[i.start,i.end + (workTask(i) && i.status === 'pending' ?
        Math.max(0,tasksById.get(i.taskId)?.workPause || 0) : 0)]),
    ...Object.keys(s.restSlots || {}).filter(k=>k.startsWith(d+':') && s.restSlots[k])
      .map(k=>[+k.split(':')[1],+k.split(':')[2]]),
    ...treadmillReservedBlocks(p).map(e=>[e.start,e.end]),
  ].filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a);
  occupied.push(...laundryAttentionBlocks(p,d,occupied).map(e=>[e.start,e.end]));
  const cursor = Math.max(start,p.start,d===day()?nowMinutes():0);
  const bounds = candidates.map(({item,target}) => {
    const dep = activityDependencies(p,item,d);
    return {item,target,from:Math.max(cursor,item.from,item.deferUntil||0,dep.earliest),
      to:Math.min(p.end,item.to,typeof poleTaskBounds==='function' ?
        poleTaskBounds(tasksById.get(item.taskId),d).latest ?? p.end : p.end),
      blocked:dep.blocked};
  });
  const locate = (entry, duration, busy) => {
    if (!duration || entry.blocked) return null;
    const blocks = busy.slice().sort((a,b)=>a[0]-b[0]);
    let at = entry.from;
    for (const [a,b] of [...blocks,[entry.to,entry.to]]) {
      const end = Math.min(a,entry.to);
      if (end > at) {
        const freeStart = protectedWorkGap(p,d,at,end);
        if (freeStart+duration<=end) return {start:freeStart,end:freeStart+duration,duration};
      }
      at=Math.max(at,b);
      if (at>=entry.to) break;
    }
    return null;
  };
  const options = target => [...new Set([target,...Array.from({length:Math.floor(target/5)},(_,i)=>(i+1)*5),0])].filter(n=>n===0||n>=5);
  const score = placements => {
    const durations=placements.filter(Boolean).map(slot=>slot.duration);
    return [durations.length,durations.reduce((sum,n)=>sum+n,0),durations.length?Math.min(...durations):0];
  };
  const better = (a,b) => a.some((value,i)=>value>b[i]&&a.slice(0,i).every((n,j)=>n===b[j]));
  let best = candidates.map(({item})=>item.unscheduled?null:{start:item.start,end:item.end,duration:item.duration});
  let bestScore=score(best);
  const orders = bounds.length===2?[[0,1],[1,0]]:[[0]];
  for (const order of orders) {
    const search=(index,busy,placements)=>{
      if(index===order.length){
        const result=score(placements);
        if(better(result,bestScore)){best=placements.slice();bestScore=result;}
        return;
      }
      const k=order[index],entry=bounds[k];
      for(const duration of options(entry.target)){
        const slot=locate(entry,duration,busy);
        if(duration&&!slot)continue;
        placements[k]=slot;
        search(index+1,slot?busy.concat([[slot.start,slot.end]]):busy,placements);
      }
    };
    search(0,occupied,[]);
  }
  for(let k=0;k<candidates.length;k++){
    const item=candidates[k].item,slot=best[k];
    if(slot)Object.assign(item,slot,{unscheduled:false});
    else item.unscheduled=true;
  }
  if (social && best.some(slot=>slot && slot.start<social.end && slot.end>social.start)) {
    const dep = activityDependencies(p,social,d);
    const slot = locate({from:Math.max(cursor,social.from,social.deferUntil||0,dep.earliest),
      to:Math.min(p.end,social.to),blocked:dep.blocked},social.duration,
      occupied.concat(best.filter(Boolean).map(slot=>[slot.start,slot.end])));
    if(slot) Object.assign(social,slot,{unscheduled:false});
    else social.unscheduled=true;
  }
}

function planWorkAroundActivities(p, start, d) {
  replan(p, start, d);
  rebuildWork(p, start, d);
  const missingWork = adjustWorkPauses(p,d,start);
  if (missingWork > 0) {
    recoverWorkGaps(p,d,start,missingWork);
    if (workMinutes(p,d,1440,true) < plannedWorkTarget(p,d)) recoverWorkPriority(p,d,start);
  }
  // Ambas pasadas solo eliminan bloques y sus tareas. Tras recuperar huecos se vuelve a indexar.
  const focusTasks = indexTasksById(s.tasks);
  mergeAdjacentFocus(p,focusTasks);
  compactShortWorkBlocks(p,d,focusTasks);
  validateFocus20(p, d);
  // La validación puede recortar concentración consecutiva tras haber alcanzado la previsión.
  // Recuperar una vez en huecos libres, preservando los bloques ya validados y sus pausas.
  if(d>=day()){
    const remaining=plannedWorkTarget(p,d)-workMinutes(p,d,1440,true);
    if(remaining>=5){
      recoverWorkGaps(p,d,start,remaining,true);
      compactShortWorkBlocks(p,d);
      validateFocus20(p,d);
    }
  }
}

// Prueba la alternativa en memoria. Si no cabe, la jornada original no se modifica.
function tryAfternoonGym(plan, start, date) {
  if (date < day() || typeof afternoonGymDay !== 'function' ||
    (!dwellingDailyGym(dayPreferences(date).context) && dayPreferences(date).context!=='Valladolid') || plan.gymAfternoon === true ||
    s.plans?.[date] !== plan || (typeof lightTravelDay === 'function' && lightTravelDay(date))) return false;
  const firstWork = Math.min(Infinity,...plan.items.filter(i=>i.status==='pending'&&!i.unscheduled&&isAutoWork(s.tasks.find(t=>t.id===i.taskId))).map(i=>i.start));
  const lateWork = dayPreferences(date).workToday && firstWork>=720 && start<720 && plan.items.some(i=>!i.unscheduled&&i.status==='pending'&&s.tasks.some(t=>t.id===i.taskId&&t.routineKey==='routine:'+date+':gym'));
  const gym = plan.items.find(item => item.status === 'pending' && !item.run && (item.unscheduled || lateWork) &&
    s.tasks.some(task => task.id === item.taskId && task.routineKey === 'routine:' + date + ':gym'));
  const task = s.tasks.find(entry => entry.id === gym?.taskId);
  if (!task || task.gymAlternative || task.manualMinutes || task.continuation ||
      task.keepDate || gym.deferUntil || gym.actualSteps?.length || gym.actualPauses?.length) return false;
  const preferences = dayPreferences(date);
  const defaults = dwellingGymDefaults(preferences.context);
  const custom = preferences.gymFrom !== defaults.gymFrom || preferences.gymTo !== defaults.gymTo;
  if (!(parseClock(preferences.gymTo) > parseClock(preferences.gymFrom))) return false;
  // La franja elegida ya se ha probado. También puede quedar tiempo antes de ella.
  const earliest = parseClock(defaults.gymFrom) - (preferences.gymOut ?? 20) - (preferences.gymDress ?? 10);
  const firstLaterStart = custom ? Math.min(gym.from, earliest) :
    Math.max(gym.from, parseClock(defaults.gymTo) + (preferences.gymBack ?? 20) - gym.duration + 1);
  // Si salir inmediatamente desplaza una comida, probar tras las actividades previstas.
  const ends = plan.items.filter(i => !i.unscheduled && i.status === 'pending' && !isAutoWork(s.tasks.find(t => t.id === i.taskId)))
    .map(i => i.start + i.duration).filter(end => end > firstLaterStart && end < plan.end);
  const starts = [...new Set([firstLaterStart, 840, ...ends])].filter(at=>!lateWork||at>=840).sort((a,b) => a-b);
  return starts.some(from => tryWindow(from, from < 840 ? 840 : plan.end));

  function tryWindow(alternativeStart, latestStart) {
    const earliest = Math.max(alternativeStart,start,date === day() ? nowMinutes() : 0);
    if (earliest >= latestStart || earliest + gym.duration > plan.end) return false;
    // No sustituir un preentreno que ya se ha preparado o iniciado.
    const before = typeof mealPlanProgress === 'function' && mealPlanProgress(date,'before');
    if (before?.locked && !before.skipped && !before.task?.done) return false;
    const protectedIds = new Set(plan.items.filter(item => {
      const entry = s.tasks.find(t => t.id === item.taskId);
      return item.status === 'pending' && !item.unscheduled && !isAutoWork(entry) &&
        !entry?.autoGap && entry?.mealMoment!=='brunch' && !['prebreakfast','read','personal','social'].includes(entry?.routineKey?.split(':').at(-1));
    }).map(item => item.id));
    const baseline = workMinutes(plan,date,1440,true);
    const target = plannedWorkTarget(plan,date);
    const original = s;
    let accepted = null;
    try {
      s = JSON.parse(JSON.stringify(original));
      const trial = s.plans[date];
      trial.gymAfternoon = true;
      trial.gymAlternativeFrom = alternativeStart;
      const candidate = trial.items.find(item => item.id === gym.id);
      const candidateTask = s.tasks.find(entry => entry.id === task.id);
      Object.assign(candidate,{from:alternativeStart,to:Math.min(trial.end,latestStart-1+gym.duration)});
      Object.assign(candidateTask,{from:alternativeStart,to:1440});
      const breakfast = trial.items.find(item => s.tasks.some(entry => entry.id === item.taskId &&
        entry.routineKey === 'routine:' + date + ':postbreakfast'));
      if (breakfast?.status === 'pending' && !breakfast.run) {
        // La receta protegida sigue siendo la misma; únicamente se reserva su hora habitual.
        breakfast.to = Math.min(breakfast.to ?? 780,780);
      }
      planWorkAroundActivities(trial,start,date);
      const lost = [...protectedIds].some(id => !trial.items.some(item => item.id === id && !item.unscheduled));
      const essentialLost = trial.items.some(item => item.status === 'pending' && item.unscheduled &&
        s.tasks.some(entry => entry.id === item.taskId && ['breakfast','postbreakfast','lunch','dinner','shower'].includes(entry.routineKey?.split(':').at(-1))));
      const trialFirstWork=Math.min(Infinity,...trial.items.filter(i=>i.status==='pending'&&!i.unscheduled&&isAutoWork(s.tasks.find(t=>t.id===i.taskId))).map(i=>i.start));
      if ((!lateWork || trialFirstWork<firstWork) && !candidate.unscheduled && candidate.start >= alternativeStart && candidate.start < latestStart && !lost && !essentialLost &&
          (preferences.training==='Sí' || (typeof gymWorkCompatible==='function' ? gymWorkCompatible(date,workMinutes(trial,date,1440,true),target,baseline) : workMinutes(trial,date,1440,true)>=Math.min(target,baseline)))) {
        candidate.to = trial.end;
        accepted = {tasks:s.tasks,plan:trial};
      }
    } finally { s = original; }
    if (!accepted) return false;
    s.tasks = accepted.tasks;
    Object.assign(plan,accepted.plan);
    return true;
  }
}

function closeCompletedWork(p,d) {
  if (d!==day() || s.plans?.[d]!==p || p.closedAt!=null) return;
  const closed=s.workClosedDays?.[d];
  if (closed && !closed.automatic) return;
  const now=nowMinutes(), actual=workMinutes(p,d,now);
  if (closed) {
    if (actual>=closed.target) return;
    delete s.workClosedDays[d];
  }
  if (!actual || p.voluntaryWork || p.items.some(i=>i.run && workTask(i))) return;
  const target=workTarget(d);
  if (target>0 && actual>=target)
    (s.workClosedDays??={})[d]={closedAt:now,automatic:true,target};
}
function reschedule(p, start, d = planDate(), includeNeighbors = true) {
  closeCompletedWork(p,d);
  if(s.weeklyWorkEnabled&&typeof withWeeklyWorkCalculation==='function')
    return withWeeklyWorkCalculation(()=>rescheduleInternal(p,start,d,includeNeighbors));
  return rescheduleInternal(p,start,d,includeNeighbors);
}
function rescheduleInternal(p,start,d,includeNeighbors) {
  if (p.closedAt != null) return;
  // Tras el fin previsto, reajustar solo lo existente. Las altas manuales ya están en el plan.
  if (typeof afterPlannedBedtime==='function' && afterPlannedBedtime(d)) {
    if (p.end<=nowMinutes()) { p.end=1440; p.openEnded=true; }
    if (workClosed(d)) rebuildWork(p,start,d);
    allocateDay(p,start,d,false);
    return;
  }
  const automaticIds = new Set(s.tasks.filter(task => task.autoGap || isAutoWork(task)).map(task => task.id));
  const previous = new Map(p.items.filter((item) => item.status === 'pending' && !item.run &&
    Number.isFinite(item.start) && Number.isFinite(item.end))
    .filter((item) => !automaticIds.has(item.taskId))
    .map((item) => [item.id, { start: item.start, end: item.end, unscheduled: item.unscheduled }]));
  if (d >= day()) {
    let stale = new Set(
      p.items
        .filter(
          (i) =>
            i.status === 'pending' &&
            !i.run &&
            i.movedFrom &&
            i.movedFrom < d &&
            i.kind !== 'fixed' &&
            workTask(i) &&
            !s.tasks.find((t) => t.id === i.taskId)?.workMeeting
        )
        .map((i) => i.taskId)
    );
    p.items = p.items.filter((i) => !stale.has(i.taskId));
    s.tasks = s.tasks.filter((t) => !stale.has(t.id));
  }
  if (d >= day()) {
    let l = dayPreferences(d);
    ensureRoutine(d, l, { enabled: l.workToday, start: l.workStart, end: l.workEnd });
    for (let t of s.tasks.filter(
      (t) => !t.done && t.routineKey?.startsWith('routine:' + d + ':') && !isAutoWork(t)
    ))
      if (!p.items.some((i) => i.taskId === t.id)) p.items.push(planItem(t));
  }
  if (d >= day()) {
    syncMealSchedule(p, d);
    syncShoppingReview(p);
    syncOutings(p, d, start);
    if (typeof syncTripPacking === 'function') syncTripPacking(p,d);
  }
  const tasksById = indexTasksById(s.tasks);
  for (const item of p.items) releasePriorityGap(tasksById.get(item.taskId), item);
  if (d >= day() && typeof retireDomesticProposals === 'function') retireDomesticProposals();
  clearTreadmillMissions(p,d);
  // Las reservas automáticas de caminadora se derivan de nuevo tras asignar la colada.
  p.treadmillSlots = [];
  clearAutoGaps(p, d);
  if (d >= day() && typeof syncDepartureHome === 'function') syncDepartureHome(p,d);
  if (d >= day() && typeof syncTripUnpacking === 'function') syncTripUnpacking(p,d);
  if (d >= day()) syncVentilation(p, d, start);
  syncLaundryFollowup(p, d);
  syncTextileReturns(p,d);
  syncLaundryStart(p, d);
  restoreBedMakingDuration(p,d);
  planWorkAroundActivities(p, start, d);
  tryAfternoonGym(p, start, d);
  p.treadmillSlots = treadmillSlots(p, d, Math.max(start, d === day() ? nowMinutes() : p.start));
  syncTreadmillMissions(p,d);
  fitLeisureRoutines(p,d,start);
  if (typeof choosePersonalLeisure === 'function') choosePersonalLeisure(p,d);
  if (d >= day() && typeof deferTripUnpacking === 'function') deferTripUnpacking(p,d);
  if (d >= day() && typeof fitTravelMealPacking === 'function') fitTravelMealPacking(p,d,start);
  fillAutoGaps(p, d, start, afterWorkHomeBreaks(p,d,start));
  syncBedMaking(p, d);
  validatePlannedLaundryAttendance(p,d);
  overflow(p, d);
  rememberPlanChanges(p, previous);
  if (includeNeighbors && d >= day()) {
    rescheduleOutingNeighbors(p, d);
    const nextDate = datePlus(d, 1);
    const nextPlan = s.plans?.[nextDate];
    if (nextPlan && dayPreferences(nextDate).context === dayPreferences(d).context) {
      const pendingIds = new Set(p.items.filter(i=>i.status==='pending' && !i.unscheduled).map(i=>i.taskId));
      const laundryScheduled = s.tasks.some(task=>pendingIds.has(task.id) &&
        Object.hasOwn(laundryDependencies, task.optionalKey));
      if (!laundryScheduled && syncLaundryFollowup(nextPlan, nextDate))
        reschedule(nextPlan, nextPlan.start, nextDate, false);
    }
  }
}

// ===== DEPENDENCIAS Y ASIGNACIÓN HORARIA
// Las actividades dependientes no deben comenzar antes de sus predecesoras.
const routineDependencyRules = {
  breakfast: [{ keys: ['morning'] }],
  prebreakfast: [{ keys: ['morning'] }],
  gym: [{ keys: ['prebreakfast'] }],
  shower: [{ keys: ['gym'] }],
  postbreakfast: [{ keys: ['gym'] }, { keys: ['shower'] }],
  teeth: [{ keys: ['postbreakfast', 'breakfast'], delay: 30 }],
};
function completedFallbackBreakfast(plan, date) {
  return plan.items.find(item => item.status === 'done' &&
    s.tasks.some(task => task.id === item.taskId &&
      (task.routineKey === 'routine:' + date + ':breakfast' ||
       (task.routineKey === 'routine:' + date + ':postbreakfast' &&
        (item.name === 'Desayuno' || item.name?.startsWith('Desayuno · ') ||
          (typeof fallbackBreakfast === 'function' && fallbackBreakfast(date)))))));
}
// Devuelve las restricciones temporales y bloqueos derivados de otras actividades.
// Una tarea doméstica vinculada a una vivienda no puede ejecutarse en otra.
function domesticLocationMismatch(task,date) {
  return !!(task?.cat==='Casa'&&task.optionalContext&&task.optionalContext!==dayPreferences(date).context);
}
function activityDependencies(p, i, d, gymDeferred = false, planningMinute = null) {
  if (continuationBlocker(i)) return { blocked: true, earliest: 0 };
  const task = s.tasks.find((task) => task.id === i.taskId);
  if(domesticLocationMismatch(task,d))return {blocked:true,earliest:0};
  if(task?.treadmillMission && (task.treadmillLocation||'Valladolid')!==dayPreferences(d).context) return {blocked:true,earliest:0};
  if(typeof textileReturnReady==='function'&&!textileReturnReady(task,d))return {blocked:true,earliest:0};
  if(typeof laundryPreparationAllowed==='function'&&!laundryPreparationAllowed(task,d))return {blocked:true,earliest:0};
  if (planningMinute !== null && typeof domesticReadyForSlot === 'function') {
    if (!domesticReadyForSlot(task?.optionalKey, d, task?.optionalContext || dayPreferences(d).context, p, planningMinute))
      return { blocked: true, earliest: 0 };
  } else {
    if (typeof surfaceTaskReady === 'function' && !surfaceTaskReady(task, d)) return { blocked: true, earliest: 0 };
    if (typeof floorTaskReady === 'function' && !floorTaskReady(task, d)) return { blocked: true, earliest: 0 };
  }
  if (Object.hasOwn(laundryDependencies, task?.optionalKey)) {
    const earliest = task.optionalContext === dayPreferences(d).context
      ? laundryEarliest(task.optionalKey, d)
      : null;
    return { blocked: earliest === null, earliest: earliest ?? 0 };
  }
  const key = task?.routineKey?.split(':').at(-1);
  const breakfast = key === 'gym' ? completedFallbackBreakfast(p, d) : null;
  if (breakfast) return { blocked: false, earliest: breakfast.end };
  const pole = typeof poleSchedule === 'function' ? poleSchedule(d) : null;
  let earliest = typeof poleTaskBounds === 'function' ? poleTaskBounds(task, d, pole).earliest || 0 : 0;
  const protectedFallback = ['gym','postbreakfast'].includes(key) && typeof fallbackBreakfast === 'function' && fallbackBreakfast(d);
  const ordinaryBreakfast = key === 'gym' && typeof protectedBreakfast === 'function' && protectedBreakfast(d) === 'breakfast';
  const afternoon = typeof afternoonGymDay === 'function' && afternoonGymDay(d,p);
  const rules = afternoon && key === 'gym' ? [{keys:['breakfast','postbreakfast']}] :
    afternoon && key === 'postbreakfast' ? routineDependencyRules.breakfast :
    ordinaryBreakfast ? [{keys:['breakfast']}] : key === 'gym' && protectedFallback ? [{keys:['postbreakfast']}] :
    (gymDeferred || protectedFallback) && key === 'postbreakfast' ? routineDependencyRules.breakfast
    : gymDeferred && key === 'shower' ? [] : pole && key === 'postbreakfast' ? [{keys:['gym']}] : routineDependencyRules[key] || [];
  for (let rule of rules) {
    let predecessor = rule.keys
      .map((k) =>
        p.items.find(
          (x) =>
            s.tasks.find((t) => t.id === x.taskId)?.routineKey === 'routine:' + d + ':' + k &&
            x.status !== 'skipped'
        )
      )
      .find(Boolean);
    if (!predecessor) continue;
    if (predecessor.unscheduled || !Number.isFinite(predecessor.end)) {
      // Si falla la rutina de mañana, el desayuno puede ocupar un hueco propio.
      if ((key === 'breakfast' || ((gymDeferred || protectedFallback) && key === 'postbreakfast')) && rule.keys.includes('morning')) continue;
      return { blocked: true, earliest };
    }
    earliest = Math.max(earliest, predecessor.end + (rule.delay || 0));
  }
  if(task?.mealMoment==='brunch') {
    const breakfastItem=p.items.find(x=>x.status!=='skipped'&&s.tasks.some(t=>t.id===x.taskId&&['routine:'+d+':postbreakfast','routine:'+d+':breakfast'].includes(t.routineKey)));
    if(breakfastItem){if(breakfastItem.unscheduled)return {blocked:true,earliest};earliest=Math.max(earliest,breakfastItem.end+60);}
    const lunch=p.items.find(x=>!x.unscheduled&&x.status!=='skipped'&&s.tasks.some(t=>t.id===x.taskId&&t.routineKey==='routine:'+d+':lunch'));
    if(lunch&&earliest+i.duration+60>lunch.start)return {blocked:true,earliest};
  }
  return { blocked: false, earliest };
}
function mandatoryActivity(i) {
  return isPetFeeding(i) || isPetFeeding(s.tasks.find((t) => t.id === i?.taskId));
}
// Busca dentro del día sin mover una comida a la franja de otra.
function alternativePetFeedingSlot(plan, item, earliest, isBusy, cutoff) {
  if (!Number.isFinite(item.from) || !Number.isFinite(item.to)) return undefined;
  let start = Math.max(earliest, item.deferUntil || 0);
  if(cutoff!==undefined&&item.from+item.duration>cutoff)return undefined;
  let end = Math.min(plan.end,cutoff??Infinity);
  for (const other of plan.items) {
    if (other === item || other.status === 'skipped' || !mandatoryActivity(other)) continue;
    const from = other.kind === 'fixed' ? other.at : other.from;
    const to = other.kind === 'fixed' ? other.at + other.duration : other.to;
    if (to <= item.from) start = Math.max(start, to);
    if (from >= item.to) end = Math.min(end, from);
  }
  let chosen;
  let closest = Infinity;
  for (let at = start; at + item.duration <= end; at++) {
    const finish = at + item.duration;
    if ((at >= item.from && finish <= item.to) || isBusy(at, finish)) continue;
    const distance = Math.abs(at - Math.min(Math.max(at, item.from), item.to - item.duration));
    if (distance < closest) {
      closest = distance;
      chosen = at;
    }
  }
  return chosen;
}

function planningPriority(i) {
  const base = basePlanningPriority(i);
  if (base >= 92) return base;
  const key = s.tasks.find(task=>task.id===i.taskId)?.routineKey?.split(':').at(-1);
  // Elevar una predecesora nunca debe reducir una prioridad crítica ni invertir
  // la secuencia del gimnasio, aseo, desayuno y cepillado.
  if (['shower','postbreakfast','teeth'].includes(key)) return base;
  return s.tasks.some(task => !task.done && task.continuation?.after === i.taskId)
    ? Math.max(base,92) : base;
}
function basePlanningPriority(i) {
  if (mandatoryActivity(i)) return 120;
  if (s.tasks.find((task) => task.id === i.taskId)?.ventilationSource) return 119;
  let t = s.tasks.find((t) => t.id === i.taskId) || {},
    k = t.routineKey?.split(':').at(-1);
  // Las compras antiguas recibían prioridad automáticamente al crearlas.
  if (t.shoppingStore || t.optionalKey === 'hacer-la-compra') {
    if (i.kind === 'fixed' || t.shoppingEssential || (t.shoppingEssential === false && t.priority)) return 96;
    return 80;
  }
  if (k === 'polecare') return 101;
  if (t.packingFor && t.packingFor===t.date) return 118;
  if (t.packingFor && !t.priority) return 84;
  if (t.unpackingFor && !t.priority) return 77;
  if (!t.priority && typeof departureHomePriority === 'function' && departureHomePriority(t,t.date||day())) return 84;
  if (t.mealMoment) return t.mealMoment==='brunch' ? 87 : 91;
  if (t.mealPreparationFor) return 94;
  if (k === 'social' && !t.priority) return 0;
  if (t.laundryStart) return t.priority ? 91 : 77;
  if (t.laundryFollowup) return 93;
  // La limpieza y recogida ordinarias no desplazan el trabajo. Las prioridades
  // explícitas y las necesidades críticas de una vivienda conservan sus reglas.
  if(t.cat==='Casa'&&!t.priority&&!t.keepDate&&!t.routineKey&&!t.optionalKey&&!t.packingFor&&!t.departureHomeFor&&
    i.kind==='window'&&s.tasks.some(entry=>isAutoWork(entry)&&!entry.done&&entry.date===(t.date||day()))) return 76;
  // Conserva las necesidades básicas por delante de las prioridades manuales.
  if (t.priority && !isAutoWork(t) && !['lunch', 'breakfast', 'dinner', 'morning', 'night', 'teeth', 'prebreakfast', 'shower', 'postbreakfast'].includes(k))
    return 96;
  let training = s.tasks.some(
    (x) => x.routineKey === 'routine:' + (t.date || day()) + ':gym' && !x.done
  );
  return k === 'prebreakfast'
    ? 98
    : k === 'postbreakfast'
      ? ((typeof afternoonGymDay === 'function' && afternoonGymDay(t.date || day())) ||
          (typeof fallbackBreakfast === 'function' && fallbackBreakfast(t.date || day())) ? 99 : 89)
      : k === 'teeth' &&
          (training ||
            s.tasks.some(
              (x) => x.routineKey === 'routine:' + (t.date || day()) + ':postbreakfast'
            ))
        ? 88
        : k?.startsWith('pet')
          ? 120
          : ['lunch', 'breakfast', 'dinner', 'morning', 'night'].includes(k)
            ? 100
            : k === 'teeth'
              ? 97
              : k === 'gym'
                ? 95
                : k === 'shower'
                  ? 90
                  : isAutoWork(t)
                    ? 85
                    : ['read', 'personal'].includes(k)
                      ? 78
                      : !t.routineKey && !t.optionalKey && i.kind === 'window'
                        ? 92
                        : t.optionalKey && i.kind === 'window'
                          ? 76 + (t.priority ? 8 : 0)
                          : t.priority ||
                              dayPreferences(t.date || day()).priorities.includes(t.cat)
                            ? 60
                            : ['read', 'personal'].includes(k)
                              ? 40
                              : t.cat === 'Casa'
                                ? 20
                                : k === 'social'
                                  ? 0
                                  : 30;
}
function planningOrder(item, task, priorities) {
  const priority = planningPriority(item);
  // Solo desempatar misiones prioritarias. Las rutinas y sus dependencias
  // conservan el orden original. Una franja vence antes que una misión flexible.
  const deadline = priority === 96 && item.kind === 'window' && Number.isFinite(item.to)
    ? item.to : 1441;
  return { item, priority, deadline, preferredCategory: Number(priorities.includes(task?.cat)) };
}
function comparePlanningOrder(a, b) {
  return b.priority - a.priority || a.deadline - b.deadline || b.preferredCategory - a.preferredCategory;
}
function comparePlanningPriority(a, b, date) {
  const priorities = dayPreferences(date).priorities;
  const order = item => planningOrder(item, s.tasks.find(t => t.id === item.taskId), priorities);
  return comparePlanningOrder(order(a), order(b));
}
// Las prioridades son constantes durante una ordenación, no durante toda la jornada.
function sortPlanningItems(items, date, tasksById = null) {
  if (items.length < 2) return items;
  tasksById ??= indexTasksById(s.tasks);
  const priorities = dayPreferences(date).priorities;
  return items.map(item => planningOrder(item, tasksById.get(item.taskId), priorities))
    .sort(comparePlanningOrder).map(entry => entry.item);
}
function replan(p, start, d = planDate()) {
  const gym = p.items.find((item) => item.status === 'pending' && !item.run &&
    s.tasks.some((task) => task.id === item.taskId && task.routineKey === 'routine:' + d + ':gym'));
  allocateDay(p, start, d, false);
  // El menú solo se vuelve a consultar si cambia la asignación del gimnasio.
  const canSyncMeals = d >= day() && typeof mealScheduleSignature === 'function';
  let proposal = canSyncMeals ? scheduledMealProposal(d) : undefined;
  let signature = canSyncMeals ? mealScheduleSignature(proposal) : undefined;
  if (canSyncMeals && p.mealSignature !== signature) {
    syncMealSchedule(p, d, proposal);
    if (!gym?.unscheduled) {
      allocateDay(p, start, d, false);
      if (gym?.unscheduled) {
        proposal = scheduledMealProposal(d);
        signature = mealScheduleSignature(proposal);
      }
    }
  }
  // Si el gimnasio no cabe, conserva una ducha y un desayuno sin depender del entrenamiento.
  if (gym?.unscheduled) {
    if (canSyncMeals && p.mealSignature !== signature)
      syncMealSchedule(p, d, proposal);
    allocateDay(p, start, d, true);
  }
}

// En día de viaje el gimnasio y la ducha pendiente deben caber antes de salir o tras llegar,
// sin recortar el entrenamiento ni dejar la ducha al otro lado de un compromiso.
function tripTrainingSlot(earliest,latest,gymDuration,shower,showerLatest,occupied) {
  const lower=Math.max(earliest,(shower.from||0)-gymDuration,(shower.deferUntil||0)-gymDuration);
  const upper=Math.min(latest,showerLatest-shower.duration);
  const duration=gymDuration+shower.duration;
  let at=lower;
  for(const [start,end] of occupied.slice().sort((a,b)=>a[0]-b[0]))
    if(at<end&&at+duration>start)at=end;
  return at+gymDuration<=upper?at:null;
}
// Busca una alternativa cercana únicamente si la ventana normal de comida no cabe.
function alternativeMainMealSlot(item,task,prep,prepDuration,earliest,limit,occupied,plan) {
  if(!['lunch','dinner'].includes(task?.routineKey?.split(':').at(-1))||
    item.kind!=='window'||task.continuation||task.manualMinutes||task.keepDate||
    !Number.isFinite(task.from)||!Number.isFinite(task.to))return null;
  // No extender dos veces una ventana ya adaptada por el viaje.
  const from=Math.max(plan.start,task.from-60);
  const to=Math.min(plan.end,task.to+60,limit+60);
  const duration=item.duration+prepDuration;
  let lower=Math.max(earliest,from-prepDuration,(item.deferUntil||0)-prepDuration,
    prepDuration?prep.deferUntil||0:0);
  let best=null,score=Infinity;
  for(let at=lower;at+duration<=to;at++){
    if(occupied.some(([a,b])=>at<b&&at+duration>a))continue;
    const mealStart=at+prepDuration;
    const distance=Math.max(0,task.from-mealStart,at+duration-task.to);
    if(distance<score){best=at;score=distance;}
  }
  return best;
}
// Mantener la fecha de una tarea manual no exige reservar la mañana.
// Solo se cede el turno al trabajo si queda un hueco garantizado para la casa.
function canWaitForWork(task, item) {
  return task?.cat === 'Casa' && task.keepDate && item.kind === 'window' &&
    !task.priority && !task.optionalKey && !task.routineKey && !task.outing &&
    !task.continuation && !task.carryContinuation && !task.shoppingStore &&
    !task.mealPreparationFor && !task.mealMoment && !task.packingFor &&
    !task.departureHomeFor && !task.ventilationSource && !mandatoryActivity(item) &&
    !s.tasks.some(t => !t.done && t.continuation?.after === task.id);
}

function allocateDay(p, start, d, gymDeferred, protectWindows = false) {
  const householdEnd=eveningHouseholdCutoff(dayPreferences(d));
  const tasksById = indexTasksById(s.tasks);
  const preparationIds = new Set(s.tasks.filter(task=>task.mealPreparationFor).map(task=>task.id));
  const afternoon = typeof afternoonGymDay === 'function' && afternoonGymDay(d,p);
  const breakfastEaten = !!completedFallbackBreakfast(p, d) ||
    (typeof protectedBreakfast === 'function' && ['breakfast','before'].includes(protectedBreakfast(d)));
  const pole = typeof poleSchedule === 'function' ? poleSchedule(d) : null;
  let cursor = Math.max(start, p.start, d === day() ? nowMinutes() : 0),
    occupied = [
      ...googleBlocks(d).map((e) => [e.start, e.end]),
      ...Object.keys(s.restSlots || {})
        .filter((k) => k.startsWith(d + ':') && s.restSlots[k])
        .map((k) => [+k.split(':')[1], +k.split(':')[2]])
        .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a),
    ];
  // Al finalizar un bloque, la pausa sigue siendo un hueco libre. Las actividades
  // flexibles automáticas no lo ocupan, aunque la persona puede iniciarlas expresamente.
  const justWorked = p.items.filter(item=>item.status==='done' && !item.unscheduled &&
    workTask(item,tasksById.get(item.taskId))).sort((a,b)=>b.end-a.end)[0];
  if (justWorked && routineConfig().microbreaks!==false) {
    const task=tasksById.get(justWorked.taskId);
    const pause=Math.max(5,Math.min(20,task?.workPause ||
      adaptiveWorkPause(routineConfig(),dayPreferences(d),justWorked.end-justWorked.start)));
    if (justWorked.end+pause>cursor) occupied.push([justWorked.end,justWorked.end+pause]);
  }
  let active = p.items.find((i) => i.run && i.status === 'pending');
  if (active) {
    active.start = active.run.started;
    active.end = executionEnd(active, start);
    active.unscheduled = false;
    occupied.push([active.start, active.end]);
  }
  for (const i of p.items) {
    if (i.status === 'done') occupied.push([i.start, i.end]);
    else if (i.status === 'pending' && i.kind === 'fixed' && !i.run) {
      if (i.outing && i.unscheduled) continue;
      i.start = i.at;
      i.end = i.at + i.duration;
      i.unscheduled = false;
      if (
        active &&
        isAutoWork(tasksById.get(i.taskId)) &&
        i.start < active.end &&
        i.end > active.start
      ) {
        if (i.end <= active.end) {
          i.unscheduled = true;
          continue;
        }
        i.start = Math.max(i.start, active.end);
      }
      occupied.push([i.start, i.end]);
    }
  }
  const preparationByMeal = new Map();
  for (const item of p.items) {
    const task = tasksById.get(item.taskId);
    if (task?.mealPreparationFor) preparationByMeal.set(task.mealPreparationFor, item);
  }
  for (const item of preparationByMeal.values()) {
    if (item.status === 'pending' && !item.run) {
      item.start = cursor;
      item.end = cursor + item.duration;
      item.unscheduled = true;
    }
  }
  const pending = p.items.filter(i => !preparationIds.has(i.taskId) &&
    i.status === 'pending' && i.kind !== 'fixed' && !i.run);
  let pairedTravelShower=null;
  const queue=sortPlanningItems(pending,d,tasksById);
  const lastWork = !protectWindows && queue.findLast(item => isAutoWork(tasksById.get(item.taskId)));
  const chores = [];
  if (lastWork) {
    // Comprobar el margen real tras la jornada sin contar dos veces el mismo hueco.
    const reserved = occupied.slice();
    for (const i of queue.slice(0,queue.indexOf(lastWork))) {
      const task = tasksById.get(i.taskId);
      if (!canWaitForWork(task,i)) continue;
      let at = Math.max(cursor, automaticWorkEnd(p), i.from, i.deferUntil || 0);
      for (const [a,b] of reserved.sort((x,y) => x[0]-y[0]))
        if (at < b && at + i.duration > a) at = b;
      if (at + i.duration > Math.min(i.to,p.end,householdLimit(task,householdEnd))) continue;
      chores.push(i);
      reserved.push([at,at+i.duration]);
    }
    for (const i of chores) queue.splice(queue.indexOf(i),1);
    queue.splice(queue.indexOf(lastWork)+1,0,...chores);
  }
  for (const i of queue) {
    if(i===pairedTravelShower)continue;
    let task = tasksById.get(i.taskId),
      shower = task?.routineKey?.endsWith(':shower'),
      gym = shower
        ? p.items.find(
            (x) => tasksById.get(x.taskId)?.routineKey === 'routine:' + d + ':gym'
          )
        : null;
    const key = task?.routineKey?.split(':').at(-1);
    if (key === 'prebreakfast') {
      i.gymMealDeferred = gymDeferred || breakfastEaten || afternoon;
      if (i.gymMealDeferred) {
        i.unscheduled = true;
        continue;
      }
    }
    if (key === 'gym' && gymDeferred) continue;
    const adaptableRoutine=typeof adaptableTravelRoutine==='function'&&adaptableTravelRoutine(task,i);
    const routineDeparture=adaptableRoutine&&typeof homeTravelCutoff==='function'?homeTravelCutoff(d):undefined;
    // Cada asignación vuelve a probar la rutina completa; cancelar el viaje recupera los pasos.
    if(adaptableRoutine&&(i.travelPersonalRoutine||routineDeparture!==undefined)){
      delete i.travelPersonalRoutine;
      i.duration=executionSteps(i,d).reduce((sum,step)=>sum+step.mins,0);
    }
    if (key === 'postbreakfast' && !(typeof mealPlanProgress === 'function' && mealPlanProgress(d,'after').locked)) i.name = (gymDeferred || afternoon ? 'Desayuno' : task.name) +
      (i.mealRecipe ? ' · ' + i.mealRecipe : '');
    const prep = preparationByMeal.get(i.taskId);
    const prepDuration = prep?.status === 'pending' && !prep.run ? prep.duration : 0;
    let totalDuration = i.duration + prepDuration;
    let auto = isAutoWork(task),
      margin = 0,
      morning = auto
        ? p.items.find(
            (x) =>
              tasksById.get(x.taskId)?.routineKey === 'routine:' + d + ':morning'
          )
        : null;
    if (mandatoryActivity(i)) delete i.outsideMealWindow;
    delete i.adjustedMainMeal;
    let dependency = activityDependencies(p, i, d, gymDeferred);
    if (dependency.blocked) {
      // Una misión flexible nueva puede no tener horas todavía. Conserva una
      // referencia válida sin reservar tiempo ni alterar el motivo de espera.
      if(!Number.isFinite(i.start)||!Number.isFinite(i.end)){
        i.start=Math.max(cursor,i.deferUntil||0,i.kind==='window'?(i.from??0):0);
        i.end=i.start+i.duration;
      }
      i.unscheduled = true;
      continue;
    }
    let earliest = Math.max(cursor, dependency.earliest,
      prep?.status === 'done' || prep?.run ? prep.end : 0);
    let c = Math.max(
        earliest,
        auto ? p.deferWorkUntil || 0 : 0,
        morning && !morning.unscheduled && morning.status !== 'skipped' ? morning.end : 0,
        i.kind === 'window' ? i.from - prepDuration : 0,
        !gymDeferred && gym && !gym.unscheduled && gym.status !== 'skipped' ? gym.end : 0
      ),
      limit = Math.min(
        p.end,
        auto ? automaticWorkEnd(p) : p.end,
        householdLimit(task,householdEnd),
        task?.routineKey?.endsWith(':teeth') ? p.end : i.kind === 'window' ? i.to : p.end,
        afternoon && key === 'postbreakfast' ? 780 : p.end,
        typeof poleTaskBounds === 'function' ? poleTaskBounds(task, d, pole).latest ?? p.end : p.end,
        typeof departureHomeLatest === 'function' ? departureHomeLatest(task,d) ?? p.end : p.end
      );
    // Conservar los límites de la misión al buscar otro hueco por aplazamiento.
    const earliestStart = c;
    // Aprovechar también los huecos entre compromisos posteriores al primer bloque.
    // La cola ordenada debe recibir la parte restante durante esta misma asignación.
    if(auto&&!pole&&!(typeof afterPlannedBedtime==='function'&&afterPlannedBedtime(d))&&!task.manualMinutes&&i.duration>20&&!i.deferUntil){
      let probe=c;
      for(const [a,b] of occupied.slice().sort((x,y)=>x[0]-y[0])){
        if(b<=probe)continue;
        const gap=Math.min(a,limit)-probe;
        if(gap>=i.duration)break;
        const pause=routineConfig().microbreaks===false?0:adaptiveWorkPause(routineConfig(),dayPreferences(d),40);
        const part=Math.min(i.duration-5,gap-pause);
        if(part>=10){
          let k=0;
          while(s.tasks.some(t=>t.routineKey==='routine:'+d+':work'+k))k++;
          const remainder={...task,id:uid(),routineKey:'routine:'+d+':work'+k,mins:i.duration-part,
            workPause:adaptiveWorkPause(routineConfig(),dayPreferences(d),i.duration-part)};
          // Ambos bloques conservan la suma del tiempo previsto; la segunda parte
          // se asigna a continuación, antes de las tareas domésticas flexibles.
          task.mins=i.duration=totalDuration=part;
          task.workPause=adaptiveWorkPause(routineConfig(),dayPreferences(d),part);
          const next=planItem(remainder);
          s.tasks.push(remainder);tasksById.set(remainder.id,remainder);p.items.push(next);
          queue.splice(queue.indexOf(i)+1,0,next);
          break;
        }
        probe=Math.max(probe,b);
      }
    }
    for (const [a, b] of occupied.slice().sort((x, y) => x[0] - y[0])) {
      if (c < b + margin && c + totalDuration + margin > a) c = b + margin;
    }
    if (mandatoryActivity(i) && i.kind === 'window') {
      let preferred = i.outingMealAt ?? i.from + 30,
        slots = [];
      const isBusy = (start, end) => occupied.some(([a, b]) => start < b && end > a);
      for (let q = Math.max(earliest, i.from, i.deferUntil || 0); q + i.duration <= limit; q++) {
        if (!isBusy(q, q + i.duration)) slots.push(q);
      }
      if (slots.length) {
        c = slots.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred) || a - b)[0];
      } else {
        const cutoff=typeof homeTravelTaskLatest==='function'?homeTravelTaskLatest(task,d):undefined;
        const alternative = alternativePetFeedingSlot(p, i, earliest, isBusy, cutoff);
        if (alternative !== undefined) {
          c = alternative;
          limit = c + i.duration;
          i.outsideMealWindow = true;
        } else c = limit;
      }
    }
    if (task?.ventilationSource) {
      const first = Math.max(earliest, i.from, i.deferUntil || 0);
      const preferred = i.from + preferredVentilationMinutes;
      let slot = first;
      for (; slot + i.duration <= limit; slot++) {
        if (occupied.some(([a, b]) => slot < b && slot + i.duration > a)) continue;
        c = slot;
        if (slot >= preferred) break;
      }
    }
    if (task?.routineKey?.endsWith(':gym') && c + i.duration > limit) {
      let pets = p.items.filter(
        (x) =>
          x.status === 'pending' &&
          !x.run &&
          !x.unscheduled &&
          tasksById.get(x.taskId)?.routineKey?.endsWith(':pet0')
      );
      for (let pet of pets) {
        let old = [pet.start, pet.end],
          other = occupied.filter(([a, b]) => a !== old[0] || b !== old[1]);
        let q = Math.max(earliestStart, i.deferUntil || 0);
        for (let [a, b] of other.slice().sort((x, y) => x[0] - y[0]))
          if (q < b && q + i.duration > a) q = b;
        let z = Math.max(cursor, pet.from, pet.deferUntil || 0, q + i.duration);
        for (let [a, b] of other.slice().sort((x, y) => x[0] - y[0]))
          if (z < b && z + pet.duration > a) z = b;
        if (q + i.duration <= limit && z + pet.duration <= pet.to && z + pet.duration <= p.end &&
          z+pet.duration<=(typeof homeTravelTaskLatest==='function'?homeTravelTaskLatest(tasksById.get(pet.taskId),d)??Infinity:Infinity)) {
          occupied = other;
          pet.start = z;
          pet.end = z + pet.duration;
          occupied.push([pet.start, pet.end]);
          c = q;
          break;
        }
      }
    }
    if ((i.deferUntil || (prepDuration && prep.deferUntil)) && !(mandatoryActivity(i) && i.kind === 'window')) {
      // Cocinar y comer ocupan un bloque contiguo, pero cada fase tiene su propio aplazamiento.
      const lower = Math.max(earliestStart, (i.deferUntil || 0) - prepDuration,
        prepDuration ? prep.deferUntil || 0 : 0);
      c = lower;
      for (const [a,b] of occupied.slice().sort((x,y) => x[0]-y[0]))
        if (c < b && c + totalDuration > a) c = b;
    }
    if(routineDeparture!==undefined&&c+totalDuration>routineDeparture){
      i.travelPersonalRoutine=true;
      i.duration=executionSteps(i,d).reduce((sum,step)=>sum+step.mins,0);
      totalDuration=i.duration+prepDuration;
      c=Math.max(earliestStart,i.deferUntil||0);
      for(const [a,b] of occupied.slice().sort((x,y)=>x[0]-y[0]))
        if(c<b&&c+totalDuration>a)c=b;
    }
    if(task?.optionalKey==='poner-una-lavadora' && typeof laundryAttendanceSlot==='function') {
      let found=false;
      for(let q=Math.max(c,i.deferUntil||0);q+totalDuration<=limit;q++) {
        if(occupied.some(([a,b])=>q<b&&q+totalDuration>a)) continue;
        if(laundryFitsPlanningSlot(p,d,task,q+totalDuration,occupied)){c=q;found=true;break;}
      }
      if(!found)c=limit;
    }
    // Solo se acopla una ducha pendiente, sin alterar registros iniciados o terminados.
    if(key==='gym'&&!gymDeferred&&!prepDuration&&typeof outingSources==='function'&&
      outingSources(p,d).some(event=>travelType(event.name))){
      const nextShower=pending.find(entry=>tasksById.get(entry.taskId)?.routineKey==='routine:'+d+':shower');
      if(nextShower&&!continuationBlocker(nextShower)){
        const showerTask=tasksById.get(nextShower.taskId);
        const showerLatest=Math.min(p.end,nextShower.kind==='window'?nextShower.to:p.end,
          typeof poleTaskBounds==='function'?poleTaskBounds(showerTask,d,pole).latest??p.end:p.end);
        const at=tripTrainingSlot(Math.max(c,i.deferUntil||0),limit,i.duration,nextShower,showerLatest,occupied);
        if(at===null)c=limit;
        else{
          c=at;
          Object.assign(nextShower,{start:at+i.duration,end:at+i.duration+nextShower.duration,unscheduled:false});
          pairedTravelShower=nextShower;
          occupied.push([nextShower.start,nextShower.end]);
        }
      }
    }
    if(c+totalDuration>limit&&typeof alternativeMainMealSlot==='function'&&
      (key==='lunch'||key==='dinner')&&limit===Math.min(p.end,i.to)){
      const alternative=alternativeMainMealSlot(i,task,prep,prepDuration,earliest,limit,occupied,p);
      if(alternative!==null){
        c=alternative;
        limit=Math.max(limit,c+totalDuration);
        i.adjustedMainMeal=true;
      }
    }
    i.start = c + prepDuration;
    i.end = c + totalDuration;
    i.unscheduled = i.end > limit;
    if (prepDuration) Object.assign(prep, { start: c, end: i.start, unscheduled: i.unscheduled });
    if (!i.unscheduled) {
      occupied.push([c, i.end]);
      if (task?.optionalKey === 'poner-una-lavadora' && typeof laundryAttendanceWindow === 'function') {
        const window = laundryAttendanceWindow(p,d,i.end,occupied,task.laundryDryingMode);
        if (window) occupied.push(window);
      }
      if (auto)
        occupied.push([
          i.end,
          i.end + (task.workPause ?? 5),
        ]); /* preserve queue order where possible, but allow later short tasks in gaps */
    }
  }
  // Las comidas u otras tareas obligatorias pueden haber ocupado el margen previsto.
  if (chores.some(i => i.unscheduled)) allocateDay(p,start,d,gymDeferred,true);
}
// Convierte una misión persistida en una entrada del plan diario.
function planItem(t) {
  return {
    id: uid(),
    taskId: t.id,
    name: t.name,
    duration: t.mins,
    status: 'pending',
    kind: t.kind || 'flex',
    at: t.at,
    from: t.from,
    to: t.to,
  };
}
function timingFields(t = {}) {
  return `<label>Tipo de horario<select name="kind" required data-kind><option value="" ${!t.kind ? 'selected' : ''}>Elige el tipo…</option><option value="flex" ${t.kind === 'flex' ? 'selected' : ''}>Flexible</option><option value="fixed" ${t.kind === 'fixed' ? 'selected' : ''}>Fija</option><option value="window" ${t.kind === 'window' ? 'selected' : ''}>Con franja horaria</option></select></label><div class="fixed-fields" ${t.kind === 'fixed' ? '' : 'hidden'}><label>Hora fija<input name="at" type="time" value="${clock(t.at ?? 540)}"></label></div><div class="window-fields" ${t.kind === 'window' ? '' : 'hidden'}><label>Desde<input name="from" type="time" value="${clock(t.from ?? 720)}"></label><label>Hasta<input name="to" type="time" value="${clock(t.to ?? 900)}"></label></div>`;
}
function readTiming(v, mins) {
  let kind = v.kind;
  if (!['flex', 'fixed', 'window'].includes(kind)) return null;
  let at = parseClock(v.at),
    from = parseClock(v.from),
    to = parseClock(v.to);
  if (kind === 'fixed' && (!Number.isFinite(at) || at + mins > 1440)) return null;
  if (kind === 'window' && (!Number.isFinite(from) || !Number.isFinite(to) || to - from < mins))
    return null;
  return { kind, at, from, to };
}
function timingName(t) {
  return t.kind === 'fixed'
    ? '🔒 Fija ' + clock(t.at)
    : t.kind === 'window'
      ? 'Franja ' + clock(t.from) + '–' + clock(t.to)
      : 'Flexible';
}
function freeRow(a, b, used = new Set(), compact = false) {
  let d = planDate(),
    key = d + ':' + a + ':' + b,
    pause = protectedWorkGap(s.plans?.[d], d, a, b) >= b,
    x = gapSuggestion(d, a, b, used, pause),
    today = d === day(),
    rest = s.restSlots?.[key],
    active = today && a <= nowMinutes() && b > nowMinutes();
  let attrs = ' data-slot="' + key + '"',
    busy = !!s.plans?.[d]?.items.some((i) => i.run);
  const collapse = compact && !active && (rest || x || pause);
  const title = rest ? 'Descanso elegido' : pause ? 'Descanso laboral' : 'Tiempo libre';
  return {
    start: a,
    end: b,
    html: `<div class="slot free"><time>${clock(a)}<br>${clock(b)}</time><div class="quest">${collapse ? '<details class="agenda-slot"><summary>'+title+' · '+durationText(b-a)+'</summary>' : ''}<small>${pause ? 'Descanso laboral' : 'Tiempo aprovechable'} · ${durationText(b - a)}</small>${rest ? '<p>Descanso elegido</p><button data-action="gap-unrest"' + attrs + '>Recuperar propuestas</button>' : x ? '<br><strong>' + esc(x[1]) + '</strong><br><small>Propuesta · ' + durationText(x[3]) + ' · ' + esc(opportunityReason(x, d)) + '</small><div class="actions">' + (today && !busy ? '<button class="primary" data-action="optional-start" data-id="' + esc(x[0]) + '">Empezar ahora</button>' + optionalQuickActions(x) : '') + '<details class="slot-more"><summary>Opciones</summary><div class="actions"><button data-action="optional-accept" data-id="' + esc(x[0]) + '"' + attrs + '>Programar</button><button data-action="gap-change" data-id="' + esc(x[0]) + '"' + attrs + '>Otra idea</button><button data-action="gap-slot-rest"' + attrs + '>Descansar</button></div></details></div>' : pause ? '<p>Descanso activo: levantarte, beber agua y descansar la vista.</p>' : ''}${collapse ? '</details>' : ''}</div></div>`,
  };
}
function taskColor(i) {
  let t = s.tasks.find((t) => t.id === i.taskId);
  return (t?.noReward && !t.outing) || t?.cat === 'Trabajo'
    ? 'work'
    : { Salud: 'health', Casa: 'home', Hobbies: 'hobby', Finanzas: 'money', Organización: 'org' }[
        t?.cat
      ] || 'org';
}

// La caminadora es un estado paralelo al trabajo, no una segunda ejecución de misión.
function treadmillGoal(preferences) {
  if (!treadmillAvailable(preferences.context) || !preferences.workToday) return 0;
  return ({'Muy alta':120, Alta:90, Media:90, Normal:90, Baja:45, Agotada:0})[preferences.energy] ?? 90;
}
function treadmillAvailable(context) {
  return typeof dwellingHasTreadmill === 'function' ? dwellingHasTreadmill(context) : context === 'Valladolid';
}
function treadmillMinutes(date) {
  const context=dayPreferences(date).context;
  return s.tasks.filter(task => task.treadmillSession && (date!==day() || (task.treadmillLocation||'Valladolid')===context)).reduce((total,task)=>total+(task.treadmillIntegrated ? treadmillIntegratedMinutes(task,date) : task.date===date ? (task.treadmillMinutes || 0) : 0),0);
}
function treadmillOpen(context = s.context || (typeof dayPreferences === 'function' ? dayPreferences(day()).context : 'Valladolid')) {
  return s.tasks.find(task => task.treadmillSession && !task.done && (task.treadmillLocation || 'Valladolid') === context);
}
function treadmillWorkWindow(plan, minute) {
  return (plan?.items || []).filter(item => item.status === 'pending' && !item.unscheduled && workTask(item) && item.end > minute && item.start <= minute + 10)
    .reduce((longest, item) => Math.max(longest, item.end - Math.max(minute, item.start)), 0);
}

// Las reuniones no cuentan por defecto; la autorización se guarda por ocurrencia.
function treadmillMeetings(plan,date) {
  return [...googleEvents(date).filter(e=>googleIsWork(e)&&e.busy!==false).map(e=>({key:'g:'+date+':'+e.start+':'+e.end+':'+e.name,start:e.start,end:e.end,name:e.name})),
    ...(plan?.items||[]).filter(i=>!i.unscheduled&&i.status!=='skipped'&&isWorkMeeting(s.tasks.find(t=>t.id===i.taskId))).map(i=>({key:i.googleTreadmillKey||'p:'+date+':'+i.id,start:i.start,end:i.end,name:i.name}))];
}
function treadmillFilterMeetings(spans,plan,date,session,n,forecast=false) {
  const meetings=treadmillMeetings(plan,date);
  let result=spans;
  for(const meeting of meetings) {
    result=result.flatMap(([a,b])=>b<=meeting.start||a>=meeting.end?[[a,b]]:[[a,Math.min(b,meeting.start)],[Math.max(a,meeting.end),b]].filter(([x,y])=>y>x));
  }
  for(const meeting of meetings) {
    const confirmed=session.treadmillMeetings?.[meeting.key];
    if(!Number.isFinite(confirmed)) continue;
    const start=Math.max(meeting.start,confirmed),end=Math.min(meeting.end,forecast?1440:n);
    if(end>start) result.push([start,end]);
  }
  return result;
}
function treadmillDailyTarget(date,plan=s.plans?.[date],now=nowMinutes()) {
  const goal=treadmillGoal(dayPreferences(date)),total=treadmillMinutes(date);
  if(!plan) return goal;
  const future=workClosed(date)?0:treadmillForecast(plan,date,now,1440).minutes;
  return Math.min(goal,Math.max(0,Math.floor(total+future)));
}
function treadmillMeetingControls(date,active) {
  if(active?.treadmillPhase!=='walking'||date!==day()) return '';
  const n=nowMinutes();
  return treadmillMeetings(s.plans?.[date],date).filter(m=>m.start<=n&&m.end>n).map(m=>active.treadmillMeetings?.[m.key]!=null?'<small>🚶 Caminando durante esta reunión</small>':'<button data-action="treadmill-meeting" data-meeting="'+esc(m.key)+'">Caminar durante esta reunión</button>').join('');
}

function treadmillPanel(date) {
  const context=dayPreferences(date).context;
  const active=treadmillOpen(context), goal=treadmillDailyTarget(date);
  if(!active && (!goal || workClosed(date))) return '';
  const total=treadmillMinutes(date);
  const reservation=s.plans?.[date]?.treadmillSlots?.[0];
  let body='<div class="treadmill-inline"><small>🚶 Caminadora · <strong data-treadmill-total>'+Math.floor(total)+'</strong> / '+goal+' min hoy</small><small data-treadmill-remaining>'+Math.max(0,Math.ceil(goal-total))+' min restantes</small>';
  if(active && active.date<date) body+='<small>⚠️ Caminadora pendiente del día anterior. Retírala antes de iniciar una nueva sesión.</small>';
  else if(active?.treadmillContinue && !workClosed(date)) body+='<small>Continuación libre · retirada al terminar la jornada</small>';
  else if(reservation) body+='<small>Retirada prevista: '+clock(reservation.remove)+'</small>';
  else if(active) body+='<small>Retirada pendiente de encajar</small>';
  if(date===day() && s.context===context && treadmillAvailable(context)) {
    if(!active && total<goal) body+='<small>Colocación en las misiones del horario</small>';
    else if(active?.treadmillPhase==='setup') body+='<button data-action="treadmill-start">Ya está colocada</button><button data-action="treadmill-cancel">Cancelar</button>';
    else if(active?.treadmillPhase==='walking') body+='<small data-treadmill-status>'+treadmillStatus(date)+'</small><button data-action="treadmill-request-remove">Programar retirada ahora</button>';
    else if(active) body+='<small>Pendiente de retirar</small><button data-action="treadmill-remove">Ya está retirada</button>';
  }
  if(active?.treadmillPhase==='walking' && total>=goal && !active.treadmillContinue && goal>0) body+='<button data-action="treadmill-continue">Seguir caminando sin nuevo objetivo</button>';
  return body+treadmillMeetingControls(date,active)+'</div>';
}
function treadmillStatus(date) {
  const running=s.plans?.[date]?.items.some(i=>i.run && i.run.pausedAt==null && i.status==='pending' && workTask(i));
  const meetings=treadmillMeetings(s.plans?.[date],date).filter(e=>e.start<=nowMinutes()&&e.end>nowMinutes());
  const meeting=meetings.some(e=>Number.isFinite(treadmillOpen()?.treadmillMeetings?.[e.key]));
  return (meetings.length?meeting:running)?'Colocada · caminando durante el trabajo':'Colocada · sin sumar minutos';
}
function treadmillIntegratedMinutes(task,date,now=Date.now()) {
  if(task.treadmillHistory && Object.hasOwn(task.treadmillHistory,date)) return task.treadmillHistory[date];
  if(task.done && task.treadmillHistory) return 0;
  if(!Number.isFinite(task.treadmillStarted)) return 0;
  const midnight=new Date(date+'T00:00:00').getTime(), next=new Date(date+'T00:00:00'); next.setDate(next.getDate()+1);
  const from=Math.max(0,(task.treadmillStarted-midnight)/60000);
  const to=Math.min((next.getTime()-midnight)/60000,((task.treadmillStopped ?? now)-midnight)/60000);
  const location=task.treadmillLocation || 'Valladolid';
  if(to<=from || date!==task.date || !treadmillAvailable(location) || location!==dayPreferences(date).context) return 0;
  return unionWorkMinutes(workSpans(s.plans?.[date],date,to,false,task).map(([a,b])=>[Math.max(a,from),Math.min(b,to)]).filter(([a,b])=>b>a));
}
function treadmillAction(action, target, setupMinute, meetingKey) {
  const date = day(), context = s.context, active = treadmillOpen(context);
  if (!treadmillAvailable(context)) return false;
  if (action === 'treadmill-setup') {
    if (active || !treadmillGoal(dayPreferences(date))) return false;
    const reservation = (s.plans?.[date]?.treadmillSlots || []).find(slot => slot.setup === Number(setupMinute) && !slot.sessionId);
    s.tasks.push({treadmillReservation:reservation ? {...reservation} : null,id:uid(),name:'Sesión de caminadora',cat:'Salud',date,mins:6,kind:'flex',done:false,priority:false,noReward:true,treadmillSession:true,treadmillIntegrated:true,treadmillLocation:context,treadmillPhase:'setup',treadmillTarget:Math.max(15,Math.min(120,Number(target)||90))});
  } else if (!active) return false;
  else if(action==='treadmill-meeting' && active.treadmillPhase==='walking') {
    const n=nowMinutes(); const meeting=treadmillMeetings(s.plans?.[date],date).find(m=>m.key===meetingKey&&m.start<=n&&m.end>n);
    if(!meeting) return false; (active.treadmillMeetings??={})[meeting.key]=n;
  } else if(action==='treadmill-request-remove' && active.treadmillPhase==='walking') {active.treadmillRequestedRemove=true;active.treadmillContinue=false;}
  else if(action==='treadmill-continue' && active.treadmillPhase==='walking') {active.treadmillContinue=true;active.treadmillRequestedRemove=false;}
  else if (action === 'treadmill-start' && active.treadmillPhase === 'setup') {active.treadmillPhase='walking';active.treadmillIntegrated=true;active.treadmillStarted=Date.now();}
  else if (action === 'treadmill-cancel' && active.treadmillPhase === 'setup') {s.tasks=s.tasks.filter(task=>task.id!==active.id);}
  else if (action === 'treadmill-stop' && active.treadmillPhase === 'walking') {
    if(active.treadmillIntegrated) {
      active.treadmillStopped=Date.now();
      const history={};for(const d of new Set([active.date,date,...Object.keys(s.plans||{})])) if(d>=active.date&&d<=date) history[d]=treadmillIntegratedMinutes(active,d);
      active.treadmillHistory=history;
    }
    else {active.treadmillSeconds=treadmillElapsedSeconds(active);active.treadmillMinutes=Math.round(active.treadmillSeconds/60);}
    active.treadmillPhase='remove';
  } else if (action === 'treadmill-remove' && active.treadmillPhase === 'remove') {active.done=true;active.doneDate=date;active.treadmillPhase='closed';}
  else return false;
  return true;
}

// Selecciona huecos reales sin modificar la jornada laboral ni sus descansos.
// La propuesta es derivada del plan: no crea misiones ni contabiliza trabajo adicional.
function treadmillSlots(plan, date, now) {
  const goal = treadmillGoal(dayPreferences(date));
  if (!plan || date < day()) return [];
  const context=dayPreferences(date).context;
  const active = treadmillOpen(context);
  if (active) return date===day() && treadmillAvailable(context) ? treadmillActiveReservation(plan,date,now,active) : [];
  if (!goal) return [];
  let remaining = goal - treadmillMinutes(date);
  if (remaining < 30) return [];
  const busy = [...plan.items.filter(i=>!i.unscheduled && i.status !== 'skipped').map(i=>[i.start,i.end]),
    ...googleBlocks(date).map(e=>[e.start,e.end]),
    ...Object.keys(s.restSlots || {}).filter(k=>k.startsWith(date+':') && s.restSlots[k]).map(k=>k.split(':').slice(1).map(Number))];
  if(typeof laundryAttentionBlocks==='function')
    busy.push(...laundryAttentionBlocks(plan,date,[],false).map(e=>[e.start,e.end]));
  const free = (a,b) => a >= Math.max(now,plan.start) && b <= plan.end && !busy.some(([x,y])=>x<b && y>a);
  const work = plan.items.filter(i=>i.status==='pending' && !i.run && !i.unscheduled && isAutoWork(s.tasks.find(t=>t.id===i.taskId)))
    .sort((a,b)=>a.start-b.start);
  const slots=[];
  for(const item of work) {
    if(remaining<30 || slots.length>=1) break;
    const start=item.start, end=item.end;
    const duration=end-start;
    if(duration<15) continue;
    const setup=start-3;
    const previousEnd=busy.filter(([a,b])=>b<=setup).reduce((last,[a,b])=>Math.max(last,b),plan.start);
    if(!free(setup,start) || protectedWorkGap(plan,date,previousEnd,start)>setup) continue;
    const forecast=treadmillForecast(plan,date,start,remaining);
    if(forecast.minutes<15) continue;
    const removal=treadmillFindRemoval(plan,date,forecast.end,busy);
    if(removal===null) continue;
    slots.push({setup,start,end:forecast.end,remove:removal,minutes:forecast.minutes});
    break;
  }
  return slots;
}
function treadmillReservedBlocks(plan) {
  return (plan?.treadmillSlots || []).flatMap(slot => [...(Number.isFinite(slot.setup)?[{start:slot.setup,end:slot.start}]:[]),{start:slot.remove,end:slot.remove+3}]);
}
function treadmillAgenda(plan,date) {
  const slots=(plan?.treadmillSlots || []).filter(slot=>Number.isFinite(slot.setup) && (date!==day() || slot.setup>=nowMinutes()));
  return slots.map(slot=>'<div class="notice"><strong>Caminadora · reserva de '+slot.minutes+' min</strong><br><small>'+clock(slot.setup)+'–'+clock(slot.start)+' · Colocar (3 min)<br>'+clock(slot.start)+'–'+clock(slot.end)+' · Caminar durante el trabajo<br>'+clock(slot.remove)+'–'+clock(slot.remove+3)+' · Retirar (3 min)</small></div>').join('');
}

// Conserva la retirada de una sesión iniciada aunque cambie la jornada.
// Si el hueco original deja de ser viable, busca otro sin invadir trabajo o descanso.
// Une los bloques de trabajo futuros antes de calcular la retirada; los huecos no suman.
function treadmillForecast(plan,date,from,target) {
  const spans=(plan?.items || []).filter(i=>i.status==='pending' && !i.unscheduled && workTask(i))
    .map(i=>[Math.max(from,i.start),i.end]);
  return treadmillForecastSpans(treadmillFilterMeetings(spans,plan,date,treadmillOpen(dayPreferences(date).context)||{},1440,true),from,target);
}
function treadmillForecastSpans(spans,from,target) {
  if(target<=0)return {minutes:0,end:from};
  let minutes=0,end=from;
  for(const [a,b] of spans.sort((x,y)=>x[0]-y[0])) {
    const start=Math.max(a,end,from);
    if(b<=start) continue;
    const take=Math.min(b-start,Math.max(0,target-minutes));
    minutes+=take;end=start+take;
    if(minutes>=target) break;
  }
  return {minutes,end};
}
function treadmillFindRemoval(plan,date,earliest,busy) {
  for(let minute=Math.ceil(Math.max(earliest,plan.start));minute+3<=plan.end;minute++) {
    if(busy.some(([a,b])=>a<minute+3 && b>minute)) continue;
    const previous=busy.filter(([a,b])=>b<=minute).reduce((last,[a,b])=>Math.max(last,b),plan.start);
    const next=busy.filter(([a,b])=>a>=minute+3).reduce((first,[a,b])=>Math.min(first,a),plan.end);
    if(protectedWorkGap(plan,date,previous,next)>minute) continue;
    return minute;
  }
  return null;
}
function treadmillActiveReservation(plan,date,now,session) {
  const busy = [...plan.items.filter(i=>!i.unscheduled && i.status !== 'skipped').map(i=>[i.start,i.end]),
    ...googleBlocks(date).map(e=>[e.start,e.end]),
    ...Object.keys(s.restSlots || {}).filter(k=>k.startsWith(date+':') && s.restSlots[k]).map(k=>k.split(':').slice(1).map(Number))];
  const remaining=Math.max(0,treadmillGoal(dayPreferences(date))-treadmillMinutes(date));
  const from=Math.max(now,plan.start)+(session.treadmillPhase==='setup'?3:0);
  const forecast=session.date<date||session.treadmillPhase==='remove'||session.treadmillRequestedRemove||workClosed(date)
    ? {minutes:0,end:now} : treadmillForecast(plan,date,from,session.treadmillContinue?1440:remaining);
  const deferred=plan.items.filter(i=>i.status==='pending'&&s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission==='remove')).reduce((n,i)=>Math.max(n,i.deferUntil||0),0);
  const attendance=typeof laundryAttentionBlocks==='function'?laundryAttentionBlocks(plan,date,[],false).map(e=>[e.start,e.end]):[];
  const earliest=Math.max(now,forecast.end,deferred);
  const remove=treadmillFindRemoval(plan,date,earliest,busy.concat(attendance)) ??
    treadmillFindRemoval(plan,date,earliest,busy);
  return remove===null?[]:[{remove,sessionId:session.id,minutes:forecast.minutes}];
}
function treadmillAgendaControl(slot, setup, date) {
  if(!slot || date!==day() || !treadmillAvailable(s.context)) return '';
  const session=treadmillOpen();
  if(setup && !session) return '<button data-action="treadmill-setup" data-mins="'+slot.minutes+'" data-setup="'+slot.setup+'">Colocar ahora</button>';
  // Una reserva futura todavía no tiene una sesión asociada.
  if(!setup && session && session.id===slot.sessionId) {
    if(session.treadmillPhase==='remove') return '<button data-action="treadmill-remove">Ya está retirada</button>';
    if(session.treadmillPhase==='walking') return '<button data-action="treadmill-stop">Terminar caminata</button>';
  }
  return '';
}

// El reloj se deriva de la marca temporal persistida, no de intervalos acumulados.
function treadmillElapsedSeconds(session, now = Date.now()) {
  return Number.isFinite(session?.treadmillStarted) ? Math.max(0, Math.floor((now-session.treadmillStarted)/1000)) : 0;
}
function treadmillClock(seconds) {
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
function refreshTreadmillClock() {
  if(typeof ready!=='undefined' && !ready) return;
  for(const node of document.querySelectorAll('[data-treadmill-total]')) node.textContent=Math.floor(treadmillMinutes(day()));
  for(const node of document.querySelectorAll('[data-treadmill-remaining]')) node.textContent=Math.max(0,Math.ceil(treadmillDailyTarget(day())-treadmillMinutes(day())))+' min restantes';
  for(const node of document.querySelectorAll('[data-treadmill-status]')) node.textContent=treadmillStatus(day());
}

// Las reservas se convierten en misiones normales, conservando ejecución e historial.
function clearTreadmillMissions(plan,date) {
  if(date<day()) return;
  const ids=new Set(plan.items.filter(i=>i.status==='pending'&&!i.run&&!i.deferUntil&&s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission)).map(i=>i.taskId));
  plan.items=plan.items.filter(i=>!ids.has(i.taskId));
  s.tasks=s.tasks.filter(t=>!ids.has(t.id));
}
function syncTreadmillMissions(plan,date) {
  const context=dayPreferences(date).context;
  if(date<day()||!treadmillAvailable(context)) return;
  const active=treadmillOpen(context), slot=plan.treadmillSlots?.[0];
  const add=(phase,start)=>{
    if(plan.items.some(i=>i.status==='pending'&&s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission===phase&&(t.treadmillLocation||'Valladolid')===context))) return;
    const unscheduled=!Number.isFinite(start);
    if(unscheduled&&phase!=='remove'&&active?.treadmillPhase!=='setup') return;
    if(unscheduled) start=Math.min(1437,Math.max(plan.start||0,date===day()?nowMinutes():0));
    const task={id:uid(),name:phase==='setup'?'Colocar caminadora':'Retirar caminadora',cat:'Salud',date,mins:3,kind:'flex',done:false,priority:false,noReward:true,keepDate:true,treadmillMission:phase,treadmillLocation:context};
    s.tasks.push(task);plan.items.push({...planItem(task),start,end:start+3,unscheduled});
  };
  if(!active&&Number.isFinite(slot?.setup)&&!plan.items.some(i=>i.status==='skipped'&&s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission==='setup'))) add('setup',slot.setup);
  if(active&&date===day()&&active.treadmillPhase!=='setup') add('remove',slot?.remove);
  if(active?.treadmillPhase==='setup'&&date===day()) {
    // Una colocación pendiente no puede invadir una cita, descanso ni otra misión.
    const busy = [
      ...plan.items.filter(i=>!i.unscheduled&&i.status!=='skipped').map(i=>[i.start,i.end]),
      ...googleBlocks(date).map(e=>[e.start,e.end]),
      ...treadmillReservedBlocks(plan).map(e=>[e.start,e.end]),
      ...laundryAttentionBlocks(plan,date).map(e=>[e.start,e.end]),
      ...Object.keys(s.restSlots||{}).filter(k=>k.startsWith(date+':')&&s.restSlots[k])
        .map(k=>k.split(':').slice(1).map(Number)),
    ];
    const setup = treadmillFindRemoval(plan,date,nowMinutes(),busy);
    add('setup',setup===null?undefined:setup);
  }
}
function treadmillMissionAllowed(task,date) {
  if(!task?.treadmillMission) return true;
  if(date!==day()||!treadmillAvailable(s.context)||(task.treadmillLocation||'Valladolid')!==s.context) return false;
  const active=treadmillOpen();
  return task.treadmillMission==='setup'?(!active||active.treadmillPhase==='setup'):!!active&&['walking','remove'].includes(active.treadmillPhase);
}
function completeTreadmillMission(task,date) {
  if(!task?.treadmillMission) return true;
  if(!treadmillMissionAllowed(task,date)) return false;
  const active=treadmillOpen();
  if(task.treadmillMission==='setup') {
    if(!active&&!treadmillAction('treadmill-setup',treadmillGoal(dayPreferences(date)))) return false;
    return treadmillAction('treadmill-start');
  }
  if(active.treadmillPhase==='walking'&&!treadmillAction('treadmill-stop')) return false;
  return treadmillAction('treadmill-remove');
}

// Mantiene una única misión de reposición por textil, incluso al cambiar de día.
function syncTextileReturns(plan,date){
  if(date<day())return;
  const ctx=dayPreferences(date).context;
  for(const source of textileReturnNeeds(date,ctx)){
    const [name,mins]=textileReturnRules[source.optionalKey];
    s.tasks.push({id:uid(),name,mins,cat:'Casa',kind:'flex',date,done:false,priority:false,keepDate:true,optionalContext:ctx,textileReturnSource:source.id});
  }
  for(const task of s.tasks.filter(t=>!t.done&&t.textileReturnSource&&t.optionalContext===ctx&&t.date<=date)){
    if(plan.items.some(i=>i.taskId===task.id))continue;
    if(Object.entries(s.plans||{}).some(([d,p])=>p.items.some(i=>i.taskId===task.id&&(i.run||d>=day()&&i.status==='pending'))))continue;
    for(const p of Object.values(s.plans||{}))p.items=p.items.filter(i=>i.taskId!==task.id||i.status!=='pending');
    task.date=date;plan.items.push(planItem(task));
  }
}
