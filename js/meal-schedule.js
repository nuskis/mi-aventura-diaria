'use strict';

const mealRoutineKeys = { before: 'prebreakfast', after: 'postbreakfast', breakfast: 'breakfast',
  lunch: 'lunch', dinner: 'dinner' };
const extraMealWindows = { brunch: [600, 750], snack: [990, 1140] };
const noCookRecipes = new Set([
  'Café con leche y medio plátano', 'Manzana y frutos secos', 'Yogur con fresas',
  'Yogur con manzana y avena', 'Yogur con piña',
]);

// Intervalos de viaje conocidos, incluida la salida hacia la terminal y las conexiones.
function travelMealBlocks(date) {
  if(typeof outingSources!=='function'||typeof travelType!=='function')return [];
  const blocks=[];
  for(const offset of [-1,0,1]){
    const sourceDate=datePlus(date,offset);
    for(const event of outingSources(s.plans?.[sourceDate]||{items:[]},sourceDate)){
      if(!travelType(event.name))continue;
      const settings=outingPreferences(event);
      const start=Math.max(0,event.start-outingLeadMinutes(settings)+offset*1440);
      const end=Math.min(1440,event.end+(settings.return||0)+offset*1440);
      if(end>start)blocks.push([start,end]);
    }
  }
  return blocks.sort((a,b)=>a[0]-b[0]).reduce((merged,block)=>{
    const last=merged.at(-1);
    if(last&&block[0]<=last[1])last[1]=Math.max(last[1],block[1]);
    else merged.push(block.slice());
    return merged;
  },[]);
}
function travelMealGap(from,to,duration,blocks) {
  let at=from;
  for(const [a,b] of blocks)if(at<b&&at+duration>a)at=b;
  return at+duration<=to?at:null;
}
function adaptTravelMealWindow(item,task,moment,recipe,plan,blocks) {
  // Las comidas ligadas al entrenamiento conservan sus dependencias normales.
  if(!['breakfast','brunch','lunch','snack','dinner'].includes(moment)||
    task.kind!=='window'||task.continuation||task.keepDate&&task.manualMinutes)return;
  if(!Number.isFinite(task.from)||!Number.isFinite(task.to))return;
  item.from=task.from;item.to=task.to;
  if(!recipe||!blocks.some(([a,b])=>a<task.to&&b>task.from))return;
  const minutes=item.duration+(noCookRecipes.has(recipe[0])?0:recipe[2]);
  if(travelMealGap(Math.max(plan.start,task.from),Math.min(plan.end,task.to),minutes,blocks)!==null)return;
  // Se amplía la ventana hasta una hora por cada lado, no se cambian recetas ni raciones.
  item.from=Math.max(plan.start,task.from-60);
  item.to=Math.min(plan.end,task.to+60);
}
function fitTravelMealPacking(plan,date,start) {
  const blocks=travelMealBlocks(date);
  if(!blocks.length)return;
  const tasks=new Map(s.tasks.map(task=>[task.id,task]));
  for(const meal of plan.items.slice()){
    const task=tasks.get(meal.taskId);
    if(!task||!meal.mealRecipe||meal.status!=='pending'||meal.run||!meal.unscheduled||
      task.continuation||task.manualMinutes||!Number.isFinite(task.from)||!Number.isFinite(task.to))continue;
    const moment=task.mealMoment||task.routineKey?.split(':').at(-1);
    if(!['breakfast','brunch','lunch','snack','dinner'].includes(moment))continue;
    const relevant=blocks.filter(([a,b])=>a<task.to&&b>task.from);
    if(!relevant.length)continue;
    const departure=relevant[0][0];
    const recipe=typeof findRecipeByTitle==='function'?findRecipeByTitle(meal.mealRecipe):null;
    if(!recipe)continue;
    let prep=s.tasks.find(t=>t.date===date&&t.mealPreparationFor===task.id);
    let entry=prep&&plan.items.find(i=>i.taskId===prep.id);
    if(prep?.done||entry?.status==='done'){
      meal.travelMealNotice='Comida preparada. Llévala solo si puedes conservarla adecuadamente y come cuando sea posible.';
      continue;
    }
    if(entry&&(entry.run||entry.status!=='pending'||entry.deferUntil||entry.actualSteps?.length||
      entry.actualPauses?.length||prep.continuation||prep.manualMinutes))continue;
    const duration=(noCookRecipes.has(recipe[0])?0:recipe[2])+5;
    const occupied=[...blocks,...googleBlocks(date).map(e=>[e.start,e.end]),
      ...plan.items.filter(i=>i!==entry&&!i.unscheduled&&i.status!=='skipped').map(i=>[i.start,i.end]),
      ...treadmillReservedBlocks(plan).map(e=>[e.start,e.end]),
      ...laundryAttentionBlocks(plan,date).map(e=>[e.start,e.end]),
      ...Object.keys(s.restSlots||{}).filter(key=>key.startsWith(date+':')&&s.restSlots[key])
        .map(key=>key.split(':').slice(1).map(Number))]
      .filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a).sort((a,b)=>a[0]-b[0]);
    const earliest=Math.max(plan.start,start,date===day()?nowMinutes():0);
    // Buscar el hueco más tardío anterior a la salida, sin invadir el trabajo protegido.
    let at=null;
    for(let candidate=Math.min(departure,plan.end)-duration;candidate>=earliest;candidate--){
      if(occupied.some(([a,b])=>candidate<b&&candidate+duration>a))continue;
      if(protectedWorkGap(plan,date,candidate,candidate+duration)>candidate)continue;
      at=candidate;break;
    }
    if(at===null){
      meal.travelMealNotice='No queda hueco para preparar esta comida antes del viaje. Revisa una alternativa adecuada del menú.';
      continue;
    }
    if(!prep){
      prep={id:uid(),date,name:'Preparar · '+recipe[0],cat:'Salud',kind:'window',from:0,to:departure,
        mins:duration,keepDate:true,priority:false,done:false,mealPreparationFor:task.id};
      s.tasks.push(prep);
    }
    if(!entry){entry=planItem(prep);plan.items.push(entry);}
    Object.assign(prep,{mins:duration,to:departure});
    Object.assign(entry,{name:'Preparar para llevar · '+recipe[0],duration,to:departure,start:at,end:at+duration,unscheduled:false,
      travelMealNotice:'Preparar para llevar. Comprueba que puedes conservar los alimentos de forma segura durante el viaje.'});
    meal.name=task.name+' · '+recipe[0]+' · Para llevar';
    meal.travelMealNotice='Para llevar: comer cuando sea posible durante el viaje. No se reserva una hora ficticia dentro del transporte.';
  }
}

