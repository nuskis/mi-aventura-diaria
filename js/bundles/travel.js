// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/dwelling-profiles.js
'use strict';

// Configuración común de viviendas. No modifica preferencias diarias ni datos guardados.
// Los valores desconocidos no se interpretan como recursos disponibles.
const dwellingProfiles = Object.freeze({
  Valladolid: Object.freeze({
    householdMode: 'primary',
    kitchen: Object.freeze({ dishwasher: false }),
    laundry: Object.freeze({ policy: 'existing' }),
    gym: Object.freeze({ policy: 'existing' }),
    treadmill: true,
    pantryMode: 'personal',
    leisureMode: 'existing',
  }),
  Mataró: Object.freeze({
    householdMode: 'collaboration',
    collaborationActivities: Object.freeze([
      'hacer-la-cama-colaboracion', 'guardar-ropa-en-el-armario',
      'sacar-la-basura', 'poner-una-lavadora',
      'limpiar-el-fregadero', 'cocina-clear-counter', 'limpiar-encimeras',
      'limpiar-la-vitroceramica', 'barrer-la-cocina', 'fregar-el-suelo-de-la-cocina',
      'bano-clear-sink', 'limpiar-el-lavabo', 'limpiar-el-inodoro',
      'limpiar-la-ducha-o-banera', 'limpiar-el-espejo-del-bano', 'bano-vacuum',
      'limpiar-el-suelo-del-bano', 'bano-empty-bin', 'bano-hang-towels',
      'aspirar-el-dormitorio', 'dormitorio-mop', 'aspirar-el-salon',
      'fregar-el-suelo-del-salon', 'quitar-el-polvo-del-dormitorio',
      'quitar-el-polvo-del-salon',
      'tender-la-ropa', 'recoger-la-ropa-seca', 'doblar-la-colada', 'guardar-la-colada',
    ]),
    kitchen: Object.freeze({
      hob: true,
      oven: true,
      microwave: true,
      airFryer: true,
      toaster: true,
      coffeeMaker: true,
      scale: true,
      cookware: true,
      fridge: true,
      freezer: true,
      dishwasher: true,
      blender: false,
      foodProcessor: false,
    }),
    laundry: Object.freeze({
      policy: 'existing',
      washer: true,
      indoorRack: true,
      outdoorRack: false,
      dryer: false,
      iron: false,
    }),
    gym: Object.freeze({
      policy: 'daily',
      preferredPeriod: 'morning',
      fallbackPeriod: 'afternoon',
      trainingMinutes: 120,
      outboundMinutes: 20,
      returnMinutes: 20,
    }),
    treadmill: true,
    pantryMode: 'personal-quantity-shared-availability',
    leisureMode: 'more-unplanned-time',
    facialRoutine: false,
    excludedHobbies: Object.freeze([
      'montar-miniaturas', 'montar-puzzles', 'personalizar-mis-espacios', 'disenar-rincones-verdes',
    ]),
    personalLeisure: Object.freeze(['jugar-a-un-videojuego']),
    portablePlantHobbies: Object.freeze([
      'aprender-sobre-mis-plantas', 'propagar-plantas', 'trasplantar-plantas',
    ]),
    standaloneCare: Object.freeze([
      'lavarme-el-pelo', 'aplicar-mascarilla-capilar', 'depilarme-cuando-quiera',
      'maquillarme-ligeramente',
    ]),
  }),
});

function getDwellingProfile(context) {
  return Object.hasOwn(dwellingProfiles, context) ? dwellingProfiles[context] : null;
}

// Resuelve la vivienda de la fecha, no la ubicación global de la sesión.
function dwellingProfileForDate(date) {
  return getDwellingProfile(dayPreferences(date).context);
}

function isCollaborativeDwelling(context) {
  return getDwellingProfile(context)?.householdMode === 'collaboration';
}

function collaborationActivityAllowed(context, key) {
  return getDwellingProfile(context)?.collaborationActivities?.includes(key) === true;
}

function collaborationMinutes(context, energy) {
  if (!isCollaborativeDwelling(context)) return null;
  // Tope inicial conservador, no objetivo de limpieza.
  return ({ Agotada: 0, Baja: Infinity, Media: 20, Alta: 30 })[energy] ?? 20;
}

function dwellingLaundryResource(context, resource) {
  const available = getDwellingProfile(context)?.laundry?.[resource];
  return typeof available === 'boolean' ? available : undefined;
}

function dwellingAutomaticActivityAllowed(context, activity) {
  const profile = getDwellingProfile(context);
  const [key, , category] = activity;
  if (category === 'Hobbies' && profile?.excludedHobbies?.includes(key)) return false;
  if (category === 'Salud' && profile?.facialRoutine === false &&
    /^(limpiar-el-rostro|aplicar-serum|aplicar-crema-hidratante|rutina-facial-de-manana|rutina-facial-de-noche)$|tatuaj|piercing/.test(key)) return false;
  return true;
}

function dwellingStandaloneCare(context, key) {
  return getDwellingProfile(context)?.standaloneCare?.includes(key) === true;
}

function dwellingPersonalLeisure(context, key) {
  return getDwellingProfile(context)?.personalLeisure?.includes(key) === true;
}

function dwellingPlantHobby(context, activity) {
  return activity[2] === 'Hobbies' &&
    getDwellingProfile(context)?.portablePlantHobbies?.includes(activity[0]) === true;
}

function dwellingCareSteps(context, steps) {
  return getDwellingProfile(context)?.facialRoutine === false
    ? steps.filter(([name]) => name !== 'Cuidado facial')
    : steps;
}

function dwellingGymDefaults(context) {
  const gym = getDwellingProfile(context)?.gym;
  const daily = gym?.policy === 'daily';
  return {
    gymFrom: '07:00',
    gymTo: daily ? '12:00' : '09:00',
    gymMins: gym?.trainingMinutes ?? 90,
    gymOut: gym?.outboundMinutes ?? 20,
    gymBack: gym?.returnMinutes ?? 20,
    gymDress: 10,
    gymAfter: 15,
  };
}

function dwellingDailyGym(context) {
  return getDwellingProfile(context)?.gym?.policy === 'daily';
}

// Solo los ajustes explícitos de la vivienda correspondiente sustituyen sus valores iniciales.
function dwellingGymSettings(context, prepared, morning) {
  const defaults = dwellingGymDefaults(context);
  const fields = Object.keys(defaults);
  for (const saved of [prepared, morning]) {
    if (!saved || saved.context !== context) continue;
    if (saved === morning && saved.gymSettingsContext !== context) continue;
    for (const field of fields) if (saved[field] !== undefined) defaults[field] = saved[field];
  }
  return defaults;
}

function dwellingHasTreadmill(context) {
  return getDwellingProfile(context)?.treadmill === true;
}

 // La alternativa aceptada pertenece al día, no cambia las preferencias de la vivienda.
function afternoonGymDay(date, plan = s.plans?.[date]) {
  const preferences = dayPreferences(date);
  return (plan?.gymAfternoon === true && (dwellingDailyGym(preferences.context)||preferences.context==='Valladolid')) ||
    (dwellingDailyGym(preferences.context) && parseClock(preferences.gymFrom) >= 720);
}
;
// js/outings.js
'use strict';

