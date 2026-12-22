'use strict';
// Importación de calendarios y clasificación de compromisos.
const GOOGLE_ID = '814699603366-eid6ngkp5duborqgjjvk9aaudf4u502a.apps.googleusercontent.com';
const GOOGLE_SCOPES =
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.readonly';
let gToken = '',
  gExpiry = 0,
  gCalendars = [],
  gSelected = new Set(),
  gMessage = '',
  gBusy = false,
  gModes = {},
  gDiag = [];
function googleKey(e) {
  return e.key || JSON.stringify([e.date, e.start, e.end, e.name]);
}
function googleOccurrenceIdentity(uid, original) {
  const time = original && original.includes('T') ? Date.parse(original) : NaN;
  return JSON.stringify(['ical', uid, Number.isFinite(time) ? new Date(time).toISOString() : original]);
}

function googleStableOccurrence(event) {
  if (event.identity) return event.identity;
  if (!event.occurrence || event.allDay) return event.occurrence;
  // Los estados de antes de esta versión guardaban también la fecha de la agenda.
  try {
    const [uid, original, date] = JSON.parse(event.occurrence);
    if (typeof uid !== 'string' || typeof original !== 'string' || date !== event.date)
      return event.occurrence;
    const [calendar, eventId] = JSON.parse(googleKey(event));
    if (uid === calendar && original === eventId)
      return JSON.stringify(['calendar', calendar, eventId]);
    return googleOccurrenceIdentity(uid, original);
  } catch {
    return event.occurrence;
  }
}

function googlePreferenceKey(event) {
  const identity = googleStableOccurrence(event);
  return identity ? 'occurrence:' + identity : googleKey(event);
}
function googlePreference(preferences, event) {
  return preferences?.[googlePreferenceKey(event)] ??
    preferences?.['occurrence:' + event.occurrence] ?? preferences?.[googleKey(event)];
}
function googleOutingKey(event) {
  return 'google:' + (event.occurrence || googleKey(event));
}
function googleOutingPreferenceKey(event) {
  return 'google:' + (googleStableOccurrence(event) || googleKey(event));
}
function googleIsWork(event) {
  return googlePreference(s.googleWork, event) === true;
}
function googleBlocks(d) {
  return googleEvents(d).filter((event) => event.busy !== false);
}
function googleEvents(d) {
  const events = new Map();
  // Una reunión registrada es ya una actividad del plan, no otro bloque externo.
  const recorded = new Set((s.plans?.[d]?.items || []).map(item => item.googleMeetingKey).filter(Boolean));
  for (const event of s.googleAgenda?.blocks || []) {
    if (event.date !== d || !Number.isFinite(event.start) || !Number.isFinite(event.end) ||
      event.start < 0 || event.end > 1440 || event.end <= event.start) continue;
    const key = googlePreferenceKey(event);
    if (recorded.has(key)) continue;
    const previous = events.get(key);
    const busy = googlePreference(s.googleOverrides, event) ?? event.busy;
    if (!previous || (previous.busy === false && busy !== false)) {
      events.set(key, { ...event, busy });
    }
  }
  return [...events.values()];
}
// Se conserva la ocurrencia importada: nunca se escribe en Google Calendar.
function googleMeetingEligible(event) {
  return !!event && !event.allDay && !event.continues && event.busy !== false && googleIsWork(event);
}
function googleMeetingStartButton(event, date, active = false) {
  if (!googleMeetingEligible(event) || date !== day() || event.start > nowMinutes() ||
      s.plans?.[date]?.closedAt != null) return '';
  return '<button class="primary" data-action="google-meeting-start" data-id="' +
    esc(googleKey(event)) + '"' + (active ? ' disabled' : '') + '>Empezar</button>';
}
function startGoogleMeeting(plan, event, date, now) {
  if (!googleMeetingEligible(event) || date !== day() || now < event.start ||
      plan.closedAt != null || plan.items.some(item => item.run ||
        item.googleMeetingKey === googlePreferenceKey(event))) return false;
  const task = { id: uid(), name: event.name, cat: 'Trabajo', mins: event.end - event.start,
    done: false, priority: false, date, kind: 'fixed', at: event.start,
    noReward: true, workMeeting: true, keepDate: true };
  const item = planItem(task);
  Object.assign(item, { start: event.start, end: event.end,
    googleMeetingKey: googlePreferenceKey(event),
    googleTreadmillKey: 'g:' + date + ':' + event.start + ':' + event.end + ':' + event.name });
  s.tasks.push(task);
  plan.items.push(item);
  if (!executionStart(plan, item, now, date)) {
    plan.items = plan.items.filter(row => row !== item);
    s.tasks = s.tasks.filter(row => row !== task);
    return false;
  }
  return true;
}
function releaseGoogleMeeting(plan, item) {
  if (!item.googleMeetingKey) return false;
  plan.items = plan.items.filter(row => row !== item);
  s.tasks = s.tasks.filter(task => task.id !== item.taskId);
  return true;
}

