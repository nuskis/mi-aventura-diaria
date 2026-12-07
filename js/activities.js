'use strict';
// Preferencias, aprendizaje y selección de actividades.
function activityTime(x) {
  if (x[0] === 'sacar-la-basura' && !s.activityPrefs?.[x[0]]?.time) return 'evening';
  let custom = s.activityPrefs?.[x[0]]?.time;
  if (['any', 'morning', 'day', 'evening'].includes(custom)) return custom;
  if (/desmaquillar|nocturna|reducir-el-uso-del-movil-antes-de-dormir/.test(x[0])) return 'evening';
  if (
    /serum|limpiar-el-rostro|crema-hidratante|rutina-facial-de-manana|proteccion-solar|maquillarme-ligeramente|ponerme-perfume/.test(
      x[0]
    )
  )
    return 'morning';
  return 'any';
}
function activityFitsTime(x, n) {
  let t = activityTime(x);
  if (x[0] === 'sacar-la-basura' && t === 'evening') return n >= 1080 && n < 1320;
  return (
    t === 'any' ||
    (t === 'morning' && n >= 300 && n < 660) ||
    (t === 'day' && n >= 540 && n < 1140) ||
    (t === 'evening' && n >= 1140)
  );
}
function baseActivityCatalog() {
  return [...opportunityCatalog, ...(s.customActivities || [])];
}