const outingSteps = [
  ['clothes', 'Elegir ropa y vestirme', 10],
  ['hair', 'Peinarme', 25],
  ['makeup', 'Maquillarme', 10],
  ['buffer', 'Margen y retoques', 15],
];

function outingType(name) {
  const title = name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  if (/\b(laboral|trabajo|cliente|reunion|medic[ao]|dentista|veterinari[ao]|entrevista)\b/.test(title))
    return 'none';
  if (/\b(boda|concierto|cumpleanos|tomar algo|copas|(?:cena|comida) con (?:amig[oa]s?|la familia)|fiesta de|cita romantica)\b/.test(title))
    return 'full';
  return /\b(recados|gimnasio)\b/.test(title) ? 'basic' : 'none';
}

function travelType(name) {
  const title = String(name || '').trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  if (/^(vuelo(?:\s+(?:a|de|desde)|\s+[a-z0-9]{2}\s*\d+|$)|flight(?:\s+(?:to|from)|\s+[a-z0-9]{2}\s*\d+|$))\b/.test(title))
    return 'flight';
  if (/^(tren|train)(?:\s+(?:a|de|desde|to|from|[a-z]*\d)|$)|^(?:ave|avlo|ouigo|iryo)\s+(?:\d|a\b|de\b)/.test(title))
    return 'train';
  return '';
}

// El trayecto sentado es aprovechable sin liberar la reserva del calendario.
const travelActivityArrivalBuffer = 10;
function currentTravelSlot(plan,date,now) {
  if (date!==day() || plan?.closedAt!=null) return null;
  const blocks = [
    ...googleBlocks(date).filter(e=>!e.allDay).map(e=>({
      name:e.name,start:e.start,end:e.end,
      travel: !googleIsWork(e) && [undefined,null,'default','fromGmail'].includes(e.type) && travelType(e.name),
    })),
    ...(plan?.items||[]).filter(i=>i.kind==='fixed' && !i.unscheduled &&
      i.status==='pending' && !isAutoWork(s.tasks.find(t=>t.id===i.taskId))).map(i=>({
      name:i.name,start:i.at,end:i.at+i.duration,
      travel: !i.outing && !workTask(i) && travelType(i.name),
    })),
  ].filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start);
  const active = blocks.filter(e=>e.travel && e.start<=now && now<e.end);
  if (active.length!==1) return null;
  const trip=active[0];
  const other=blocks.filter(e=>e!==trip && e.end>now && e.start<trip.end);
  const until=Math.max(now,Math.min(trip.end-travelActivityArrivalBuffer,plan?.end??1440,
    ...other.map(e=>Math.max(now,e.start))));
  return {...trip,until};
}

// Solo una actividad iniciada desde la tarjeta de viaje permite compartir esa reserva.
function runTravelSlot(plan,date,run) {
  const travel=run?.travel;
  if(!travel)return null;
  const slot=currentTravelSlot(plan,date,run.started);
  return slot && slot.name===travel.name && slot.start===travel.start && slot.end===travel.end ? slot : null;
}

function outingEligible(event) {
  if (event.busy === false || event.allDay || event.continues) return false;
  // Las reservas importadas desde Gmail también pueden exigir preparación y trayecto.
  // El origen del evento no determina si se celebra presencialmente.
  const regular = event.type == null || ['default', 'fromGmail'].includes(event.type);
  if (travelType(event.name)) return regular;
  return regular && (event.outingEnd ?? event.end) - event.start < 720;
}

function outingArrivalMargin(settings) {
  return settings.travel?.arrivalMargin ?? settings.arrivalMargin ?? 0;
}
function outingLeadMinutes(settings) {
  return (settings.outbound || 0) + outingArrivalMargin(settings);
}

function isPoleDance(name) {
  return /\bpole[\s-]*dance\b/i.test(String(name || ''));
}

function poleOutingDefaults(date) {
  const context = typeof dayPreferences === 'function' ? dayPreferences(date).context : '';
  const minutes = { Valladolid: 30, Mataró: 15 }[context] ?? 0;
  return { type: 'basic', outbound: minutes, return: minutes, arrivalMargin: 5 };
}

// Solo los compromisos de calendario ocupados y no laborales activan estas reglas.
function poleSchedule(date) {
  if (typeof googleEvents !== 'function') return null;
  const classes = googleEvents(date).filter(event => isPoleDance(event.name) &&
    outingEligible(event) && !googleIsWork(event));
  if (!classes.length) return null;
  const timings = classes.map(event => {
    const settings = outingPreferences({...event, sourceDate: date, key: googleOutingKey(event),
      preferenceKey: googleOutingPreferenceKey(event)});
    return { leave: event.start - outingLeadMinutes(settings),
      back: (event.outingEnd ?? event.end) + (settings.return || 0) };
  });
  return { leave: Math.min(...timings.map(t => t.leave)), back: Math.max(...timings.map(t => t.back)) };
}

const poleCareSteps = [['Crema corporal y desodorante', 3], ['Cuidado facial', 3]];
const poleSkinActivities = /^(hidratar-el-cuerpo|hidratar-los-pies|aplicar-crema-hidratante|aplicar-serum|aplicar-proteccion-solar|cuidar-los-labios|ponerme-perfume|maquillarme-ligeramente|rutina-facial-de-manana)$/;

function poleRoutineTask(date, key) {
  return s.tasks.find(task => task.routineKey === 'routine:' + date + ':' + key);
}

// El marcador conserva los cuidados trasladados aunque se cancele la clase después de ducharse.
function poleCareNeeded(date, schedule = poleSchedule(date)) {
  const shower = poleRoutineTask(date, 'shower');
  const care = poleRoutineTask(date, 'polecare');
  if (care?.done) return false;
  const item = s.plans?.[date]?.items.find(i => i.taskId === shower?.id);
  if (shower?.done || item?.status === 'done' || item?.run)
    return Boolean(shower?.poleCareDeferred);
  return Boolean(schedule);
}

function poleShowerSteps(date, steps) {
  if (!poleSchedule(date) && !poleRoutineTask(date, 'polecare')?.done) return steps;
  return steps.filter(([name]) => !poleCareSteps.some(([care]) => care === name));
}

function poleTaskBounds(task, date, schedule = poleSchedule(date)) {
  if (!schedule) return {};
  const key = task?.routineKey?.split(':').at(-1);
  if (key === 'shower' || task?.optionalKey === 'lavarme-el-pelo' ||
    (task?.optionalKey === 'aplicar-mascarilla-capilar' && typeof dwellingStandaloneCare === 'function' &&
      dwellingStandaloneCare(dayPreferences(date).context, task.optionalKey))) return { latest: schedule.leave };
  if (key === 'polecare' || key === 'night' || poleSkinActivities.test(task?.optionalKey || ''))
    return { earliest: Math.max(1200, schedule.back) };
  return {};
}

