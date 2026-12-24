// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/weather.js
'use strict';
// Meteorología y restricciones de actividades al aire libre.
const weatherCities = { Valladolid: [41.65, -4.73], Mataró: [41.54, 2.44] },
  weatherCache = {},
  weatherBusy = new Set(),
  weatherErrors = {};
function weatherCity(d) {
  let c = dayPreferences(d).context;
  return Object.hasOwn(weatherCities, c) ? c : null;
}
function weatherFresh(c) {
  let x = weatherCache[c];
  return x && Date.now() - x.fetched < 3600000 ? x.data : null;
}
function weatherDay(d) {
  let c = weatherCity(d),
    v = c && weatherFresh(c),
    i = v?.daily?.time?.indexOf(d) ?? -1;
  if (i < 0) return null;
  return {
    city: c,
    min: v.daily.temperature_2m_min[i],
    max: v.daily.temperature_2m_max[i],
    rain: v.daily.precipitation_probability_max[i],
    code: v.daily.weather_code[i],
    sunset: v.daily.sunset[i],
  };
}
function weatherHour(d, n) {
  let c = weatherCity(d),
    v = c && weatherFresh(c),
    h = v?.hourly;
  if (!h) return null;
  let time = d + 'T' + String(Math.floor(n / 60)).padStart(2, '0') + ':00',
    i = h.time.indexOf(time);
  if (i < 0) return null;
  return {
    temp: h.temperature_2m[i],
    rain: h.precipitation_probability[i],
    wind: h.wind_speed_10m[i],
    code: h.weather_code[i],
  };
}
function outdoorActivity(x) {
  return /paseo|caminar|aire-libre|naturaleza|descubrir-lugares-nuevos|fotografia-urbana|exploracion-urbana|limpiar-coche|revisar-neumaticos/.test(x[0]);
}
function weatherAllows(x, d, n) {
  if (!outdoorActivity(x)) return true;
  let daily = weatherDay(d);
  if (!daily) return true;
  let end = Math.min(1439, n + x[3] - 1);
  for (let t = Math.floor(n / 60) * 60; t <= end; t += 60) {
    let h = weatherHour(d, t);
    if (
      h &&
      (h.rain >= 60 ||
        h.wind >= 45 ||
        h.code >= 95 || h.code === 85 || h.code === 86 ||
        (h.code >= 71 && h.code <= 77) ||
        h.temp <= 0 ||
        h.temp >= 35)
    )
      return false;
  }
  if (
    daily.sunset &&
    d + 'T' + String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') >=
      daily.sunset &&
    /naturaleza/.test(x[0])
  )
    return false;
  return true;
}
function weatherLabel(code) {
  return code === 0
    ? 'Despejado'
    : code <= 3
      ? 'Nubes'
      : code <= 48
        ? 'Niebla'
        : code >= 95
          ? 'Tormenta'
          : (code >= 71 && code <= 77) || code === 85 || code === 86
            ? 'Nieve'
            : 'Precipitación';
}
function clothingAdvice(w, h) {
  let t = h?.temp ?? w.max;
  if (!Number.isFinite(t)) return '';
  let cold =
    t <= 5
      ? 'Abrigo grueso, jersey y calzado cerrado'
      : t <= 12
        ? 'Abrigo, jersey o capas y calzado cerrado'
        : t <= 18
          ? 'Chaqueta y capas ligeras'
          : t <= 25
            ? 'Ropa ligera y una capa fina'
            : 'Ropa fresca y transpirable';
  if (Number.isFinite(w.min) && w.min <= 5 && t > 12)
    cold += '; lleva una capa de abrigo para primera y última hora';
  if (w.rain >= 60) cold += '; paraguas o impermeable';
  if (h?.wind >= 30) cold += '; capa cortavientos';
  return cold + '.';
}
function weatherMarkup(d) {
  let c = weatherCity(d);
  if (!c) return '<small>Clima sin ubicación definida para esta jornada.</small>';
  let w = weatherDay(d),
    h = d === day() ? weatherHour(d, nowMinutes()) : null;
  if (!w)
    return (
      '<small>' +
      esc(
        d < day() || d > datePlus(day(), 6)
          ? 'Previsión disponible para los próximos siete días.'
          : weatherErrors[c]
            ? 'Previsión no disponible temporalmente.'
            : 'Consultando previsión de ' + c + '…'
      ) +
      '</small> <button data-action="weather-refresh">Actualizar</button>'
    );
  const num = (value) => (Number.isFinite(value) ? Math.round(value) + '°' : '—');
  const rain = Number.isFinite(w.rain) ? w.rain + '%' : '—';
  const advice = clothingAdvice(w, h);
  return `
    <div class="weather-overview">
      <div>
        <strong>${esc(c)}</strong>
        <div>${weatherLabel(h?.code ?? w.code)}</div>
      </div>
      ${Number.isFinite(h?.temp) ? `<strong class="weather-temperature">${num(h.temp)}</strong>` : ''}
    </div>
    <dl class="weather-metrics">
      <div><dt>Mínima</dt><dd>${num(w.min)}</dd></div>
      <div><dt>Máxima</dt><dd>${num(w.max)}</dd></div>
      <div><dt>Lluvia máx.</dt><dd>${rain}</dd></div>
    </dl>
    ${advice ? `<div class="clothing-tip"><strong>Qué ponerte</strong><p>${esc(advice)}</p></div>` : ''}
    <small class="weather-source">Probabilidad máxima diaria de precipitación ·
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
    </small>`;
}
function weatherPanel(d) {
  return '<div class="weather-strip" data-weather-day="' + d + '">' + weatherMarkup(d) + '</div>';
}
async function loadWeather(d, force = false) {
  let c = weatherCity(d);
  if (
    !c ||
    d < day() ||
    d > datePlus(day(), 6) ||
    weatherBusy.has(c) ||
    (!force && weatherFresh(c)) ||
    (!force && weatherErrors[c] && Date.now() - weatherErrors[c] < 300000)
  )
    return;
  weatherBusy.add(c);
  let [lat, lon] = weatherCities[c];
  try {
    let q = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      hourly: 'temperature_2m,precipitation_probability,wind_speed_10m,weather_code',
      daily:
        'temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code,sunset',
      timezone: 'Europe/Madrid',
      forecast_days: '7',
    });
    let response = await fetch('https://api.open-meteo.com/v1/forecast?' + q);
    if (!response.ok) throw Error('Weather HTTP');
    let data = await response.json();
    if (!Array.isArray(data.daily?.time) || !Array.isArray(data.hourly?.time))
      throw Error('Weather format');
    weatherCache[c] = { data, fetched: Date.now() };
    delete weatherErrors[c];
  } catch (e) {
    weatherErrors[c] = Date.now();
  } finally {
    weatherBusy.delete(c);
    for (let el of document.querySelectorAll('[data-weather-day]'))
      if (weatherCity(el.dataset.weatherDay) === c)
        el.innerHTML = weatherMarkup(el.dataset.weatherDay);
    if (
      ready &&
      (tab === 'Hoy' || tab === 'Agenda') &&
      weatherCity(planDate()) === c &&
      !document.activeElement?.matches('input,textarea,select') &&
      !document.querySelector('details.creation[open]')
    )
      render();
  }
}
;
// js/activities.js
'use strict';
// Preferencias, aprendizaje y selección de actividades.
function activityTime(x) {
  if (x[0] === 'sacar-la-basura' && !s.activityPrefs?.[x[0]]?.time) return 'evening';
  let custom = s.activityPrefs?.[x[0]]?.time;
  if (['any', 'morning', 'day', 'evening'].includes(custom)) return custom;
  if (x[0] === 'hacer-la-cama-colaboracion') return 'day';
  if (/desmaquillar|nocturna|reducir-el-uso-del-movil-antes-de-dormir/.test(x[0])) return 'evening';
  if (
    /serum|limpiar-el-rostro|crema-hidratante|rutina-facial-de-manana|proteccion-solar|maquillarme-ligeramente|ponerme-perfume/.test(
      x[0]
    )
  )
    return 'morning';
  return 'any';
}
function activityWindowStart(x, time = activityTime(x)) {
  if (time === 'evening') return x[0] === 'sacar-la-basura' ? 1080 : 1140;
  if (time === 'day') return 540;
  if (time === 'morning') return 300;
  return 0;
}
function activityFitsTime(x, n) {
  const time = activityTime(x);
  if (n < activityWindowStart(x, time)) return false;
  if (time === 'morning') return n < 660;
  if (time === 'day') return n < 1140;
  return time !== 'evening' || x[0] !== 'sacar-la-basura' || n < 1320;
}
// Un hueco puede comenzar antes de que abra la franja de una tarea doméstica.
function nextDomesticWindow(date, minute, end, used) {
  let next = end;
  const disabled = new Set([...(s.optionalDisabled || []), ...(s.autoGapDismissed?.[date] || [])]);
  for (const activity of baseActivityCatalog()) {
    const [key, , category] = activity;
    if (category !== 'Casa' || used.has(key) || disabled.has(key)) continue;
    const start = activityWindowStart(activity);
    if (start > minute && start < next && start + 5 <= end) next = start;
  }
  return next;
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
// Las estancias en otra vivienda no consumen el historial de esta casa.
function recordedLearningContext(date) {
  return s.logs?.[date]?.morning?.context || s.dayPreferences?.[date]?.context;
}
function learnsHomeDuration(x) {
  return x?.[2] === 'Casa' && x[4] !== 'conditional' &&
    !/lavadora|tender-la-ropa|recoger-la-ropa-seca|animales|arenero|comederos/.test(x[0]);
}
function learnedActivitySamples(d) {
  const ctx = dayPreferences(d).context;
  const tasks = new Map(s.tasks.filter(t => t.optionalKey && t.done &&
    t.optionalContext === ctx).map(t => [t.id, t]));
  const samples = new Map();
  if (!tasks.size) return samples;
  const seen = new Set();
  const plans = Object.entries(s.plans || {})
    .filter(([date]) => date < d)
    .sort(([a], [b]) => b.localeCompare(a));
  let days = 0;
  for (const [date, plan] of plans) {
    if (recordedLearningContext(date) !== ctx &&
        !plan.items.some(item => tasks.get(item.taskId)?.doneDate === date)) continue;
    if (++days > 30) break;
    for (const item of plan.items) {
      const task = tasks.get(item.taskId);
      if (!task || seen.has(task.id) || item.status !== 'done' || task.doneDate !== date) continue;
      seen.add(task.id);
      const minutes = completedActivityMinutes(task, item);
      if (minutes === null) continue;
      if (!samples.has(task.optionalKey)) samples.set(task.optionalKey, []);
      samples.get(task.optionalKey).push(minutes);
    }
  }
  return samples;
}
function learnedActivityMinutes(key, base, d, samples = learnedActivitySamples(d)) {
  return learnedStepMinutes(samples.get(key) || [], base);
}
function activityCatalog(d = day()) {
  let samples;
  return baseActivityCatalog().map((x) => {
    let p = s.activityPrefs?.[x[0]],
      base = p?.mins ?? x[3],
      mins =
        p?.mins == null && learnsHomeDuration(x)
          ? learnedActivityMinutes(x[0], base, d, samples ??= learnedActivitySamples(d))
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
function hobbyGroup(key) {
  if (!key) return null;
  const auditGroups = {
    'dibujar-un-objeto':'art','experimentar-con-pintura':'art',
    'fotografia-urbana':'photography','editar-fotografias':'photography',
    'experimentar-maquillaje':'style','combinar-ropa':'style','probar-peinados-diferentes':'style',
    'experimentar-con-mi-estetica-alternativa':'style',
    'explorar-musica-instrumental':'music','practicar-canto':'music',
    'escritura-creativa':'writing','escribir-como-me-siento':'writing',
    'respiracion-consciente':'rest','descansar-sin-obligaciones':'rest',
    'dedicarme-un-rato-sin-movil':'rest'
  };
  if (Object.hasOwn(auditGroups,key)) return auditGroups[key];
  if (['leer-en-el-kindle','leer-libros-fisicos','avanzar-en-mi-lectura-compartida-con-una-amiga','escuchar-audiolibros'].includes(key)) return 'reading';
  if (['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','escuchar-musica-sin-hacer-otra-cosa'].includes(key)) return 'music';
  return typeof learningTopicByKey!=='undefined' && learningTopicByKey.get(key) || key;
}
function leisureActivity(x) {
  return x[2]==='Hobbies' || x[0]==='escuchar-musica-sin-hacer-otra-cosa';
}
// Las alternativas se comparan después de comprobar el hueco, la vivienda y la energía.
function variedHobbies(choices,date,ignoreId=null) {
  const seen=new Set();
  for (const t of s.tasks) {
    if (t.id===ignoreId || (t.doneDate||t.date||day())!==date) continue;
    const key=t.leisureKey||t.optionalKey;
    if (key) seen.add(hobbyGroup(key));
    if (t.routineKey==='routine:'+date+':read') seen.add('reading');
  }
  const fresh=x=>leisureActivity(x) && !seen.has(hobbyGroup(x[0]));
  return choices.some(fresh) ? choices.filter(x=>!leisureActivity(x)||fresh(x)) : choices;
}
// La agenda puede seguir abierta hasta medianoche. Usar la hora elegida para ese día.
function lastLeisureHour(preferences,minute) {
  if (!Number.isFinite(minute)) return false;
  if (!preferences?.end) return false;
  const end=parseClock(preferences.end);
  const bedtime=end===0 ? 1440 : end;
  return minute>=bedtime-60 && minute<bedtime;
}
function relaxingHobby(activity) {
  return ['reading','music','rest'].includes(hobbyGroup(activity[0]));
}
function eveningHobbies(choices,preferences,minute) {
  if (!lastLeisureHour(preferences,minute)) return choices;
  // Conservar los puestos de las demás categorías y las prioridades explícitas del día.
  const pools=new Map();
  for (const activity of choices) {
    if (!leisureActivity(activity)) continue;
    const tier=opportunityTier(activity,preferences.priorities);
    if (!pools.has(tier)) pools.set(tier,[]);
    pools.get(tier).push(activity);
  }
  for (const pool of pools.values()) pool.sort((a,b)=>Number(relaxingHobby(b))-Number(relaxingHobby(a)));
  return choices.map(a=>leisureActivity(a)?pools.get(opportunityTier(a,preferences.priorities)).shift():a);
}
function completedLeisure(x,t,date) {
  return leisureActivity(x) && t.done && t.doneDate===date && !t.carryContinuation &&
    !t.continuation && !(s.activityPrefs?.[x[0]]?.freq>0);
}

function optionalChoices(d, cat, mins, n = d === day() ? nowMinutes() : 0, ignoreTime = false, planningSlot = null) {
  return withOpportunityHistory(d, () => selectOptionalChoices(d, cat, mins, n, ignoreTime, planningSlot));
}
function selectOptionalChoices(d, cat, mins, n, ignoreTime, planningSlot) {
  let l = dayPreferences(d);
  const collaboration = typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(l.context);
  // Al liberar la tarde, no proponer también una tarea doméstica reservada para otro día.
  const reserved = s.workClosedDays?.[d]?.automatic ? s.tasks.filter(t=>
    t.date>d && !t.done && !t.autoGap && !t.routineKey && t.cat==='Casa' &&
    (!t.optionalContext || t.optionalContext===l.context)) : [];
  const houseEnd=typeof eveningHouseholdCutoff==='function' ? eveningHouseholdCutoff(l) : Infinity;
  const catalog = activityCatalog(d).map(x =>
    collaboration && x[2] === 'Casa' && x[4] !== 'conditional'
      ? [x[0], x[1], x[2], x[3], 'optional', x[5]]
      : x);
  const pole = typeof poleSchedule === 'function' ? poleSchedule(d) : null;
  const homeUntil=typeof homeTravelCutoff==='function'?homeTravelCutoff(d):undefined;
  return rankOpportunities(
    catalog.filter(
      (x) =>
        (ignoreTime || x[2]!=='Casa' || n+x[3]<=houseEnd || nightEssentials.has(x[0])) &&
        (x[2]!=='Casa' || !reserved.some(t=>equivalentActivity(x,t))) &&
        (!cycleBound(x) || (typeof dwellingStandaloneCare === 'function' && dwellingStandaloneCare(l.context, x[0]))) &&
        (typeof dwellingAutomaticActivityAllowed !== 'function' || dwellingAutomaticActivityAllowed(l.context, x)) &&
        (x[0] !== 'hacer-la-cama-colaboracion' ||
          (typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(l.context))) &&
        (ignoreTime||x[2]!=='Casa'||homeUntil===undefined||n+x[3]<=homeUntil) &&
        (!pole || (poleTaskBounds({optionalKey:x[0]},d,pole).earliest || 0) <= n) &&
        (!pole || !collaboration || n + x[3] <= (poleTaskBounds({optionalKey:x[0]},d,pole).latest ?? Infinity)) &&
        (collaboration || domesticFirstProposalReady(x, d, catalog)) &&
        (!collaboration || x[2] !== 'Casa' || collaborationActivityAllowed(l.context, x[0])) &&
        !(typeof homeCareActivity==='function'&&homeCareActivity(x[0])&&l.context!=='Valladolid' &&
          !(typeof dwellingPlantHobby==='function'&&dwellingPlantHobby(l.context,x))) &&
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
        !s.autoGapDismissed?.[d]?.includes(x[0]) &&
        (x[4] !== 'conditional' || laundryReady(x, d, n)) &&
        !(x[0]==='planchar-ropa-pendiente' && !s.laundryIroning?.[l.context]) &&
        !(!collaboration && l.context !== 'Valladolid' && x[2] === 'Casa' && x[4] !== 'habitual') &&
        !(l.context === 'De viaje' && x[2] === 'Casa') &&
        (!['Baja', 'Agotada'].includes(l.energy) || x[3] <= 15) &&
        !s.tasks.some((t) => ((t.date || day()) === d || (!t.done && (t.continuation || t.carryContinuation))) && (x[2] !== 'Casa' || !t.optionalContext || t.optionalContext === l.context) && equivalentActivity(x, t) && !completedLeisure(x,t,d)) &&
        (!x[5] || (leisureActivity(x) && !(s.activityPrefs?.[x[0]]?.freq>0) && opportunityLast(x,d)===d) || !opportunityLast(x, d) || datePlus(opportunityLast(x, d), x[5]) <= d || floorPredecessorDue(x[0], d, catalog) || surfacePredecessorDue(x[0], d, catalog))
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
function domesticDailyAllowance(date, returnOnly = false) {
  const preferences = dayPreferences(date);
  let allowance = ({Agotada:0,Baja:30,Media:45,Alta:90})[preferences.energy] ?? 45;
  const collaborationLimit = typeof collaborationMinutes === 'function' ? collaborationMinutes(preferences.context, preferences.energy) : null;
  if (returnOnly && preferences.context !== 'Valladolid') return Infinity;
  if (collaborationLimit !== null) return collaborationLimit;
  if (preferences.context !== 'Valladolid') return allowance;
  // Solo usamos ubicaciones registradas explícitamente, nunca el valor global de hoy para ayer.
  const recordedContext = offset => {
    const previous = datePlus(date, offset);
    return s.logs?.[previous]?.morning?.context || s.dayPreferences?.[previous]?.context;
  };
  // Tres días consecutivos registrados fuera, aunque cambie el destino.
  // Una fecha sin ubicación conocida no demuestra una ausencia.
  const away = offset => ['Mataró', 'De viaje', 'Viaje', 'Otro'].includes(recordedContext(offset));
  if ([-1, -2, -3].every(away)) allowance = Math.min(allowance,30);
  else if (recordedContext(-1) === 'Valladolid' && [-2, -3, -4].every(away))
    allowance = Math.min(allowance,45);
  else if (returnOnly) return Infinity;
  return allowance;
}
function countsDomesticAllowance(activity, date) {
  const collaboration = date && typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(dayPreferences(date).context);
  return collaboration && dayPreferences(date).energy !== 'Baja' ? activity[2] === 'Casa' && activity[4] !== 'conditional' &&
    activity[0] !== 'poner-una-lavadora' : discretionaryDomestic(activity);
}
function domesticUsedMinutes(plan, date) {
  const catalog = baseActivityCatalog();
  let home;
  const used = (plan?.items || []).reduce((total, item) => {
    if (item.status === 'skipped' || (item.unscheduled && item.status !== 'done')) return total;
    const task = s.tasks.find(t => t.id === item.taskId);
    const entry = catalog.find(x => x[0] === task?.optionalKey);
    // Las pendientes manuales recuperadas comparten el cupo con las propuestas del catálogo.
    const recovered = !entry && item.movedFrom && task?.cat === 'Casa' &&
      !task.shoppingStore && !task.routineKey && !task.laundryStart && !task.laundryFollowup &&
      !task.mealPreparationFor && !task.mealMoment && !task.outing &&
      ((home ??= dayPreferences(date).context) === 'Valladolid' || (home === 'Mataró' && dayPreferences(date).energy === 'Baja'));
    if (!recovered && (!entry || !countsDomesticAllowance(entry, date))) return total;
    const actual = item.status === 'done' && Number.isFinite(item.start) && Number.isFinite(item.end) &&
      !item.resolvedWithoutTime ? Math.max(0,item.end-item.start-pauseMinutes(item.actualPauses,item.start,item.end)) : item.duration;
    return total + Math.max(0,Number(actual) || 0);
  },0);
  return used;
}
// El presupuesto de una tanda de candidatos es común; se recalcula al cambiar el plan.
// El margen es únicamente para terminar una secuencia o una tarea indivisible en un hueco real.
function domesticAdjacentPredecessor(activity, date, plan, minute) {
  if (!Number.isFinite(minute) || !plan || typeof domesticPrerequisiteKeys !== 'function') return false;
  const keys = domesticPrerequisiteKeys(activity[0]);
  const context = dayPreferences(date).context;
  return keys.length > 0 && plan.items.some(i => i.end === minute && !i.unscheduled &&
    i.status !== 'skipped' && s.tasks.some(t => t.id === i.taskId &&
      t.optionalContext === context && keys.includes(t.optionalKey)));
}
function domesticAllowanceFilter(date, plan, minute) {
  let used, allowance;
  const low=dayPreferences(date).energy==='Baja';
  return activity => {
    if (low && activity[2]==='Casa' && activity[3]>15) return false;
    if (!countsDomesticAllowance(activity, date)) return true;
    used ??= domesticUsedMinutes(plan, date);
    allowance ??= domesticDailyAllowance(date);
    if (activity[3] <= allowance - used) return true;
    if (low) return false;
    if (typeof isCollaborativeDwelling !== 'function' || !isCollaborativeDwelling(dayPreferences(date).context) ||
        !Number.isFinite(minute) || allowance <= 0) return false;
    const margin = 15;
    return used + activity[3] <= allowance + margin &&
      (used === 0 || domesticAdjacentPredecessor(activity,date,plan,minute));
  };
}
function domesticExtraFits(activity, date, plan) {
  return domesticAllowanceFilter(date, plan)(activity);
}
// Los huecos son oportunidades, no una obligación de llenar la jornada.
function automaticGapAllowance(date,plan,used=new Set(),lightTravel=false) {
  const energy=dayPreferences(date).energy;
  const limited=energy==='Baja'||energy==='Agotada'||lightTravel;
  if(!limited||typeof travelEssentialActivity!=='function')return ()=>true;
  let extraUsed=false;
  if(energy==='Baja'&&!lightTravel){
    extraUsed=[...used].some(key=>!travelEssentialActivity([key]))||
      (plan?.items||[]).some(item=>{
        if(item.status==='skipped'||item.unscheduled)return false;
        const task=s.tasks.find(t=>t.id===item.taskId);
        return task?.autoGap&&task.optionalKey&&!travelEssentialActivity([task.optionalKey]);
      });
  }
  return activity=>travelEssentialActivity(activity)||
    (!lightTravel && energy==='Baja' && activity[3]<=15 &&
      (activity[2]==='Casa' || !extraUsed));
}

// Reconstruir la pausa a partir de la agenda para conservarla al recalcular a mitad de un hueco.
function domesticPause(plan,date,minute,afterWork = false) {
  if (!plan || !Number.isFinite(minute)) return null;
  const energy=dayPreferences(date).energy;
  const [limit,minutes]=({Baja:[1,15],Media:[2,10],Alta:[3,5],Agotada:afterWork?[1,15]:null})[energy] || [];
  if (!limit) return null;
  const items=plan.items.filter(i=>!i.unscheduled && i.status!=='skipped' && i.end<=minute &&
    i.end>i.start).sort((a,b)=>b.end-a.end);
  if (!items.length || minute-items[0].end>=minutes) return null;
  const tasks=indexTasksById(s.tasks);
  if (tasks.get(items[0].taskId)?.domesticLeisure) {
    const until=items[0].start+minutes;
    return until>minute ? {until,offerLeisure:false,energy} : null;
  }
  let count=0, cursor=items[0].end;
  for (const i of items) {
    if (cursor-i.end>=minutes || tasks.get(i.taskId)?.cat!=='Casa') break;
    count++;
    cursor=i.start;
  }
  const longChore = afterWork && count > 0 && items[0].end - items[0].start >= 50;
  if (count<limit && !longChore) return null;
  const previous=items.find(i=>tasks.get(i.taskId)?.domesticLeisure);
  // Tras un bloque de ocio, dejar la pausa siguiente completamente libre.
  const offerLeisure=minute===items[0].end && (!previous ||
    items.filter(i=>i.start>=previous.end && tasks.get(i.taskId)?.cat==='Casa').length>=2*limit);
  return {until:items[0].end+minutes,offerLeisure,energy};
}
function domesticLeisureChoice(activity,energy) {
  if (['escuchar-musica-sin-hacer-otra-cosa','escuchar-mis-discos-favoritos',
      'leer-en-el-kindle','leer-libros-fisicos'].includes(activity[0])) return true;
  return energy!=='Baja' && activity[2]==='Hobbies';
}

function gapSuggestion(d, a, b, used, voluntaryBreak = false) {
  let n = d === day() ? Math.max(a, nowMinutes()) : a;
  // Las propuestas de Hoy y Agenda respetan la misma reserva que el planificador.
  if (!voluntaryBreak) n = protectedWorkGap(s.plans?.[d], d, n, b);
  if (!voluntaryBreak && domesticPause(s.plans?.[d],d,n)) return null;
  const suggestionEnd=typeof plannedBedtime==='function'?Math.min(b,plannedBedtime(d)):b;
  let mins = suggestionEnd - n;
  if (mins < 5 || d < day() || s.gapRest?.[d] >= b) return null;
  return withOpportunityHistory(d, () => selectGapSuggestion(d, a, b, used, voluntaryBreak, n, mins));
}

// Desempatar solo entre extras que ya caben en el hueco y respetan el cupo.
function timeOfDayChoice(current,choices,prefs,minute) {
  if (!current || !['Media','Alta'].includes(prefs.energy) || prefs.context==='De viaje') return current;
  const flexible = row => !opportunityTier(row,prefs.priorities || []) &&
    !travelEssentialActivity(row) && row[4]!=='habitual' &&
    (leisureActivity(row) || ['Casa','Organización'].includes(row[2]));
  const afternoon = minute >= 14*60;
  if (!flexible(current) || leisureActivity(current)===afternoon) return current;
  return choices.find(row=>flexible(row) && leisureActivity(row)===afternoon) || current;
}
function selectGapSuggestion(d, a, b, used, voluntaryBreak, n, mins) {
  const lightTravel=typeof lightTravelDay==='function'&&lightTravelDay(d);
  // Ofrecer descanso sin convertir cada hueco libre en una tarea de agenda.
  const exhausted = dayPreferences(d).energy === 'Agotada';
  const low = !lightTravel && dayPreferences(d).energy === 'Baja';
  const recovering = low && domesticPause(s.plans?.[d],d,n);
  const quiet = ['descansar-sin-obligaciones','dedicarme-un-rato-sin-movil',
    'respiracion-consciente','leer-en-el-kindle','leer-libros-fisicos',
    'escuchar-audiolibros','escuchar-musica-sin-hacer-otra-cosa','escuchar-mis-discos-favoritos'];
  let choices = optionalChoices(d, null, mins, n, false, voluntaryBreak ? s.plans?.[d] : null).filter((x) => !used.has(x[0]))
    .filter(domesticAllowanceFilter(d, s.plans?.[d], n))
    .filter(x=>exhausted || recovering
      ? (x[3]<=15 && quiet.includes(x[0])) || travelEssentialActivity(x)
      : (low && x[3]<=15 && (quiet.includes(x[0]) || x[2]==='Hobbies')) ||
        voluntaryBreak && ['respiracion-consciente','movilidad-estiramientos','descansar-sin-obligaciones','automasaje','dedicarme-un-rato-sin-movil','escuchar-musica-sin-hacer-otra-cosa'].includes(x[0]) || automaticGapAllowance(d,s.plans?.[d],used,lightTravel)(x));
  let groups = new Set([...used].map((k) => baseActivityCatalog().find((x) => x[0] === k)?.[2]));
  let key = d + ':' + a + ':' + b,
    skip = s.gapAlternatives?.[key] || [];
  if (s.restSlots?.[key]) return null;
  let eligible = choices.filter((x) => !skip.includes(x[0]));
  if(voluntaryBreak && !exhausted && !low){
    const active=eligible.filter(x=>x[2]==='Casa'||x[2]==='Salud');
    if(active.length)eligible=active;
  }
  // Una idea descartada no debe reaparecer en el mismo hueco al agotar alternativas.
  if (!eligible.length) return null;
  eligible = rankOpportunities(variedHobbies(eligible,d), d, key + ':' + skip.length);
  const preferences=dayPreferences(d);
  eligible=eveningHobbies(eligible,preferences,n);
  let x = eligible[0];
  if (x) {
    let top = opportunityScore(x, d);
    const priorities = preferences.priorities;
    const tier = opportunityTier(x, priorities);
    x = eligible.find((y) => opportunityTier(y, priorities) === tier &&
      (!lastLeisureHour(preferences,n) || !relaxingHobby(x) || relaxingHobby(y)) &&
      opportunityScore(y, d) === top && !groups.has(y[2])) || x;
  }
  // La misma preferencia se aplica a las propuestas, sin eliminar las alternativas elegidas.
  const room = recentDomesticRoom(s.plans?.[d], d, n);
  x = clusteredOpportunity(eligible, d, room, dayPreferences(d).priorities) || x;
  if (!voluntaryBreak && !lightTravel)
    x=timeOfDayChoice(x,eligible,preferences,n);
  if (low && x && !travelEssentialActivity(x)) {
    // Solo cuentan actividades realizadas. Una sugerencia descartada no avanza el turno.
    const group = row => hobbyGroup(row[0])==='rest' ? 'rest' :
      row[2]==='Casa' ? 'home' : row[2]==='Hobbies' || quiet.includes(row[0]) ? 'hobby' : null;
    const tasks=indexTasksById(s.tasks);
    const previous=(s.plans?.[d]?.items || []).filter(i=>i.status==='done' && i.end<=n)
      .sort((a,b)=>b.end-a.end).map(i=>{
        const task=tasks.get(i.taskId);
        return task && group([task.optionalKey || task.leisureKey,task.name,task.cat]);
      }).find(Boolean);
    const order=previous==='home' ? ['rest','hobby','home'] :
      previous==='rest' ? ['hobby','home','rest'] :
      previous==='hobby' ? ['home','rest','hobby'] : [];
    for (const kind of order) {
      const match=eligible.find(row=>group(row)===kind);
      if (match) { x=match; break; }
    }
  }
  if (x) used.add(x[0]);
  return x;
}


// Las propuestas opcionales también se pueden registrar sin haber usado el reloj.
function optionalQuickActions(activity) {
  return '<button data-action="optional-done" data-id="' + esc(activity[0]) + '">✓ Hecho</button>' +
    (isPetFeeding({name:activity[1],optionalKey:activity[0]}) ? '' :
      '<button data-action="optional-tomorrow" data-id="' + esc(activity[0]) + '">Mañana</button>');
}
// Las sugerencias todavía no tienen misión. Al aplazarlas, crear una sola
// misión real (o reutilizar la de mañana), sin registrar una realización.
function postponeOptionalActivity(plan,key,date,now) {
  if (!plan || plan.closedAt != null || date!==day() || plan.items.some(i=>i.run)) return false;
  const activity=activityCatalog(date).find(x=>x[0]===key);
  if (!activity || isPetFeeding({name:activity[1],optionalKey:key})) return false;
  const context=dayPreferences(date).context,targetDate=datePlus(date,1);
  if (s.plans?.[targetDate]?.closedAt != null) return false;
  const matches=t=>!t.done && !t.routineKey && equivalentActivity(activity,t) &&
    (t.optionalKey===key || t.name.toLowerCase()===activity[1].toLowerCase()) &&
    (activity[2]!=='Casa' || !t.optionalContext || t.optionalContext===context);
  let task=s.tasks.find(t=>t.date===date && matches(t));
  let item=task && plan.items.find(i=>i.taskId===task.id);
  if (task && (item?.run || (item && item.status!=='pending') ||
      Object.values(s.plans||{}).some(p=>p.items.some(i=>i.taskId===task.id&&i.run)))) return false;
  if (!task && !optionalChoices(date,null,1440,now,true).some(x=>x[0]===key)) return false;
  const nextTask=s.tasks.find(t=>t.date===targetDate && matches(t));
  if (nextTask && !task) {
    const next=getOrCreateDayPlan(targetDate);
    let nextItem=next.items.find(i=>i.taskId===nextTask.id);
    if(nextTask.continuation || nextTask.carryContinuation ||
        (nextItem && (nextItem.status!=='pending'||nextItem.run ||
          nextItem.actualSteps?.length || nextItem.actualPauses?.length))) return false;
    if(nextTask.autoGap){
      nextTask.kind='flex';delete nextTask.from;delete nextTask.to;
      if(nextItem){nextItem.kind='flex';delete nextItem.from;delete nextItem.to;}
    }
    if(!nextItem) next.items.push(planItem(nextTask));
    delete nextTask.autoGap;nextTask.keepDate=true;
    dismissOptionalForDate(key,date);
    reschedule(next,next.start,targetDate);
    reschedule(plan,now,date);
    return true;
  }
  const created=!task, addedItem=!item;
  task ??= {id:uid(),name:activity[1],cat:activity[2],mins:activity[3],date,kind:'flex',
    optionalKey:key,optionalContext:context,priority:false,done:false};
  if(created)s.tasks.push(task);
  if(!item){item=planItem(task);Object.assign(item,{start:now,end:now+item.duration});plan.items.push(item);}
  if(!moveActivityTomorrow(plan,item,date)){
    if(addedItem)plan.items=plan.items.filter(i=>i!==item);
    if(created)s.tasks=s.tasks.filter(t=>t!==task);
    return false;
  }
  if (task.optionalKey !== key) {
    dismissOptionalForDate(key,date);
    reschedule(plan,now,date);
  }
  return true;
}
function completeOptionalActivity(plan, key, date, now) {
  if (!plan || plan.closedAt != null || date!==day() || plan.items.some(item=>item.run)) return false;
  const activity=activityCatalog(date).find(x=>x[0]===key);
  if (!activity) return false;
  const context=dayPreferences(date).context;
  const equivalent=task=>equivalentActivity(activity,task) &&
    (activity[2]!=='Casa' || !task.optionalContext || task.optionalContext===context);
  if (s.tasks.some(task=>task.done && task.doneDate===date && equivalent(task) &&
      (!completedLeisure(activity,task,date) || plan.items.some(i=>i.taskId===task.id && i.resolvedWithoutTime && i.end===now)))) return false;
  let task=s.tasks.find(t=>!t.done && (t.date||date)===date && equivalent(t) &&
    !t.routineKey && (t.optionalKey===key || t.name.toLowerCase()===activity[1].toLowerCase()));
  let item=task && plan.items.find(row=>row.taskId===task.id);
  if (task && (Object.values(s.plans||{}).some(p=>p.items.some(row=>row.taskId===task.id && row.run)) ||
      (item && (item.status!=='pending' || continuationBlocker(item))))) return false;
  if (!task && !optionalChoices(date,null,1440,now,true).some(x=>x[0]===key)) return false;
  const created=!task;
  task ??= {id:uid(),name:activity[1],cat:activity[2],mins:activity[3],date,kind:'flex',
    optionalKey:key,optionalContext:context,priority:false,done:false};
  if (!surfaceTaskReady(task,date) || !floorTaskReady(task,date) ||
      !laundryTaskReady(task,date,now) || !textileReturnReady(task,date) ||
      !confirmLaundryCompletion(task,date)) return false;
  if (created) s.tasks.push(task);
  if (!item) { item=planItem(task);plan.items.push(item); }
  task.done=true;task.doneDate=date;
  task.optionalKey ??= key;task.optionalContext ??= context;
  Object.assign(item,{status:'done',start:now,end:now,unscheduled:false,resolvedWithoutTime:true});
  delete item.needsDecision;delete item.deferUntil;
  return true;
}

// Tiempo personal: reutiliza actividades de ocio sencillas, no estudio ni gestiones.
// No crea una misión adicional ni presupone que los materiales de casa viajan contigo.
// Adaptar solo la sesión propuesta. La duración del catálogo y los ajustes manuales se conservan.
const extendedHobbies = new Set(['leer-en-el-kindle','leer-libros-fisicos','montar-miniaturas',
  'montar-puzzles','jugar-a-un-videojuego','continuar-una-serie-empezada','escuchar-audiolibros']);
function leisureSessionMinutes(activity,date,energy,available) {
  const [key,,,base]=activity;
  if (!extendedHobbies.has(key) || s.activityPrefs?.[key]?.mins!=null || available<base) return base;
  const age=opportunityAge(activity,date);
  const recent=age!=null && age<7;
  const limit=energy==='Alta'?60:energy==='Media'?(recent?30:60):15;
  return Math.max(base,Math.min(limit,Math.floor(available/5)*5));
}
function chooseGapHobby(first,choices,date,energy,available,priorities,minute) {
  if (first?.[2]!=='Hobbies') return first;
  const tier=opportunityTier(first,priorities);
  const hobbies=variedHobbies(choices.filter(a=>a[2]==='Hobbies'),date);
  const preferred=hobbies.filter(a=>opportunityTier(a,priorities)===tier);
  const ranked=rankOpportunities(preferred.length?preferred:hobbies,date,'leisure');
  const choice=eveningHobbies(ranked,dayPreferences(date),minute)[0] || first;
  const result=choice.slice();
  result[3]=leisureSessionMinutes(choice,date,energy,available);
  return result;
}
// La permuta de dos reservas no debe consumir el hueco siguiente.
const swappedReading = new WeakMap();
function extendLeisureIntoGap(plan,date,minute,end) {
  const previous=plan.items.find(i=>i.end===minute && (date!==day() || i.start>=nowMinutes()) &&
    !i.unscheduled && i.status==='pending' &&
    !i.run && !i.actualSteps?.length && !i.actualPauses?.length && !i.deferUntil &&
    s.tasks.some(t=>t.id===i.taskId && ['routine:'+date+':personal','routine:'+date+':read'].includes(t.routineKey)));
  if (!previous || swappedReading.get(plan) === previous) return minute;
  const task=s.tasks.find(t=>t.id===previous.taskId);
  if (task.manualMinutes || task.priority || task.keepDate || task.continuation || task.carryContinuation) return minute;
  const reading=task.routineKey.endsWith(':read');
  const key=reading?'leer-en-el-kindle':task.leisureKey;
  if (!extendedHobbies.has(key)) return minute;
  const activity=[key,task.name,'Hobbies',previous.duration];
  const energy=dayPreferences(date).energy;
  const available=Math.min(end,previous.to??end)-previous.start;
  // El cierre de jornada conserva el bloque de ocio previsto para esa energía.
  const ceiling=s.workClosedDays?.[date]?.automatic && task.routineKey.endsWith(':personal')
    ? Math.max(previous.duration,energy==='Media'?30:energy==='Baja'||energy==='Agotada'?15:60)
    : Infinity;
  const duration=Math.min(ceiling,leisureSessionMinutes(activity,date,energy,available));
  previous.duration=duration;
  previous.end=previous.start+duration;
  return previous.end;
}

// Solo intercambiar dos huecos ya reservados. No mover otras actividades ni ampliar el día.
function earlierReadingSlot(plan,date,personal,preferences) {
  const reading = plan.items.find(i => s.tasks.some(t => t.id === i.taskId &&
    t.routineKey === 'routine:'+date+':read'));
  if (!reading || reading.duration !== personal.duration || reading.end > personal.start ||
      lastLeisureHour(preferences,reading.start) || (date === day() && reading.start < nowMinutes())) return null;
  for (const [item,slot] of [[reading,personal],[personal,reading]]) {
    const task = s.tasks.find(t => t.id === item.taskId);
    if (item.kind !== 'window' || item.status !== 'pending' || item.run || item.unscheduled ||
        item.deferUntil || item.actualSteps?.length || item.actualPauses?.length ||
        task.priority || task.keepDate || task.manualMinutes || task.continuation || task.carryContinuation ||
        !(slot.start >= item.from && slot.end <= item.to) ||
        s.tasks.some(next => !next.done && next.continuation?.after === task.id)) return null;
  }
  return reading;
}

function choosePersonalLeisure(plan, date) {
  swappedReading.delete(plan);
  const item = plan.items.find(entry => {
    const task = s.tasks.find(t=>t.id===entry.taskId);
    return task?.routineKey==='routine:'+date+':personal' &&
      entry.status==='pending' && !entry.run && !entry.unscheduled &&
      !task.priority && !task.keepDate && !task.continuation && !task.carryContinuation &&
      !s.tasks.some(other=>!other.done&&other.continuation?.after===task.id) &&
      !entry.actualSteps?.length && !entry.actualPauses?.length &&
      (task.leisureKey || task.name==='Tiempo personal sin obligaciones');
  });
  if (!item || date<day()) return;
  const task=s.tasks.find(t=>t.id===item.taskId);
  const preferences=dayPreferences(date);
  let evening=lastLeisureHour(preferences,item.start);
  const portable=new Set(['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal',
    'continuar-una-serie-empezada','escuchar-musica-sin-hacer-otra-cosa']);
  const homeOnly=new Set(['montar-miniaturas','montar-puzzles','jugar-a-un-videojuego']);
  const low=['Baja','Agotada'].includes(preferences.energy);
  const lightTravel=typeof lightTravelDay==='function'&&lightTravelDay(date);
  const catalog=activityCatalog(date);
  const shortBreaks = new Set(['dedicarme-un-rato-sin-movil','descansar-sin-obligaciones']);
  const shortHobbies = new Set(['escribir-como-me-siento','buscar-nuevas-lecturas','comentar-libros-con-amigas']);
  const choicesAt = minute => catalog.filter(activity=>{
    const [key,, ,mins,type]=activity;
    const music=['escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal','escuchar-musica-sin-hacer-otra-cosa'].includes(key);
    const localLeisure = !lightTravel && !low && (preferences.context==='Valladolid' && homeOnly.has(key) ||
      typeof dwellingPersonalLeisure === 'function' && dwellingPersonalLeisure(preferences.context,key));
    const reading=lastLeisureHour(preferences,minute) && hobbyGroup(key)==='reading';
    const brief = item.duration >= 5 && item.duration < 20;
    const rest = brief && shortBreaks.has(key);
    const hobby = brief && !low && !lightTravel && preferences.context!=='De viaje' && shortHobbies.has(key);
    const frequency = s.activityPrefs?.[key]?.freq ?? activity[5];
    if ((rest || hobby) && frequency > 0) {
      const last = opportunityLast(activity,date);
      if (last && datePlus(last,frequency)>date) return false;
    }
    const flexible = (music || rest) && s.activityPrefs?.[key]?.mins == null;
    return (portable.has(key)||localLeisure||reading||rest||hobby) &&
      activityFitsTime(activity,minute) && !s.autoGapDismissed?.[date]?.includes(key) &&
      (typeof dwellingAutomaticActivityAllowed !== 'function' || dwellingAutomaticActivityAllowed(preferences.context,activity)) &&
      type!=='conditional' && (flexible?Math.min(mins,5):mins)<=item.duration &&
      (!low||music||reading||rest) && !s.optionalDisabled?.includes(key) &&
      !s.tasks.some(other=>other.id!==task.id &&
        ((other.doneDate||other.date||day())===date||(!other.done&&(other.continuation||other.carryContinuation))) &&
        equivalentActivity(activity,other) && !completedLeisure(activity,other,date));
  });
  // Evita repetir el ocio del día anterior, incluso si quedó planificado pero no se completó.
  // Una fecha futura nunca afecta a la selección de hoy.
  const yesterday=datePlus(date,-1);
  const recent=new Set(s.tasks.filter(other=>other.id!==task.id &&
    (other.routineKey==='routine:'+yesterday+':personal' ||
      (other.done && other.doneDate===yesterday)))
    .map(other=>other.leisureKey||other.optionalKey).filter(Boolean));
  let candidates=choicesAt(item.start);
  const yesterdayMusic=s.tasks.some(t=>t.routineKey==='routine:'+yesterday+':personal' &&
    hobbyGroup(t.leisureKey)==='music');
  const preferredMusic=candidates.some(x=>hobbyGroup(x[0])==='music' &&
    s.activityPrefs?.[x[0]]?.priority==='alta');
  if (evening && yesterdayMusic && !preferredMusic && !low && !lightTravel && !task.manualMinutes) {
    const reading=earlierReadingSlot(plan,date,item,preferences);
    if (reading) {
      const earlier=choicesAt(reading.start).filter(x=>hobbyGroup(x[0])!=='music' && !recent.has(x[0]));
      const fresh=variedHobbies(earlier,date,task.id).filter(x=>s.activityPrefs?.[x[0]]?.priority!=='baja');
      if (fresh.length && !variedHobbies(candidates,date,task.id).some(x=>relaxingHobby(x) && hobbyGroup(x[0])!=='music')) {
        [reading.start,item.start]=[item.start,reading.start];
        [reading.end,item.end]=[item.end,reading.end];
        swappedReading.set(plan,reading);
        candidates=fresh;
        evening=false;
      }
    }
  }
  const varied=variedHobbies(candidates,date,task.id);
  const calm=evening ? varied.filter(relaxingHobby) : [];
  const eligible=calm.length?calm:varied;
  const distinct=eligible.filter(x=>!recent.has(x[0]));
  let pool=distinct.length?distinct:eligible;
  // Con varios días de música reciente, variar de afición si la prioridad es equivalente.
  if (!evening && yesterdayMusic && !low && !task.leisureKey && pool.length > 1) {
    const priorDays = new Set([datePlus(date,-2),datePlus(date,-3)]);
    const repeated = s.tasks.some(t => priorDays.has(t.date) &&
      t.routineKey==='routine:'+t.date+':personal' && hobbyGroup(t.leisureKey)==='music');
    if (repeated) {
      const best = rankOpportunities(pool,date,'leisure')[0];
      const alternatives = pool.filter(x => hobbyGroup(x[0])!=='music' &&
        opportunityTier(x,preferences.priorities)===opportunityTier(best,preferences.priorities) &&
        (s.activityPrefs?.[x[0]]?.priority || 'normal')===(s.activityPrefs?.[best[0]]?.priority || 'normal'));
      if (alternatives.length) pool=alternatives;
    }
  }
  // Mantiene la elección del día mientras sea compatible con la variedad y las restricciones.
  const selected=pool.find(x=>x[0]===task.leisureKey) || withOpportunityHistory(date,()=>{
    const ranked=rankOpportunities(pool,date,'leisure');
    const best=ranked[0];
    if (!best) return;
    // Una afición sin historial no debe quedar siempre por detrás de las ya practicadas.
    const priority=x=>s.activityPrefs?.[x[0]]?.priority || 'normal';
    return ranked.find(x=>priority(x)===priority(best) &&
      opportunityTier(x,preferences.priorities)===opportunityTier(best,preferences.priorities) &&
      !opportunityLast(x,date)) || best;
  });
  if(selected){task.leisureKey=selected[0];task.name=item.name=selected[1];}
  else {delete task.leisureKey;task.name=item.name='Tiempo personal sin obligaciones';}
}

// Solo aficiones practicables sentada, con auriculares o sin conexión si es necesario.
// No se da por hecho que lleve un dispositivo o tenga cobertura.
const portableTravelActivities = new Set([
  'leer-en-el-kindle','leer-libros-fisicos','avanzar-en-mi-lectura-compartida-con-una-amiga',
  'escuchar-audiolibros','escuchar-mis-discos-favoritos','descubrir-nuevos-grupos-de-metal',
  'escuchar-musica-sin-hacer-otra-cosa','continuar-una-serie-empezada','jugar-a-un-videojuego',
  'leer-textos-en-ingles','ver-videos-en-ingles','escuchar-podcasts-en-ingles',
  'practicar-gramatica-inglesa','practicar-comprension-oral-en-ingles',
  'aprender-vocabulario-cotidiano','repasar-vocabulario-aprendido',
  'aprender-vocabulario-en-catalan','aprender-expresiones-coloquiales-en-catalan',
  'leer-textos-en-catalan','escuchar-contenido-en-catalan','repasar-conocimientos-anteriores-de-catalan',
  'respiracion-consciente','escritura-creativa','juego-logica','editar-fotografias','explorar-musica-instrumental'
]);
function travelActivityChoices(plan,date,now,slot=currentTravelSlot(plan,date,now)) {
  if (!plan || !slot || plan.items.some(i=>i.run) || slot.until-now<5) return [];
  const available=slot.until-now;
  const prefs=dayPreferences(date);
  const low=['Baja','Agotada'].includes(prefs.energy);
  const candidates=optionalChoices(date,'Hobbies',available,now)
    .filter(x=>portableTravelActivities.has(x[0]) && (!low||relaxingHobby(x)))
    .map(x=>({key:x[0],name:x[1],minutes:leisureSessionMinutes(x,date,prefs.energy,available)}));
  // Adelantar la lectura o el ocio ya previsto evita duplicarlos al llegar a casa.
  const routines=plan.items.flatMap(item=>{
    const task=s.tasks.find(t=>t.id===item.taskId);
    if (!task || !['routine:'+date+':read','routine:'+date+':personal'].includes(task.routineKey) ||
      item.status!=='pending' || item.run || item.deferUntil || item.actualSteps?.length ||
      item.actualPauses?.length || task.priority || task.keepDate || task.manualMinutes ||
      task.continuation || task.carryContinuation ||
      s.tasks.some(t=>!t.done && t.continuation?.after===task.id)) return [];
    const key=task.routineKey.endsWith(':read')?'leer-en-el-kindle':task.leisureKey;
    if(!portableTravelActivities.has(key)||s.optionalDisabled?.includes(key) ||
      (low && !relaxingHobby([key])) || item.duration>available ||
      (low && item.duration>15))return [];
    return [{key,name:item.name,minutes:item.duration,itemId:item.id}];
  });
  const result=[],groups=new Set();
  for(const choice of [...routines,...candidates]){
    const group=hobbyGroup(choice.key);
    if(groups.has(group))continue;
    groups.add(group);result.push(choice);
  }
  return result;
}
function startTravelActivity(plan,date,now,key,itemId) {
  const slot=currentTravelSlot(plan,date,now);
  const choice=travelActivityChoices(plan,date,now,slot).find(x=>x.key===key&&(x.itemId||'')===(itemId||''));
  if (!choice) return false;
  if (choice.itemId) {
    const item=plan.items.find(i=>i.id===choice.itemId);
    if(!executionStart(plan,item,now,date))return false;
    item.run.travel={name:slot.name,start:slot.start,end:slot.end};
    return true;
  }
  const task={id:uid(),name:choice.name,cat:'Hobbies',mins:choice.minutes,date,kind:'flex',
    optionalKey:choice.key,optionalContext:dayPreferences(date).context,priority:false,done:false};
  const item=planItem(task);
  s.tasks.push(task);plan.items.push(item);
  if(executionStart(plan,item,now,date)){
    item.run.travel={name:slot.name,start:slot.start,end:slot.end};
    return true;
  }
  plan.items=plan.items.filter(i=>i!==item);
  s.tasks=s.tasks.filter(t=>t!==task);
  return false;
}
