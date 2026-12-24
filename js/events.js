'use strict';

let agendaCompact = false;

// Solo durante esta sesión de la pestaña. No reabrir Dinero automáticamente.
const lastSectionByGroup = new Map();

function openTodayPlan() {
  const details = $('today-plan');
  if (details) {
    details.open = true;
    populateTodayPlan(details);
  }
  return details;
}

function prepareDayError(form, field, message) {
  const input = form.elements.namedItem(field);
  const error = form.querySelector('#prepare-day-error');
  error.textContent = '⚠️ ' + message;
  input.after(error);
  error.hidden = false;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', error.id);
  input.focus();
}

// Eventos de interfaz e inicialización.
document.addEventListener('submit', (e) => {
  let f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  if (f.dataset.form === 'weekly-recipe-plan') {
    addWeeklyRecipeToMenu(f, new FormData(f).get('date'));
    return;
  }
  if (f.dataset.form === 'food-quick-add') {
    const home=foodHome(day());
    if(registerAvailableFoods(home,new FormData(f).getAll('food')))save();
    reopenInventory();
    return;
  }
  if(f.dataset.form==='food-review'){
    const values=new FormData(f);
    if(values.get('home')!==foodHome(day()))return;
    const decisions=new Map([...values].filter(([key,value])=>key.startsWith('review:')&&value)
      .map(([key,value])=>[key.slice(7),value]));
    if(reviewFoodNeeds(day(),decisions))save();
    document.querySelector('[data-food-review]')?.setAttribute('open','');
    return;
  }
  if (f.dataset.form === 'meal-plan-shopping') {
    addMealPlanShopping(f);
    return;
  }
  if (f.dataset.form === 'recipe-ingredients') {
    addRecipeIngredients(f);
    return;
  }
  let v = Object.fromEntries(new FormData(f)),
    name = (v.name || '').trim(),
    id = uid();
  switch (f.dataset.form) {
    case 'food-custom-add':
      if(!registerAvailableFoods(foodHome(day()),[name])){alert('⚠️ El alimento ya está registrado o no es válido.');return;}
      save();reopenInventory();return;
    case 'food-product-edit':
    case 'food-lot-edit': {
      if(v.home!==foodHome(day())){alert('⚠️ La vivienda ha cambiado. Abre de nuevo la despensa.');return;}
      const success=f.dataset.form==='food-product-edit'?updateInventoryProduct(v.home,v.product,v.tracking,v.availability,v.quantityConfirmed==='on'):saveInventoryLot(v.home,v.product,v);
      if(!success){alert('⚠️ Revisa los datos de existencias.');return;}
      $('food-editor')?.close();save();reopenInventory();return;
    }
    case 'food-format':
      if(v.home!==shoppingHome(day())||!saveFoodFormat(v.home,v.product,v)){alert('⚠️ Revisa el formato de compra.');return;}
      $('food-format-editor')?.close();save();return;
    case 'food-portions': {
      const meal=s.tasks.find(row=>row.id===f.dataset.id);
      const count=e.submitter?.value==="leftovers"?0:Number(v.count);
      if(!meal||meal.foodReceipt||!Number.isSafeInteger(count)||count<0)return;
      meal.foodPortions={title:f.dataset.title,count};
      save();return;
    }
    case 'checkout': submitCheckout(f,v);return;
    case 'shopping-product':
      if (!addShoppingProduct(name)) return;
      break;
    case 'shopping-plan': {
      const error = f.querySelector('[data-shopping-error]');
      let reason = 'Revisa las duraciones y el horario de apertura y cierre.';
      const item = scheduleShopping(day(), v, message => { reason = message; });
      if (!item) {
        error.textContent = '⚠️ ' + reason;
        error.hidden = false;
        return;
      }
      document.getElementById('shopping-editor')?.close();
      if (item.unscheduled) alert('⚠️ No hay hueco. La compra queda pendiente en la agenda de hoy.');
      break;
    }
    case 'today-add-task': {
      const choice = e.submitter?.value;
      if (!choice) return;
      const item = addTaskToToday(choice, !!v.priority);
      if (!item) {
        alert('⚠️ Esta tarea ya está programada o no está disponible.');
        return;
      }
      document.getElementById('today-task-picker')?.close();
      if (item.unscheduled) alert('⚠️ La tarea queda en la Agenda de hoy porque no hay hueco.');
      break;
    }
    case 'activity-progress': {
      const plan = getPlan();
      const item = plan?.items.find((entry) => entry.id === f.dataset.id);
      if (planDate() !== day() || !item || !saveContinuation(plan, item, day(), parseMissionDuration(v.minutes), v.after)) {
        alert('⚠️ Revisa los minutos y la actividad que debe terminar primero.');
        return;
      }
      document.getElementById('continuation-editor')?.close();
      reschedule(plan, planNow());
      break;
    }
    case 'outing-edit': {
      if (planDate() < day()) return;
      const event = findOutingEvent(f.dataset.id, f.dataset.date || planDate());
      const d = event?.sourceDate;
      const p = s.plans?.[d];
      if (!event) return;
      const travel = travelType(event.name);
      const numeric = (key) => parseMissionDuration(v[key]);
      const validMinutes = (minutes) => Number.isInteger(minutes) && minutes >= 0 && minutes <= 360;
      let settings;
      if (travel) {
        const origin = v.origin?.trim();
        const terminal = v.terminal?.trim();
        const outbound = numeric('outbound');
        const arrivalMargin = numeric('arrivalMargin');
        const connection=railLinks(p||{items:[]},d).has(event.key);
        const onward=v.return==null?undefined:numeric('return');
        if(onward!==undefined&&!validMinutes(onward))return;
        if (!origin || !terminal || origin.length > 120 || terminal.length > 120 ||
            !v.arrivalMargin || !validMinutes(arrivalMargin) || !validMinutes(outbound) || (!connection && outbound === 0)) return;
        const destinationContext = ['Valladolid','Mataró','De viaje','Otro'].includes(v.destinationContext)
          ? v.destinationContext : '';
        settings = { type: 'none', outbound, return:onward, travel: { origin, terminal, arrivalMargin, destinationContext } };
      } else {
        const durations = ['shower', 'outbound', 'return'].map(numeric);
        if (!['none', 'basic', 'full'].includes(v.type) || !durations.every(validMinutes)) return;
        const [shower, outbound, returnMinutes] = durations;
        settings = { type: v.type, reusePreparation: !!v.reusePreparation, shower, outbound, return: returnMinutes };
      }
      (s.outingPreferences ??= {})[event.preferenceKey || event.key] = settings;
      if (d < day()) {
        const current = getPlan();
        if (current) reschedule(current, planNow(), planDate());
      } else if (p) reschedule(p, d === day() ? nowMinutes() : p.start, d);
      else {
        const preferences = dayPreferences(d);
        buildDay(d, parseClock(preferences.wake), parseClock(preferences.end), preferences);
      }
      document.getElementById('outing-editor')?.close();
      break;
    }
    case 'work-day-adjust': {
      if(!s.weeklyWorkEnabled)return;
      const d=f.dataset.date, manual=Number(v.manual);
      if(v.manual===''||!updateWorkDayCorrection(d,manual)){alert('Revisa los minutos de ajuste.');return;}
      if(workDayCorrection(d).zeroed)updateWorkDayCorrection(d,manual,Math.max(0,workBaseMinutes(d)-workActualOn(d)),true);
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'work-week-adjust': {
      if(!s.weeklyWorkEnabled||v.reduction===''||!updateWorkWeekCorrection(day(),Number(v.reduction))){alert('Revisa el ajuste de retraso semanal.');return;}
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'alarm-config':
      s.alarmSettings = { finish: true, start: false, calendar: false };
      break;
    case 'ritual':
      if (!saveRitual(f, v)) return;
      save();
      requestAnimationFrame(() => openTodayPlan()?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
      return;
    case 'prepare-day': {
      let d = planDate();
      if (d <= day()) {
        alert('Selecciona una fecha futura.');
        return;
      }
      const oldError = f.querySelector('[aria-invalid="true"]');
      oldError?.removeAttribute('aria-invalid');
      oldError?.removeAttribute('aria-describedby');
      f.querySelector('#prepare-day-error').hidden = true;
      const a = parseClock(v.wake), b = parseClock(v.end);
      const ws = parseClock(v.workStart), we = parseClock(v.workEnd);
      const checks = [
        ['context', ['Valladolid','Mataró','De viaje','Otro'].includes(v.context), 'Confirma tu ubicación.'],
        ['wake', Number.isFinite(a), 'Indica la hora de levantarte.'],
        ['end', Number.isFinite(b), 'Indica la hora de fin del día.'],
        ['end', b > a, 'Fin del día debe ser posterior a Levantarme (' + v.wake + ').'],
      ];
      if (v.workToday) checks.push(
        ['workStart', Number.isFinite(ws), 'Indica la hora de inicio laboral.'],
        ['workEnd', Number.isFinite(we), 'Indica la hora de fin laboral.'],
        ['workEnd', we > ws, 'Fin laboral debe ser posterior a Inicio laboral (' + v.workStart + ').'],
      );
      const gymSettings = dayPreferences(d);
      const gm = Number(v.gymMins);
      const gymDurations = [
        ['gymOut', 'Ida', 180], ['gymBack', 'Vuelta', 180],
        ['gymDress', 'Vestirme y preparar bolsa', 120], ['gymAfter', 'Ducha y cambiarme', 120],
      ];
      for (const [field, label, max] of gymDurations) {
        const duration = parseMissionDuration(v[field]);
        const valid = Number.isFinite(duration) && duration <= max;
        if (v.training !== 'Hoy descanso') checks.push(
          [field, valid, label + ' debe estar entre 00:00 y ' + durationText(max) + ' (horas:minutos).'],
        );
        if (valid) gymSettings[field] = duration;
      }
      let gymIssue = '';
      if (v.training !== 'Hoy descanso') {
        checks.push(
          ['gymFrom', Number.isFinite(parseClock(v.gymFrom)), 'Indica la hora de inicio de la franja de gimnasio.'],
          ['gymTo', Number.isFinite(parseClock(v.gymTo)), 'Indica la hora de fin de la franja de gimnasio.'],
          ['gymMins', Number.isInteger(gm) && gm > 0, 'Elige una duración de entrenamiento mayor de 00:00.'],
        );
        gymIssue = gymTrainingWindowIssue(v.gymFrom, v.gymTo, gm);
        if (v.training === 'Sí') checks.push(['gymTo', !gymIssue, gymIssue]);
      }
      const invalid = checks.find(([, valid]) => !valid);
      if (invalid) {
        prepareDayError(f, invalid[0], invalid[2]);
        return;
      }
      let previous = JSON.stringify(s);
      let l = {
        context: v.context,
        training: v.training,
        workToday: !!v.workToday,
        workStart: v.workStart,
        workEnd: v.workEnd,
        wake: v.wake,
        end: v.end,
        gymSettingsContext: v.context,
        gymFrom: v.gymFrom,
        gymTo: v.gymTo,
        gymMins: gm,
        gymOut: gymSettings.gymOut,
        gymBack: gymSettings.gymBack,
        gymDress: gymSettings.gymDress,
        gymAfter: gymSettings.gymAfter,
        priorities: new FormData(f).getAll('priorityArea'),
      };
      (s.dayPreferences ??= {})[d] = l;
      if (s.plans?.[d]) delete s.plans[d].gymAfternoon;
      if (l.training === 'Sí' && s.routineOmissions)
        s.routineOmissions = s.routineOmissions.filter((x) => x !== 'routine:' + d + ':gym');
      try {
        buildDay(d, a, b, dayPreferences(d));
        let gym = s.plans[d].items.find(
          (i) => s.tasks.find((t) => t.id === i.taskId)?.routineKey === 'routine:' + d + ':gym'
        );
        let result = 'Preferencias guardadas.';
        if (gym && !gym.unscheduled)
          result = 'Gimnasio con desplazamientos: ' + clock(gym.start) + '–' + clock(gym.end) + '.';
        else if (gym?.unscheduled)
          result = '⚠️ Gimnasio sin programar. ' + gymWindowExplanation(s.plans[d], d, gym);
        else if (gymIssue)
          result = '⚠️ Gimnasio sin programar. ' + gymIssue;
        else if (l.training === 'Sí')
          result = '⚠️ No se ha generado una actividad de gimnasio para esta fecha.';
        preparedNotice[d] = 'Jornada preparada. ' + result;
        save();
        requestAnimationFrame(() => {
          let el = document.querySelector('[data-form="prepare-day"]')?.closest('details');
          if (el) el.open = false;
          document
            .getElementById('prepared-day-notice')
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
      } catch (err) {
        s = JSON.parse(previous);
        alert('No se pudo planificar: ' + err.message);
      }
      return;
    }
    case 'plan': {
      normalizePlans();
      if (planDate() < day()) {
        alert('Consulta el historial sin regenerar días pasados.');
        return;
      }
      if (getPlan()?.closedAt != null) return;
      let start = parseClock(v.start),
        end = getPlan()?.openEnded ? 1440 : parseClock(v.end);
      if (end <= start) {
        alert('La hora final debe ser posterior a la inicial.');
        return;
      }
      if (planDate() === day()) start = Math.max(start, nowMinutes());
      if (end <= start) {
        alert('No queda tiempo en esta jornada. Selecciona mañana en Agenda.');
        return;
      }
      let rd = planDate(),
        rl = dayPreferences(rd);
      ensureRoutine(
        rd,
        rl,
        rl.workToday === undefined
          ? routineWork(rd)
          : { enabled: rl.workToday, start: rl.workStart, end: rl.workEnd }
      );
      let old = getPlan(),
        fixed = old?.items.filter((i) => i.status !== 'pending') || [],
        excluded = new Set(fixed.map((i) => i.taskId));
      let elsewhere = new Set(
        Object.entries(s.plans || {})
          .filter(([d]) => d !== planDate())
          .flatMap(([d, p]) => p.items.filter((i) => i.status === 'pending' || (i.status === 'skipped' && d >= rd)).map((i) => i.taskId))
      );
      let items = afterPlannedBedtime(rd) ? [] : s.tasks
        .filter((t) => automaticDayCandidate(t, planDate()) && !excluded.has(t.id) && !elsewhere.has(t.id))
        .sort((a, b) => Number(b.priority) - Number(a.priority))
        .map(planItem);
      let existing =
        old?.items.filter(
          (i) => i.status === 'pending' && (i.reservationOnly || s.tasks.some((t) => t.id === i.taskId && !t.done))
        ) || [];
      for (const i of existing) {
        if (i.reservationOnly) continue;
        let t = s.tasks.find((t) => t.id === i.taskId);
        Object.assign(i, { kind: t.kind || 'flex', at: t.at, from: t.from, to: t.to });
      }
      let ids = new Set(existing.map((i) => i.taskId));
      let p = {
        ...old, start,
        end,
        items: [...fixed, ...existing, ...items.filter((i) => !ids.has(i.taskId))],
      };
      (s.plans ??= {})[planDate()] = p;
      reschedule(p, Math.max(start, planNow()));
      break;
    }
    case 'quick-meeting': {
      let d = v.date,
        at = parseClock(v.at),
        mins = parseMissionDuration(v.mins);
      if (
        !name ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        d < day() ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 720 ||
        !Number.isFinite(at) ||
        at + mins > 1440 ||
        fixedConflict(d, at, mins)
      ) {
        alert(
          'Revisa los datos: la reunión debe tener una hora válida y no coincidir con otra cita fija.'
        );
        return;
      }
      let p = s.plans?.[d],
        active = p?.items.find((i) => i.run);
      if (active && at < executionEnd(active, nowMinutes()) && at + mins > active.start) {
        alert(
          'La reunión coincide con la actividad en curso. Finalízala o detenla antes de añadir la reunión.'
        );
        return;
      }
      let t = {
        id,
        name,
        cat: 'Trabajo',
        mins,
        done: false,
        priority: false,
        date: d,
        kind: 'fixed',
        at,
        noReward: true,
        workMeeting: true,
        keepDate: true,
      };
      s.tasks.push(t);
      if (p) {
        p.items.push(planItem(t));
        reschedule(p, d === day() ? nowMinutes() : p.start, d);
      } else {
        let l = dayPreferences(d);
        buildDay(d, parseClock(l.wake), parseClock(l.end), l);
      }
      lastAddedMission = id;
      document.getElementById('meeting-dialog')?.close();
      break;
    }
    case 'personal-step':
      if (!schedulePersonalStep(v)) {
        alert('Revisa el día y la duración. Si el proyecto ya tiene un paso pendiente, termínalo antes de añadir otro.');
        return;
      }
      break;
    case 'home-project-step': {
      if(!addHomeProjectStep(day(),v.project,name,Number(v.mins))){
        alert('Revisa los datos o termina el paso pendiente de ese proyecto.');
        return;
      }
      break;
    }
    case 'task': {
      if (!name) return;
      let mins = v.mins === 'custom' ? parseMissionDuration(v.customDuration) : Number(v.mins);
      if (!Number.isFinite(mins) || mins <= 0 || mins > 1440) {
        alert('Indica una duración mayor que cero.');
        return;
      }
      let timing = readTiming(v, mins);
      if (!timing) {
        alert('Selecciona un tipo de horario válido y una franja suficiente.');
        return;
      }
      if (timing.kind === 'fixed' && fixedConflict(planDate(), timing.at, mins)) {
        alert('Coincide con otra cita fija o un evento ocupado de Google Calendar.');
        return;
      }
      if (v.cat === 'Trabajo' && timing.kind !== 'fixed') {
        alert('Para reservar una reunión laboral, elige horario fijo.');
        return;
      }
      s.tasks.push({
        id,
        name,
        cat: v.cat,
        mins,
        done: false,
        priority: false,
        date: planDate(),
        keepDate: timing.kind === 'window',
        ...(v.cat==='Casa'?{optionalContext:dayPreferences(planDate()).context}:{}),
        ...(v.cat === 'Trabajo' ? { noReward: true, workMeeting: true } : {}),
        ...timing,
      });
      if (getPlan()) {
        let d = planDate(),
          p = getPlan();
        p.items.push(planItem(s.tasks.find((t) => t.id === id)));
        reschedule(p, d === day() ? nowMinutes() : p.start, d);
      } else if (timing.kind === 'fixed') {
        let d = planDate(),
          l = dayPreferences(d);
        buildDay(d, parseClock(l.wake), parseClock(l.end), l);
      }
      lastAddedMission = id;
      break;
    }
    case 'habit':
      if (!name) return;
      s.habits.push({ id, name, cat: v.cat, target: +v.target, days: [] });
      break;
    case 'goal':
      if (!name) return;
      s.goals.push({ id, name, cat: v.cat, done: false, steps: [] });
      break;
    case 'step':
      if (!name) return;
      s.goals.find((g) => g.id === f.dataset.id).steps.push({ id, name, done: false });
      break;
    case 'reward':
      if (!name) return;
      s.rewards.push({ id, name, cost: +v.cost });
      break;
    case 'morning':
    case 'night':
      (s.logs[day()] ??= {})[f.dataset.form] = {
        energy: v.energy,
        mood: v.mood,
        note: v.note,
        context: s.context,
      };
      break;
    case 'mission-edit': {
      let t = s.tasks.find((t) => t.id === f.dataset.id),
        err = applyMissionEdit(t, v);
      if (err) {
        alert(err);
        return;
      }
      document.getElementById('mission-editor-dialog')?.close();
      break;
    }
    case 'activity-search':
      librarySearch = v.search.trim();
      libraryCategory = v.category;
      librarySelected = '';
      render();
      return;
    case 'activity-create': {
      let mins = parseMissionDuration(v.mins),
        freq = Number(v.freq);
      if (
        !name ||
        name.length > 160 ||
        !cats.includes(v.cat) ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 240 ||
        !Number.isInteger(freq) ||
        freq < 0 ||
        freq > 365 ||
        !['any', 'morning', 'day', 'evening'].includes(v.time)
      )
        return;
      if (baseActivityCatalog().some((x) => libraryNormalize(x[1]) === libraryNormalize(name))) {
        alert('Ya existe una actividad con ese nombre.');
        return;
      }
      let key = 'custom-' + uid();
      (s.customActivities ??= []).push([
        key,
        name,
        v.cat,
        mins,
        freq === 1 ? 'habitual' : freq ? 'periodic' : 'optional',
        freq,
      ]);
      (s.activityPrefs ??= {})[key] = { mins, freq, time: v.time };
      if (!v.enabled) (s.optionalDisabled ??= []).push(key);
      libraryMode = '';
      librarySelected = '';
      librarySearch = '';
      libraryCategory = '';
      libraryState = 'all';
      libraryMoment = 'all';
      break;
    }
    case 'activity-log': {
      let x = activityCatalog().find((x) => x[0] === v.key);
      if (!registerActivity(x, v.date, parseMissionDuration(v.mins))) {
        alert('No se pudo registrar: revisa la fecha, duración o si ya está hecha o en curso.');
        return;
      }
      if (x[0] === ventilationKey && v.date === day()) {
        const plan = getOrCreateDayPlan(day());
        reschedule(plan, nowMinutes(), day());
      }
      libraryMode = '';
      librarySelected = '';
      break;
    }
    case 'activity-edit': {
      let x = baseActivityCatalog().find((x) => x[0] === v.key),
        mins = parseMissionDuration(v.mins),
        freq = Number(v.freq);
      if (
        !x ||
        !Number.isInteger(mins) ||
        mins < 1 ||
        mins > 240 ||
        !Number.isInteger(freq) ||
        freq < 0 ||
        freq > 365 ||
        !['any', 'morning', 'day', 'evening'].includes(v.time)
      )
        return;
      const prefs = { ...s.activityPrefs?.[x[0]], freq, time: v.time };
      if (!learnsHomeDuration(x) || v.fixedMinutes) prefs.mins = mins;
      else delete prefs.mins;
      (s.activityPrefs ??= {})[x[0]] = prefs;
      s.optionalDisabled = (s.optionalDisabled || []).filter((k) => k !== x[0]);
      if (!v.enabled) {
        if (x[4] === 'conditional') s.optionalDisabled.push(x[0]);
        else hideOptionalActivity(x[0]);
      }
      librarySelected = '';
      break;
    }
    case 'optional-config':
      s.optionalDisabled = opportunityCatalog
        .map((x) => x[0])
        .filter((k) => !new FormData(f).getAll('optional').includes(k));
      break;
    case 'routine-config': {
      const focus = parseMissionDuration(v.focusMins);
      const pause = parseMissionDuration(v.breakMins);
      if (!v.workStart || !v.workEnd || parseClock(v.workEnd) <= parseClock(v.workStart)) {
        alert('Revisa el horario laboral');
        return;
      }
      if (
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.wake) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.sleep) ||
        parseClock(v.sleep) <= parseClock(v.wake)
      ) {
        alert('Revisa las horas de inicio y fin en formato HH:MM');
        return;
      }
      if (
        !Number.isInteger(focus) ||
        focus < 15 ||
        focus > 59 ||
        !Number.isInteger(pause) ||
        pause < 5 ||
        pause > 29
      ) {
        alert('Revisa la duración de bloques y pausas');
        return;
      }
      s.routineConfig = {
        ...s.routineConfig,
        workTarget: 420,
        petMeals: !!v.petMeals,
        focusMins: focus,
        breakMins: pause,
        enabled: !!v.enabled,
        work: !!v.work,
        microbreaks: !!v.microbreaks,
        workStart: v.workStart,
        workEnd: v.workEnd,
        wake: v.wake,
        sleep: v.sleep,
      };
      break;
    }
    case 'context': {
      if(!['Valladolid','Mataró','De viaje','Otro','Viaje'].includes(v.context))return;
      s.context = v.context==='Viaje'?'De viaje':v.context;
      const date=day();
      (s.dayPreferences??={})[date]={...s.dayPreferences[date],context:s.context,contextConfirmed:true};
      if(s.logs?.[date]?.morning)s.logs[date].morning.context=s.context;
      const plan = s.plans?.[day()];
      if (plan) reschedule(plan, nowMinutes(), day());
      break;
    }
  }
  save();
});
document.addEventListener('click', async (e) => {
  let b = e.target.closest('[data-tab],[data-action]');
  if (!b) return;
  if (b.dataset.tab) {
    selectedBuilding = null;
    if (b.dataset.tab === 'Agenda' && tab !== 'Agenda') agendaDate = day();
    const requested = b.dataset.tab;
    const group = Object.keys(navGroups).find(key=>navGroups[key].includes(requested));
    if (group && group !== 'Más') lastSectionByGroup.set(group,requested);
    tab = lastSectionByGroup.get(requested) || navGroups[requested]?.[0] || requested;
    render();
    window.scrollTo(0, 0);
    return;
  }
  let a = b.dataset.action,
    id = b.dataset.id,
    t = s.tasks.find((t) => t.id === id),
    h = s.habits.find((h) => h.id === id),
    g = s.goals.find((g) => g.id === id),
    r = s.rewards.find((r) => r.id === id);
  switch (a) {
    case 'laundry-rack': {
      const ctx=dayPreferences(day()).context,rack=b.dataset.rack;
      if(!['inside','outside'].includes(rack))return;
      const available=laundryRackAvailable(ctx,rack);((s.laundryRacks??={})[ctx]??={})[rack]=!available;
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());save();return;
    }
    case 'laundry-ironing': {
      const ctx=dayPreferences(day()).context;(s.laundryIroning??={})[ctx]=!s.laundryIroning?.[ctx];
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());save();return;
    }
    case 'laundry-drying': {
      const task=s.tasks.find(t=>t.id===id),mode=b.dataset.mode;
      const confirmed=mode==='air'||confirm('¿Has comprobado que los textiles destinados a secadora son compatibles según sus etiquetas?');
      if(!setLaundryDryingMode(task,mode,confirmed))return;
      save();return;
    }
    case 'laundry-type': {
      const task=s.tasks.find(t=>t.id===id);
      const types=Object.keys(laundryTypeNames);
      const choice=prompt('Tipo de colada:\n'+types.map((k,i)=>(i+1)+'. '+laundryTypeNames[k]).join('\n'),String(Math.max(0,types.indexOf(task?.laundryType))+1));
      if(choice===null||!assignLaundryType(task,types[Number(choice)-1],day())) return;
      const plan=s.plans?.[day()];if(plan)reschedule(plan,nowMinutes(),day());save();return;
    }
    case 'treadmill-request-remove':
    case 'treadmill-meeting':
    case 'treadmill-continue':
    case 'treadmill-setup':
    case 'treadmill-start':
    case 'treadmill-cancel':
    case 'treadmill-stop':
    case 'treadmill-remove':
      if (treadmillAction(a,b.dataset.mins,b.dataset.setup,b.dataset.meeting)) {
        const plan=s.plans?.[day()];
        if(plan) reschedule(plan,nowMinutes(),day());
        save();
      }
      return;
    case 'mission-preview':
      if (t) openMissionPreview(t);
      return;
    case 'mission-preview-today':
      tab = 'Hoy';
      render();
      document.querySelector('.lunar-command')?.scrollIntoView({ block: 'center' });
      return;
    case 'mission-dismiss':
      lastAddedMission = '';
      render();
      return;
    case 'mission-locate': {
      let t = s.tasks.find((t) => t.id === id);
      if (!t) return;
      let loc = missionLocation(t);
      agendaDate = loc.d;
      tab = 'Agenda';
      render();
      let el = document.querySelector('[data-mission-id="' + CSS.escape(id) + '"]');
      if (el) {
        for (let p = el.parentElement; p; p = p.parentElement)
          if (p.tagName === 'DETAILS') p.open = true;
        el.scrollIntoView({ block: 'center' });
        el.classList.add('mission-highlight');
      } else window.scrollTo(0, 0);
      return;
    }
    case 'quick-meeting':
      quickMeeting();
      return;
    case 'meeting-close':
      document.getElementById('meeting-dialog')?.close();
      return;
    case 'quick-choose':
      assistantExpanded = !assistantExpanded;
      render();
      if (assistantExpanded) $('today-alternatives')?.scrollIntoView({ block: 'center' });
      else document.querySelector('[data-action="quick-choose"]')?.focus({ preventScroll: true });
      return;
    case 'today-task-picker':
      openTodayTaskPicker();
      return;
    case 'today-task-close':
      document.getElementById('today-task-picker')?.close();
      return;
    case 'weekly-recipe-save':
      saveWeeklyRecipe(b);
      return;
    case 'recipe-preference': changeRecipePreference(b);return;
    case 'choose-alternative': chooseAlternative(b);return;
    case 'batch-toggle':
      toggleMealBatch(b.dataset.date,b.dataset.moment);
      document.querySelector('.meal-plan')?.setAttribute('open','');
      return;
    case 'meal-plan-generate':
      regenerateMealPlan(b);
      return;
    case 'food-product-edit':
      openInventoryProduct(day(),b.dataset.product);return;
    case 'food-lot-edit':
      openInventoryLot(day(),b.dataset.product,b.dataset.lot);return;
    case 'food-editor-close':
      $('food-editor')?.close();return;
    case 'food-product-remove':
    case 'food-lot-remove': {
      const home=foodHome(day());
      if(home!==b.dataset.home||!confirm('¿Quitar este registro de la despensa?'))return;
      const success=a==='food-product-remove'?removeInventoryProduct(home,b.dataset.product):removeInventoryLot(home,b.dataset.product,b.dataset.lot);
      if(success){$('food-editor')?.close();save();reopenInventory();}
      return;
    }
    case 'checkout-open': openCheckout(day());return;
    case 'checkout-close': document.getElementById('checkout-editor')?.close();return;
    case 'shopping-open':
      openShoppingEditor(day());
      return;
    case 'shopping-close':
      document.getElementById('shopping-editor')?.close();
      return;
    case 'shopping-catalog-add':
      if (!addShoppingProduct(b.dataset.name)) return;
      break;
    case 'food-format-open':
      openFoodFormat(day(),b.dataset.product);return;
    case 'food-format-close':
      $('food-format-editor')?.close();return;
    case 'food-format-remove':
      if(b.dataset.home===shoppingHome(day())&&removeFoodFormat(b.dataset.home,b.dataset.product)){
        $('food-format-editor')?.close();save();
      }
      return;
    case 'shopping-auto-check':
      if(b.dataset.home!==shoppingHome(day())||!setAutomaticShoppingChecked(day(),b.dataset.product,b.checked)){render();return;}
      break;
    case 'shopping-assign-home':
      if(!assignLegacyShoppingProduct(day(),id)){alert('⚠️ Ya hay un producto con ese nombre en esta vivienda. Revisa ambas entradas.');return;}
      break;
    case 'shopping-check': {
      const product = s.shoppingList?.find((item) => item.id === id);
      if (!setManualShoppingChecked(day(),product,b.checked)) {render();return;}
      break;
    }
    case 'shopping-remove':
      s.shoppingList = (s.shoppingList || []).filter((item) => item.id !== id);
      break;
    case 'quick-add': {
      let el = document.getElementById('quick-add-target');
      if (el) {
        el.closest('details').open = true;
        el.querySelector('details').open = true;
        el.scrollIntoView({ block: 'center' });
        el.querySelector('input')?.focus();
      }
      return;
    }
    case 'quick-plan': {
      const plan = getPlan();
      if (plan) {
        reschedule(plan, nowMinutes(), day());
        save();
        const changes = document.querySelector('.plan-changes');
        if (changes) {
          changes.open = true;
          changes.querySelector('summary')?.focus({ preventScroll: true });
          changes.scrollIntoView({ block: 'center' });
        } else {
          const status = document.getElementById('quick-plan-status');
          if (status) status.textContent = 'El planning sigue igual.';
          document.querySelector('[data-action="quick-plan"]')?.focus();
        }
        return;
      }
      const el = openTodayPlan();
      if (!el) return;
      let f = [...el.querySelectorAll('details.fold')].find(
        (x) => x.querySelector('summary')?.textContent === 'Configurar horario'
      );
      if (f) f.open = true;
      el.scrollIntoView({ block: 'start' });
      return;
    }
    case 'assistant-unrest': {
      delete (s.restSlots || {})[b.dataset.slot];
      delete (s.restSlots || {})[s.gapRestKey?.[day()]];
      delete (s.gapRestKey || {})[day()];
      delete (s.gapRest || {})[day()];
      break;
    }
    case 'activity-new':
      libraryMode = 'new';
      librarySelected = '';
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-log-open':
      libraryMode = 'log';
      librarySelected = id;
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-edit':
      libraryMode = 'edit';
      librarySelected = id;
      render();
      document.querySelector('.activity-editor')?.scrollIntoView({ block: 'nearest' });
      return;
    case 'activity-close':
      libraryMode = '';
      librarySelected = '';
      render();
      return;
    case 'activity-hide':
      if (retirementAction(t) !== 'activity-hide') return;
      hideOptionalActivity(t.optionalKey);
      break;
    case 'activity-reset':
      if (s.activityPrefs) delete s.activityPrefs[id];
      s.optionalDisabled = (s.optionalDisabled || []).filter((k) => k !== id);
      break;
    case 'building-open': {
      let j = Number(id);
      if (!Number.isInteger(j) || !realm[j]) return;
      selectedBuilding = j;
      tab = 'Mundo';
      render();
      window.scrollTo(0, 0);
      return;
    }
    case 'building-back':
      selectedBuilding = null;
      render();
      window.scrollTo(0, 0);
      return;
    case 'weather-refresh':
      loadWeather(planDate(), true);
      return;
    case 'alarm-stop':
      stopAlarm();
      return;
    case 'alarm-toggle':
      setAlarmSound(!alarmSoundEnabled());
      save();
      return;
    case 'alarm-test':
      enableAlarms().then((ok) => {
        if (ok) alarmTone();
      });
      return;
    case 'logout-proxy':
      $('logout').click();
      return;
    case 'progress-close':
      document.getElementById('continuation-editor')?.close();
      return;
    case 'progress-edit': {
      const plan = getPlan();
      const item = plan?.items.find((entry) => entry.id === id);
      if (planDate() === day() && item && canRecordProgress(item))
        openContinuationEditor(plan, item, day());
      return;
    }
    case 'outing-close':
      document.getElementById('outing-editor')?.close();
      return;
    case 'outing-edit': {
      if (planDate() < day()) return;
      const event = findOutingEvent(id, planDate());
      if (event) openOutingEditor(event);
      return;
    }
    case 'google-meeting-start': {
      const d = planDate(), n = nowMinutes();
      const event = googleEvents(d).find(row=>googleKey(row)===id);
      if (d!==day() || !googleMeetingEligible(event) || n<event.start) return;
      const p = getOrCreateDayPlan(d);
      if (p.items.some(item=>item.run)) {
        alert('Termina o detén primero la actividad en curso.');
        return;
      }
      if (!startGoogleMeeting(p,event,d,n)) return;
      reschedule(p,n,d);
      break;
    }
    case 'meeting-adjust':
    case 'meeting-cancel':
    case 'meeting-uncancel': {
      const d=planDate(),p=getPlan(),item=p?.items.find(row=>row.id===id);
      const task=s.tasks.find(row=>row.id===item?.taskId);
      if (!item || !isWorkMeeting(task) || d>day()) return;
      if (a==='meeting-uncancel') {
        if (!item.meetingCanceled || item.status!=='skipped') return;
        delete item.meetingCanceled;item.status='done';task.done=true;task.doneDate=d;
        if (d===day()) reschedule(p,nowMinutes(),d);
        break;
      }
      if (item.status!=='done') return;
      if (a==='meeting-adjust') {
        const input=prompt('Duración real (hh:mm)',durationText(Math.max(0,item.end-item.start-pauseMinutes(item.actualPauses,item.start,item.end))));
        if (input===null) return;
        if (!adjustMeetingResult(item,d,parseMissionDuration(input))) {
          alert('Indica una duración válida dentro de la jornada.');return;
        }
      } else {
        item.status='skipped';item.meetingCanceled=true;task.done=false;task.doneDate=null;
      }
      if (d===day()) reschedule(p,nowMinutes(),d);
      break;
    }
    case 'google-work': {
      let ev = googleEvents(planDate()).find((x) => googleKey(x) === id);
      if (!ev || planDate() < day()) return;
      const key = googlePreferenceKey(ev);
      (s.googleWork ??= {})[key] = !googleIsWork(ev);
      if (s.googleWork[key]) (s.googleOverrides ??= {})[key] = true;
      let p = getPlan();
      if (p) reschedule(p, planNow(), planDate());
      break;
    }
    case 'google-toggle-block': {
      let ev = googleEvents(planDate()).find((x) => googleKey(x) === id);
      if (!ev || planDate() < day()) return;
      (s.googleOverrides ??= {})[googlePreferenceKey(ev)] = ev.busy === false;
      let p = getPlan();
      if (p) reschedule(p, planNow(), planDate());
      break;
    }
    case 'clean-starter': {
      if (s.financeVault) {
        alert('⚠️ Esta operación no está disponible mientras Dinero está cifrado.');
        return;
      }
      if (!ready || conflict || s.cleanStarterV1) return;
      if (
        !confirm(
          'Se borrarán todas las misiones, hábitos, objetivos, recompensas, planes, registros y puntos anteriores. Se volverá a cargar tu rutina inicial. Tu cuenta y Google Calendar se conservan. ¿Continuar?'
        )
      )
        return;
      const previous = s;
      try {
        s = fresh();
        s.context = previous.context;
        if (previous.googleAgenda) s.googleAgenda = previous.googleAgenda;
        loadStarterRoutine(true);
        s.cleanStarterV1 = true;
        ritualStep = 0;
        ritualEditing = false;
        tab = 'Hoy';
      } catch (err) {
        s = previous;
        alert('No se pudo cargar la rutina: ' + err.message);
        return;
      }
      break;
    }
    case 'starter-routine':
      if (!loadStarterRoutine()) return;
      break;
    case 'day-close': {
      const d = day(), p = s.plans?.[d];
      if (!p || p.closedAt != null) return;
      if (dayClosureBlocked(p)) {
        alert('⚠️ Resuelve primero la actividad en curso y la caminadora.');
        return;
      }
      if (!confirm('¿Terminar el día? Las actividades pendientes y sus registros se conservarán. Puedes reabrirlo hoy.')) return;
      if (!closeDailyPlan(p, nowMinutes())) return;
      break;
    }
    case 'day-reopen': {
      const d = day(), p = s.plans?.[d];
      if (!reopenDailyPlan(p, nowMinutes(), d)) return;
      break;
    }
    case 'ritual-view-plan': {
      const details=openTodayPlan();
      details?.querySelector('summary')?.focus({preventScroll:true});
      details?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    case 'ritual-edit':
      if (s.plans?.[day()]?.closedAt != null) return;
      ritualEditing = true;
      ritualStep = 0;
      render();
      {
        const form = $('ritual-form');
        const details = form?.closest('details');
        if (details) details.open = true;
        form?.scrollIntoView({ block: 'start' });
      }
      return;
    case 'ritual-back':
    case 'ritual-next': {
      let f = $('ritual-form');
      if (
        a === 'ritual-next' &&
        !Array.from(
          f.querySelectorAll('.ritual-step:not([hidden]) input,.ritual-step:not([hidden]) select')
        ).every((x) => x.reportValidity())
      )
        return;
      ritualStep = Math.max(0, Math.min(f.querySelectorAll('.ritual-step').length - 1, ritualStep + (a === 'ritual-next' ? 1 : -1)));
      showRitualStep();
      return;
    }
    case 'agenda-jump': {
      const schedule = document.getElementById('agenda-schedule');
      if (schedule) {
        schedule.focus({preventScroll:true});
        schedule.scrollIntoView({block:'start'});
      }
      return;
    }
    case 'agenda-compact':
      agendaCompact = !agendaCompact;
      b.setAttribute('aria-pressed',String(agendaCompact));
      for (const row of document.querySelectorAll('#app .agenda-slot')) row.open = !agendaCompact;
      return;
    case 'agenda-prev':
    case 'agenda-next':
    case 'agenda-today':
    case 'agenda-pick':
      agendaDate =
        a === 'agenda-pick'
          ? id
          : a === 'agenda-today'
            ? day()
            : datePlus(agendaDate, a === 'agenda-prev' ? -1 : 1);
      render();
      return;
    case 'landscape': {
      if (id==='auto') delete s.lunarLandscape;
      else if (lunarScenes.some(scene=>scene.id===id && scene.need<=xp())) s.lunarLandscape=id;
      else return;
      break;
    }
    case 'equip': {
      let n = b.dataset.name;
      if (!loot.some((r) => r.name === n && xp() >= r.need)) return;
      s.equipped ??= [];
      s.equipped = s.equipped.includes(n) ? s.equipped.filter((v) => v !== n) : [...s.equipped, n];
      break;
    }
    case 'recover-today': {
      const item=addTaskToToday('task:'+id);
      if (!item) return;
      if (item.unscheduled) alert('La tarea queda en la Agenda de hoy porque no hay hueco.');
      break;
    }
    case 'past-conflict': {
      if (!resolvePastManualConflict(b.dataset.date, id, b.dataset.choice)) return;
      break;
    }
    case 'plan-tomorrow': {
      const plan = getPlan();
      const item = plan?.items.find((item) => item.id === id);
      if (!item || !moveActivityTomorrow(plan, item, planDate())) return;
      break;
    }
    case 'plan-omit': {
      const plan = getPlan();
      const item = plan?.items.find((item) => item.id === id);
      const task = s.tasks.find((task) => task.id === item?.taskId);
      if (!item || !task || item.run || item.status !== 'pending' ||
          item.kind === 'fixed' || planDate() < day() || task.ventilationSource) return;
      if(task.treadmillMission==='remove') {alert('Retira la caminadora o aplaza la misión; no se puede omitir mientras esté colocada.');return;}
      if (mandatoryActivity(item)) {
        alert('La alimentación es obligatoria. Elige otra hora para hoy.');
        return;
      }
      item.status = 'skipped';
      delete item.needsDecision;
      delete item.deferUntil;
      reschedule(plan, planNow(), planDate());
      break;
    }
    case 'gap-rest': {
      let d = day(),
        p = s.plans?.[d],
        n = nowMinutes();
      const pause = currentWorkBreak(p,d,n);
      (s.gapRest ??= {})[d] = pause ? pause.b : n + availableGap(p, d, n);
      if (pause) {
        const key=d+':'+pause.a+':'+pause.b;
        (s.restSlots ??= {})[key]=true;
        (s.gapRestKey ??= {})[d]=key;
      }
      break;
    }
    case 'gym-recover': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || p.items.some((x) => x.run)) return;
      let alt = gymAlternative(p, d, id);
      if (!alt) {
        alert('Ya no encaja la alternativa.');
        return;
      }
      let t = s.tasks.find((t) => t.id === i.taskId);
      Object.assign(t, { from: nowMinutes(), to: p.end, gymAlternative: true });
      Object.assign(i, { from: t.from, to: t.to });
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'gym-rest': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || i.run || i.status !== 'pending') return;
      let t = s.tasks.find((t) => t.id === i.taskId);
      if (!t?.routineKey?.endsWith(':gym')) return;
      (s.routineOmissions ??= []).push(t.routineKey);
      (s.dayPreferences ??= {})[d] = { ...s.dayPreferences[d], training: 'Hoy descanso' };
      if (s.logs[d]?.morning) s.logs[d].morning.training = 'Hoy descanso';
      p.items = p.items.filter((x) => x !== i);
      s.tasks = s.tasks.filter((x) => x !== t);
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'work-reduction-accept': {
      if(!acceptWeeklyReduction(day()))return;
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'work-reduction-decline': {
      declinedWorkReduction=weeklyReductionProposal(day())?.key||'';
      break;
    }
    case 'work-week-enable': {
      s.weeklyWorkEnabled=true;
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'work-week-zero': {
      if(!s.weeklyWorkEnabled||!updateWorkWeekCorrection(day(),workPriorBalance(day(),false)))return;
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'work-day-zero': {
      if(!s.weeklyWorkEnabled)return;
      const d=day(), c=workDayCorrection(d);
      if(!updateWorkDayCorrection(d,c.manual,Math.max(0,workBaseMinutes(d)-workActualOn(d)),true))return;
      if(s.plans?.[d])reschedule(s.plans[d],nowMinutes(),d);
      break;
    }
    case 'work-day-clear': {
      if(!s.weeklyWorkEnabled)return;
      const d=b.dataset.date;
      if(!updateWorkDayCorrection(d,workDayCorrection(d).manual,0,false))return;
      if(s.plans?.[day()])reschedule(s.plans[day()],nowMinutes(),day());
      break;
    }
    case 'work-close': {
      let d = day(),
        p = s.plans?.[d],
        n = nowMinutes();
      if (!p || workClosed(d)) return;
      if (
        !confirm(
          '¿Cerrar la jornada laboral de hoy? Se conservará lo trabajado y las reuniones fijas. Se eliminarán los bloques de concentración pendientes y no se volverán a generar hoy.'
        )
      )
        return;
      let active = p.items.find((i) => i.run && isAutoWork(s.tasks.find((t) => t.id === i.taskId)));
      if (active) {
        executionAdvance(p, active, n, d);
        if (active.run) {
          alert('Finaliza primero los pasos del trabajo en curso.');
          return;
        }
      }
      (s.workClosedDays ??= {})[d] = { closedAt: n };
      reschedule(p, n, d);
      break;
    }
    case 'work-reopen': {
      let d = day(),
        p = s.plans?.[d];
      if (!p || !workClosed(d)) return;
      if (s.workClosedDays[d].automatic) p.voluntaryWork=true;
      delete s.workClosedDays[d];
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'advance-work': {
      let d = day(),
        p = s.plans?.[d],
        i = p?.items.find((x) => x.id === id);
      if (!i || p.items.some((x) => x.run) || !advanceWork(p, i, nowMinutes(), d)) return;
      reschedule(p, nowMinutes(), d);
      break;
    }
    case 'gap-hide': {
      const activity = activityCatalog(day()).find(x => x[0] === id);
      if (!activity || activity[4] === 'conditional' ||
          isPetFeeding({name:activity[1], optionalKey:id})) return;
      hideOptionalActivity(id);
      break;
    }
    case 'gap-change': {
      let key = b.dataset.slot;
      if (!key) return;
      ((s.gapAlternatives ??= {})[key] ??= []).push(id);
      break;
    }
    case 'gap-slot-rest':
    case 'gap-unrest': {
      let key = b.dataset.slot;
      if (!key) return;
      (s.restSlots ??= {})[key] = a === 'gap-slot-rest';
      break;
    }
    case 'optional-tomorrow': {
      const d=day(),p=s.plans?.[d],n=nowMinutes();
      if (!postponeOptionalActivity(p,id,d,n)) {
        alert('No se pudo mover a mañana: revisa si la actividad ya está programada o en curso.');
        return;
      }
      break;
    }
    case 'optional-done': {
      const d=day(),p=s.plans?.[d],n=nowMinutes();
      if (!completeOptionalActivity(p,id,d,n)) {
        alert('No se pudo marcar como hecha: comprueba si ya está registrada o si necesita completar otra actividad antes.');
        return;
      }
      reschedule(p,n,d);
      break;
    }
    case 'travel-start': {
      const d=day(),p=s.plans?.[d],n=nowMinutes();
      if(!startTravelActivity(p,d,n,id,b.dataset.item)){
        alert('Esta propuesta ya no cabe durante el viaje.');return;
      }
      reschedule(p,n,d);
      break;
    }
    case 'optional-accept':
    case 'optional-start': {
      let d = a === 'optional-start' ? day() : planDate(),
        p = s.plans?.[d],
        n = nowMinutes();
      if (!p || d < day()) return;
      if (a === 'optional-start' && p.items.some((x) => x.run)) {
        alert('Termina o detén primero la actividad en curso.');
        return;
      }
      const pause = b.dataset.breakEnd ? currentWorkBreak(p,d,n) : null;
      if (b.dataset.breakEnd && (!pause || pause.b!==Number(b.dataset.breakEnd))) {
        alert('La pausa ha cambiado. Elige otra actividad disponible.');return;
      }
      let slot = b.dataset.slot?.split(':'),
        from = slot ? Number(slot[1]) : n,
        to = slot ? Number(slot[2]) : p.end;
      if (d === day()) from = Math.max(from, n);
      let x = optionalChoices(
        d,
        null,
        a === 'optional-start' ? (pause ? pause.b-n : 1440) : to - from,
        a === 'optional-start' ? n : from,
        true
      ).find((x) => x[0] === id);
      if (!x) {
        alert('Esta propuesta ya no está disponible.');
        return;
      }
      let t = {
        id: uid(),
        name: x[1],
        cat: x[2],
        mins: x[3],
        date: d,
        kind: a === 'optional-accept' ? 'window' : 'flex',
        from,
        to,
        optionalKey: x[0],
        optionalContext: dayPreferences(d).context,
        done: false,
        priority: false,
      };
      let i = planItem(t);
      if (a === 'optional-start' && (n + x[3] > p.end || executionConflict(p, i, n, n + x[3], d))) {
        alert('No cabe ahora sin afectar a un compromiso fijo o al fin de la jornada.');
        return;
      }
      if (a === 'optional-accept' && (!slot || slot[0] !== d || to - from < x[3])) return;
      s.tasks.push(t);
      p.items.push(i);
      if (a === 'optional-start') executionStart(p, i, n, d);
      else {
        i.start = from;
        i.end = from + x[3];
      }
      reschedule(p, d === day() ? n : p.start, d);
      break;
    }
    case 'outing-resolve-done':
    case 'outing-resolve-skip': {
      const date = day();
      const plan = s.plans?.[date];
      const item = plan?.items.find((item) => item.id === id);
      if (!item || !expiredOutingItem(item, date)) return;
      const done = a === 'outing-resolve-done';
      item.status = done ? 'done' : 'skipped';
      item.unscheduled = false;
      item.resolvedWithoutTime = true;
      if (done) {
        const task = s.tasks.find((task) => task.id === item.taskId);
        if (task) Object.assign(task, { done: true, doneDate: date });
      }
      reschedule(plan, nowMinutes(), date);
      break;
    }
    case 'run-defer':
    case 'run-skip-step':
    case 'run-start':
    case 'run-next':
    case 'run-cancel':
    case 'run-pause': {
      let d = planDate(),
        p = getPlan(),
        i = p?.items.find((x) => x.id === id),
        n = nowMinutes();
      if (d !== day() || !i || i.reservationOnly || i.status !== 'pending') return;
      if (a === 'run-start') {
        if (p.items.some((x) => x.run && x.status === 'pending')) {
          alert('Termina o detén primero la actividad en curso.');
          return;
        }
        if (i.kind === 'fixed' && !i.outing && !isAutoWork(s.tasks.find((t) => t.id === i.taskId)) && n < i.at) {
          alert('Este compromiso tiene una hora fija.');
          return;
        }
        if (b.dataset.breakEnd) {
          const pause = currentWorkBreak(p,d,n);
          if (!pause || pause.b !== Number(b.dataset.breakEnd) ||
              !pendingBreakChores(d,pause.b).some(row => row.item === i)) {
            alert('La tarea ya no cabe en esta pausa. Elige otra propuesta.');
            render();
            return;
          }
        }
        const steps = executionSteps(i,d);
        let end = n + steps.reduce((a, x) => a + x.mins, 0),
          conflict = executionConflict(p, i, n, end, d);
        if (
          conflict &&
          !confirm(
            '⚠ Coincide con un compromiso fijo. Se conservará su horario. ¿Empezar igualmente?'
          )
        )
          return;
        if (!executionStart(p, i, n, d, steps)) return;
      } else if (a === 'run-pause') {
        if (!i.run) return;
        if (i.run.pausedAt != null) resumeRun(i, n);
        else pauseRun(i, n);
      } else if (a === 'run-defer' || a === 'run-skip-step') {
        if (!deferRoutineStep(p, i, n, d, a === 'run-skip-step')) return;
      } else if (a === 'run-next') {
        if (!i.run) return;
        executionAdvance(p, i, n, d);
      } else {
        if (!i.run || !confirm('¿Detener sin completar? Se conservará la misión pendiente.'))
          return;
        if (!releaseGoogleMeeting(p,i)) delete i.run;
      }
      reschedule(p, n, d);
      break;
    }
    case 'plan-adjust':
    case 'plan-done':
    case 'plan-more':
    case 'plan-less':
    case 'plan-restore':
    case 'plan-undo':
    case 'plan-defer': {
      let p = getPlan(),
        i = p?.items.find((i) => i.id === id);
      if (!p || i?.reservationOnly) return;
      if (
        a !== 'plan-adjust' &&
        (!i ||
          i.status !== (a === 'plan-restore' ? 'skipped' : a === 'plan-undo' ? 'done' : 'pending'))
      )
        return;
      if (a === 'plan-restore' && (planDate() < day() ||
          optionalActivityHidden(s.tasks.find((task) => task.id === i.taskId)))) return;
      if(a==='plan-undo' && s.tasks.some(t=>t.id===i.taskId&&t.treadmillMission)) {alert('El estado físico de la caminadora se modifica mediante sus misiones de colocación y retirada.');return;}
      if(a==='plan-undo'&&typeof allowConsumptionUndo==='function'&&!allowConsumptionUndo(s.tasks.find(row=>row.id===i.taskId)))return;
      if (a==='plan-undo' && i.googleMeetingKey) {
        releaseGoogleMeeting(p,i);
        if (planDate()===day()) reschedule(p,planNow(),planDate());
        break;
      }
      if (a === 'plan-restore' || a === 'plan-undo') {
        i.status = 'pending';
        delete i.deferUntil;
        if (a === 'plan-restore') {
          delete i.resolvedWithoutTime;
          p.items = p.items.filter((x) => x !== i);
          p.items.push(i);
        }
        let task = s.tasks.find((t) => t.id === i.taskId);
        if (task && a === 'plan-undo') {
          delete i.resolvedWithoutTime;
          task.done = false;
          task.doneDate = null;
        }
      }
      if (a === 'plan-done' && continuationBlocker(i)) return;
      if (a === 'plan-done' && planDate() > day()) {
        alert('No puedes completar una actividad futura.');
        return;
      }
      if (a === 'plan-done') {
        let t0 = s.tasks.find((t) => t.id === i.taskId);
        if (typeof surfaceTaskReady === 'function' && !surfaceTaskReady(t0, planDate())) {
          alert('⚠️ Antes debes preparar la superficie o zona correspondiente.');
          return;
        }
        if (typeof floorTaskReady === 'function' && !floorTaskReady(t0, planDate())) {
          alert('⚠️ Antes debes barrer o aspirar el suelo hoy.');
          return;
        }
        if (!laundryTaskReady(t0, planDate(), nowMinutes())) {
          alert('⚠️ Antes debe terminar la fase anterior de la colada en esta ubicación.');
          return;
        }
        if (i.run) {
          alert('Finaliza los pasos de la actividad en curso.');
          return;
        }
        if(typeof textileReturnReady==='function'&&!textileReturnReady(t0,planDate()))return;
        if(typeof confirmLaundryCompletion==='function'&&!confirmLaundryCompletion(t0,planDate()))return;
        if(t0?.treadmillMission && !completeTreadmillMission(t0,planDate())) return;
        if (typeof retainRoomSteps==='function') retainRoomSteps(p,i,planDate());
        i.status = 'done';
        i.unscheduled = false;
        if (workTask(i) && !i.run && i.kind !== 'fixed') {
          let raw = prompt('Tiempo trabajado (hh:mm)', durationText(i.duration));
          if (raw === null) {
            i.status = 'pending';
            return;
          }
          let mins = parseMissionDuration(raw);
          if (!Number.isInteger(mins) || mins < 1 || mins > 720) {
            i.status = 'pending';
            alert('Indica un tiempo válido en formato hh:mm');
            return;
          }
          i.end = nowMinutes();
          i.start = Math.max(0, i.end - mins);
        } else if (i.outing && planDate() === day()) {
          i.end = nowMinutes();
          i.start = Math.max(0, i.end - i.duration);
        } else if (i.kind !== 'fixed') {
          i.end = nowMinutes();
          i.start = Math.min(i.start ?? i.end, i.end);
        }
        let t = s.tasks.find((t) => t.id === i.taskId);
        if (t) {
          t.done = true;
          t.doneDate = planDate();
          if(typeof recordFoodConsumption==='function')recordFoodConsumption(t,i,planDate());
        }
      }
      if (i?.kind === 'fixed' && ['plan-more', 'plan-less', 'plan-defer'].includes(a)) {
        alert('Modifica el compromiso fijo desde Horario.');
        return;
      }
      if (a === 'plan-more') i.duration = Math.min(1440, i.duration + 5);
      if (a === 'plan-less') {
        let t = s.tasks.find((t) => t.id === i.taskId),
          l = dayPreferences(planDate()),
          min = t?.routineKey?.endsWith(':gym')
            ? (l.gymOut ?? 20) + (l.gymBack ?? 20) + (l.gymDress ?? 10) + 5
            : 5;
        i.duration = Math.max(min, i.duration - 5);
      }
      if (a === 'plan-defer') {
        if (i.run) {
          alert('Finaliza o detén primero la actividad en curso.');
          return;
        }
        if (isAutoWork(s.tasks.find((t) => t.id === i.taskId))) {
          let n = planDate() === day() ? nowMinutes() : Math.max(p.start, i.start);
          let choice = Number(b.dataset.defer || 20);
          if (![10, 15, 20, 30].includes(choice)) return;
          p.deferWorkUntil = Math.max(
            p.deferWorkUntil || 0,
            workPauseUntil(p, Math.max(n, i.start || n), choice)
          );
          p.items = p.items.filter((x) => x.id !== i.id);
          s.tasks = s.tasks.filter((t) => t.id !== i.taskId);
        } else {
          let t = s.tasks.find((t) => t.id === i.taskId);
          let base = Math.max(planDate() === day() ? nowMinutes() : p.start, i.start || 0);
          i.deferUntil = base + 60;
          delete i.needsDecision;
          if (t?.autoGap) {
            delete t.autoGap;
            t.keepDate = true;
            i.kind = t.kind = 'flex';
          }
          i.status = 'pending';
          i.unscheduled = true;
        }
      }
      reschedule(p, planNow());
      break;
    }
    case 'task-toggle': {
      if (!t || (!t.done && continuationBlocker({ taskId: t.id }))) return;
      if (
        !t.done &&
        ((t.date && t.date > day()) ||
          Object.entries(s.plans || {}).some(
            ([d, p]) => d > day() && p.items.some((i) => i.taskId === t.id)
          ))
      ) {
        alert('Esta misión está programada para otro día.');
        return;
      }
      if (!t.done && typeof surfaceTaskReady === 'function' && !surfaceTaskReady(t, day())) {
        alert('⚠️ Antes debes preparar la superficie o zona correspondiente.');
        return;
      }
      if (!t.done && typeof floorTaskReady === 'function' && !floorTaskReady(t, day())) {
        alert('⚠️ Antes debes barrer o aspirar el suelo hoy.');
        return;
      }
      if (!t.done && !laundryTaskReady(t, day(), nowMinutes())) {
        alert('⚠️ Antes debe terminar la fase anterior de la colada en esta ubicación.');
        return;
      }
      if(!t.done&&typeof textileReturnReady==='function'&&!textileReturnReady(t,day()))return;
      if(!t.done&&typeof confirmLaundryCompletion==='function'&&!confirmLaundryCompletion(t,day()))return;
      if(t.treadmillMission && (t.done || !completeTreadmillMission(t,day()))) return;
      if(t.done&&typeof allowConsumptionUndo==='function'&&!allowConsumptionUndo(t))return;
      t.done = !t.done;
      t.doneDate = t.done ? day() : null;
      let entry = Object.entries(s.plans || {}).find(([d, p]) =>
          p.items.some((i) => i.taskId === t.id && (i.status !== 'skipped' || d === day()))
        ),
        p = entry?.[1];
      if (p) {
        let i = p.items.find((i) => i.taskId === t.id);
        if (i) {
          i.status = t.done ? 'done' : 'pending';
          if(t.done&&typeof recordFoodConsumption==='function')recordFoodConsumption(t,i,entry[0]);
          if (t.done) {
            if (i.kind !== 'fixed') {
              i.end = entry[0] === day() ? nowMinutes() : i.end;
              i.start = Math.min(i.start ?? i.end, i.end);
            }
            i.unscheduled = false;
          }
          reschedule(p, entry[0] === day() ? nowMinutes() : p.start, entry[0]);
        }
      }
      break;
    }
    case 'task-edit':
    case 'task-timing':
      if (t && !t.done) openMissionEditor(t);
      return;
    case 'mission-edit-cancel':
      document.getElementById('mission-editor-dialog')?.close();
      return;
    case 'priority':
      if (!t || t.done || isAutoWork(t)) return;
      if (!t.priority && s.tasks.filter((t) => t.priority && !t.done).length >= 3) {
        alert('Ya tienes tres prioridades pendientes.');
        return;
      }
      t.priority = !t.priority;
      rescheduleMissionPriority(t);
      break;
    case 'habit-edit': {
      if (!h) return;
      let name = prompt('Nombre', h.name);
      if (name === null || !name.trim()) return;
      let cat = prompt('Categoría: ' + cats.join(', '), h.cat);
      if (cat === null || !cats.includes(cat)) return;
      let raw = prompt('Días por semana (1-7)', h.target);
      if (raw === null) return;
      let target = Number(raw);
      if (!Number.isInteger(target) || target < 1 || target > 7) return;
      Object.assign(h, { name: name.trim(), cat, target });
      break;
    }
    case 'habit-week-prev':
      habitWeekOffset--;
      render();
      return;
    case 'habit-week-next':
      habitWeekOffset = Math.min(0, habitWeekOffset + 1);
      render();
      return;
    case 'habit-day': {
      let d = b.dataset.date;
      if (!h || d > day()) return;
      if (s.tasks.some((t) => t.done && t.habitId === h.id && t.doneDate === d)) {
        alert('Registro vinculado a una misión completada.');
        return;
      }
      h.days = h.days.includes(d) ? h.days.filter((x) => x !== d) : [...h.days, d];
      break;
    }
    case 'habit-toggle':
      if (s.tasks.some((t) => t.done && t.habitId === h.id && t.doneDate === day())) {
        alert(
          'Este hábito se ha registrado al completar una misión. Deshaz la misión para cambiarlo.'
        );
        render();
        return;
      }
      h.days = h.days.includes(day()) ? h.days.filter((d) => d !== day()) : [...h.days, day()];
      break;
    case 'goal-toggle':
      g.done = !g.done;
      g.doneDate = g.done ? day() : null;
      break;
    case 'step-toggle': {
      let m = g.steps.find((m) => m.id === b.dataset.step);
      m.done = !m.done;
      break;
    }
    case 'step-delete':
      if (!confirm('¿Eliminar este hito?')) return;
      g.steps = g.steps.filter((m) => m.id !== b.dataset.step);
      break;
    case 'task-delete':
    case 'habit-delete':
    case 'goal-delete':
    case 'reward-delete': {
      if (a === 'task-delete') {
        if (retirementAction(t) !== 'task-delete' || !confirm('¿Eliminar esta misión pendiente?')) return;
        s.tasks = s.tasks.filter((task) => task.id !== id);
        replanAffectedMissions((item) => item.taskId === id);
        for (const plan of Object.values(s.plans || {}))
          plan.items = plan.items.filter((item) => item.taskId !== id);
        break;
      }
      if (!confirm('¿Eliminar este elemento? Se perderán sus registros y puntos asociados.')) return;
      let k = {
        'habit-delete': 'habits',
        'goal-delete': 'goals',
        'reward-delete': 'rewards',
      }[a];
      s[k] = s[k].filter((i) => i.id !== id);
      break;
    }
    case 'redeem':
      if (coins() < r.cost) return;
      if (!confirm('¿Canjear ' + r.name + ' por ' + r.cost + ' monedas?')) return;
      s.redemptions.push({ name: r.name, cost: r.cost, date: day() });
      break;
    case 'conflict-preserve-session':
      try { await preserveLivePendingConflict(); }
      catch (error) { alert('⚠️ ' + error.message); }
      return;
    case 'conflict-cloud':
      await resolveWithCloud();
      return;
    case 'retire-history': {
      if (!confirm('Cierra primero las demás pestañas de Mi aventura diaria. Se conservará una copia exacta del archivo antiguo en IndexedDB. ¿Liberar espacio?')) return;
      try {
        if (!ready || busy || dirty || conflict) throw Error('Espera a que termine la sincronización');
        const owner = account, generation = sessionGeneration;
        busy = true;
        try { await retirePrimaryRecoveryOriginal(owner); }
        finally {
          if (owner === account && generation === sessionGeneration) {
            busy = false;
            if (dirty) flush();
          }
        }
        if (owner === account && generation === sessionGeneration) render();
      } catch (error) { alert('⚠️ ' + error.message); }
      return;
    }
    case 'mirror-history':
      try { await openMirrorRecoveryHistory(); }
      catch (error) { alert('⚠️ ' + error.message); }
      return;
    case 'mirror-export':
    case 'mirror-restore': {
      try {
        const version = selectedMirrorRecoveryVersion(id);
        if (a === 'mirror-restore') {
          if (confirm('¿Restaurar esta copia adicional? El estado actual se conservará en el historial.')) {
            await restoreVersion(version);
            document.getElementById('mirror-recovery-dialog')?.close();
          }
        } else await exportEncryptedVersion(version);
      } catch (error) { alert('⚠️ ' + error.message); }
      return;
    }
    case 'conflict-export-legacy':
    case 'conflict-export':
    case 'version-export':
    case 'version-restore':
    case 'export-encrypted': {
      try {
        const version = a === 'export-encrypted' ? s :
          a === 'conflict-export' ? conflictedLocal?.data :
          a === 'conflict-export-legacy' ? (localPendingConflict ? decodeLegacyPending(localPendingConflict.legacyText)?.data : null) :
            selectedVisibleRecoveryVersion(id);
        if (!version) return;
        if (a === 'version-restore') {
          if (confirm('¿Restaurar esta versión? El estado actual se conservará en el historial.')) {
            await restoreVersion(version);
          }
        } else await exportEncryptedVersion(version);
      } catch (error) {
        alert('⚠️ ' + error.message);
      }
      return;
    }
    case 'export': {
      if (!confirm('Esta copia contiene datos privados sin cifrar. ¿Continuar?')) return;
      let url = URL.createObjectURL(
          new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' })
        ),
        link = document.createElement('a');
      link.href = url;
      link.download = 'mi-aventura-' + day() + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    case 'verify-backup':
      $('verify-backup-file').click();
      return;
    case 'import':
      $('file').click();
      return;
    case 'reset':
      if (s.financeVault) {
        alert('⚠️ Esta operación no está disponible mientras Dinero está cifrado.');
        return;
      }
      if (prompt('Esta acción borra todos los datos. Escribe BORRAR para confirmar.') !== 'BORRAR')
        return;
      s = fresh();
      break;
    default:
      return;
  }
  save();
});
document.addEventListener('input', (e) => {
  if (e.target.matches('[data-form="activity-edit"] [name="mins"]')) {
    const fixed = e.target.form.elements.namedItem('fixedMinutes');
    if (fixed) fixed.checked = true;
  }
  if (e.target.matches('[data-shopping-search]')) filterShoppingCatalog(e.target);
  if (e.target.matches('[data-mission-search]')) {
    missionSearch = e.target.value;
    e.target.closest('.mission-finder').querySelector('.mission-search-results').innerHTML =
      missionSearchResults(missionSearch);
  }
  if (e.target.matches('[data-library-search]')) {
    librarySearch = e.target.value;
    refreshLibraryList();
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.matches('[data-form="prepare-day"] [name="context"]') && typeof dwellingGymDefaults === 'function') {
    const defaults = dwellingGymSettings(e.target.value, s.dayPreferences?.[planDate()], null);
    for (const [field, value] of Object.entries(defaults)) {
      const input = e.target.form.elements.namedItem(field);
      if (!input) continue;
      if (field === 'gymMins') input.innerHTML = durationOptions(value);
      else input.value = typeof value === 'number' ? durationText(value) : value;
    }
    return;
  }
  if (e.target.matches('[data-meal-field]')) {
    updateMealPlanChoice(e.target);
    return;
  }
  if (e.target.matches('[data-recipe-filter]')) {
    filterShoppingRecipes(e.target.closest('.recipe-book'));
    return;
  }
  if (e.target.matches('[data-assistant-category]')) {
    assistantCategory = e.target.value;
    render();
    return;
  }
  if (e.target.matches('[data-library-filter]')) {
    let k = e.target.dataset.libraryFilter;
    if (k === 'category') libraryCategory = e.target.value;
    if (k === 'state') libraryState = e.target.value;
    if (k === 'moment') libraryMoment = e.target.value;
    refreshLibraryList();
    return;
  }
  if (e.target.id === 'agenda-date') {
    if (e.target.value) {
      agendaDate = e.target.value;
      render();
    }
    return;
  }
  if (e.target.matches('[data-kind]')) {
    let f = e.target.form;
    f.querySelector('.fixed-fields').hidden = e.target.value !== 'fixed';
    f.querySelector('.window-fields').hidden = e.target.value !== 'window';
    return;
  }
  if (e.target.matches('[data-shopping-store]')) {
    const hours = new FormData(e.target.form);
    document.getElementById('shopping-editor')?.close();
    openShoppingEditor(day(), e.target.value, {
      mealDeadline: hours.get('mealDeadline'), fixedStart: hours.get('fixedStart'),
    });
    return;
  }
  if (e.target.matches('[data-duration]')) {
    const custom = e.target.form.querySelector('.custom-duration');
    custom.hidden = e.target.value !== 'custom';
    custom.querySelector('input').disabled = custom.hidden;
    return;
  }
  if (e.target.id === 'available') {
    available = Number(e.target.value);
    render();
    return;
  }
  if(e.target.id==='verify-backup-file'){
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    try{await verifyPortableBackup(file);}
    catch(error){alert('⚠️ No se pudo comprobar la copia: '+error.message);}
    return;
  }
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const generation = sessionGeneration;
  try {
    let v = JSON.parse(await e.target.files[0].text());
    if (v?.format === 'adventure-encrypted') {
      const password = await backupPassword(false);
      if (!password) return;
      v = await decryptAdventureBackup(v, password);
    }
    if (!valid(v)) throw Error('Formato incompatible');
    if (confirm('¿Sustituir los datos actuales por la copia?')) {
      if (generation !== sessionGeneration) throw Error('La sesión ha cambiado');
      await restoreVersion(v);
    }
  } catch (err) {
    alert('No se pudo importar: ' + err.message);
  } finally {
    e.target.value = '';
  }
});
if (!valid(s)) s = fresh();