function outingSources(p, d) {
  const events = [
    ...p.items.filter((i) => i.kind === 'fixed' && !i.outing && i.status !== 'skipped')
      .map((i) => {
        const id = i.originalTaskId || i.taskId;
        const task = s.tasks.find((t) => t.id === id);
        return { name: i.name, start: i.at, end: i.at + i.duration, key: 'manual:' + id,
          work: workTask({ taskId: id }), task, item: i.reservationOnly ? { status: 'done' } : i };
      }),
    ...googleEvents(d).filter(outingEligible).map((event) => ({
      ...event, end: event.outingEnd ?? event.end, key: googleOutingKey(event), preferenceKey: googleOutingPreferenceKey(event),
      work: googleIsWork(event),
    })),
  ];
  const sources=events.filter((event) => !event.work && Number.isFinite(event.start))
    .map((event) => ({ ...event, sourceDate: d }));
  const trains=sources.filter(e=>travelType(e.name)==='train').sort((a,b)=>a.start-b.start);
  for (let i=0;i<trains.length;i++) {
    const train=trains[i],next=trains[i+1];
    train.firstTrain=i===0;
    train.lastTrain=i===trains.length-1;
    train.viaMadrid=train.firstTrain && trains.length===2 &&
      /madrid.*atocha/i.test(train.name) && campoGrandeArrival(next.name) &&
      next.start>train.end && next.start-train.end<=180;
  }
  return sources;
}

function campoGrandeArrival(name) {
  return /\b(?:to|a|hasta)\s+valladolid[ -]+campo[ -]+grande\b/i.test(name);
}

// Solo reutilizar tiempos en el sentido confirmado. No deducir una estación por la ciudad sola.
function familiarTrainSettings(event) {
  const d=event.sourceDate;
  const context=s.logs?.[d]?.morning?.context || s.dayPreferences?.[d]?.context || (d===day()?s.context:null);
  const fromSants=event.departureStation==='Barcelona Sants' ||
    /\b(?:from|de|desde)\s+(?:barcelona[ -]+)?sants\b/i.test(event.name);
  const settings={type:'none'};
  if(event.firstTrain && context==='Mataró' && (fromSants || (!event.departureStation && event.viaMadrid))) {
    settings.outbound=60;
    settings.travel={origin:'Mataró',terminal:'Barcelona Sants',arrivalMargin:25};
  }
  if(event.lastTrain && campoGrandeArrival(event.name)) settings.return=20;
  return settings;
}

// Los enlaces cortos se reservan completos. Un trayecto editado conserva sus minutos.
function railLinks(plan,date) {
  const trains=outingSources(plan,date).filter(e=>travelType(e.name)==='train')
    .sort((a,b)=>a.start-b.start);
  const links=new Map();
  for(let i=1;i<trains.length;i++){
    const prev=trains[i-1],next=trains[i],gap=next.start-prev.end;
    if(gap>0 && gap<=180)links.set(next.key,prev);
  }
  return links;
}

function outingPreferences(event) {
  const saved = s.outingPreferences?.[event.preferenceKey || event.key] ??
    s.outingPreferences?.[event.key];
  if (isPoleDance(event.name) && event.key?.startsWith('google:'))
    return { ...poleOutingDefaults(event.sourceDate), ...saved, shower: 0, arrivalMargin: 5 };
  if(!saved && event.sourceDate && travelType(event.name)==='train') return familiarTrainSettings(event);
  return saved ?? { type: outingType(event.name) };
}

function insertOutingShower(steps, minutes, event, date) {
  const shower = ['shower', 'Ducharme antes de salir', minutes];
  if (!steps.length) {
    steps.push(shower);
    return;
  }
  // Una preparación iniciada con el orden anterior conserva su secuencia.
  const related = [date, datePlus(date, -1)].flatMap((day) => s.plans?.[day]?.items || [])
    .filter((item) => item.outing === event.key && (!item.outingSourceDate || item.outingSourceDate === event.sourceDate));
  const legacyClothes = related.some((item) =>
    item.name.startsWith('Elegir ropa y vestirme'));
  const started = related.some((item) =>
    (item.outingStep === 'shower' || item.name.startsWith(shower[1]) ||
      item.name.startsWith('Elegir ropa y vestirme')) &&
    (item.run || item.status === 'done'));
  if (legacyClothes && started) {
    steps.unshift(shower);
    return;
  }
  const [clothes, hair] = steps;
  steps[0] = ['clothes', 'Elegir y dejar lista la ropa', hair ? clothes[2] : clothes[2] / 2];
  steps.splice(1, 0, shower);
  if (hair) steps[2] = [hair[0], 'Peinarme y vestirme', hair[2]];
  else steps.push(['dress', 'Vestirme', clothes[2] / 2]);
}

function outingPlanSegments(p, d) {
  const sources = outingSources(p, d);
  const seen = new Set();
  const segments = [];
  const links=railLinks(p,d);
  for (const event of sources.sort((a, b) => a.start - b.start)) {
    const settings = outingPreferences(event);
    const signature = JSON.stringify([event.name.trim().toLowerCase(), event.start, event.end]);
    const identity = JSON.stringify([event.key, event.start]);
    if (seen.has(identity) || seen.has(signature)) continue;
    seen.add(identity);
    seen.add(signature);
    const steps = settings.reusePreparation ? [] : settings.type === 'full' ? [...outingSteps] :
      settings.type === 'basic' ? outingSteps.slice(0, 1) : [];
    const gym = /\bgimnasio\b/i.test(event.name) && p.items.some((i) =>
      i.status !== 'skipped' && s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':gym'
    );
    if (gym && settings.type === 'basic') continue;
    const leave = event.start - outingLeadMinutes(settings);
    const previous=links.get(event.key);
    if(previous && leave>previous.end && event.item?.status!=='done'){
      const at=previous.end+(outingPreferences(previous).return||0);
      if(at<leave)segments.push({event,key:'connection',name:'Transbordo entre trenes',
        at,duration:leave-at,date:d,travelReservation:true,completesStep:true});
    }
    const recentShower = p.items.some((i) => {
      const task = s.tasks.find((t) => t.id === i.taskId);
      return (i.status === 'done' || i.run) && !i.showerCovered && task?.routineKey?.endsWith(':shower') &&
        i.end <= leave && i.end >= leave - 120;
    });
    if (settings.shower && !recentShower) insertOutingShower(steps, settings.shower, event, d);
    if (settings.outbound) steps.push(['outbound', settings.travel
      ? 'Trayecto desde ' + settings.travel.origin + ' hasta ' + settings.travel.terminal
      : 'Desplazamiento de ida', settings.outbound]);
    if (outingArrivalMargin(settings)) steps.push(['travel-buffer',
      settings.travel ? 'Margen en ' + settings.travel.terminal : 'Llegar con antelación', outingArrivalMargin(settings)]);
    if (settings.return) steps.push(['return', travelType(event.name)?'Desde la terminal hasta destino':'Desplazamiento de vuelta', settings.return]);
    let cursor = event.start - steps.filter(([key]) => key !== 'return').reduce((total, step) => total + step[2], 0);
    for (const [key, name, duration] of steps) {
      const at = key === 'return' ? event.end : cursor;
      cursor += duration;
      if (event.item?.status === 'done' && key !== 'return') continue;
      const end = at + duration;
      const firstOffset = Math.floor(at / 1440);
      const lastOffset = Math.floor((end - 1) / 1440);
      for (let offset = firstOffset; offset <= lastOffset; offset++) {
        const start = Math.max(0, at - offset * 1440);
        const finish = Math.min(1440, end - offset * 1440);
        const split = firstOffset !== lastOffset;
        const segmentName = split ? name + (offset === firstOffset ? ' · antes de medianoche' : ' · después de medianoche') : name;
        segments.push({
          event, key, name: segmentName, at: start, duration: finish - start,
          date: offset ? datePlus(d, offset) : d, crossesDay: split || offset !== 0,
          travelReservation: Boolean(settings.travel && ['outbound', 'travel-buffer'].includes(key)),
          completesStep: offset === lastOffset,
        });
      }
    }
  }
  return segments;
}