// Promueve ajustes antiguos antes de reemplazar los eventos durante una importación.
function preserveGooglePreferences(events) {
  for (const event of events) {
    if (!event.occurrence && !event.identity) continue;
    const stableKey = googlePreferenceKey(event);
    for (const preferences of [s.googleWork, s.googleOverrides]) {
      const previous = googlePreference(preferences, event);
      if (previous !== undefined && preferences[stableKey] === undefined)
        preferences[stableKey] = previous;
    }
    const settings = s.outingPreferences;
    const stableOuting = googleOutingPreferenceKey(event);
    const previous = settings?.[googleOutingKey(event)] ?? settings?.['google:' + googleKey(event)];
    if (previous && !settings[stableOuting]) settings[stableOuting] = previous;
  }
}

function replaceGoogleAgenda(agenda) {
  const previous = s.googleAgenda?.blocks || [];
  preserveGooglePreferences([...previous, ...agenda.blocks]);
  const plannedSources = new Map(previous.filter((event) => !event.continues && s.plans?.[event.date])
    .map((event) => [googlePreferenceKey(event), event.date]));
  s.googleAgenda = agenda;

  for (const event of agenda.blocks) {
    if (s.plans?.[event.date] || googleIsWork(event)) continue;
    const busy = googlePreference(s.googleOverrides, event) ?? event.busy;
    if (!outingEligible({ ...event, busy })) continue;
    const oldDate = plannedSources.get(googlePreferenceKey(event));
    if (!oldDate || oldDate === event.date) continue;
    if (outingPlanSegments({ items: [] }, event.date).length) getOrCreateDayPlan(event.date);
  }
  for (const date of Object.keys(s.plans || {}).sort()) {
    if (date < agenda.from || date >= agenda.until) continue;
    const plan = s.plans[date];
    reschedule(plan, date === day() ? nowMinutes() : plan.start, date);
  }
  normalizePlans();
}

function googleAgendaControls(date) {
  const agenda = s.googleAgenda;
  const canRefresh = !!agenda?.selected?.length;
  const last = agenda?.fetched
    ? 'Última importación · ' + esc(dateTimeText(agenda.fetched))
    : 'Aún no hay una importación.';
  const outside = agenda && (date < agenda.from || date >= agenda.until)
    ? '<small>⚠️ Esta fecha queda fuera del intervalo importado.</small>' : '';
  return '<section class="panel agenda-calendar" aria-label="Google Calendar">' +
    '<div><strong>Google Calendar</strong><small>' + last + '</small>' + outside + '</div>' +
    '<div class="actions">' +
    (canRefresh ? '<button data-google="refresh-agenda"' + (gBusy || !ready || conflict ? ' disabled' : '') +
      '>Actualizar calendario</button>' : '') +
    '<button data-google="settings">' + (canRefresh ? 'Gestionar calendarios' : 'Configurar Google Calendar') +
    '</button></div><p role="status">' + esc(gMessage) + '</p></section>';
}

function googleDay(date) {
  if (!s.googleAgenda || s.plans?.[date]) return '';
  const events = googleEvents(date).sort((a, b) => a.start - b.start);
  if (!events.length) return '';
  return panel('Compromisos de Google Calendar', events.map((event) =>
    '<div class="row"><span>' + (event.busy === false ? 'ℹ' : '🔒') + ' ' +
    clock(event.start) + '–' + clock(event.end) + '</span><div class="grow">' +
    esc(event.name) + '</div>' + (outingEligible(event) && !googleIsWork(event) && date >= day()
      ? outingButton(googleOutingKey(event), event.name) : '') + '</div>').join(''));
}

