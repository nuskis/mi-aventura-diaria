'use strict';

// Previsión de solo lectura: límites de capacidad, no simulación del generador de jornadas.
const FUTURE_FORECAST_DAYS = 7;

function forecastFreeCapacity(blocks, from, to) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return {total:0, longest:0};
  const ranges = blocks.filter(b => Number.isFinite(b.start) && Number.isFinite(b.end))
    .map(b => [Math.max(from,b.start), Math.min(to,b.end)])
    .filter(([a,b]) => a < b).sort((a,b) => a[0]-b[0]);
  let cursor=from, total=0, longest=0;
  for (const [a,b] of ranges) {
    const gap=Math.max(0,a-cursor);
    total+=gap; longest=Math.max(longest,gap); cursor=Math.max(cursor,b);
  }
  const tail=Math.max(0,to-cursor);
  return {total:total+tail,longest:Math.max(longest,tail)};
}

// Un compromiso copiado al calendario y a misiones no debe bloquear dos veces la misma hora.
function forecastCommitments(date) {
  const plan=s.plans?.[date];
  const manual=s.tasks.filter(t => t.date===date && t.kind==='fixed' && !t.done && !t.outing &&
    !isAutoWork(t) && !plan?.items.some(i=>i.taskId===t.id && i.status==='skipped'))
    .map(t=>({name:t.name,start:t.at,end:t.at+t.mins,taskId:t.id,work:isWorkMeeting(t),
      key:'manual:'+t.id}));
  const calendar=googleBlocks(date).map(e=>({...e,work:googleIsWork(e),
    key:googleOutingKey(e),preferenceKey:googleOutingPreferenceKey(e),sourceDate:date}));
  const unique=new Map();
  for (const b of [...manual,...calendar]) {
    if (!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.end<=b.start) continue;
    const signature=JSON.stringify([String(b.name).trim().toLowerCase(),b.start,b.end]);
    if (!unique.has(signature)) unique.set(signature,b);
    else if (b.work) unique.set(signature,{...unique.get(signature),work:true});
  }
  return [...unique.values()];
}

function forecastObligationWarnings({date,blocks,needs,from,to}) {
  const warnings=[];
  const timed=blocks.filter(b=>!b.allDay);
  for (let i=0;i<timed.length;i++) for (let j=i+1;j<timed.length;j++) {
    const a=timed[i],b=timed[j];
    if (a.start<b.end && b.start<a.end)
      warnings.push({date,name:a.name+' y '+b.name,
        reason:'Los dos compromisos coinciden.',
        suggestion:'Revisa cuál puede cambiar de hora antes de ese día.',
        taskId:a.taskId||b.taskId});
  }
  for (const n of needs) {
    const capacity=forecastFreeCapacity(blocks,Math.max(from,n.from),Math.min(to,n.to));
    const available=n.split?capacity.total:capacity.longest;
    if (n.minutes>available)
      warnings.push({date,name:n.name,reason:'Los compromisos conocidos no dejan espacio suficiente en la franja prevista.',
        suggestion:n.suggestion,taskId:n.taskId});
  }
  // El margen total también puede resultar insuficiente aunque cada necesidad quepa por separado.
  const basic=needs.filter(n=>n.group==='basic');
  if(basic.length>1 && basic.every(n=>n.minutes<=forecastFreeCapacity(blocks,Math.max(from,n.from),Math.min(to,n.to)).longest)) {
    const required=basic.reduce((sum,n)=>sum+n.minutes,0);
    if(required>forecastFreeCapacity(blocks,from,to).total)
      warnings.push({date,name:'Necesidades básicas y cuidados',reason:'El margen conjunto no cubre todas las necesidades previstas.',
        suggestion:'Revisa los compromisos para proteger tiempo de comida, higiene y cuidados.'});
  }
  return warnings;
}

function forecastPendingTask(task,date) {
  if (!task||task.done||task.doneDate) return false;
  return !s.plans?.[date]?.items.some(i=>i.taskId===task.id && ['done','skipped'].includes(i.status));
}

