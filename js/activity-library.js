'use strict';

// Biblioteca de actividades y registro manual.
let librarySearch = '',
  libraryCategory = '',
  librarySelected = '',
  libraryState = 'all',
  libraryMoment = 'all',
  libraryMode = '';
function libraryNormalize(v) {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
function frequencyLabel(x) {
  return x[5] === 1
    ? 'Diaria'
    : x[5] > 1
      ? 'Cada ' + x[5] + ' días'
      : x[4] === 'conditional'
        ? 'Según necesidad'
        : 'Flexible';
}
function discoveryActivityLink(x) {
  const city=dayPreferences(day()).context;
  const queries={
    'buscar-eventos-siete-dias':'agenda cultural próximos siete días '+city,
    'descubrir-aficion-nueva':'ideas de aficiones creativas individuales para principiantes',
    'investigar-curiosidad-cientifica':'curiosidades científicas divulgación',
    'descubrir-gastronomia':'tradiciones gastronómicas del mundo'
  };
  if(!Object.hasOwn(queries,x[0]))return '';
  return '<a href="https://www.google.com/search?q='+esc(encodeURIComponent(queries[x[0]]))+'" target="_blank" rel="noopener noreferrer">Buscar ideas</a>';
}
function libraryRows() {
  let filtered = activityCatalog().filter(
    (x) =>
      (!libraryCategory || x[2] === libraryCategory) &&
      libraryNormalize(x[1]).includes(libraryNormalize(librarySearch)) &&
      (libraryState === 'all' ||
        (libraryState === 'active') !== !!s.optionalDisabled?.includes(x[0])) &&
      (libraryMoment === 'all' || activityTime(x) === libraryMoment)
  );
  return {
    count: filtered.length,
    html:
      filtered
        .map(
          (x) =>
            '<div class="row"><div class="grow"><strong>' +
            esc(x[1]) +
            '</strong><br><small>' +
            esc(x[2]) +
            ' · ' +
            durationText(x[3]) +
            ' · ' +
            frequencyLabel(x) +
            (s.optionalDisabled?.includes(x[0]) ? ' · Desactivada' : '') +
            '</small><br><small>' +
            esc(opportunityReason(x, day())) +
            '</small></div><div class="actions"><button data-action="activity-log-open" data-id="' +
            esc(x[0]) +
            '">Registrar</button><button data-action="activity-edit" data-id="' +
            esc(x[0]) +
            '">Editar</button>' + discoveryActivityLink(x) + '</div></div>'
        )
        .join('') || empty('No hay actividades que coincidan.'),
  };
}
function refreshLibraryList() {
  let list = document.querySelector('[data-library-list]'),
    count = document.querySelector('[data-library-count]');
  if (!list || !count) return;
  let r = libraryRows();
  list.innerHTML = r.html;
  count.textContent = r.count + (r.count === 1 ? ' actividad' : ' actividades');
}
function activityMomentOptions(v) {
  return [
    ['any', 'Cualquier momento'],
    ['morning', 'Mañana (05–11)'],
    ['day', 'Día (09–19)'],
    ['evening', 'Noche (desde 19)'],
  ]
    .map(
      ([k, n]) => '<option value="' + k + '" ' + (v === k ? 'selected' : '') + '>' + n + '</option>'
    )
    .join('');
}
function optionalPanel() {
  let x = activityCatalog().find((x) => x[0] === librarySelected),
    r = libraryRows(),
    editor = '';
  if (libraryMode === 'new' || (x && libraryMode === 'edit')) {
    let isNew = libraryMode === 'new';
    editor =
      '<form data-form="' +
      (isNew ? 'activity-create' : 'activity-edit') +
      '" class="activity-editor"><input type="hidden" name="key" value="' +
      esc(x?.[0] || '') +
      '"><h3>' +
      (isNew ? 'Nueva actividad' : esc(x[1])) +
      '</h3>' +
      (isNew
        ? '<label>Nombre<input name="name" maxlength="160" required></label><label>Área<select name="cat">' +
          opts(cats) +
          '</select></label>'
        : '') +
      '<label>Duración (hh:mm)' + durationInput('mins', x?.[3] ?? 10) +
      '</label>' +
      (learnsHomeDuration(x)
        ? '<label class="wish-check"><input type="checkbox" name="fixedMinutes" ' +
          (s.activityPrefs?.[x[0]]?.mins != null ? 'checked' : '') +
          '><span>Fijar esta duración en ambas viviendas</span></label>' +
          '<small>Sin marcar, se estima por vivienda a partir de tres registros válidos con cronómetro. Editar la duración la fija.</small>'
        : '') +
      '<label>Frecuencia (días; 0 = flexible)<input type="number" name="freq" min="0" max="365" required value="' +
      (x?.[5] ?? 0) +
      '"></label><label>Momento preferente<select name="time">' +
      activityMomentOptions(x ? activityTime(x) : 'any') +
      '</select></label><label class="wish-check"><input type="checkbox" name="enabled" ' +
      (!x || !s.optionalDisabled?.includes(x[0]) ? 'checked' : '') +
      '><span>Proponer esta actividad</span></label>' +
      (x
        ? '<p class="muted">' + esc(opportunityReason(x, day())) + ' · ' + esc(x[2]) + '</p>'
        : '') +
      '<div class="actions"><button class="primary">Guardar cambios</button>' +
      (x
        ? '<button type="button" data-action="activity-reset" data-id="' +
          esc(x[0]) +
          '">Restaurar valores iniciales</button>'
        : '') +
      '<button type="button" data-action="activity-close">Cerrar</button></div></form>';
  } else if (x && libraryMode === 'log') {
    editor =
      '<form data-form="activity-log" class="activity-editor"><input type="hidden" name="key" value="' +
      esc(x[0]) +
      '"><h3>Registrar · ' +
      esc(x[1]) +
      '</h3><label>Fecha<input type="date" name="date" max="' +
      day() +
      '" value="' +
      day() +
      '" required></label><label>Duración real (hh:mm)' + durationInput('mins', x[3]) +
      '</label><p class="muted">Se registrará en el historial sin inventar una hora ni añadir un bloque al horario. Si ya hay una misión equivalente pendiente, se completará.</p><div class="actions"><button class="primary">Registrar realizada</button><button type="button" data-action="activity-close">Cancelar</button></div></form>';
  }
  return panel(
    'Biblioteca de actividades',
    '<p class="muted">Crea tus actividades, registra lo que has hecho y personaliza las próximas propuestas.</p><button class="primary" data-action="activity-new">＋ Nueva actividad</button><div class="library-filters"><input data-library-search placeholder="Buscar actividad" value="' +
      esc(librarySearch) +
      '"><select data-library-filter="category"><option value="">Todas las áreas</option>' +
      cats
        .map(
          (c) =>
            '<option value="' +
            esc(c) +
            '" ' +
            (c === libraryCategory ? 'selected' : '') +
            '>' +
            esc(c) +
            '</option>'
        )
        .join('') +
      '</select><select data-library-filter="state">' +
      [
        ['all', 'Todos los estados'],
        ['active', 'Activas'],
        ['disabled', 'Desactivadas'],
      ]
        .map(
          ([k, n]) =>
            '<option value="' +
            k +
            '" ' +
            (k === libraryState ? 'selected' : '') +
            '>' +
            n +
            '</option>'
        )
        .join('') +
      '</select><select data-library-filter="moment"><option value="all" ' +
      (libraryMoment === 'all' ? 'selected' : '') +
      '>Cualquier franja</option>' +
      activityMomentOptions(libraryMoment).replace('Cualquier momento', 'Sin preferencia') +
      '</select></div>' +
      editor +
      '<p class="muted" data-library-count>' +
      r.count +
      (r.count === 1 ? ' actividad' : ' actividades') +
      '</p><div class="activity-list" data-library-list>' +
      r.html +
      '</div>'
  );
}
function registerActivity(x, d, mins) {
  if (
    !x ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
    d > day() ||
    !Number.isInteger(mins) ||
    mins < 1 ||
    mins > 1440
  )
    return false;
  let p = s.plans?.[d],
    ctx = dayPreferences(d).context,
    existing = s.tasks.find(
      (t) =>
        t.done &&
        t.doneDate === d &&
        equivalentActivity(x, t) &&
        (x[2] !== 'Casa' || !t.optionalContext || t.optionalContext === ctx)
    );
  if (existing) return false;
  let t = s.tasks.find(
    (t) =>
      !t.done &&
      (t.date || day()) === d &&
      equivalentActivity(x, t) &&
      !Object.values(s.plans || {}).some((p) => p.items.some((i) => i.taskId === t.id && i.run))
  );
  if (!t && s.tasks.some((t) => !t.done && (t.date || day()) === d && equivalentActivity(x, t)))
    return false;
  if (t) {
    t.done = true;
    t.doneDate = d;
    t.optionalKey = x[0];
    t.optionalContext = ctx;
    t.manualMinutes = mins;
    t.manualEnd = d === day() ? nowMinutes() : null;
    for (const plan of Object.values(s.plans || {}))
      plan.items = plan.items.filter((i) => i.taskId !== t.id);
  } else {
    s.tasks.push({
      id: uid(),
      name: x[1],
      cat: x[2],
      mins,
      priority: false,
      done: true,
      doneDate: d,
      date: d,
      optionalKey: x[0],
      optionalContext: ctx,
      manualMinutes: mins,
      manualEnd: d === day() ? nowMinutes() : null,
    });
  }
  return true;
}