// Recupera comidas principales después de colocar sus necesidades básicas y antes del trabajo.
// Mantiene la duración de la receta y permite separar preparación y consumo si hace falta.
function recoverMainMeals(plan,date,start) {
  if(typeof lightTravelDay==='function'&&lightTravelDay(date))return;
  const tasks=new Map(s.tasks.map(t=>[t.id,t]));
  const keyOf=item=>tasks.get(item.taskId)?.routineKey?.split(':').at(-1);
  const immutable=(item,task)=>item.status!=='pending'||item.run||item.kind!=='window'||
    task?.continuation||task?.manualMinutes||task?.keepDate&&task?.priority||
    item.actualSteps?.length||item.actualPauses?.length;
  const lower=Math.max(start,plan.start,date===day()?nowMinutes():0);
  for(const key of ['lunch','dinner']){
    const meal=plan.items.find(i=>keyOf(i)===key);
    if(!meal||immutable(meal,tasks.get(meal.taskId)))continue;
    delete meal.mealTimeNotice;
    if(!meal.unscheduled)continue;
    const prep=plan.items.find(i=>tasks.get(i.taskId)?.mealPreparationFor===meal.taskId);
    if(prep&&prep.status!=='done'&&immutable(prep,tasks.get(prep.taskId)))continue;
    const duration=prep?.status==='pending'?prep.duration:0;
    const dep=activityDependencies(plan,meal,date);
    if(dep.blocked)continue;
    const preceding=plan.items.filter(i=>['breakfast','postbreakfast',...(key==='dinner'?['lunch']:[])].includes(keyOf(i))&&
      !i.unscheduled&&i.status!=='skipped').map(i=>i.end);
    const from=Math.max(lower,meal.from-60,meal.deferUntil||0,dep.earliest,prep?.status==='done'?prep.end:0,...preceding);
    const to=Math.min(plan.end,meal.to+60,typeof poleTaskBounds==='function'?poleTaskBounds(tasks.get(meal.taskId),date).latest??plan.end:plan.end);
    const occupied=[...googleBlocks(date).map(e=>[e.start,e.end]),
      ...plan.items.filter(i=>i!==meal&&i!==prep&&!i.unscheduled&&i.status!=='skipped'&&!(i.status==='pending'&&!i.run&&isAutoWork(tasks.get(i.taskId)))).map(i=>[i.start,i.end]),
      ...Object.keys(s.restSlots||{}).filter(k=>k.startsWith(date+':')&&s.restSlots[k]).map(k=>k.split(':').slice(1).map(Number))]
      .filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a);
    occupied.push(...laundryAttentionBlocks(plan,date,occupied).map(e=>[e.start,e.end]));
    const free=(a,b)=>!occupied.some(([x,y])=>a<y&&b>x);
    // Primero, mantener el horario habitual; después, el hueco más cercano.
    const options=[];
    for(let at=from;at+meal.duration<=to;at++){
      if(!free(at,at+meal.duration))continue;
      let prepare=at-duration;
      if(duration){
        const earliest=Math.max(lower,prep.deferUntil||0,prep.from||0,dep.earliest,at-180);
        while(prepare>=earliest&&!free(prepare,prepare+duration))prepare--;
        if(prepare<earliest)continue;
      }
      const distance=Math.max(0,meal.from-at,at+meal.duration-meal.to);
      options.push({at,prepare,distance});
    }
    const selected=options.sort((a,b)=>a.distance-b.distance||a.at-b.at||b.prepare-a.prepare)[0];
    if(!selected)continue;
    Object.assign(meal,{start:selected.at,end:selected.at+meal.duration,unscheduled:false});
    if(duration)Object.assign(prep,{start:selected.prepare,end:selected.prepare+duration,unscheduled:false});
    meal.mealTimeNotice=selected.distance?'Horario adaptado por falta de hueco habitual.':'Comida recuperada en su horario habitual.';
    if(duration&&selected.prepare+duration<selected.at)
      meal.mealTimeNotice+=' Preparación anticipada: conserva y recalienta los alimentos de forma segura si corresponde.';
  }
}