function futureForecastDay(date, includeWorkTarget = true) {
  const prefs=dayPreferences(date);
  const from=parseClock(prefs.wake), to=parseClock(prefs.end);
  if (!Number.isFinite(from)||!Number.isFinite(to)||to<=from) return null;
  const blocks=forecastCommitments(date);
  let cutoff=homeTravelCutoff(date);
  // Solo trayectos ya configurados, incluida una salida que comienza la víspera.
  for (const offset of [0,1]) {
    const source=datePlus(date,offset);
    for(const event of forecastCommitments(source)) {
      if(event.work||event.allDay||!travelType(event.name)) continue;
      const lead=outingLeadMinutes(outingPreferences({...event,sourceDate:source}));
      const end=event.start+offset*1440;
      const start=end-lead;
      if(['Valladolid','Mataró'].includes(prefs.context) && start<1440 &&
        travelDestinationContext({...event,sourceDate:source})!==prefs.context)
        cutoff=Math.min(cutoff??Infinity,Math.max(0,start));
      if(lead>0&&start<1440&&end>0)
        blocks.push({name:'Trayecto y margen · '+event.name,start:Math.max(0,start),end:Math.min(1440,end),work:false});
    }
  }
  const needs=[];
  const knownTasks=s.tasks.filter(t=>t.date===date);
  const uncertain=travelLocationInference(date)?.uncertain &&
    !s.dayPreferences?.[date]?.contextConfirmed && !s.logs?.[date]?.morning?.context;
  const routineEnabled=routineConfig().enabled;
  // Los cuidados de animales se comprueban en su franja habitual, sin presuponer cuidador.
  for (const [key,name,cat,minutes,a,b] of routineTemplates(date,prefs)) {
    const pet=key.startsWith('pet');
    if (pet && uncertain) continue;
    if (!pet && (!routineEnabled || !['breakfast','prebreakfast','postbreakfast','lunch','dinner','morning','night','teeth','shower'].includes(key))) continue;
    const rid='routine:'+date+':'+key;
    const task=knownTasks.find(t=>t.routineKey===rid);
    if ((task&&!forecastPendingTask(task,date))||(!pet&&s.routineOmissions?.includes(rid))) continue;
    // Horarios de comida y aseo flexibles: solo avisar si ni siquiera cabe en toda la jornada.
    const start=pet?(task?.from??a):from;
    const end=pet?Math.min(task?.to??b,cutoff??Infinity):to;
    needs.push({name:task?.name||name,minutes:task?.mins??minutes,from:start,to:end,
      group:'basic',taskId:task?.id,suggestion:pet?'Organiza una hora alternativa o confirma quién se encargará del cuidado.':
        'Revisa los compromisos de ese día para reservar tiempo para esta necesidad básica.'});
  }
  // Solo obligaciones explícitas o atención de una colada activa con límite conocido.
  for (const t of knownTasks) {
    if (!forecastPendingTask(t,date)||t.kind==='fixed'||t.routineKey||t.autoGap||t.packingFor||t.departureHomeFor) continue;
    const explicit=!t.optionalKey && (t.priority||t.keepDate);
    const attention=t.laundryFollowup && !uncertain && t.optionalContext===prefs.context && Number.isFinite(t.to);
    if (!explicit&&!attention) continue;
    needs.push({name:t.name,minutes:t.mins,from:t.from??from,to:attention?Math.min(t.to,cutoff??Infinity):t.to??to,taskId:t.id,
      suggestion:attention?'Busca una franja de atención o confirma quién puede encargarse de la colada.':
        'Revisa la fecha o la duración de esta obligación; no se cambiará automáticamente.'});
  }
  // Detectar también viajes manuales que aún no tienen una jornada generada.
  const next=datePlus(date,1);
  const trips=forecastCommitments(next).filter(e=>!e.work&&!e.allDay&&travelType(e.name));
  if (trips.length) {
    const leave=Math.min(...trips.map(e=>e.start-outingLeadMinutes(outingPreferences({...e,sourceDate:next}))));
    const deadline=Math.min(to,leave<0?1440+leave:1440);
    const pack=knownTasks.find(t=>t.packingFor===next||t.optionalKey==='preparar-la-maleta'||
      String(t.name).trim().toLowerCase()==='preparar la maleta');
    const prep=[];
    if (!pack||forecastPendingTask(pack,date)) prep.push(pack?.mins??s.activityPrefs?.['preparar-la-maleta']?.mins??20);
    if (prefs.context==='Valladolid'&&!uncertain) for (const [key,name,,minutes] of departureHomeActivities) {
      const t=knownTasks.find(t=>departureHomeKey(t)===key||String(t.name).trim().toLowerCase()===name.toLowerCase());
      if (!t||forecastPendingTask(t,date)) prep.push(t?.mins??s.activityPrefs?.[key]?.mins??minutes);
    }
    const minutes=prep.reduce((a,b)=>a+Math.max(0,Number(b)||0),0);
    if (minutes) needs.push({name:'Preparativos del viaje del '+spanishDate(next),minutes,from,to:deadline,split:true,
      suggestion:'Revisa qué preparativos podrías adelantar o delegar; confirma cualquier cambio.'});
    // Aunque exista margen total, ninguna tarea indivisible puede superar el mayor hueco.
    const longest=forecastFreeCapacity(blocks,from,deadline).longest;
    if (minutes<=forecastFreeCapacity(blocks,from,deadline).total && prep.some(m=>m>longest))
      needs.push({name:'Preparativos del viaje del '+spanishDate(next),minutes:Math.max(...prep),from,to:deadline,
        suggestion:'Busca un hueco seguido para preparar el viaje o reparte los preparativos antes de la salida.'});
  }
  return {date,from,to,blocks,needs,workTarget:includeWorkTarget ? workTarget(date) : 0};
}