function refreshGoogleAgenda() {
  const agenda = s.googleAgenda;
  if (!ready || conflict || gBusy || !agenda?.selected?.length) return;
  const refresh = { selected: [...agenda.selected], modes: { ...agenda.modes } };
  if (gToken && Date.now() < gExpiry) googleImport(refresh.selected, refresh.modes);
  else googleConnect(refresh);
}

function googleSettings() {
  let g = s.googleAgenda;
  return panel(
    'Google Calendar',
    `<p>Consulta tus calendarios personales y reserva sus horas ocupadas. Solo lectura.</p><div class="actions"><button class="primary" data-google="connect" ${gBusy ? 'disabled' : ''}>${gToken && Date.now() < gExpiry ? 'Cambiar cuenta / renovar acceso' : 'Conectar con Google'}</button>${gCalendars.length ? '<button data-google="import" ' + (gBusy ? 'disabled' : '') + '>Importar / actualizar</button>' : ''}${g ? '<button data-google="remove" ' + (gBusy ? 'disabled' : '') + '>Quitar datos importados</button>' : ''}</div><p role="status">${esc(gMessage)}</p>${gCalendars.map((c, i) => `<label class="calendar-choice"><input type="checkbox" data-google-choice="${i}" ${gSelected.has(c.id) ? 'checked' : ''} ${gBusy ? 'disabled' : ''}><span>${esc(c.summaryOverride || c.summary || 'Calendario')}${c.primary ? ' (principal)' : ''}</span><select aria-label="Tipo de calendario" data-google-mode="${i}"><option value="busy" ${!['info', 'strict'].includes(gModes[c.id]) ? 'selected' : ''}>Bloquea</option><option value="strict" ${gModes[c.id] === 'strict' ? 'selected' : ''}>Bloquea con hora</option><option value="info" ${gModes[c.id] === 'info' ? 'selected' : ''}>Informativo</option></select></label>`).join('')}${g ? `<p>Última importación: ${esc(dateTimeText(g.fetched))} · ${g.blocks.length} bloques ocupados.</p>` : ''}${gDiag.length ? `<details><summary>Diagnóstico de importación (sin nombres)</summary>${gDiag.map((x) => `<p>${esc(x.date)} · ${esc(x.type)} · ${esc(x.result)} · ${x.count}</p>`).join('')}</details>` : ''}<small>Importación de 31 días. Los horarios se guardan en tu cuenta; el acceso temporal a Google no se guarda. Actualiza manualmente antes de planificar si hay cambios.</small>`
  );
}
async function googlePages(path, params, token) {
  let out = [],
    page;
  do {
    let q = new URLSearchParams(params);
    if (params.eventTypes) {
      q.delete('eventTypes');
      for (const type of params.eventTypes.split(',')) q.append('eventTypes', type);
    }
    if (page) q.set('pageToken', page);
    let r = await fetch('https://www.googleapis.com/calendar/v3/' + path + '?' + q, {
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!r.ok) throw Error('Google Calendar: HTTP ' + r.status);
    let j = await r.json();
    out.push(...(j.items || []));
    page = j.nextPageToken;
  } while (page);
  return out;
}
function googleConnect(refresh = null) {
  if (!ready || conflict || gBusy) return;
  if (!window.google?.accounts?.oauth2) {
    gMessage = 'Google todavía no está disponible. Recarga la página.';
    render();
    return;
  }
  let owner = account;
  try {
    let tc = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_ID,
      scope: GOOGLE_SCOPES,
      include_granted_scopes: false,
      callback: async (r) => {
        if (owner !== account || !ready || conflict) return;
        if (r.error || !r.access_token) {
          gMessage = 'Autorización no completada: ' + (r.error || 'sin acceso');
          render();
          return;
        }
        if (!google.accounts.oauth2.hasGrantedAllScopes(r, ...GOOGLE_SCOPES.split(' '))) {
          gMessage = 'Debes autorizar ambos permisos de lectura.';
          render();
          return;
        }
        gToken = r.access_token;
        gExpiry = Date.now() + Number(r.expires_in || 3600) * 1000 - 30000;
        gBusy = true;
        gMessage = 'Consultando calendarios…';
        render();
        let importAfterConnect = false;
        try {
          const calendars = (await googlePages('users/me/calendarList', { maxResults: '250' }, gToken))
            .filter((c) => ['owner', 'writer', 'reader'].includes(c.accessRole));
          if (owner !== account || !ready || conflict) return;
          gCalendars = calendars;
          let previous = s.googleAgenda?.selected || [];
          gModes = { ...(s.googleAgenda?.modes || {}) };
          gSelected = new Set(
            gCalendars
              .filter((c) => (previous.length ? previous.includes(c.id) : c.primary))
              .map((c) => c.id)
          );
          importAfterConnect = refresh && refresh.selected.every((id) => gSelected.has(id));
          gMessage = refresh && !importAfterConnect
            ? '⚠️ Faltan calendarios de la última importación. Comprueba la cuenta de Google o revisa la selección.'
            : 'Selecciona los calendarios y pulsa Importar / actualizar.';
        } catch (e) {
          gMessage = e.message;
        } finally {
          gBusy = false;
          render();
        }
        if (importAfterConnect) await googleImport(refresh.selected, refresh.modes);
      },
      error_callback: (e) => {
        gMessage = 'No se abrió o se cerró la autorización de Google.';
        render();
      },
    });
    tc.requestAccessToken({ prompt: 'select_account' });
  } catch (e) {
    gMessage = e.message;
    render();
  }
}
function googleLocalDate(x) {
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
function googleEventBlocks(e, from, until, mode = 'busy') {
  if (
    e.status === 'cancelled' ||
    e.attendees?.some((a) => a.self && a.responseStatus === 'declined')
  )
    return [];
  let all = !!e.start?.date,
    a = all ? new Date(e.start.date + 'T00:00:00') : new Date(e.start?.dateTime),
    b = all ? new Date(e.end?.date + 'T00:00:00') : new Date(e.end?.dateTime);
  if (!Number.isFinite(+a) || !Number.isFinite(+b) || b <= a) return [];
  let out = [];
  for (let d = from; d < until; d = datePlus(d, 1)) {
    let lo = new Date(d + 'T00:00:00'),
      hi = new Date(datePlus(d, 1) + 'T00:00:00');
    if (a >= hi || b <= lo) continue;
    let start = a <= lo ? 0 : a.getHours() * 60 + a.getMinutes(),
      end = b >= hi ? 1440 : b.getHours() * 60 + b.getMinutes() + (b.getSeconds() > 0 ? 1 : 0);
    if (end > start)
      out.push({
        date: d,
        start,
        end,
        busy:
          mode !== 'info' &&
          ((!all &&
            (mode === 'strict' ||
              e.eventType === 'fromGmail' ||
              travelType(e.summary))) ||
            (e.transparency !== 'transparent' &&
              !['birthday', 'workingLocation'].includes(e.eventType))),
        name: String(
          e.summary || (e.visibility === 'private' ? 'Ocupado (privado)' : 'Ocupado')
        ).slice(0, 250),
        key: JSON.stringify([e.calendarKey || '', e.id || e.summary || '', d, start, end]),
        allDay: all,
        continues: a < lo,
        outingEnd: !all && a >= lo && b >= hi
          ? googleLocalDate(b) === datePlus(d, 1)
            ? 1440 + b.getHours() * 60 + b.getMinutes() + Number(b.getSeconds() > 0)
            : 2880
          : undefined,
        occurrence: e.iCalUID ? JSON.stringify([e.iCalUID, e.originalStartTime?.dateTime || '', d]) :
          e.id ? JSON.stringify([e.calendarKey || '', e.id, d]) : undefined,
        identity: all ? undefined : e.iCalUID
          ? googleOccurrenceIdentity(e.iCalUID, e.originalStartTime?.dateTime || '')
          : e.id ? JSON.stringify(['calendar', e.calendarKey || '', e.id]) : undefined,
        ...(e.location && travelType(e.summary)==='train' ? {
          departureStation:/\bbarcelona[ -]+sants\b/i.test(e.location) ? 'Barcelona Sants' : 'Otra'
        } : {}),
        type: e.eventType || 'default',
      });
  }
  return out;
}
async function googleImport(selected = [...gSelected], modes = { ...gModes }) {
  if (gBusy || !ready || conflict) return;
  if (!gToken || Date.now() >= gExpiry) {
    gMessage = 'El permiso temporal ha caducado. Pulsa Conectar con Google.';
    render();
    return;
  }
  if (!selected.length) {
    gMessage = 'Selecciona al menos un calendario.';
    render();
    return;
  }
  let owner = account,
    from = day(),
    travelHistoryFrom = datePlus(from, -31),
    until = datePlus(from, 31),
    token = gToken;
  gBusy = true;
  gMessage = 'Importando compromisos…';
  render();
  try {
    let blocks = [],
      diag = new Map();
    for (let id of selected) {
      let events = await googlePages(
        'calendars/' + encodeURIComponent(id) + '/events',
        {
          timeMin: new Date(travelHistoryFrom + 'T00:00:00').toISOString(),
          timeMax: new Date(until + 'T00:00:00').toISOString(),
          singleEvents: 'true',
          showDeleted: 'false',
          maxResults: '2500',
          eventTypes: 'default,fromGmail,birthday,focusTime,outOfOffice,workingLocation',
        },
        token
      );
      for (let e of events) {
        // Solo los viajes anteriores se conservan para sugerir la ubicación del ritual.
        let b = googleEventBlocks({ ...e, calendarKey: id }, travelType(e.summary) ? travelHistoryFrom : from, until, modes[id]);
        blocks.push(...b);
        let date = String(e.start?.date || e.start?.dateTime || 'sin fecha').slice(0, 10),
          type = e.eventType || 'default',
          result = b.length ? (b.some((x) => x.busy) ? 'ocupado' : 'informativo') : 'omitido';
        let k = JSON.stringify([
          date,
          type,
          result + (e.transparency === 'transparent' ? ' · disponible' : ''),
        ]);
        diag.set(k, (diag.get(k) || 0) + 1);
      }
    }
    if (owner !== account || !ready || conflict) throw Error('La sesión ha cambiado');
    let unique = new Map(blocks.map((e) => [googleKey(e), e]));
    gDiag = [...diag]
      .map(([k, count]) => {
        let [date, type, result] = JSON.parse(k);
        return { date, type, result, count };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    replaceGoogleAgenda({
      selected,
      modes,
      from,
      until,
      fetched: new Date().toISOString(),
      blocks: [...unique.values()],
    });
    gMessage = 'Importación completada. Los horarios existentes se han reajustado.';
    save();
  } catch (e) {
    if (e.message === 'Google Calendar: HTTP 401' && token === gToken) gExpiry = 0;
    gMessage = '⚠️ ' + e.message + ' · Se conserva la última importación si existe.';
  } finally {
    gBusy = false;
    render();
  }
}
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-google-mode]')) {
    let c = gCalendars[Number(e.target.dataset.googleMode)];
    if (c) gModes[c.id] = e.target.value;
    return;
  }
  if (!e.target.matches('[data-google-choice]')) return;
  let c = gCalendars[Number(e.target.dataset.googleChoice)];
  if (c) {
    if (e.target.checked) gSelected.add(c.id);
    else gSelected.delete(c.id);
  }
});
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-google]');
  if (!b) return;
  if (b.dataset.google === 'connect') googleConnect();
  else if (b.dataset.google === 'import') googleImport();
  else if (b.dataset.google === 'refresh-agenda') refreshGoogleAgenda();
  else if (b.dataset.google === 'settings') {
    tab = 'Ajustes';
    render();
    const connect = document.querySelector('[data-google="connect"]');
    const settings = connect?.closest('details');
    if (settings) settings.open = true;
    connect?.focus();
  }
  else if (
    b.dataset.google === 'remove' &&
    ready &&
    !conflict &&
    !gBusy &&
    confirm('¿Quitar los compromisos importados de Mi aventura diaria? No se borrarán de Google.')
  ) {
    delete s.googleAgenda;
    for (const [d, p] of Object.entries(s.plans || {}))
      if (d >= day()) reschedule(p, d === day() ? nowMinutes() : p.start, d);
    gMessage = 'Datos importados retirados. Regenera el horario si lo necesitas.';
    save();
  }
});
