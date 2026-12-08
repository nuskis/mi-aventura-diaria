'use strict';
// Seguimiento semanal de hábitos e historial.
let habitWeekOffset = 0;
function habitMatrix() {
  let w = datePlus(week(), habitWeekOffset * 7);
  return `<div class="actions"><button data-action="habit-week-prev">←</button><small>${spanishDate(w)} – ${spanishDate(datePlus(w, 6))}</small><button data-action="habit-week-next" ${habitWeekOffset >= 0 ? 'disabled' : ''}>→</button></div><div class="habitmatrix"><span></span>${[...'LMXJVSD'].map((x) => `<small>${x}</small>`).join('')}${s.habits
    .map(
      (h) =>
        `<span>${esc(h.name)}<small> ${habitDays(h).filter((d) => d >= w && d <= datePlus(w, 6)).length}/${h.target}</small></span>${Array.from(
          { length: 7 },
          (_, j) => {
            let d = datePlus(w, j),
              yes = habitDays(h).includes(d);
            return `<button class="${yes ? 'yes' : ''}" data-action="habit-day" data-id="${esc(h.id)}" data-date="${d}" aria-label="${esc(h.name)} ${d}" ${d > day() ? 'disabled' : ''}>${yes ? '✓' : '·'}</button>`;
          }
        ).join('')}`
    )
    .join('')}</div>`;
}
function habits() {
  return panel(
    'Hábitos flexibles',
    `<p class="muted">Objetivos semanales, sin rachas ni penalizaciones.</p>${habitMatrix()}<details class="creation"><summary>＋ Nuevo hábito</summary><form data-form="habit"><input name="name" required placeholder="Nuevo hábito"><select name="cat">${opts(cats)}</select><label>Veces/semana<input name="target" type="number" min="1" max="7" value="3" required style="width:90px"></label><button class="primary">Añadir</button></form></details>` +
      (s.habits
        .map((h) => {
          let n = habitDays(h).filter((d) => d >= week() && d <= day()).length;
          return `<div class="row"><input type="checkbox" aria-label="Registrar hábito hoy" data-action="habit-toggle" data-id="${esc(h.id)}" ${habitDays(h).includes(day()) ? 'checked' : ''}><div class="grow">${esc(h.name)} <span class="tag">${esc(h.cat)}</span><div class="bar"><i style="width:${Math.min(100, (n / h.target) * 100)}%"></i></div><small>${n}/${h.target} días esta semana · +5 XP por día</small><div class="weekdots">${Array.from({ length: 7 }, (_, i) => `<span class="${habitDays(h).includes(datePlus(week(), i)) ? 'yes' : ''}" title="${datePlus(week(), i)}">${'LMXJVSD'[i]}</span>`).join('')}</div></div><button data-action="habit-edit" data-id="${esc(h.id)}">Editar</button><button data-action="habit-delete" data-id="${esc(h.id)}">×</button></div>`;
        })
        .join('') || empty('Todavía no tienes hábitos.'))
  );
}
function goals() {
  return panel(
    'Campañas y objetivos',
    `<details class="creation"><summary>＋ Nuevo objetivo</summary><form data-form="goal"><input name="name" required placeholder="Nuevo objetivo"><select name="cat">${opts(cats)}</select><button class="primary">Crear</button></form></details>` +
      (s.goals
        .map(
          (g) =>
            `<div class="row"><input type="checkbox" aria-label="Completar objetivo" data-action="goal-toggle" data-id="${esc(g.id)}" ${g.done ? 'checked' : ''}><div class="grow"><strong class="${g.done ? 'done' : ''}">${esc(g.name)}</strong> <span class="tag">${esc(g.cat)}</span><small> · +25 XP</small><div class="bar"><i style="width:${g.done ? 100 : g.steps.length ? (100 * g.steps.filter((m) => m.done).length) / g.steps.length : 0}%"></i></div>${g.steps.map((m) => `<div class="row"><input type="checkbox" aria-label="Completar hito" data-action="step-toggle" data-id="${esc(g.id)}" data-step="${esc(m.id)}" ${m.done ? 'checked' : ''}><div class="grow ${m.done ? 'done' : ''}">${esc(m.name)}</div><button data-action="step-delete" data-id="${esc(g.id)}" data-step="${esc(m.id)}">×</button></div>`).join('')}<details class="creation"><summary>＋ Añadir hito</summary><form data-form="step" data-id="${esc(g.id)}"><input name="name" required placeholder="Añadir hito"><button>Añadir</button></form></details></div><button data-action="goal-delete" data-id="${esc(g.id)}">×</button></div>`
        )
        .join('') || empty('Crea un objetivo y divídelo en hitos pequeños.'))
  );
}
function rewards() {
  return (
    panel(
      'Tienda de recompensas',
      `<p>Saldo: <strong>${coins()} monedas</strong></p><p class="muted">Monedas virtuales. Canjear no implica comprar nada con dinero real.</p><details class="creation"><summary>＋ Nueva recompensa</summary><form data-form="reward"><input name="name" required placeholder="Nueva recompensa"><label>Precio en monedas<input name="cost" type="number" min="1" max="100000" value="10" required></label><button class="primary">Crear</button></form></details>` +
        (s.rewards
          .map(
            (r) =>
              `<div class="row"><div class="grow">${esc(r.name)}<br><small>${r.cost} monedas</small></div><button data-action="redeem" data-id="${esc(r.id)}" ${coins() < r.cost ? 'disabled' : ''}>Canjear</button><button data-action="reward-delete" data-id="${esc(r.id)}">×</button></div>`
          )
          .join('') || empty('Añade recompensas que te apetezcan.'))
    ) +
    panel(
      'Inventario de recompensas',
      s.redemptions
        .slice()
        .reverse()
        .map(
          (r) =>
            `<div class="row"><div class="grow">${esc(r.name)}<br><small>${esc(r.date)} · ${r.cost} monedas</small></div></div>`
        )
        .join('') || empty('Aún no has canjeado recompensas.')
    )
  );
}
function weeklyOverview() {
  let w = week(),
    d = day(),
    totals = {},
    work = 0,
    manual = 0;
  for (let j = 0; j < 7; j++) {
    let date = datePlus(w, j);
    if (date > d) break;
    let p = s.plans?.[date];
    if (p) {
      work += workMinutes(p, date, date === d ? nowMinutes() : 1440);
      for (let i of p.items.filter((i) => i.status === 'done' && !workTask(i))) {
        let t = s.tasks.find((t) => t.id === i.taskId);
        if (t) {
          let mins = Math.max(0, i.end - i.start - pauseMinutes(i.actualPauses, i.start, i.end));
          totals[t.cat] = (totals[t.cat] || 0) + mins;
        }
      }
    }
  }
  for (let t of s.tasks.filter(
    (t) => t.done && t.doneDate >= w && t.doneDate <= d && Number.isFinite(t.manualMinutes)
  )) {
    totals[t.cat] = (totals[t.cat] || 0) + t.manualMinutes;
    manual += t.manualMinutes;
  }
  let max = Math.max(1, work, ...Object.values(totals));
  return panel(
    'Esta semana',
    '<p class="muted">' +
      esc(spanishDate(w)) +
      ' – ' +
      esc(spanishDate(d)) +
      ' · Tiempo registrado, no previsto.</p>' +
      [['Trabajo', work], ...Object.entries(totals)]
        .map(
          ([c, m]) =>
            '<div class="week-metric"><div class="work-progress-head"><strong>' +
            esc(c) +
            '</strong><small>' +
            durationText(m) +
            '</small></div><progress max="' +
            max +
            '" value="' +
            m +
            '"></progress></div>'
        )
        .join('') +
      '<small>Incluye ' +
      durationText(manual) +
      ' de registros manuales. Las actividades sin duración registrada no se estiman.</small>'
  );
}
// Agrupa el diario en una pasada sin recortar el historial ni cambiar su orden.
function activityHistoryIndex(tasks, habits, goals, logs) {
  const dates = new Map();
  const entry = date => {
    if (!dates.has(date)) dates.set(date, { tasks: [], habits: [], goals: [] });
    return dates.get(date);
  };
  for (const date of Object.keys(logs)) entry(date);
  let completed = 0, habitCount = 0, goalCount = 0;
  for (const task of tasks) if (task.done) {
    completed++;
    if (task.doneDate) entry(task.doneDate).tasks.push(task);
  }
  for (const habit of habits) {
    const days = habitDays(habit);
    habitCount += days.length;
    for (const date of new Set(days)) if (date) entry(date).habits.push(habit);
  }
  for (const goal of goals) if (goal.done) {
    goalCount++;
    if (goal.doneDate) entry(goal.doneDate).goals.push(goal);
  }
  return { dates, completed, habitCount, goalCount };
}
function history() {
  const { dates, completed, habitCount, goalCount } = activityHistoryIndex(s.tasks, s.habits, s.goals, s.logs);
  return (
    lunarEvolution() +
    weeklyOverview() +
    panel(
      'Tu progreso',
      `<div class="stats"><div class="stat"><small>Misiones</small><div class="big">${completed}</div></div><div class="stat"><small>Hábitos registrados</small><div class="big">${habitCount}</div></div><div class="stat"><small>Objetivos logrados</small><div class="big">${goalCount}</div></div></div>`
    ) +
    panel(
      'Diario de actividad',
      [...dates.keys()]
        .filter(Boolean)
        .sort()
        .reverse()
        .map(
          (d) =>
            `<h3>${esc(spanishDate(d))}</h3><div class="row"><div class="grow">${dates.get(d).tasks
              .map(
                (t) =>
                  `✓ ${esc(t.name)}${Number.isFinite(t.manualMinutes) ? ' · ' + durationText(t.manualMinutes) + ' (registro manual)' : ''}<br>`
              )
              .join('')}${dates.get(d).habits
              .map((h) => `✓ ${esc(h.name)}<br>`)
              .join('')}${dates.get(d).goals
              .map((g) => `★ ${esc(g.name)}<br>`)
              .join('')}${['morning', 'night']
              .map((k) => {
                let l = s.logs[d]?.[k];
                return l
                  ? `<p><small>${k === 'morning' ? 'Mañana' : 'Noche'} · Energía ${esc(l.energy)} · Ánimo ${esc(l.mood)}${Number.isFinite(l.time) ? ` · Tiempo registrado anteriormente: ${durationText(l.time)}` : ''}</small><br>${esc(l.note)}</p>`
                  : '';
              })
              .join('')}</div></div>`
        )
        .join('') || empty('El historial se llenará a medida que avances.')
    )
  );
}