function futureForecastRisks(today) {
  const days=[];
  for(let offset=1;offset<=FUTURE_FORECAST_DAYS;offset++){
    const projected=futureForecastDay(datePlus(today,offset));
    if(projected) days.push(projected);
  }
  const warnings=days.flatMap(forecastObligationWarnings);
  // Capacidad laboral optimista: permite recuperar horas dentro del horizonte en días laborables,
  // cuenta reuniones de trabajo como capacidad y no resta descansos aún desconocidos.
  let target=0, capacity=0;
  for(const d of days) if(d.workTarget>0) {
    target+=d.workTarget;
    capacity+=forecastFreeCapacity(d.blocks.filter(b=>!b.work),d.from,d.to).total;
  }
  if(days.length===FUTURE_FORECAST_DAYS && target>capacity)
    warnings.push({date:days.at(-1).date,name:'Trabajo previsto de los próximos siete días',
      reason:'Ni siquiera el margen conjunto alcanza el objetivo laboral configurado ('+durationText(target-capacity)+' de diferencia).',
      suggestion:'Revisa los compromisos y la distribución de las horas de trabajo antes de confirmar cambios.'});
  return warnings;
}

function futureForecastPanel(date) {
  if(date!==day()) return '';
  const risks=futureForecastRisks(date);
  if(!risks.length) return '';
  const rows=risks.map(r=>'<div class="row"><div class="grow"><strong>'+esc(r.name)+'</strong><small>'+
    esc(spanishDate(r.date))+'</small><p>'+esc(r.reason)+'</p><p><strong>Sugerencia:</strong> '+esc(r.suggestion)+'</p>'+
    (r.taskId?'<button data-action="task-edit" data-id="'+esc(r.taskId)+'">Revisar actividad</button>':'')+
    '</div></div>').join('');
  return '<section class="notice load-warning" aria-label="Riesgos próximos siete días"><strong>⚠️ Próximos 7 días</strong>'+
    '<p>Previsión según los compromisos y preferencias conocidos; no modifica tu planificación.</p>'+rows+'</section>';
}