function scheduledMealProposal(date) {
  return proposedMealPlan().find((entry) => entry.date === date);
}

function mealScheduleSignature(proposal) {
  return JSON.stringify(proposal?.meals.map(({ moment, selected }) => [moment, selected?.recipe[0]]) || []);
}

function refreshVisibleMealSchedule(date) {
  const proposal = scheduledMealProposal(date);
  const old = s.plans?.[date];
  if (!old && (!proposal || (date === day() && !s.logs[date]?.morning &&
      !s.mealPlan && s.mealPlanLength === undefined && s.mealPlanSeed === undefined))) return;
  const signature = mealScheduleSignature(proposal);
  if ((old?.mealSignature ?? '[]') === signature) return;
  if (old) reschedule(old, date === day() ? nowMinutes() : old.start, date, false);
  else {
    const preferences = dayPreferences(date);
    const start = date === day() ? nowMinutes() : parseClock(preferences.wake);
    const end = parseClock(preferences.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
    buildDay(date, start, end, preferences);
  }
  queueSync();
}

function syncMealSchedule(plan, date, proposal) {
  // Una propuesta ausente también es un resultado válido de la consulta.
  if (arguments.length < 3) proposal = scheduledMealProposal(date);
  plan.mealSignature = mealScheduleSignature(proposal);
  const wanted = new Map((proposal?.meals || []).map(({ moment, selected }) => [moment, selected?.recipe]));
  const targets = new Map();
  const travelBlocks=travelMealBlocks(date);
  for (const [moment, key] of Object.entries(mealRoutineKeys)) {
    const task = s.tasks.find((entry) => entry.routineKey === 'routine:' + date + ':' + key);
    if (task) targets.set(moment, task);
  }
  // Una preferencia de menú puede diferir del entreno fijado en agenda.
  if (wanted.get('breakfast') && !targets.has('breakfast') && targets.has('after'))
    wanted.set('after', wanted.get('breakfast'));
  if (!wanted.has('breakfast') && targets.has('breakfast'))
    wanted.set('breakfast', wanted.get('after'));

  const keep = new Set();
  for (const [moment, window] of Object.entries(extraMealWindows)) {
    const recipe = wanted.get(moment);
    let task = s.tasks.find((entry) => entry.date === date && entry.mealMoment === moment);
    if (!recipe || (!task && date === day() && nowMinutes() + 10 > window[1])) continue;
    if (!task) {
      task = { id: uid(), date, name: moment === 'brunch' ? 'Almuerzo' : 'Merienda', cat: 'Salud',
        kind: 'window', from: window[0], to: window[1], mins: 10, keepDate: true,
        priority: false, done: false, mealMoment: moment };
      s.tasks.push(task);
      plan.items.push(planItem(task));
    }
    keep.add(task.id);
    targets.set(moment, task);
  }

  for (const [moment, task] of targets) {
    const item = plan.items.find((entry) => entry.taskId === task.id);
    if (!item || item.status !== 'pending') continue;
    let prep = s.tasks.find((entry) => entry.date === date && entry.mealPreparationFor === task.id);
    let prepItem = prep && plan.items.find((entry) => entry.taskId === prep.id);
    const lockedPrep = prepItem && (prepItem.run || prepItem.status === 'done' || prep.continuation);
    if (item.run || task.continuation || lockedPrep) {
      if (prep) keep.add(prep.id);
      if (item.mealRecipe && !item.name?.startsWith('Desayuno · ')) item.name = task.name + ' · ' + item.mealRecipe;
      continue;
    }
    const recipe = wanted.get(moment);
    delete item.travelMealNotice;
    adaptTravelMealWindow(item,task,moment,recipe,plan,travelBlocks);
    if(prepItem)delete prepItem.travelMealNotice;
    const recipeName = recipe?.[0];
    item.name = recipeName ? task.name + ' · ' + recipeName : task.name;
    item.mealRecipe = recipeName;
    if (!recipeName || noCookRecipes.has(recipeName)) continue;
    const minutes = recipe[2];
    const label = 'Preparar · ' + recipeName;
    if (!prep) {
      prep = { id: uid(), date, name: label, cat: 'Salud', kind: 'window', from: 0, to: task.to,
        mins: minutes, keepDate: true, priority: false, done: false, mealPreparationFor: task.id };
      s.tasks.push(prep);
    }
    if (!prepItem && !prep.done) {
      prepItem = planItem(prep);
      plan.items.push(prepItem);
    }
    if (prepItem?.status === 'pending') {
      Object.assign(prep, { name: label, mins: minutes, to: task.to });
      Object.assign(prepItem, { name: label, duration: minutes, to: task.to });
    }
    keep.add(prep.id);
  }

  const redundant = new Set(plan.items.filter((item) => item.status === 'pending' && !item.run)
    .map((item) => s.tasks.find((task) => task.id === item.taskId))
    .filter((task) => task?.date === date && (task.mealMoment || task.mealPreparationFor) &&
      !task.continuation && !keep.has(task.id)).map(({ id }) => id));
  plan.items = plan.items.filter((item) => !redundant.has(item.taskId));
  s.tasks = s.tasks.filter((task) => !redundant.has(task.id));
}

function scheduledMealIngredients(item) {
  const preparationTitle=item.name?.match(/^Preparar(?: para llevar)? · (.+)$/)?.[1];
  const preparing = preparationTitle && s.tasks.some((task) => task.id === item.taskId && task.mealPreparationFor);
  const title = item.mealRecipe || (preparing ? preparationTitle : '');
  const message=item.travelMealNotice||item.mealTimeNotice;
  const notice=message?'<p class="notice">⚠️ '+esc(message)+'</p>':'';
  if (!title) return notice;
  const recipe = findRecipeByTitle(title);
  if (!recipe) return notice;
  return notice+recipeDetails(recipe, 'meal-ingredients', 'Ingredientes');
}
