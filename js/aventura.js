'use strict';
// Mundo, personaje y progresión de aventura.
const realm = [
  { name: 'Refugio de la aventurera', icon: '🏡', cat: 'Inicio', need: 0 },
  { name: 'Santuario de fuerza', icon: '⚔️', cat: 'Salud', need: 30 },
  { name: 'Biblioteca arcana', icon: '📚', cat: 'Hobbies', need: 60 },
  { name: 'Jardín lunar', icon: '🌿', cat: 'Casa', need: 90 },
  { name: 'Torre del tiempo', icon: '⌛', cat: 'Organización', need: 120 },
  { name: 'Tesorería de cristal', icon: '💎', cat: 'Finanzas', need: 150 },
];
const skillXP = (c) =>
  s.tasks.filter((t) => t.done && !t.noReward && t.cat === c).length * 10 +
  s.habits.filter((h) => h.cat === c).reduce((a, h) => a + habitRewardDays(h).length * 5, 0) +
  s.goals.filter((g) => g.done && g.cat === c).length * 25;
const loot = [
  { name: 'Colgante lunar', icon: '☾', need: 20 },
  { name: 'Familiar: gato de sombra', icon: '🐈‍⬛', need: 50 },
  { name: 'Capa de las estrellas', icon: '✧', need: 100 },
  { name: 'Cristal de la aurora', icon: '💎', need: 150 },
];
function portrait() {
  let x = xp(),
    cape = x >= 100 && s.equipped?.includes('Capa de las estrellas'),
    moon = x >= 20 && s.equipped?.includes('Colgante lunar'),
    cat = x >= 50 && s.equipped?.includes('Familiar: gato de sombra');
  return `<svg viewBox="0 0 360 400" role="img" aria-label="Ilustración vectorial de una aventurera de pelo azul"><defs><radialGradient id="halo"><stop stop-color="#83bfff" stop-opacity=".35"/><stop offset="1" stop-color="#83bfff" stop-opacity="0"/></radialGradient><linearGradient id="hair" x2="1" y2="1"><stop stop-color="#081c4a"/><stop offset=".5" stop-color="#245ed0"/><stop offset="1" stop-color="#55c9ef"/></linearGradient><linearGradient id="coat" x2="0" y2="1"><stop stop-color="${cape ? '#4964a5' : '#252739'}"/><stop offset="1" stop-color="#090d17"/></linearGradient></defs><circle cx="180" cy="170" r="158" fill="url(#halo)"/><circle cx="180" cy="170" r="132" fill="none" stroke="#8aadd6" stroke-opacity=".45"/><circle cx="180" cy="170" r="119" fill="none" stroke="#8aadd6" stroke-opacity=".25" stroke-dasharray="2 7"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 73 + 11) % 350}" cy="${(i * 41 + 13) % 350}" r="${i % 3 ? 1 : 2}" fill="#c6e1ff" opacity=".65"/>`).join('')}<path d="M57 400Q76 292 130 271L133 204Q88 177 103 110Q116 43 179 41Q263 36 264 132L281 336Q263 379 245 400Z" fill="url(#hair)" stroke="#10172c" stroke-width="3"/><path d="M60 400Q73 316 144 287L159 268H201L215 287Q288 310 304 400Z" fill="url(#coat)" stroke="#758bb3" stroke-width="2"/><path d="M158 235L155 280L180 307L205 280L202 235Z" fill="#d5a99d"/><path d="M122 146Q112 114 142 89Q180 65 218 91Q247 112 238 160L232 205Q217 253 180 260Q144 250 128 210Z" fill="#eac7b7" stroke="#7f5862" stroke-width="1.5"/><path d="M104 149Q87 67 151 49Q219 26 252 92Q268 131 246 203L235 259L232 135L217 122L215 147L144 147L143 127L128 154L121 281Q101 248 104 149Z" fill="url(#hair)" stroke="#182d68" stroke-width="2"/><path d="M139 174Q151 164 168 174M192 174Q207 164 220 174" fill="none" stroke="#483447" stroke-width="3"/><path d="M139 181Q154 174 167 181Q153 190 139 181M193 181Q207 174 221 181Q207 190 193 181" fill="#fff4e8" stroke="#29243b"/><circle cx="154" cy="181" r="4" fill="#785b48"/><circle cx="207" cy="181" r="4" fill="#785b48"/><path d="M180 183L175 207L182 209M166 228Q180 233 194 228" fill="none" stroke="#9c6870" stroke-width="2"/><path d="M175 208Q180 220 185 208" fill="none" stroke="#c2c9d8" stroke-width="2"/><path d="M145 290L180 318L217 290M180 318V400M112 325L145 350L127 400M248 325L215 350L234 400" fill="none" stroke="#8596bb" stroke-width="2"/><path d="M153 267L180 286L207 267" fill="none" stroke="#20202c" stroke-width="5"/>${moon ? '<path d="M180 282a10 10 0 1 0 9 15a8 8 0 0 1 -9 -15" fill="#f2d594"/>' : ''}${cat ? '<g transform="translate(270 322)"><path d="M-24 0L-24 -28L-7 -16L7 -16L24 -28L24 0Q24 22 0 24Q-24 22 -24 0" fill="#080c15" stroke="#7393bb"/><circle cx="-9" cy="0" r="3" fill="#a2f5ef"/><circle cx="9" cy="0" r="3" fill="#a2f5ef"/></g>' : ''}</svg>`;
}
function worldArt() {
  let positions = [
    [300, 145],
    [138, 105],
    [470, 104],
    [115, 240],
    [470, 245],
    [300, 290],
  ];
  return `<div class="world-scene"><svg viewBox="0 0 600 390" role="img" aria-label="Mapa ilustrado de tu reino"><defs><linearGradient id="land" x2="0" y2="1"><stop stop-color="#405875"/><stop offset="1" stop-color="#1b3643"/></linearGradient></defs><rect width="600" height="390" fill="#101d35"/><circle cx="508" cy="46" r="25" fill="#cadff5"/><path d="M0 85L85 20L156 90L250 16L359 91L448 30L600 88V390H0" fill="#263a57"/><path d="M48 174Q47 75 250 77Q440 52 558 171Q608 279 449 348Q281 396 95 322Q17 268 48 174" fill="url(#land)" stroke="#56738b" stroke-width="2"/><path d="M138 105Q230 168 300 145T470 104M300 145Q208 226 115 240M300 145Q425 193 470 245M300 145V290" fill="none" stroke="#baa88a" stroke-opacity=".5" stroke-width="12" stroke-linecap="round"/>${Array.from(
    { length: 20 },
    (_, i) => {
      let x = (i * 83 + 33) % 580,
        y = 75 + ((i * 59) % 275);
      return `<path d="M${x} ${y}l-12 25h7l-10 15h12v8h6v-8h12l-10 -15h7Z" fill="#142e37"/>`;
    }
  ).join('')}${positions
    .map(([x, y], i) => {
      let unlocked = xp() >= realm[i].need;
      return `<g data-action="building-open" data-id="${i}" style="cursor:pointer" transform="translate(${x} ${y})" opacity="${unlocked ? 1 : 0.35}"><ellipse cy="33" rx="41" ry="13" fill="#0a1626" opacity=".6"/><path d="M-30 0L0 -16L30 0V30L0 44L-30 30Z" fill="#9a8f84" stroke="#30364a"/><path d="M-38 2L0 -40L38 2L0 20Z" fill="${i % 2 ? '#435b96' : '#355e84'}" stroke="#131f35" stroke-width="2"/><path d="M0 -40V20" stroke="#a4b9d1" opacity=".5"/><path d="M-9 40V21L1 17V43" fill="#34364a"/><path d="M12 19L23 14V25L12 30Z" fill="${unlocked ? '#f4d28a' : '#566578'}"/><text y="65" fill="#e4edfc" text-anchor="middle" font-size="10">${unlocked ? '✓' : '🔒'} ${esc(realm[i].name)}</text></g>`;
    })
    .join('')}</svg></div>`;
}
let selectedBuilding = null;
function buildingMatches(r, t) {
  if (r.cat === 'Salud')
    return /gimnasio|entrenamiento|entrenar|powerlifting|movilidad|caminar|paseo|deporte/i.test(
      t.name || ''
    );
  if (r.cat === 'Inicio')
    return (
      (t.cat === 'Salud' && !buildingMatches({ cat: 'Salud' }, t)) ||
      /rutina de mañana|rutina de noche|higiene/i.test(t.name || '')
    );
  return t.cat === r.cat && !t.noReward;
}
function buildingView(r) {
  let relevant = s.tasks.filter((t) => buildingMatches(r, t)),
    done = relevant.filter((t) => t.done),
    w = week(),
    today = day(),
    weekly = done.filter((t) => t.doneDate >= w && t.doneDate <= today),
    pending = relevant
      .filter((t) => !t.done && (t.date || today) >= today)
      .sort((a, b) => (a.date || today).localeCompare(b.date || today)),
    hs = s.habits.filter((h) => buildingMatches(r, h)),
    points =
      done.filter((t) => !t.noReward).length * 10 +
      hs.reduce((a, h) => a + habitRewardDays(h).length * 5, 0),
    gymDays = new Set(
      [
        ...done
          .filter((t) => /gimnasio|entrenar fuerza|powerlifting/i.test(t.name))
          .map((t) => t.doneDate),
        ...hs
          .filter((h) => /gimnasio|entrenar fuerza|powerlifting/i.test(h.name))
          .flatMap(habitDays),
      ].filter((d) => d >= w && d <= today)
    ),
    unlocked = xp() >= r.need;
  return (
    panel(
      r.icon + ' ' + esc(r.name),
      '<button data-action="building-back">← Volver al mundo</button><p class="muted">' +
        (unlocked
          ? 'Edificio desbloqueado'
          : 'Vista previa · ' + r.need + ' XP totales para desbloquear') +
        '</p><div class="stats"><div class="stat"><small>Experiencia del área</small><div class="big">' +
        points +
        '</div></div><div class="stat"><small>Esta semana</small><div class="big">' +
        weekly.length +
        '</div></div><div class="stat"><small>' +
        (r.cat === 'Salud' ? 'Días de gimnasio' : 'Actividades realizadas') +
        '</small><div class="big">' +
        (r.cat === 'Salud' ? gymDays.size + '/4' : done.length) +
        '</div></div></div>'
    ) +
    panel(
      'Próximas actividades',
      pending
        .slice(0, 8)
        .map(
          (t) =>
            '<div class="row"><div class="grow">' +
            esc(t.name) +
            '<br><small>' +
            esc(spanishDate(t.date || today)) +
            ' · ' +
            durationText(t.mins) +
            '</small></div></div>'
        )
        .join('') || empty('No hay actividades previstas en esta área.')
    ) +
    panel(
      'Hábitos relacionados',
      hs
        .map(
          (h) =>
            '<div class="row"><div class="grow">' +
            esc(h.name) +
            '</div><small>' +
            habitDays(h).filter((d) => d >= w && d <= today).length +
            '/' +
            h.target +
            ' esta semana</small></div>'
        )
        .join('') || empty('Todavía no hay hábitos relacionados.')
    ) +
    panel(
      'Historial del edificio',
      done
        .slice()
        .sort((a, b) => (b.doneDate || '').localeCompare(a.doneDate || ''))
        .slice(0, 12)
        .map(
          (t) =>
            '<div class="row"><div class="grow">✓ ' +
            esc(t.name) +
            '</div><small>' +
            esc(spanishDate(t.doneDate || today)) +
            '</small></div>'
        )
        .join('') || empty('Aquí aparecerán tus actividades completadas.')
    )
  );
}
function world() {
  if (selectedBuilding !== null && realm[selectedBuilding])
    return buildingView(realm[selectedBuilding]);
  return panel(
    'Tu refugio lunar',
    `<p class="muted">Explora tus edificios y consulta las actividades de cada área.</p>${worldArt()}<div class="world-grid">${realm.map((r, j) => `<div class="world-tile ${xp() < r.need ? 'locked' : ''}"><span class="medal">${r.icon}</span><strong>${r.name}</strong><small>${xp() >= r.need ? 'Desbloqueado' : r.need + ' XP para desbloquear'}</small><button data-action="building-open" data-id="${j}">${xp() >= r.need ? 'Entrar' : 'Vista previa'}</button></div>`).join('')}</div>`
  );
}

function character() {
  return (
    panel(
      'La aventurera',
      `<div class="character-art lunar-canonical" role="img" aria-label="Retrato de la bruja guerrera lunar"></div><div class="stats"><div class="stat"><small>Nivel</small><div class="big">${1 + Math.floor(xp() / 100)}</div></div><div class="stat"><small>Experiencia</small><div class="big">${xp()}</div></div><div class="stat"><small>Monedas</small><div class="big">${coins()}</div></div></div><div class="bar"><i style="width:${xp() % 100}%"></i></div>`
    ) +
    panel(
      'Árbol de habilidades',
      cats
        .map(
          (c, i) =>
            `<div class="skill"><strong>${['⚔ Fuerza', '💎 Gestión económica', '🌿 Cuidado del hogar', '⌛ Organización', '✦ Conocimiento y creatividad'][i]}</strong><div class="bar"><i style="width:${skillXP(c) % 100}%"></i></div><small>Nivel ${1 + Math.floor(skillXP(c) / 100)} · ${skillXP(c)} XP</small></div>`
        )
        .join('')
    ) +
    panel(
      'Inventario y vestuario',
      `<div class="world-grid">${loot
        .map((r) => {
          let unlocked = xp() >= r.need,
            eq = s.equipped?.includes(r.name);
          return `<div class="world-tile ${unlocked ? '' : 'locked'}"><span class="medal">${r.icon}</span><strong>${r.name}</strong><small>${unlocked ? 'Desbloqueado' : r.need + ' XP necesarios'}</small>${unlocked ? `<button data-action="equip" data-name="${esc(r.name)}">${eq ? 'Desequipar' : 'Equipar'}</button>` : ''}</div>`;
        })
        .join(
          ''
        )}</div><p class="muted">El equipamiento se conserva en tu inventario. Su representación en las nuevas ilustraciones queda pendiente.</p>`
    )
  );
}
function hero() {
  let x = xp(),
    l = s.logs[day()]?.morning,
    p = getPlan(),
    i = p?.items
      .filter((i) => i.status === 'pending' && !i.unscheduled)
      .sort((a, b) => a.start - b.start)[0],
    eligible = s.tasks.filter(
      (t) =>
        !t.done &&
        (!t.date || t.date <= day()) &&
        !Object.entries(s.plans || {}).some(
          ([d, p]) => d > day() && p.items.some((i) => i.taskId === t.id)
        )
    ),
    next = eligible.find((t) => t.priority) || eligible[0];
  return `<section class="hero"><div class="portrait">${portrait()}</div><div class="hero-info"><span class="eyebrow">Capítulo ${1 + Math.floor(x / 100)} · Tu aventura</span><h2>La aventurera</h2><p class="muted">${esc(s.context)} · Energía ${esc(l?.energy || 'sin registrar')} · Ánimo ${esc(l?.mood || 'sin registrar')}</p><div class="stats"><div class="stat"><small>Nivel</small><div class="big">${1 + Math.floor(x / 100)}</div></div><div class="stat"><small>Experiencia</small><div class="big">${x} XP</div></div><div class="stat"><small>Monedas</small><div class="big">${coins()}</div></div></div><div class="bar"><i style="width:${x % 100}%"></i></div><small>${100 - (x % 100)} XP hasta el siguiente nivel</small><div class="mission"><span class="eyebrow">✦ Próxima misión</span><h3>${esc(i?.name || next?.name || 'Diseña tu jornada')}</h3>${i ? `<small>${clock(i.start)} – ${clock(i.end)}</small>` : next ? `<small>${durationText(next.mins)}</small>` : '<small>Añade una misión y genera tu horario.</small>'}<div class="actions" style="margin-top:10px">${i ? `<button class="primary" data-action="plan-done" data-id="${esc(i.id)}">Completar</button>` : next ? `<button class="primary" data-action="task-toggle" data-id="${esc(next.id)}">Completar</button>` : ''}<button data-tab="Personaje">Mi personaje</button></div></div></div></section>`;
}