function findOutingEvent(key, date) {
  return [date, datePlus(date, -1), datePlus(date, 1)]
    .flatMap((sourceDate) => outingSources(s.plans?.[sourceDate] || { items: [] }, sourceDate))
    .find((event) => event.key === key);
}

// La terminal no equivale al destino final. Solo se reconocen nombres inequívocos.
function travelDestinationContext(event, suggestBarcelona = false) {
  const saved=outingPreferences(event).travel?.destinationContext;
  if(['Valladolid','Mataró','De viaje','Otro'].includes(saved))return saved;
  if(campoGrandeArrival(event.name))return 'Valladolid';
  const title=String(event.name||'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const match=title.match(/\b(?:a|to|hasta)\s+(valladolid|mataro|barcelona)\s*(?:\([a-z0-9]{2}\s*\d+\))?\s*$/);
  return match?.[1]==='valladolid'?'Valladolid':match?.[1]==='mataro'||(suggestBarcelona&&match?.[1]==='barcelona')?'Mataró':null;
}

// Se infiere la ubicación de jornadas posteriores, no la ubicación física en tiempo real.
// Una respuesta guardada prevalece y el histórico no se reconstruye.
function travelLocationInference(date, forRitual = false) {
  // La previsión preparada no es una confirmación física del destino de hoy.
  const prepared = s.dayPreferences?.[date];
  if(date<day()||s.logs?.[date]?.morning?.context||prepared?.contextConfirmed||(!forRitual&&prepared?.context))return null;
  const candidates=new Set((s.googleAgenda?.blocks||[]).filter(event=>
    event.date<date&&!event.continues&&!event.allDay&&travelType(event.name)).map(event=>event.date));
  for(let offset=1;offset<=31;offset++){
    const sourceDate=datePlus(date,-offset);
    const plan=s.plans?.[sourceDate];
    const hasManual=plan?.items.some(item=>item.kind==='fixed'&&!item.outing&&
      item.status!=='skipped'&&travelType(item.name));
    if(candidates.has(sourceDate)||hasManual){
      const events=outingSources(plan||{items:[]},sourceDate).filter(event=>travelType(event.name));
      if(events.length){
        // Una conexión posterior prevalece; destinos distintos a la misma hora requieren confirmar.
        const last=Math.max(...events.map(event=>event.end+(outingPreferences(event).return||0)));
        const final=events.filter(event=>event.end+(outingPreferences(event).return||0)===last);
        const destinations=new Set(final.map(event=>travelDestinationContext(event,forRitual)));
        const context=destinations.size===1&&last<=offset*1440?[...destinations][0]:null;
        return {context,uncertain:!context,sourceDate};
      }
    }
    if(s.logs?.[sourceDate]?.morning?.context||s.dayPreferences?.[sourceDate]?.context)return null;
  }
  return null;
}

// Una maleta por fecha de viaje, incluso si hay varios vuelos o trenes el mismo día.
// Los desplazamientos reconocidos aligeran la agenda, sin cambiar el contexto diario.
function lightTravelDay(date) {
  return typeof travelMealBlocks==='function'&&travelMealBlocks(date).length>0;
}
function travelEssentialActivity(activity) {
  return ['revisar-comida-y-agua-de-los-animales','limpiar-el-arenero','cambiar-la-arena-completamente',
    'limpiar-comederos-y-bebederos','pet-food-stock','pet-companionship','sacar-la-basura',
    'fregar-los-platos'].includes(activity[0]) ||
    (typeof laundryDependencies==='object'&&Object.hasOwn(laundryDependencies,activity[0]));
}
function travelProtectedRoutine(task,date) {
  if(!task)return false;
  const item=s.plans?.[date]?.items.find(i=>i.taskId===task.id);
  return !!(task.priority||task.keepDate||task.manualMinutes||task.continuation||task.carryContinuation||
    task.done||task.doneDate||s.tasks.some(t=>t.continuation?.after===task.id)||
    (item&&(item.status!=='pending'||item.run||item.deferUntil||item.actualSteps?.length||item.actualPauses?.length)));
}

function packingTravelSources(plan,date) {
  return outingSources(plan,date).filter(event=>travelType(event.name) && event.item?.status!=='done');
}

function recoverDeparturePacking(plan,date) {
  const id=JSON.stringify(['trip-packing',date]);
  let task=s.tasks.find(t=>t.id===id);
  const events=outingSources(plan,date).filter(e=>travelType(e.name));
  const leave=Math.min(...events.map(e=>e.start-outingLeadMinutes(outingPreferences(e))));
  if(!task && events.length && leave>nowMinutes() && !s.tasks.some(t=>
    [date,datePlus(date,-1)].includes(t.date) && !t.packingFor &&
    (t.optionalKey==='preparar-la-maleta'||/^preparar la maleta$/i.test(t.name)))){
    task={id,name:'Preparar la maleta',cat:'Organización',date,kind:'window',
      mins:s.activityPrefs?.['preparar-la-maleta']?.mins??20,optionalKey:'preparar-la-maleta',
      packingFor:date,done:false,priority:false};
    s.tasks.push(task);
  }
  if(!task || task.done || task.keepDate || task.continuation || task.carryContinuation ||
     ![datePlus(date,-1),date].includes(task.date) ||
     s.tasks.some(t=>t.continuation?.after===id || (t.id!==id && t.date===date &&
       (t.optionalKey==='preparar-la-maleta'||/^preparar la maleta$/i.test(t.name)))))return;
  const old=s.plans?.[task.date]||plan;
  const item=old.items.find(i=>i.taskId===id);
  if(item && (item.status!=='pending'||item.run||item.actualSteps?.length||item.actualPauses?.length))return;
  if(!events.length){
    if(task.date===date && !task.manualMinutes && !task.priority && !item?.deferUntil){
      plan.items=plan.items.filter(i=>i.taskId!==id);
      s.tasks=s.tasks.filter(t=>t.id!==id);
    }
    return;
  }
  const to=Math.min(plan.end,leave);
  if(old!==plan)old.items=old.items.filter(i=>i.taskId!==id);
  Object.assign(task,{date,from:plan.start,to,kind:'window'});
  let current=plan.items.find(i=>i.taskId===id);
  if(!current){
    current=item||planItem(task);
    plan.items.push(current);
  }
  Object.assign(current,{kind:'window',from:plan.start,to,start:plan.start,end:plan.start+current.duration,unscheduled:true});
}

function syncTripPacking(plan,date) {
  if(date<day())return;
  if(date===day()) recoverDeparturePacking(plan,date);
  const travelDate=datePlus(date,1);
  const events=packingTravelSources(s.plans?.[travelDate]||{items:[]},travelDate);
  const id=JSON.stringify(['trip-packing',travelDate]);
  const existing=s.tasks.find(task=>task.id===id);
  const item=plan.items.find(entry=>entry.taskId===id);
  // No sustituir registros, decisiones manuales ni avances.
  if(existing&&(existing.done||existing.keepDate||existing.priority||existing.continuation||
    existing.carryContinuation||existing.manualMinutes||s.tasks.some(task=>task.continuation?.after===id)))return;
  if(item&&(item.status!=='pending'||item.run||item.deferUntil||item.actualSteps?.length||item.actualPauses?.length))return;
  const manual=s.tasks.some(task=>task.id!==id&&task.date===date&&
    (task.optionalKey==='preparar-la-maleta'||String(task.name).trim().toLowerCase()==='preparar la maleta'));
  if(!events.length||manual){
    if(existing){s.tasks=s.tasks.filter(task=>task.id!==id);plan.items=plan.items.filter(entry=>entry.taskId!==id);}
    return;
  }
  // Si el desplazamiento comienza antes de medianoche, adelantar el límite de preparación.
  const leave=Math.min(...events.map(event=>event.start-outingLeadMinutes(outingPreferences(event))));
  const to=Math.min(plan.end,leave<0?1440+leave:1440);
  const duration=s.activityPrefs?.['preparar-la-maleta']?.mins??20;
  const task={id,name:'Preparar la maleta',cat:'Organización',mins:duration,date,
    kind:'window',from:plan.start,to,optionalKey:'preparar-la-maleta',packingFor:travelDate,
    done:false,priority:false};
  if(existing)Object.assign(existing,task);
  else s.tasks.push(task);
  if(item)Object.assign(item,{name:task.name,duration,kind:task.kind,from:task.from,to});
  else plan.items.push({...planItem(task),start:plan.start,end:plan.start+duration,unscheduled:true});
}

// Preparativos imprescindibles en Valladolid; se reutilizan las rutinas existentes.
const departureHomeActivities = [
  ['sacar-la-basura','Sacar la basura','Casa',10],
  ['fregar-los-platos','Fregar los platos','Casa',10],
  ['revisar-alimentos-que-puedan-caducar','Revisar alimentos que puedan caducar','Organización',10],
  ['organizar-el-cuidado-de-los-animales','Comprobar el cuidado de los gatos durante el viaje','Organización',10],
];
function departureHomeContext(date) {
  if(typeof dayPreferences!=='function'||dayPreferences(date).context!=='Valladolid')return null;
  const travelDate=datePlus(date,1);
  const events=packingTravelSources(s.plans?.[travelDate]||{items:[]},travelDate);
  if(!events.length)return null;
  const leave=Math.min(...events.map(event=>event.start-outingLeadMinutes(outingPreferences(event))));
  return {travelDate,limit:leave<0?1440+leave:1440};
}
function departureHomeKey(task) {
  if(task?.routineKey?.endsWith(':kitchen'))return 'fregar-los-platos';
  return departureHomeActivities.some(x=>x[0]===task?.optionalKey)?task.optionalKey:null;
}
function departureHomePriority(task,date) {
  return !!departureHomeKey(task)&&!!departureHomeContext(date);
}
// El contexto es diario: tras salir no se presupone disponibilidad de la vivienda de origen.
function homeTravelCutoff(date) {
  if(typeof dayPreferences!=='function')return undefined;
  const context=dayPreferences(date).context;
  if(!['Valladolid','Mataró'].includes(context))return undefined;
  let cutoff=Infinity;
  for(const offset of [0,1]){
    const sourceDate=datePlus(date,offset);
    for(const event of outingSources(s.plans?.[sourceDate]||{items:[]},sourceDate)){
      if(!travelType(event.name)||travelDestinationContext(event)===context)continue;
      const leave=event.start-outingLeadMinutes(outingPreferences(event))+offset*1440;
      if(leave<1440)cutoff=Math.min(cutoff,Math.max(0,leave));
    }
  }
  return Number.isFinite(cutoff)?cutoff:undefined;
}
function homeTravelTaskLatest(task,date) {
  if(!task||task.cat!=='Casa'||task.kind==='fixed')return undefined;
  if(task.optionalContext&&task.optionalContext!==dayPreferences(date).context)return undefined;
  return homeTravelCutoff(date);
}
function departureHomeLatest(task,date) {
  const prior=departureHomeKey(task)?departureHomeContext(date)?.limit:undefined;
  const leaving=homeTravelTaskLatest(task,date);
  return prior===undefined?leaving:leaving===undefined?prior:Math.min(prior,leaving);
}
function syncDepartureHome(plan,date) {
  if(date<day())return;
  const context=departureHomeContext(date),travelDate=datePlus(date,1);
  for(const [key,name,cat,defaultMins] of departureHomeActivities){
    const id=JSON.stringify(['trip-home',travelDate,key]);
    const old=s.tasks.find(t=>t.id===id);
    const item=plan.items.find(i=>i.taskId===id);
    if(old&&(old.done||old.doneDate||old.priority||old.keepDate||old.continuation||old.carryContinuation||
      old.manualMinutes||s.tasks.some(t=>t.continuation?.after===id)))continue;
    if(item&&(item.status!=='pending'||item.run||item.deferUntil||item.actualSteps?.length||item.actualPauses?.length))continue;
    // Un equivalente elegido, completado o perteneciente a la rutina evita otra misión.
    const equivalent=s.tasks.some(t=>t.id!==id&&t.date===date&&
      (departureHomeKey(t)===key||String(t.name).trim().toLowerCase()===name.toLowerCase()));
    if(!context||equivalent){
      if(old){s.tasks=s.tasks.filter(t=>t.id!==id);plan.items=plan.items.filter(i=>i.taskId!==id);}
      continue;
    }
    const duration=s.activityPrefs?.[key]?.mins??defaultMins;
    const to=Math.min(plan.end,context.limit);
    // La basura mantiene su preferencia de tarde cuando existe un hueco suficiente.
    const from=key==='sacar-la-basura'&&to-Math.max(plan.start,1080)>=duration
      ?Math.max(plan.start,1080):plan.start;
    const task={id,name,cat,mins:duration,date,kind:'window',from,to,optionalKey:key,
      optionalContext:'Valladolid',departureHomeFor:travelDate,done:false,priority:false};
    if(old)Object.assign(old,task);else s.tasks.push(task);
    if(item)Object.assign(item,{name,duration,kind:'window',from,to});
    else plan.items.push({...planItem(task),start:from,end:from+duration,unscheduled:true});
  }
}

// Deshacer la maleta tras el último trayecto reconocido, no antes de llegar.
function unpackingArrival(date) {
  const events=outingSources(s.plans?.[date]||{items:[]},date)
    .filter(event=>travelType(event.name));
  if(!events.length)return null;
  return Math.max(...events.map(event=>event.end+(outingPreferences(event).return||0)));
}
function untouchedUnpacking(task,item) {
  return !task.done&&!task.doneDate&&!task.priority&&!task.keepDate&&!task.continuation&&
    !task.carryContinuation&&!task.manualMinutes&&!s.tasks.some(t=>t.continuation?.after===task.id)&&
    (!item||(item.status==='pending'&&!item.run&&!item.deferUntil&&!item.actualSteps?.length&&!item.actualPauses?.length));
}
function syncTripUnpacking(plan,date) {
  if(date<day())return;
  for(const travelDate of [datePlus(date,-1),date]){
    const id=JSON.stringify(['trip-unpacking',travelDate]);
    let task=s.tasks.find(t=>t.id===id);
    const oldPlan=task&&s.plans?.[task.date];
    const oldItem=oldPlan?.items.find(i=>i.taskId===id);
    if(task&&!untouchedUnpacking(task,oldItem))continue;
    const arrival=unpackingArrival(travelDate);
    const sameDay=date===travelDate;
    const manual=s.tasks.some(t=>t.id!==id&&!t.unpackingFor&&[travelDate,datePlus(travelDate,1)].includes(t.date)&&
      (t.optionalKey==='deshacer-la-maleta-al-volver'||/^deshacer la maleta(?: al volver)?$/i.test(t.name)));
    const duration=s.activityPrefs?.['deshacer-la-maleta-al-volver']?.mins??20;
    const from=Math.max(plan.start,sameDay?(arrival??0):Math.max(0,(arrival??0)-1440));
    const energy=dayPreferences(date).energy;
    const allowed=arrival!==null&&!manual&&(!sameDay||!['Baja','Agotada'].includes(energy))&&
      (!sameDay||Math.max(from,date===day()?nowMinutes():0)+duration<=plan.end);
    // Si la llegada aún no ha pasado, una misión ya asignada a ese día tiene preferencia.
    if(!sameDay&&task?.date===travelDate&&travelDate>=day()&&oldItem&&!oldItem.unscheduled&&arrival!==null&&!manual)continue;
    if(task?.date!==date&&!sameDay&&task&&task.date!==travelDate)continue;
    if(!allowed){
      if(task?.date===date){
        plan.items=plan.items.filter(i=>i.taskId!==id);
        s.tasks=s.tasks.filter(t=>t.id!==id);
      }
      continue;
    }
    if(!sameDay&&!task&&travelDate>=day()&&!s.plans?.[travelDate])continue;
    if(task&&task.date!==date&&oldPlan)oldPlan.items=oldPlan.items.filter(i=>i.taskId!==id);
    const values={id,name:'Deshacer la maleta',cat:'Organización',mins:duration,date,kind:'window',
      from,to:plan.end,optionalKey:'deshacer-la-maleta-al-volver',unpackingFor:travelDate,done:false,priority:false};
    if(task)Object.assign(task,values);else{task=values;s.tasks.push(task);}
    const item=plan.items.find(i=>i.taskId===id);
    if(item)Object.assign(item,{name:task.name,duration,kind:task.kind,from,to:plan.end});
    else plan.items.push({...planItem(task),start:from,end:from+duration,unscheduled:true});
  }
}
// La víspera no se inventa una llegada: el traslado se decide tras intentar encajar el día del viaje.
function deferTripUnpacking(plan,date) {
  const task=s.tasks.find(t=>t.unpackingFor===date&&t.date===date);
  const item=task&&plan.items.find(i=>i.taskId===task.id);
  if(!item?.unscheduled||!untouchedUnpacking(task,item))return;
  plan.items=plan.items.filter(i=>i.taskId!==task.id);
  s.tasks=s.tasks.filter(t=>t.id!==task.id);
}

// Reajusta solo las fechas vecinas afectadas, sin volver a llamar desde ellas.
function rescheduleOutingNeighbors(plan, date) {
  const linkedDates = new Set(outingPlanSegments(plan, date).map((segment) => segment.date));
  if(packingTravelSources(plan,date).length)linkedDates.add(datePlus(date,-1));
  if(unpackingArrival(date)!==null && !s.tasks.some(t=>t.unpackingFor===date&&t.date===date))linkedDates.add(datePlus(date,1));
  if(s.plans?.[datePlus(date,1)]&&unpackingArrival(date)!==null)linkedDates.add(datePlus(date,1));
  for (const offset of [-1, 1]) {
    const neighbor = datePlus(date, offset);
    if (neighbor < day()) continue;
    const existing = s.plans?.[neighbor];
    if (!linkedDates.has(neighbor) && !existing?.items.some((item) => item.outingSourceDate === date ||
      s.tasks.some(task=>task.id===item.taskId&&(task.packingFor===date||task.departureHomeFor===date||task.unpackingFor===date)))) continue;
    const related = existing || getOrCreateDayPlan(neighbor);
    reschedule(related, neighbor === day() ? nowMinutes() : related.start, neighbor, false);
  }
}

function overlapsOutingBlock(block, start, end) {
  return block.start < end && start < block.end;
}

// Si la comida no cabe entre las reservas previstas, se protege su hueco y se adelanta
// la preparación que la invadía, manteniendo el orden de los pasos y la hora de salida.
function fitPetFeedingAroundPreparation(plan, segments, reserved, existing, date, earliest) {
  const petItems = plan.items.filter((item) =>
    mandatoryActivity(item) && item.status === 'pending' && item.kind === 'window' && !item.run)
    .sort((a, b) => a.to - b.to);
  for (const item of petItems) delete item.outingMealAt;
  if (!petItems.length) return;

  const available = segments.filter((segment) => {
    const old = existing.get(JSON.stringify(['outing', date, segment.event.key, segment.key]));
    return !old || (old.status === 'pending' && !old.run && old.kind === 'fixed');
  });
  const preparations = available.filter(({ key, crossesDay }) =>
    !crossesDay && key !== 'outbound' && key !== 'return' && key !== 'travel-buffer');
  if (!preparations.length) return;
  const hard = [...reserved];
  const movable = new Set(preparations);
  for (const segment of available) {
    if (movable.has(segment)) continue;
    const end = segment.at + segment.duration;
    const limit = segment.crossesDay || segment.travelReservation ? 1440 : plan.end;
    if (end <= limit && !reserved.some((block) => overlapsOutingBlock(block, segment.at, end)))
      hard.push({ start: segment.at, end });
  }
  const meals = [];
  for (const item of petItems) {
    if (continuationBlocker(item)) continue;
    const start = Math.max(earliest, item.from, item.deferUntil || 0);
    const cutoff=homeTravelTaskLatest(s.tasks.find(t=>t.id===item.taskId),date);
    const end = Math.min(plan.end, item.to, cutoff??Infinity);
    if(start+item.duration>end&&cutoff!==undefined&&item.from+item.duration>cutoff)continue;
    const preferred = item.from + 30;
    const slots = [];
    const isBusy = (start, end) => hard.some((block) => overlapsOutingBlock(block, start, end));
    for (let at = start; at + item.duration <= end; at++) {
      if (!isBusy(at, at + item.duration)) slots.push(at);
    }
    const distance = (at) => Math.abs(at - preferred);
    const fullGap = slots.filter((at) => !preparations.some((step) =>
      overlapsOutingBlock({ start: step.at, end: step.at + step.duration }, at, at + item.duration)));
    const boundary = (at) => Number(preparations.some((step) => at + item.duration === step.at));
    const at = fullGap.sort((a, b) => distance(a) - distance(b))[0] ??
      slots.sort((a, b) => boundary(b) - boundary(a) || distance(a) - distance(b))[0] ??
      alternativePetFeedingSlot(plan, item, earliest, isBusy, cutoff);
    if (at === undefined) continue;
    item.outingMealAt = at;
    const meal = { name: item.name, start: at, end: at + item.duration };
    meals.push(meal);
    hard.push(meal);
  }

  const nextStep = new Map();
  for (const step of preparations.sort((a, b) => b.at - a.at)) {
    const after = nextStep.get(step.event.key) ?? Infinity;
    const originalEnd = step.at + step.duration;
    if (originalEnd <= after && !meals.some((meal) => overlapsOutingBlock(meal, step.at, originalEnd))) continue;
    let end = Math.min(originalEnd, after);
    for (const block of hard.slice().sort((a, b) => b.end - a.end)) {
      if (overlapsOutingBlock(block, end - step.duration, end)) end = block.start;
    }
    if (end - step.duration < earliest) {
      step.preparationNeedsMoreTime = true;
      continue;
    }
    step.at = end - step.duration;
    nextStep.set(step.event.key, step.at);
  }
  reserved.push(...meals);
}

// La ducha reservada para una salida sustituye el paso de ducharse, y el resto
// de la rutina sigue disponible. El ajuste desaparece si se retira esa reserva.
function syncDailyShower(plan, date) {
  const pole = poleSchedule(date);
  const hasOutingShower = plan.items.some((item) =>
    (!pole || item.end <= pole.leave) &&
    item.outing && item.status !== 'skipped' && !item.unscheduled &&
    (item.outingStep === 'shower' || (!item.outingStep && item.name === 'Ducharme antes de salir'))
  );
  for (const item of plan.items) {
    if (item.status !== 'pending' || item.run || !s.tasks.some((task) =>
      task.id === item.taskId && task.routineKey?.endsWith(':shower'))) continue;

    if (item.showerCovered) {
      if (item.name === 'Arreglo personal') Object.assign(item, item.showerCovered);
      delete item.showerCovered;
    }
    if (!hasOutingShower) continue;
    const steps = executionSteps(item, date);
    const shower = steps.find((step) => step.name === 'Ducharme');
    if (!shower || steps.length === 1) continue;
    item.showerCovered = { name: item.name, duration: item.duration };
    item.name = 'Arreglo personal';
    item.duration = Math.max(1, item.duration - shower.mins);
  }
}

// Mantiene los pasos terminados o en ejecución aunque el compromiso cambie de hora.
function syncOutings(p, d, start) {
  const existing = new Map(p.items.filter((i) => i.outing).map((i) => [i.taskId, i]));
  const segments = outingPlanSegments(p, d);
  for (const offset of [-1, 1]) {
    const sourceDate = datePlus(d, offset);
    segments.push(...outingPlanSegments(s.plans?.[sourceDate] || { items: [] }, sourceDate)
      .filter((segment) => segment.date === d));
  }
  const reserved = [
    ...googleBlocks(d),
    ...p.items.filter((i) => i.run || i.status === 'done' ||
      (i.kind === 'fixed' && !i.outing && i.status === 'pending' && !isAutoWork(s.tasks.find((t) => t.id === i.taskId))))
      .map((i) => i.run ? { name: i.name, start: i.run.started, end: executionEnd(i, start) } :
        i.status === 'done' ? i : { name: i.name, start: i.at, end: i.at + i.duration }),
  ];
  const pending = [];
  const conflicts = [];
  const links=railLinks(p,d);
  const onward=new Set([...links.values()].map(e=>e.key));
  for(const event of outingSources(p,d)){
    if(!travelType(event.name) || event.item?.status==='done')continue;
    const prefs=outingPreferences(event);
    const missing=[];
    if(!links.has(event.key)&&!prefs.outbound)missing.push('tiempo hasta la terminal y antelación');
    if(!onward.has(event.key)&&prefs.return==null)missing.push('trayecto desde la terminal al destino');
    if(missing.length)conflicts.push({key:event.key,event:event.name,step:'Completar viaje',reason:missing.join(' y ')});
  }
  const earliest = Math.max(p.start, start, d === day() ? nowMinutes() : 0);
  const daySegments = segments.filter((entry) => entry.date === d);
  fitPetFeedingAroundPreparation(p, daySegments, reserved, existing, d, earliest);
  for (const segment of daySegments.sort((a, b) => a.at - b.at)) {
    const { event, key, name, at, duration, crossesDay, travelReservation, completesStep } = segment;
    const taskId = JSON.stringify(['outing', d, event.key, key]);
    const old = existing.get(taskId);
    if (old && (old.status !== 'pending' || old.run || old.kind !== 'fixed')) continue;
    let reason = '';
    const threshold = crossesDay || travelReservation ? (d === day() ? nowMinutes() : 0) : earliest;
    const limit = crossesDay || travelReservation ? 1440 : p.end;
    const expired = crossesDay ? at + duration <= threshold : at < threshold;
    if (segment.preparationNeedsMoreTime) reason = 'no queda tiempo antes de salir tras reservar la alimentación';
    else if (expired || at + duration > limit) reason = 'fuera del tiempo disponible';
    const overlap = reserved.find((block) => block.start < at + duration && at < block.end);
    if (!reason && overlap) reason = 'coincide con «' + overlap.name + '»';
    if (reason) conflicts.push({ key: event.key, event: event.name, step: name, reason,
      start: at, end: at + duration });
    else reserved.push({ name: name + ' · ' + event.name, start: at, end: at + duration });
    const task = { id: taskId, name, mins: duration, date: d, cat: 'Organización',
      kind: 'fixed', at, done: false, priority: true, noReward: true, outing: true, keepDate: true };
    const stored = s.tasks.find((t) => t.id === taskId);
    if (stored) Object.assign(stored, task);
    else s.tasks.push(task);
    pending.push({ ...old, id: taskId, taskId, name, duration, at, start: at, end: at + duration,
      kind: 'fixed', status: 'pending', outing: event.key, outingSourceDate: event.sourceDate,
      outingStep: completesStep ? key : null, unscheduled: !!reason });
  }
  p.items = p.items.filter((i) => !i.outing || i.run || i.status !== 'pending' || i.kind !== 'fixed').concat(pending);
  const kept = new Set(p.items.map((i) => i.taskId));
  s.tasks = s.tasks.filter((t) => !t.outing || t.date !== d || kept.has(t.id));
  p.outingConflicts = conflicts;
  syncDailyShower(p, d);
}

function outingButton(key, name) {
  return '<button data-action="outing-edit" data-id="' + esc(key) + '">' +
    (travelType(name) ? 'Preparar viaje' : 'Preparación y trayecto') + '</button>';
}

function travelDepartureSummary(event) {
  if(!event.sourceDate && travelType(event.name)==='train' && typeof planDate==='function')
    event=findOutingEvent(event.key,planDate())||event;
  const settings = outingPreferences(event);
  if (!settings.travel || !outingLeadMinutes(settings)) return '';
  const departure = event.start - outingLeadMinutes(settings);
  const arrival = event.start - settings.travel.arrivalMargin;
  const time = (minute) => clock((minute + 1440) % 1440) + (minute < 0 ? ' (día anterior)' : '');
  return '<small class="travel-departure">Salir a las ' + time(departure) +
    ' · Llegar a ' + esc(settings.travel.terminal) + ' a las ' + time(arrival) + '</small>';
}

function expiredOutingItem(item, date) {
  return date === day() && item.outing && item.outingSourceDate < date &&
    item.status === 'pending' && !item.run && !item.reservationOnly && item.end <= nowMinutes();
}

function expiredOutingPanel(plan, date) {
  const expired = plan?.items.filter((item) => expiredOutingItem(item, date)) || [];
  if (!expired.length) return '';
  return '<section class="notice"><strong>⚠️ Pendiente de ayer</strong>' +
    expired.map((item) => {
      const event = findOutingEvent(item.outing, item.outingSourceDate);
      return '<details class="slot-more"><summary>Resolver · ' +
        esc(event ? event.name + ' · ' + item.name : item.name) + '</summary><div class="actions">' +
        '<button data-action="outing-resolve-done" data-id="' + esc(item.id) + '">Ya lo hice</button>' +
        '<button data-action="outing-resolve-skip" data-id="' + esc(item.id) + '">No lo hice</button></div></details>';
    }).join('') + '</section>';
}

function outingConflictPanel(p) {
  const groups = new Map();
  for (const conflict of p?.outingConflicts || []) {
    if (p.items.some((item) => item.outing === conflict.key && item.name === conflict.step &&
        expiredOutingItem(item, planDate()))) continue;
    if (!groups.has(conflict.key)) groups.set(conflict.key, []);
    groups.get(conflict.key).push(conflict);
  }
  return [...groups].map(([key, conflicts]) =>
    '<div class="notice"><strong>⚠️ ' + esc(conflicts[0].event) + '</strong><ul>' +
    conflicts.map(({ step, reason, start, end }) => '<li>' +
      esc(step + (Number.isFinite(start) ? ' (' + clock(start) + '–' + clock(end) + ')' : '') + ' · ' + reason) +
      '</li>').join('') +
    '</ul><p>Revisa la hora, la preparación o los minutos de trayecto.</p>' + outingButton(key) + '</div>'
  ).join('');
}

function openOutingEditor(event) {
  const settings = outingPreferences(event);
  let dialog = document.getElementById('outing-editor');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'outing-editor';
    document.body.append(dialog);
  }
  const minutes = (key, label) =>
    '<label>' + label + ' (hh:mm)' + durationInput(key, settings[key] || 0) + '</label>';
  const travel = travelType(event.name);
  if (travel) {
    const saved = settings.travel || {};
    const links=railLinks(s.plans?.[event.sourceDate]||{items:[]},event.sourceDate);
    const connection=links.has(event.key);
    const finalLeg=![...links.values()].some(e=>e.key===event.key);
    const destination=travelDestinationContext(event)||'';
    const textField = (key, label, value) => '<label>' + label +
      '<input name="' + key + '" maxlength="120" required value="' + esc(value) + '"></label>';
    dialog.innerHTML = '<form class="travel-editor" data-form="outing-edit" data-id="' + esc(event.key) +
      '" data-date="' + esc(event.sourceDate) + '"><h2>' + esc(event.name) + '</h2>' +
      '<p>Salida programada a las ' + clock(event.start) + '.</p>' +
      textField('origin', 'Desde', saved.origin || (connection?'Estación de llegada':'Casa')) +
      textField('terminal', travel === 'flight' ? 'Aeropuerto de salida' : 'Estación de salida', saved.terminal || (connection?'Estación de enlace':'')) +
      '<label>Destino final<select name="destinationContext">' +
      [['','Sin confirmar'],['Valladolid','Valladolid'],['Mataró','Mataró'],['De viaje','De viaje'],['Otro','Otro']]
        .map(([value,label])=>'<option value="'+esc(value)+'"'+(value===destination?' selected':'')+'>'+esc(label)+'</option>').join('') +
      '</select></label><small>La ubicación se aplicará a las jornadas posteriores al viaje.</small>' +
      '<label>' + (travel === 'flight' ? 'Tiempo hasta el aeropuerto' : 'Tiempo hasta la estación') +
      ' (hh:mm)' + durationInput('outbound', settings.outbound ?? 0) + '</label>' +
      '<label>Antelación al llegar (hh:mm)' + durationInput('arrivalMargin', saved.arrivalMargin ?? 0) + '</label>' +
      (connection?'<small>El transbordo ya está reservado completo. Puedes dejar ambos tiempos a cero.</small>':'') +
      (finalLeg?'<label>Desde la terminal hasta destino (hh:mm)'+durationInput('return',settings.return ?? 0)+'</label>':'') +
      '<div class="actions"><button type="button" data-action="outing-close">Cancelar</button>' +
      '<button class="primary">Guardar viaje</button></div></form>';
    dialog.showModal();
    return;
  }
  dialog.innerHTML = '<form data-form="outing-edit" data-id="' + esc(event.key) + '" data-date="' + esc(event.sourceDate) +
    '"><h2>' + esc(event.name) + '</h2><label>Preparación<select name="type">' +
    [['none', 'Sin preparación'], ['basic', 'Básica'], ['full', 'Completa']].map(([value, label]) =>
      '<option value="' + value + '"' + (settings.type === value ? ' selected' : '') + '>' + label + '</option>'
    ).join('') + '</select></label>' +
    '<label class="wish-check"><input type="checkbox" name="reusePreparation"' +
    (settings.reusePreparation ? ' checked' : '') + '><span>Ya voy arreglada para este plan</span></label>' +
    minutes('shower', 'Ducha antes del evento') +
    minutes('outbound', 'Trayecto de ida') + minutes('return', 'Trayecto de vuelta') +
    '<div class="actions"><button type="button" data-action="outing-close">Cancelar</button>' +
    '<button class="primary">Guardar y reajustar</button></div></form>';
  dialog.showModal();
}
;
// js/weekly-work.js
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