// ===== APRENDIZAJE DE ACTIVIDADES DOMÉSTICAS
// Respeta las duraciones configuradas manualmente y el contexto de la actividad.
// Una realización completa aporta una sola muestra, incluso si se repartió en varios días.
function completedActivityMinutes(task, item) {
  const steps = item.actualSteps;
  if (!Array.isArray(steps) || steps.length !== 1 || steps[0].outcome) return null;
  const step = steps[0];
  if (!Number.isFinite(step.start) || !Number.isFinite(step.end) || step.end < step.start) return null;
  const records = task.continuation?.records || [];
  if (records.some(record => !Number.isFinite(record.elapsed) || record.elapsed < 0 ||
      record.steps?.some(step => step.outcome))) return null;
  const finalMinutes = netSpans(step.start, step.end, item.actualPauses || [])
    .reduce((sum, [a, b]) => sum + b - a, 0);
  return records.reduce((sum, record) => sum + record.elapsed, finalMinutes);
}
function learnedActivityMinutes(key, base, d) {
  const ctx = dayPreferences(d).context;
  const tasks = new Map(s.tasks.filter(t => t.optionalKey === key && t.done &&
    t.optionalContext === ctx).map(t => [t.id, t]));
  const seen = new Set();
  const samples = Object.entries(s.plans || {})
    .filter(([date]) => date < d)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 30)
    .flatMap(([date, plan]) => plan.items.flatMap(item => {
      const task = tasks.get(item.taskId);
      if (!task || seen.has(task.id) || item.status !== 'done' || task.doneDate !== date) return [];
      seen.add(task.id);
      const minutes = completedActivityMinutes(task, item);
      return minutes === null ? [] : [minutes];
    }));
  return learnedStepMinutes(samples, base);
}
function activityCatalog(d = day()) {
  return baseActivityCatalog().map((x) => {
    let p = s.activityPrefs?.[x[0]],
      base = p?.mins ?? x[3],
      mins =
        p?.mins == null &&
        x[2] === 'Casa' &&
        x[4] !== 'conditional' &&
        !/lavadora|tender-la-ropa|recoger-la-ropa-seca|animales|arenero|comederos/.test(x[0])
          ? learnedActivityMinutes(x[0], base, d)
          : base;
    if(x[0]==='cambiar-las-sabanas' && mattressDue(d)) mins+=10;
    return [x[0], x[1], x[2], mins, x[4], p?.freq ?? (x[0]==='revisar-el-estado-de-las-plantas' && typeof plantReviewFrequency==='function'?plantReviewFrequency(d):x[5])];
  });
}
function cycleBound(x) {
  return /^(hidratar-el-cuerpo|aplicar-crema-hidratante|aplicar-serum|aplicar-proteccion-solar|aplicar-mascarilla-capilar|lavarme-el-pelo|exfoliar-el-cuerpo|depilarme-cuando-quiera|retocar-el-color|arreglarme-el-flequillo|ponerme-perfume|maquillarme-ligeramente|rutina-facial-de-manana)$/.test(
    x[0]
  );
}
function optionalChoices(d, cat, mins, n = d === day() ? nowMinutes() : 0, ignoreTime = false, planningSlot = null) {
  let l = dayPreferences(d);
  const catalog = activityCatalog(d);
  return rankOpportunities(
    catalog.filter(
      (x) =>
        !cycleBound(x) &&
        domesticFirstProposalReady(x, d, catalog) &&
        !(typeof homeCareActivity==='function'&&homeCareActivity(x[0])&&l.context!=='Valladolid') &&
        !(x[0]==='revisar-el-estado-de-las-plantas'&&typeof domesticPendingEquivalent==='function'&&domesticPendingEquivalent(x,d,l.context)) &&
        !(typeof textileStillRemoved==='function'&&textileStillRemoved(x[0],d,l.context)) &&
        !(x[0]==='poner-una-lavadora' && typeof laundryStartAllowed==='function' && !laundryStartAllowed({optionalKey:x[0],optionalContext:l.context,mins:x[3]},d,n)) &&
        (planningSlot
          ? domesticReadyForSlot(x[0], d, l.context, planningSlot, n)
          : floorReady(x[0], d, l.context) && surfaceReady(x[0], d, l.context)) &&
        !(x[0] === 'guardar-ropa-en-el-armario' && laundryCoversWardrobe(d)) &&
        (!cat || x[2] === cat) &&
        x[3] <= mins &&
        (ignoreTime || (activityFitsTime(x, n) && weatherAllows(x, d, n))) &&
        !s.optionalDisabled?.includes(x[0]) &&
        (x[4] !== 'conditional' || laundryReady(x, d, n)) &&
        !(x[0]==='planchar-ropa-pendiente' && !s.laundryIroning?.[l.context]) &&
        !(l.context !== 'Valladolid' && x[2] === 'Casa' && x[4] !== 'habitual') &&
        !(l.context === 'De viaje' && x[2] === 'Casa') &&
        (!['Baja', 'Agotada'].includes(l.energy) || x[3] <= 15) &&
        !s.tasks.some((t) => ((t.date || day()) === d || (!t.done && (t.continuation || t.carryContinuation))) && equivalentActivity(x, t)) &&
        (!x[5] || !opportunityLast(x, d) || datePlus(opportunityLast(x, d), x[5]) <= d || floorPredecessorDue(x[0], d, catalog) || surfacePredecessorDue(x[0], d, catalog))
    ),
    d,
    'general:' + Math.floor(n / 30)
  );
}
// Limita solo el mantenimiento adicional; no interrumpe misiones elegidas ni cuidados necesarios.
function discretionaryDomestic(activity) {
  const [key, , category, , type] = activity;
  return category === 'Casa' && type !== 'conditional' &&
    !/^(limpiar-el-arenero|cambiar-la-arena-completamente|revisar-el-estado-de-las-plantas|sacar-la-basura|fregar-los-platos|pet-companionship|poner-una-lavadora|guardar-la-colada)$/.test(key);
}
function domesticDailyAllowance(date) {
  const preferences = dayPreferences(date);
  let allowance = ({Agotada:0,Baja:15,Media:45,Alta:90})[preferences.energy] ?? 45;
  if (preferences.context !== 'Valladolid') return allowance;
  // Solo usamos ubicaciones registradas explícitamente, nunca el valor global de hoy para ayer.
  const recordedContext = offset => {
    const previous = datePlus(date, offset);
    return s.logs?.[previous]?.morning?.context || s.dayPreferences?.[previous]?.context;
  };
  if (recordedContext(-1) === 'Mataró') allowance = Math.min(allowance,30);
  else if (recordedContext(-1) === 'Valladolid' && recordedContext(-2) === 'Mataró')
    allowance = Math.min(allowance,45);
  return allowance;
}
function domesticExtraFits(activity, date, plan) {
  if (!discretionaryDomestic(activity)) return true;
  const catalog = baseActivityCatalog();
  const used = (plan?.items || []).reduce((total, item) => {
    if (item.status === 'skipped' || (item.unscheduled && item.status !== 'done')) return total;
    const task = s.tasks.find(t => t.id === item.taskId);
    const entry = catalog.find(x => x[0] === task?.optionalKey);
    if (!entry || !discretionaryDomestic(entry)) return total;
    const actual = item.status === 'done' && Number.isFinite(item.start) && Number.isFinite(item.end) &&
      !item.resolvedWithoutTime ? Math.max(0,item.end-item.start-pauseMinutes(item.actualPauses,item.start,item.end)) : item.duration;
    return total + Math.max(0,Number(actual) || 0);
  },0);
  return used + activity[3] <= domesticDailyAllowance(date);
}
function gapSuggestion(d, a, b, used) {
  let n = d === day() ? Math.max(a, nowMinutes()) : a;
  // Las propuestas de Hoy y Agenda respetan la misma reserva que el planificador.
  n = protectedWorkGap(s.plans?.[d], d, n, b);
  let mins = b - n;
  if (mins < 5 || d < day() || s.gapRest?.[d] >= b) return null;
  let choices = optionalChoices(d, null, mins, n).filter((x) => !used.has(x[0]) && domesticExtraFits(x, d, s.plans?.[d]));
  let groups = new Set([...used].map((k) => baseActivityCatalog().find((x) => x[0] === k)?.[2]));
  let key = d + ':' + a + ':' + b,
    skip = s.gapAlternatives?.[key] || [];
  if (s.restSlots?.[key]) return null;
  let eligible = choices.filter((x) => !skip.includes(x[0]));
  if (!eligible.length) eligible = choices;
  eligible = rankOpportunities(eligible, d, key + ':' + skip.length);
  let x = eligible[0];
  if (x) {
    let top = opportunityScore(x, d);
    const priorities = dayPreferences(d).priorities;
    const tier = opportunityTier(x, priorities);
    x = eligible.find((y) => opportunityTier(y, priorities) === tier &&
      opportunityScore(y, d) === top && !groups.has(y[2])) || x;
  }
  // La misma preferencia se aplica a las propuestas, sin eliminar las alternativas elegidas.
  const room = recentDomesticRoom(s.plans?.[d], d, n);
  x = clusteredOpportunity(eligible, d, room, dayPreferences(d).priorities) || x;
  if (x) used.add(x[0]);
  return x;
}
