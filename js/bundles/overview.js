// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/adventure.js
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
// Cada paisaje se abre con la experiencia global, sin gastar monedas.
const lunarScenes=[
  {id:'pines',name:'Bosque de medianoche',need:0,rank:'Aprendiz lunar',sky:'#142449',light:'#7db6ca'},
  {id:'spire',name:'Observatorio de amatista',need:300,rank:'Guardiana astral',sky:'#302351',light:'#e997cb'},
  {id:'aurora',name:'Fiordo de la aurora',need:800,rank:'Hechicera boreal',sky:'#052c46',light:'#55e4cb'},
  {id:'eclipse',name:'Ciudad del eclipse',need:1600,rank:'Soberana del eclipse',sky:'#321935',light:'#ffb26a'}
];
function lunarStage(points) {
  return lunarScenes.filter(scene=>scene.need<=points).at(-1);
}
function activeLandscape(points) {
  return lunarScenes.find(scene=>scene.id===s.lunarLandscape && scene.need<=points) || lunarStage(points);
}
function landscapeArt(scene) {
  const towers=scene.id==='spire'||scene.id==='eclipse';
  const moon=scene.id==='eclipse'?'<circle cx="414" cy="79" r="44" fill="#281931" stroke="#ffe3a2" stroke-width="4"/>':
    '<circle cx="414" cy="79" r="34" fill="#fff5d8"/>';
  const skyline=Array.from({length:26},(_,i)=>{
    const x=i*22-8,y=182+(i*43)%78;
    if(towers) return `<g transform="translate(${x} ${y})"><path d="M0 130V0L10 -${i%3?22:56} 20 0V130Z" fill="#14132d"/><path d="M6 9v7m8 6v8M6 38v5" stroke="${scene.light}" stroke-width="2"/></g>`;
    return `<path transform="translate(${x} ${y})" fill="#0b1c2f" d="M0 100V45H-22L-9 24H-17L-6 5H-11L2 -27 14 5H9L19 24H13L26 45H5V100Z"/>`;
  }).join('');
  return `<svg class="realm-view" viewBox="0 0 540 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${Array.from({length:48},(_,i)=>`<circle cx="${i*137%540}" cy="${i*71%148}" r="${i%5?0.8:1.6}" fill="white" opacity=".75"/>`).join('')}
    ${moon}
    ${scene.id==='aurora'?'<path d="M-20 18Q84 175 258 51T570 73" fill="none" stroke="#83ffce" opacity=".6" stroke-width="44" style="filter:blur(13px)"/>':''}
    <path d="M0 152L65 86 119 141 168 115 308 182 391 139 430 153 505 94 540 139V310H0Z" fill="#273453" opacity=".85"/>
    <path d="M32 121L65 86 95 117 67 104 56 114 60 102ZM472 120L505 94 530 126 502 108 497 116 496 108Z" fill="#fff" opacity=".62"/>
    ${skyline}<path d="M0 263Q122 241 274 265T540 251V310H0Z" fill="#071126"/>
    </svg>`;
}
function landscapePanel(points) {
  const active=activeLandscape(points);
  return panel('Escenarios de la aventurera','<p>Fondo de Personaje · '+active.name+'</p>'+
    '<button data-action="landscape" data-id="auto" aria-pressed="'+(s.lunarLandscape===undefined)+'">Automático · '+lunarStage(points).name+'</button>'+
    '<div class="realm-gallery">'+lunarScenes.map(scene=>{
      const locked=points<scene.need;
      return `<button data-action="landscape" data-id="${scene.id}" ${locked?'disabled':''} aria-pressed="${scene===active && s.lunarLandscape===scene.id}">
        <span class="realm-canvas" style="--sky:${scene.sky};--glow:${scene.light}">${landscapeArt(scene)}</span>
        ${scene.name}<small>${locked?'Faltan '+(scene.need-points)+' XP':scene===active?'✓ En uso':'Elegir fondo'}</small></button>`;
    }).join('')+'</div>');
}
function wardrobePortrait(points) {
  const scene=activeLandscape(points), stage=lunarStage(points), next=lunarScenes.find(r=>r.need>points);
  const items=loot.filter(r=>points>=r.need && s.equipped?.includes(r.name));
  return `<div class="realm-canvas realm-avatar" style="--sky:${scene.sky};--glow:${scene.light}">${landscapeArt(scene)}${portrait()}</div>
    <h3>${stage.rank}</h3><p>${scene.name} · ${next?'Faltan '+(next.need-points)+' XP para '+next.name:'Todos los escenarios desbloqueados'}</p>
    <p class="muted">${items.length?items.map(r=>r.name).join(' · '):'Puedes equipar objetos en el inventario.'}</p>`;
}
function avatarOrnaments(points) {
  const ion=points>=800?'#9dfde6':'#f6d598';
  return (points>=300?`<path d="M114 116Q180 91 246 116L230 87 209 101 180 72 151 101 130 87Z" fill="#243357" stroke="${ion}" stroke-width="3"/><path d="M180 83l8 13-8 12-8-12Z" fill="${ion}"/>`:'')+
    (points>=800?'<path d="M105 54L81 35 92 65 65 61 88 82M255 54L279 35 268 65 295 61 272 82" fill="none" stroke="#9dfde6" stroke-width="3"/>':'')+
    (points>=1600?'<path fill="#ffdd94" d="M180 2l5 16 15 5-15 5-5 16-5-16-15-5 15-5Z"/>':'')+
    (points>=100 && s.equipped?.includes(loot[2].name)?'<path d="M67 381l8-21 25-8 9-27 21 9M229 333l13-8 15 34 31 16" stroke="#bce3ff" stroke-width="2" fill="none" stroke-dasharray="3 4"/>':'')+
    (points>=150 && s.equipped?.includes(loot[3].name)?'<g transform="translate(82 321)"><path d="M0 -28L17 -6 0 25-17 -6Z" fill="#42ddcd" stroke="#ecfffa" stroke-width="2"/><path d="M0 -28V25L17 -6Z" fill="#8a84ff"/><path d="M-17 -6H17L0 0Z" fill="#fff"/></g>':'');
}
function portrait() {
  let x = xp(),
    cape = x >= 100 && s.equipped?.includes('Capa de las estrellas'),
    moon = x >= 20 && s.equipped?.includes('Colgante lunar'),
    cat = x >= 50 && s.equipped?.includes('Familiar: gato de sombra');
  return `<svg viewBox="0 0 360 400" role="img" aria-label="Ilustración vectorial de una aventurera de pelo azul"><defs><radialGradient id="halo"><stop stop-color="#83bfff" stop-opacity=".35"/><stop offset="1" stop-color="#83bfff" stop-opacity="0"/></radialGradient><linearGradient id="hair" x2="1" y2="1"><stop stop-color="#081c4a"/><stop offset=".5" stop-color="#245ed0"/><stop offset="1" stop-color="#55c9ef"/></linearGradient><linearGradient id="coat" x2="0" y2="1"><stop stop-color="${cape ? '#4964a5' : '#252739'}"/><stop offset="1" stop-color="#090d17"/></linearGradient></defs><circle cx="180" cy="170" r="158" fill="url(#halo)"/><circle cx="180" cy="170" r="132" fill="none" stroke="#8aadd6" stroke-opacity=".45"/><circle cx="180" cy="170" r="119" fill="none" stroke="#8aadd6" stroke-opacity=".25" stroke-dasharray="2 7"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 73 + 11) % 350}" cy="${(i * 41 + 13) % 350}" r="${i % 3 ? 1 : 2}" fill="#c6e1ff" opacity=".65"/>`).join('')}<path d="M57 400Q76 292 130 271L133 204Q88 177 103 110Q116 43 179 41Q263 36 264 132L281 336Q263 379 245 400Z" fill="url(#hair)" stroke="#10172c" stroke-width="3"/><path d="M60 400Q73 316 144 287L159 268H201L215 287Q288 310 304 400Z" fill="url(#coat)" stroke="#758bb3" stroke-width="2"/><path d="M158 235L155 280L180 307L205 280L202 235Z" fill="#d5a99d"/><path d="M122 146Q112 114 142 89Q180 65 218 91Q247 112 238 160L232 205Q217 253 180 260Q144 250 128 210Z" fill="#eac7b7" stroke="#7f5862" stroke-width="1.5"/><path d="M104 149Q87 67 151 49Q219 26 252 92Q268 131 246 203L235 259L232 135L217 122L215 147L144 147L143 127L128 154L121 281Q101 248 104 149Z" fill="url(#hair)" stroke="#182d68" stroke-width="2"/><path d="M139 174Q151 164 168 174M192 174Q207 164 220 174" fill="none" stroke="#483447" stroke-width="3"/><path d="M139 181Q154 174 167 181Q153 190 139 181M193 181Q207 174 221 181Q207 190 193 181" fill="#fff4e8" stroke="#29243b"/><circle cx="154" cy="181" r="4" fill="#785b48"/><circle cx="207" cy="181" r="4" fill="#785b48"/><path d="M180 183L175 207L182 209M166 228Q180 233 194 228" fill="none" stroke="#9c6870" stroke-width="2"/><path d="M175 208Q180 220 185 208" fill="none" stroke="#c2c9d8" stroke-width="2"/><path d="M145 290L180 318L217 290M180 318V400M112 325L145 350L127 400M248 325L215 350L234 400" fill="none" stroke="#8596bb" stroke-width="2"/><path d="M153 267L180 286L207 267" fill="none" stroke="#20202c" stroke-width="5"/>${moon ? '<path d="M180 282a10 10 0 1 0 9 15a8 8 0 0 1 -9 -15" fill="#f2d594"/>' : ''}${cat ? '<g transform="translate(270 322)"><path d="M-24 0L-24 -28L-7 -16L7 -16L24 -28L24 0Q24 22 0 24Q-24 22 -24 0" fill="#080c15" stroke="#7393bb"/><circle cx="-9" cy="0" r="3" fill="#a2f5ef"/><circle cx="9" cy="0" r="3" fill="#a2f5ef"/></g>' : ''}${avatarOrnaments(x)}</svg>`;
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
  ) + landscapePanel(xp());
}

// Los retos se derivan del historial. No guardan saldos ni conceden XP por segunda vez.
function weeklyQuests(start, through) {
  const areas=new Set(), leisureDays=new Set(), restDays=new Set();
  for (const task of s.tasks) {
    const date=task.doneDate;
    if (!task.done || task.noReward || !date || date<start || date>through) continue;
    if (cats.includes(task.cat)) areas.add(task.cat);
    const key=task.optionalKey || task.leisureKey;
    if (['descansar-sin-obligaciones','dedicarme-un-rato-sin-movil','respiracion-consciente'].includes(key))
      restDays.add(date);
    else if (task.cat==='Hobbies' || task.personalProject) leisureDays.add(date);
  }
  for (const habit of s.habits) {
    if (cats.includes(habit.cat) && habitRewardDays(habit).some(d=>d>=start && d<=through))
      areas.add(habit.cat);
  }
  return [
    ['✦ Explorar tres áreas','Completa misiones o hábitos de tres áreas diferentes.',areas.size,3],
    ['📚 Volver a una afición','Dedica dos días a aficiones o proyectos personales.',leisureDays.size,2],
    ['☾ Tiempo para ti','Registra un descanso sin obligaciones, un rato sin móvil o respiración consciente.',restDays.size,1]
  ];
}
function weeklyQuestPanel() {
  const start=week(), today=day();
  const previous=weeklyQuests(datePlus(start,-7),datePlus(start,-1));
  const earned=previous.filter(([, ,count,target])=>count>=target).map(([title])=>title);
  const label=d=>d.slice(8)+'/'+d.slice(5,7);
  const rows=weeklyQuests(start,today).map(([title,description,count,target])=>{
    const value=Math.min(count,target);
    return '<div class="skill"><strong>'+title+'</strong><p>'+description+'</p><div class="bar"><i style="width:'+
      Math.round(value/target*100)+'%"></i></div><small>'+(value===target?'✓ Insignia conseguida':value+' de '+target)+'</small></div>';
  }).join('');
  return panel('Retos semanales · '+label(start)+' – '+label(datePlus(start,6)),
    '<p class="muted">Cada lunes empiezan tres retos opcionales. Puedes descansar sin perder niveles ni XP.</p>'+
    rows+(earned.length?fold('Insignias de la semana pasada',earned.map(name=>'<p>'+name+'</p>').join('')):''));
}

function personalProjects() {
  const groups=new Map();
  for (const task of s.tasks) {
    if (typeof task.personalProject!=='string' || !task.personalProject) continue;
    if (!groups.has(task.personalProject)) groups.set(task.personalProject,[]);
    groups.get(task.personalProject).push(task);
  }
  return groups;
}
function personalStepForm(project='') {
  return '<form data-form="personal-step">'+(project?
    '<input type="hidden" name="project" value="'+esc(project)+'">':
    '<label>Proyecto<input required maxlength="80" name="project" placeholder="Mi puzle de 1000 piezas"></label>')+
    '<label>Siguiente paso<input name="name" required maxlength="120" placeholder="Completar el borde superior"></label>'+
    '<label>Día<input type="date" name="date" required min="'+day()+'" value="'+day()+'"></label>'+
    '<label>Minutos<input type="number" name="mins" required min="5" max="120" value="30"></label>'+
    '<button class="primary">Añadir a mi agenda</button></form>';
}
function personalProjectPanel() {
  const rows=[...personalProjects()].map(([project,tasks])=>{
    const pending=tasks.find(t=>!t.done);
    const done=tasks.filter(t=>t.done).sort((a,b)=>String(b.doneDate).localeCompare(String(a.doneDate)) || tasks.indexOf(b)-tasks.indexOf(a));
    const history=done.map(t=>'<p>'+esc(t.doneDate||'')+' · '+esc(t.name)+'</p>').join('');
    return '<div class="skill" style="overflow-wrap:anywhere"><strong>'+esc(project)+'</strong>'+
      (done.length?'<p>Último avance · '+esc(done[0].name)+'</p>':'')+
      (pending?'<p>Pendiente · '+esc(pending.name)+' · '+esc(pending.date||'')+'</p>':fold('Continuar proyecto',personalStepForm(project)))+
      (history?fold('Pasos completados ('+done.length+')',history):'')+'</div>';
  }).join('');
  return panel('Mis proyectos personales','<p>Retoma un libro, un puzle o un aprendizaje. Elige un paso cada vez y márcalo como hecho desde tu agenda.</p>'+
    fold('Empezar un proyecto',personalStepForm())+rows);
}
function schedulePersonalStep(values) {
  const project=String(values.project||'').trim(), name=String(values.name||'').trim();
  const date=values.date, mins=Number(values.mins);
  if (!project || !name || project.length>80 || name.length>120 || !Number.isInteger(mins) ||
      mins<5 || mins>120 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date<day() ||
      datePlus(date,0)!==date || s.plans?.[date]?.closedAt!=null) return false;
  const existing=[...personalProjects()].find(([key])=>key.toLocaleLowerCase('es')===project.toLocaleLowerCase('es'));
  if (existing?.[1].some(t=>!t.done)) return false;
  const task={id:uid(),personalProject:existing?.[0]||project,name,cat:'Hobbies',mins,date,kind:'flex',done:false,priority:false};
  s.tasks.push(task);
  const plan=s.plans?.[date];
  if (plan) {
    plan.items.push(planItem(task));
    reschedule(plan,date===day()?nowMinutes():plan.start,date);
  }
  return true;
}

function character() {
  const inventory = wardrobeInventory();
  return characterSummary() + inventory + landscapePanel(xp()) + weeklyQuestPanel() + personalProjectPanel() + skillTree();
}
function characterSummary() {
  return (
    panel(
      'La aventurera',
      `${wardrobePortrait(xp())}<div class="stats"><div class="stat"><small>Nivel</small><div class="big">${1 + Math.floor(xp() / 100)}</div></div><div class="stat"><small>Experiencia</small><div class="big">${xp()}</div></div><div class="stat"><small>Monedas</small><div class="big">${coins()}</div></div></div><div class="bar"><i style="width:${xp() % 100}%"></i></div>`
    )
  );
}
function skillTree() {
  return panel(
      'Árbol de habilidades',
      cats
        .map(
          (c, i) =>
            `<div class="skill"><strong>${['⚔ Fuerza', '💎 Gestión económica', '🌿 Cuidado del hogar', '⌛ Organización', '✦ Conocimiento y creatividad'][i]}</strong><div class="bar"><i style="width:${skillXP(c) % 100}%"></i></div><small>Nivel ${1 + Math.floor(skillXP(c) / 100)} · ${skillXP(c)} XP</small></div>`
        )
        .join('')
    );
}
function wardrobeInventory() {
  return (panel(
      'Inventario y vestuario',
      `<div class="world-grid">${loot
        .map((r) => {
          let unlocked = xp() >= r.need,
            eq = s.equipped?.includes(r.name);
          return `<div class="world-tile ${unlocked ? '' : 'locked'}"><span class="medal">${r.icon}</span><strong>${r.name}</strong><small>${unlocked ? 'Desbloqueado' : r.need + ' XP necesarios'}</small>${unlocked ? `<button data-action="equip" data-name="${esc(r.name)}">${eq ? 'Desequipar' : 'Equipar'}</button>` : ''}</div>`;
        })
        .join(
          ''
        )}</div><p class="muted">Los objetos equipados se ven en tu retrato de Personaje.</p>`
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
;
// js/missions.js
'use strict';
// Búsqueda, localización y edición de misiones.
let lastAddedMission = '',
  missionSearch = '';
function openMissionEditor(t) {
  let loc = missionLocation(t);
  if (loc.i?.run) {
    alert('Finaliza o detén la actividad en curso antes de editarla.');
    return;
  }
  if (isAutoWork(t)) {
    alert(
      'Los bloques automáticos se configuran en Más → Rutina y jornada laboral. Puedes aplazarlos desde el horario.'
    );
    return;
  }
  let dialog = document.getElementById('mission-editor-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'mission-editor-dialog';
    document.body.append(dialog);
  }
  dialog.innerHTML =
    '<form data-form="mission-edit" data-id="' +
    esc(t.id) +
    '"><h2>Editar misión</h2><label>Nombre<input name="name" required maxlength="160" value="' +
    esc(t.name) +
    '"></label><label>Fecha<input type="date" name="date" min="' +
    day() +
    '" value="' +
    (loc.d < day() ? day() : loc.d) +
    '" required ' +
    (t.routineKey ? 'readonly' : '') +
    '></label><label>Área<select name="cat">' +
    opts([...cats, 'Trabajo'], isWorkMeeting(t) ? 'Trabajo' : t.cat) +
    '</select></label><label>Duración (hh:mm)<input name="duration" type="text" maxlength="5" ' +
    'pattern="[0-9]{1,2}:[0-5][0-9]" placeholder="00:30" value="' +
    clock(t.mins) +
    '" required></label>' +
    timingFields(t) +
    '<label class="wish-check"><input type="checkbox" name="priority" ' +
    (t.priority ? 'checked' : '') +
    '><span>Prioritaria</span></label><small class="muted">La fecha elegida se conserva aunque no haya hueco. Las citas fijas no se desplazan.</small><div class="actions"><button type="button" data-action="mission-edit-cancel">Cancelar</button><button class="primary">Guardar y reajustar</button></div></form>';
  if (!dialog.open) dialog.showModal();
}
function rescheduleMissionPriority(task) {
  const date = day();
  const currentOrFuture = Object.entries(s.plans || {}).find(([d, plan]) =>
    d >= date && plan.items.some((item) => item.taskId === task.id));
  const target = currentOrFuture?.[0] ?? (task.date > date ? task.date : date);
  const plan = currentOrFuture?.[1] ||
    (task.priority && eligibleTask(task, target) ? getOrCreateDayPlan(target) : null);
  if (!plan) return;
  if (!plan.items.some((item) => item.taskId === task.id)) plan.items.push(planItem(task));
  reschedule(plan, target === date ? nowMinutes() : plan.start, target);
}

function parseMissionDuration(value) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value || '');
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

function applyMissionEdit(t, v) {
  if (!t || t.done || isAutoWork(t)) return 'No se puede editar esta misión.';
  let loc = missionLocation(t),
    d = v.date,
    mins = parseMissionDuration(v.duration),
    name = (v.name || '').trim();
  if (loc.i?.run) return 'La actividad está en curso.';
  if (!Number.isInteger(mins) || mins < 1 || mins > 1440)
    return 'Indica la duración en horas:minutos, entre 00:01 y 24:00.';
  if (
    !name ||
    name.length > 160 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
    d < day() ||
    ![...cats, 'Trabajo'].includes(v.cat)
  )
    return 'Revisa nombre, fecha y área.';
  if (t.routineKey && d !== loc.d) return 'Las rutinas deben conservar su fecha.';
  let timing = readTiming(v, mins);
  if (!timing) return 'Revisa el tipo de horario y la franja.';
  if (v.cat === 'Trabajo' && timing.kind !== 'fixed')
    return 'Una reunión laboral necesita una hora fija.';
  if (timing.kind === 'fixed' && fixedConflict(d, timing.at, mins, t.id))
    return 'Coincide con otro compromiso fijo.';
  let source = s.plans?.[loc.d],
    old = loc.i;
  if (old && old.status === 'done') return 'La misión está completada.';
  const editedTiming = timing.kind !== t.kind ||
    (timing.kind === 'window' && (timing.from !== t.from || timing.to !== t.to)) ||
    (timing.kind === 'fixed' && timing.at !== t.at);
  if (editedTiming) delete t.autoGap;
  else if (v.priority && t.autoGap && t.kind === 'window' && t.to - t.from === t.mins) {
    timing = { kind: 'flex', at: undefined, from: undefined, to: undefined };
    delete t.autoGap;
  }
  let affected = new Set();
  for (let [date, p] of Object.entries(s.plans || {})) {
    if (p.items.some((i) => i.taskId === t.id)) {
      p.items = p.items.filter((i) => i.taskId !== t.id);
      affected.add(date);
    }
  }
  Object.assign(t, {
    name,
    cat: v.cat,
    mins,
    date: d,
    priority: !!v.priority,
    workMeeting: v.cat === 'Trabajo',
    noReward: v.cat === 'Trabajo',
    keepDate: true,
    ...timing,
  });
  if (isPetFeeding(t)) t.petTimeOverride = true;
  let p = s.plans?.[d];
  if (!p) {
    let l = dayPreferences(d);
    p = { start: parseClock(l.wake), end: parseClock(l.end), items: [] };
    (s.plans ??= {})[d] = p;
  }
  let i = old
    ? { ...old, name, duration: mins, status: 'pending', unscheduled: false, ...timing }
    : planItem(t);
  delete i.movedFrom;
  delete i.run;
  p.items.push(i);
  affected.add(d);
  for (let date of affected) {
    let q = s.plans[date];
    reschedule(q, date === day() ? nowMinutes() : q.start, date);
  }
  lastAddedMission = t.id;
  return null;
}
function missionLocation(t) {
  for (const [d, p] of Object.entries(s.plans || {})) {
    let i = p.items.find((i) => i.taskId === t.id);
    if (i)
      return {
        d,
        i,
        label:
          spanishDate(d) +
          ' · ' +
          (i.status === 'done'
            ? 'Completada'
            : i.status === 'skipped'
              ? 'Aplazada'
              : i.unscheduled
                ? 'Sin hueco'
                : clock(i.start) + '–' + clock(i.end)),
      };
  }
  return {
    d: t.date || day(),
    label: t.done ? 'Completada' : 'Sin programar · ' + spanishDate(t.date || day()),
  };
}
function missionSearchResults(query) {
  const words = libraryNormalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const found = s.tasks.filter((task) => {
    if (isAutoWork(task) || task.routineKey || task.treadmillSession) return false;
    const name = libraryNormalize(task.name);
    return words.every((word) => name.includes(word));
  }).reverse();
  if (!found.length) return '<p role="status">No hay coincidencias.</p>';
  return found.slice(0, 60).map((task) => {
    const location = missionLocation(task);
    return `<button type="button" class="mission-search-result" data-action="mission-preview" data-id="${esc(task.id)}">
      <span><strong>${esc(task.name)}</strong><small>${esc(location.label)}</small></span>
      <span aria-hidden="true">›</span>
    </button>`;
  }).join('') + (found.length > 60 ? '<p>Acota la búsqueda para ver más resultados.</p>' : '');
}

function openMissionPreview(task) {
  const { d, i: item, label } = missionLocation(task);
  let actions = '';
  if (d === day() && item?.status === 'pending' && !item.reservationOnly) {
    if (item.run) {
      actions = '<button data-action="mission-preview-today">Ir a la actividad en curso</button>';
    } else {
      const occupied = s.plans[d].items.some((entry) => entry.run && entry.status === 'pending');
      const early = item.kind === 'fixed' && !item.outing && nowMinutes() < item.at;
      const blocked = continuationBlocker(item) || !laundryTaskReady(task, d, nowMinutes());
      const start = occupied || early || blocked ? '' : executionButtons(item, d);
      const done = blocked ? '' : `<button data-action="plan-done" data-id="${esc(item.id)}">Hecho</button>`;
      const move = canMoveActivityTomorrow(item) ? nextDayActivityButton(item, 'Pasar a mañana') : '';
      actions = start + done + move;
    }
  }
  const dialog = recoveryDialog('mission-preview-dialog', `
    <h2 id="mission-preview-title">${esc(task.name)}</h2>
    <p>${esc(label)}</p>
    <div class="actions">
      ${actions}
      <button data-action="mission-locate" data-id="${esc(task.id)}">Ver en Agenda</button>
    </div>
    <form method="dialog"><button autofocus>Cerrar</button></form>
  `);
  dialog.setAttribute('aria-labelledby', 'mission-preview-title');
  dialog.onclick = (event) => {
    if (event.target.closest('button[data-action]')) dialog.close();
  };
}

function missionFinder() {
  const saved = s.tasks.find((task) => task.id === lastAddedMission);
  const notice = saved ? `<div class="notice" role="status">
    <strong>✓ Misión guardada</strong>
    <div class="row"><div class="grow"><strong>${esc(saved.name)}</strong><br>
      <small>${esc(missionLocation(saved).label)}</small></div>
      <button data-action="mission-locate" data-id="${esc(saved.id)}">Ver</button>
    </div>
    <button data-action="mission-dismiss">Cerrar aviso</button>
  </div>` : '';
  return notice + `<details class="fold mission-finder"><summary>Buscar misiones</summary>
    <input type="search" aria-label="Nombre de la misión" placeholder="Nombre de la misión"
      autocomplete="off" data-mission-search value="${esc(missionSearch)}">
    <div class="mission-search-results">${missionSearchResults(missionSearch)}</div>
  </details>`;
}

// Retira propuestas pendientes sin alterar ejecuciones, registros ni puntos.
function optionalActivityHidden(task) {
  return !!task?.optionalKey && !!s.optionalDisabled?.includes(task.optionalKey) &&
    !Object.hasOwn(laundryDependencies, task.optionalKey);
}

function retirementAction(task) {
  if (!task || task.done || task.routineKey || task.outing || task.habitId ||
      isPetFeeding(task) || task.continuation || task.carryContinuation ||
      s.tasks.some((other) => !other.done && other.continuation?.after === task.id) ||
      Object.values(s.plans || {}).some((plan) =>
        plan.items.some((item) => item.taskId === task.id && (item.run || item.status === 'done'))))
    return '';
  if (!task.optionalKey) return 'task-delete';
  const activity = baseActivityCatalog().find(([key]) => key === task.optionalKey);
  return activity && activity[4] !== 'conditional' ? 'activity-hide' : '';
}

function retirementButton(task) {
  const action = retirementAction(task);
  if (!action) return '';
  return '<button data-action="' + action + '" data-id="' + esc(task.id) + '">' +
    (action === 'activity-hide' ? 'No volver a proponer' : 'Eliminar misión') + '</button>';
}

function replanAffectedMissions(matches) {
  for (const [date, plan] of Object.entries(s.plans || {})) {
    if (date < day()) continue;
    const kept = plan.items.filter((item) => item.status !== 'pending' || item.run || !matches(item));
    if (kept.length === plan.items.length) continue;
    plan.items = kept;
    reschedule(plan, date === day() ? nowMinutes() : plan.start, date, false);
  }
}

function hideOptionalActivity(key) {
  if (!(s.optionalDisabled ??= []).includes(key)) s.optionalDisabled.push(key);
  replanAffectedMissions((item) => s.tasks.some((task) => task.id === item.taskId &&
    task.optionalKey === key && !task.done && !task.routineKey && !isPetFeeding(task)));
}

// Una misión se traslada con su identidad para conservar dependencias y avance.
function canMoveActivityTomorrow(item) {
  const task = s.tasks.find((task) => task.id === item?.taskId);
  return Boolean(task && item.status === 'pending' && item.kind !== 'fixed' &&
    !item.reservationOnly && !task.ventilationSource && !task.mealPreparationFor && !mandatoryActivity(item) && !isAutoWork(task));
}

function nextDayActivityButton(item, label = 'Mañana') {
  const task = s.tasks.find((task) => task.id === item.taskId);
  if (!task || item.reservationOnly || isAutoWork(task)) return '';
  if (!canMoveActivityTomorrow(item)) {
    if (item.outing) return outingButton(item.outing);
    if (item.kind === 'fixed' || mandatoryActivity(item) ||
        task.ventilationSource) {
      return '<button data-action="task-edit" data-id="' + esc(item.taskId) + '">Cambiar hora</button>';
    }
    return '';
  }
  return '<button data-action="plan-tomorrow" data-id="' + esc(item.id) + '">' +
    (item.run ? 'Guardar lo hecho y seguir mañana' : esc(label)) + '</button>';
}

// No volver a sugerir hoy una actividad trasladada expresamente de fecha.
function dismissOptionalForDate(key,date) {
  const keys=((s.autoGapDismissed ??= {})[date] ??= []);
  if (!keys.includes(key)) keys.push(key);
}

function moveActivityTomorrow(plan, item, date) {
  if (!canMoveActivityTomorrow(item) || date < day() || (item.run && date !== day())) return false;
  const task = s.tasks.find((task) => task.id === item.taskId);
  const targetDate = datePlus(date, 1);
  const routineKey = task.routineKey &&
    'routine:' + targetDate + ':' + task.routineKey.split(':').at(-1);
  const target = s.plans?.[targetDate];
  if (target?.closedAt != null) {
    alert('El día de mañana está cerrado. Se conserva la actividad de hoy.');
    return false;
  }
  let existing = routineKey && s.tasks.find((entry) => entry.routineKey === routineKey);
  if (!routineKey && task.optionalKey) {
    const context = task.optionalContext || dayPreferences(date).context;
    const matches = s.tasks.filter(t => t.date === targetDate && !t.routineKey &&
      t.optionalKey === task.optionalKey && (task.cat !== 'Casa' ||
        (t.optionalContext || dayPreferences(targetDate).context) === context));
    existing = matches[0];
    // Solo sustituir una propuesta generada sin trabajo registrado.
    if (existing && (matches.length > 1 || !existing.autoGap || existing.keepDate ||
        existing.priority || existing.carryContinuation || existing.continuation || existing.done ||
        target?.items.some(i => i.taskId === existing.id &&
          (i.run || i.status !== 'pending' || i.actualSteps?.length || i.actualPauses?.length)))) {
      alert('Esta actividad ya está en la agenda de mañana. Se conservan ambas fechas.');
      return false;
    }
  }
  if (existing && (existing.done || existing.continuation ||
      target?.items.some((entry) => entry.taskId === existing.id &&
        (entry.run || entry.status !== 'pending')))) {
    alert('⚠️ La rutina de mañana ya tiene actividad registrada. Se conserva el plan actual.');
    return false;
  }
  const autoGap = task.autoGap;
  const started = Boolean(item.run || task.continuation || item.actualSteps?.length);
  if (item.run) {
    const steps = remainingProgressSteps(item, date);
    const minutes = Math.min(720, Math.max(steps.length, executionEnd(item, nowMinutes()) - nowMinutes()));
    if (!saveContinuation(plan, item, date, minutes, null)) return false;
  }

  if (task.routineKey) {
    (s.routineOmissions ??= []).push(task.routineKey);
    task.routineKey = routineKey;
  }
  if (existing) {
    s.tasks = s.tasks.filter((entry) => entry !== existing);
    if (target) target.items = target.items.filter((entry) => entry.taskId !== existing.id);
    for (const dependent of s.tasks) {
      if (dependent.continuation?.after === existing.id) dependent.continuation.after = task.id;
    }
  }
  if (task.optionalKey) dismissOptionalForDate(task.optionalKey,date);
  if (autoGap && task.optionalKey) {
    item.kind = task.kind = 'flex';
    delete task.from;
    delete task.to;
    delete item.from;
    delete item.to;
  }
  if (task.cat==='Casa' && !task.routineKey) {
    task.optionalContext??=dayPreferences(date).context;
    if (started) task.carryContinuation=true;
    else {
      task.keepDate=true;
      task.postponedHome=true;
    }
  }
  task.date = targetDate;
  delete task.autoGap;
  delete item.deferUntil;
  delete item.needsDecision;
  delete item.bedMakingCovered;
  delete item.showerCovered;
  plan.items = plan.items.filter((entry) => entry !== item);
  const next = target || getOrCreateDayPlan(targetDate);
  if (task.laundryFollowup && item.kind === 'window') {
    // La franja anterior pertenecía al día de recogida. La dependencia sigue vigente.
    task.from = item.from = next.start;
    task.to = item.to = next.end;
  }
  next.items.push({ ...item, movedFrom: date });
  reschedule(next, next.start, targetDate);
  reschedule(plan, date === day() ? nowMinutes() : plan.start, date);
  return true;
}


// Las decisiones pendientes de fechas anteriores se muestran sin mover sus misiones.
function pastManualConflicts(date) {
  const tasks = new Map(s.tasks.map(task => [task.id,task]));
  return Object.entries(s.plans || {}).filter(([d]) => d < date).flatMap(([d,plan]) =>
    plan.items.filter(item => item.needsDecision && item.unscheduled && item.status==='pending' &&
      !item.run && manualConflictTask(item,tasks.get(item.taskId)) && !tasks.get(item.taskId).done)
      .map(item => ({date:d,plan,item,task:tasks.get(item.taskId)})));
}

function resolvePastManualConflict(date, id, action) {
  const today=day();
  const entry=pastManualConflicts(today).find(x => x.date===date && x.item.id===id);
  if (!entry || !['today','omit'].includes(action) || s.plans?.[today]?.closedAt != null) return false;
  const {plan,item,task}=entry;
  if (action==='omit') {
    item.status='skipped';
    task.conflictOmittedThrough=today;
    delete item.needsDecision;
    return true;
  }
  const next=getOrCreateDayPlan(today);
  if (next.items.some(row=>row.taskId===task.id)) return false;
  // Se conserva la identidad, duración, franja y progreso; no se presume realizada.
  plan.items=plan.items.filter(row=>row!==item);
  task.date=today;
  delete item.needsDecision;
  delete item.deferUntil;
  next.items.push({...item,movedFrom:date});
  reschedule(next,nowMinutes(),today);
  return true;
}
;
// js/habit-history.js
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
;
// js/alarms.js
'use strict';
// Avisos de finalización de actividades iniciadas.
let alarmAudio = null,
  alarmEnabled = false,
  alarmUnlockPending = null,
  alarmSeen = new Set(),
  alarmDate = '',
  alarmMessage = '',
  alarmLastCheck = null,
  alarmRinging = false,
  alarmRepeatAt = 0,
  alarmRepeatType = 'start',
  alarmNodes = new Set();
// La ausencia de preferencia (incluidas las cuentas existentes) significa silencio.
function alarmSoundEnabled() {
  return s.alarmSoundEnabled === true;
}
function setAlarmSound(enabled) {
  s.alarmSoundEnabled = enabled === true;
  if (alarmSoundEnabled()) {
    enableAlarms();
  } else {
    stopAlarmSound();
    refreshAlarmStatus();
  }
}
function alarmEvents(p, d, n, previous) {
  let out = [];
  for (const i of p?.items || []) {
    if (i.status !== 'pending' || i.unscheduled || !i.run || i.run.pausedAt != null) continue;
    let r = i.run,
      step = r.steps[r.index],
      at = runDeadline(r);
    if (n >= at)
      out.push({
        key: 'finish:' + i.id + ':' + r.started + ':' + r.index,
        at,
        text: 'Tiempo previsto terminado: ' + step.name,
        type: 'finish',
      });
  }
  // Solo avisa de sesiones que la usuaria ha iniciado realmente.
  const session = typeof treadmillOpen === 'function' ? treadmillOpen() : null;
  if (session?.treadmillPhase === 'walking' && session.date === d && s.context==='Valladolid' &&
      (session.treadmillIntegrated ? !session.treadmillContinue && treadmillDailyTarget(d)>0 && treadmillMinutes(d)>=treadmillDailyTarget(d) : Date.now() >= session.treadmillStarted + session.treadmillTarget * 60000)) {
    out.push({key:'finish:treadmill:'+session.id+':'+session.treadmillStarted, at:n,
      text:'Objetivo de caminata alcanzado. Retira la caminadora cuando puedas.', type:'finish'});
  }
  return out;
}
function alarmTone(type = 'finish') {
  if (!alarmSoundEnabled() || !alarmAudio || alarmAudio.state !== 'running') return false;
  let now = alarmAudio.currentTime,
    notes = [660, 880, 660];
  for (let j = 0; j < notes.length; j++) {
    let o = alarmAudio.createOscillator(),
      g = alarmAudio.createGain(),
      t = now + j * 0.19;
    o.type = 'sine';
    o.frequency.value = notes[j];
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    o.connect(g);
    g.connect(alarmAudio.destination);
    alarmNodes.add(o);
    o.onended = () => alarmNodes.delete(o);
    o.start(t);
    o.stop(t + 0.18);
  }
  return true;
}
function alarmStatus() {
  if (!alarmSoundEnabled()) return 'Sonido desactivado';
  return alarmAudio?.state === 'running'
    ? 'Sonido activo'
    : 'Sonido automático · pendiente de interacción';
}
function refreshAlarmStatus() {
  for (const el of document.querySelectorAll('[data-alarm-status]')) el.textContent = alarmStatus();
}
function enableAlarms() {
  if (!alarmSoundEnabled()) return Promise.resolve(false);
  if (alarmAudio?.state === 'running') {
    alarmEnabled = true;
    refreshAlarmStatus();
    return Promise.resolve(true);
  }
  if (alarmUnlockPending) return alarmUnlockPending;
  try {
    let C = window.AudioContext || window.webkitAudioContext;
    if (!C) return Promise.resolve(false);
    alarmAudio ??= new C();
    alarmAudio.onstatechange = () => {
      alarmEnabled = alarmSoundEnabled() && alarmAudio.state === 'running';
      refreshAlarmStatus();
    };
    let resume = alarmAudio.resume();
    let attempt = Promise.resolve(resume)
      .then(() => {
        alarmEnabled = alarmSoundEnabled() && alarmAudio.state === 'running';
        if (alarmEnabled && alarmLastCheck === null) alarmLastCheck = nowMinutes() - 1;
        refreshAlarmStatus();
        return alarmEnabled;
      })
      .catch(() => false);
    alarmUnlockPending = attempt;
    attempt.finally(() => {
      if (alarmUnlockPending === attempt) alarmUnlockPending = null;
    });
    return attempt;
  } catch (e) {
    return Promise.resolve(false);
  }
}
function autoUnlockAlarm() {
  if (!alarmSoundEnabled()) return;
  if (alarmAudio?.state === 'running') return;
  /* A pending resume from autoplay must not block a fresh user gesture. */ alarmUnlockPending =
    null;
  enableAlarms();
}
function alarmPanel() {
  return (
    '<div class="alarm-compact"><span aria-hidden="true">🔔</span><small data-alarm-status>' +
    esc(alarmStatus()) +
    '</small><button data-action="alarm-toggle" aria-pressed="' + alarmSoundEnabled() + '">' +
    (alarmSoundEnabled() ? 'Silenciar' : 'Activar sonido') + '</button>' +
    (alarmSoundEnabled() ? '<button data-action="alarm-test" class="alarm-test">Probar</button>' : '') + '</div>'
  );
}
function alarmBanner() {
  return (
    '<div id="ringing-alarm" class="ringing-alarm" role="alert" ' +
    (alarmRinging ? '' : 'hidden') +
    '><div><strong>🔔 Aviso</strong><div id="ringing-message">' +
    esc(alarmMessage) +
    '</div></div><button class="primary" data-action="alarm-stop">Cerrar aviso</button></div>'
  );
}
function refreshAlarmBanner() {
  let el = document.getElementById('ringing-alarm');
  if (el) {
    el.hidden = !alarmRinging;
    el.querySelector('#ringing-message').textContent = alarmMessage;
  }
}
function stopAlarmSound() {
  alarmRepeatAt = 0;
  for (const o of alarmNodes) {
    try {
      o.stop();
    } catch (e) {}
  }
  alarmNodes.clear();
}
function stopAlarm() {
  alarmRinging = false;
  alarmMessage = '';
  stopAlarmSound();
  refreshAlarmBanner();
}
function repeatAlarm(ms) {
  if (!alarmRinging || ms < alarmRepeatAt) return false;
  if (!alarmTone(alarmRepeatType)) return false;
  alarmRepeatAt = ms + 3000;
  return true;
}
function startAlarm(events) {
  events = events.filter((e) => e.type === 'finish');
  if (!events.length) return;
  alarmRinging = true;
  alarmRepeatType = 'finish';
  alarmMessage = events.map((e) => e.text).join(' · ');
  alarmRepeatAt = 0;
  refreshAlarmBanner();
  repeatAlarm(Date.now());
}
function alarmTick() {
  if (!ready || conflict) {
    if (alarmRinging) stopAlarm();
    return;
  }
  // Los avisos visuales no dependen de que el dispositivo permita sonido.
  if (!alarmSoundEnabled() && alarmNodes.size) stopAlarmSound();
  let d = day(),
    n = nowMinutes();
  if (alarmDate !== d) {
    alarmDate = d;
    alarmSeen.clear();
    alarmLastCheck = n - 1;
  }
  let prev = Math.max(alarmLastCheck ?? n - 1, n - 2);
  let due = alarmEvents(s.plans?.[d], d, n, prev);
  if (alarmRinging && !due.length) stopAlarm();
  let events = due.filter((e) => !alarmSeen.has(e.key));
  alarmLastCheck = n;
  if (events.length) {
    for (const e of events) alarmSeen.add(e.key);
    startAlarm(events);
  } else repeatAlarm(Date.now());
}
function alarmOptions() {
  return (
    alarmPanel() +
    '<p>Los avisos visuales aparecen al acabar el tiempo previsto de una actividad o paso que hayas iniciado. El sonido está desactivado por defecto y solo suena si lo activas aquí.</p><p class="muted">El navegador puede suspender el sonido al bloquear la pantalla o dejar la aplicación en segundo plano.</p>'
  );
}
;
// js/activity-library.js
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
;
// js/dashboard.js
'use strict';

// Escena de aventura y resumen de la jornada.
function lunarRole(i, t) {
  if (!i?.run || i.run.pausedAt != null) return 'rest';
  let name = String(i.name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (t?.cat === 'Trabajo' || t?.workMeeting || /trabajo|concentracion|reunion/.test(name))
    return 'work';
  if (/gimnasio|entrenamiento|entrenar|powerlifting|movilidad|deporte/.test(name)) return 'gym';
  if (/leer|lectura|estudi|aprend|ingles|catalan|curso|formacion/.test(name)) return 'read';
  if (t?.cat === 'Casa' || /plantas|limpiar|fregar|lavadora|recoger cocina/.test(name))
    return 'home';
  if (/viaje|recado|pedido|comprar|paseo|explorar|desplazamiento/.test(name)) return 'explore';
  if (/descans|dormir|relaj|tiempo personal/.test(name)) return 'rest';
  return 'home';
}
function lunarScene(i, d) {
  let n = nowMinutes(),
    w = weatherDay(d),
    h = weatherHour(d, n),
    sunset = w?.sunset ? parseClock(w.sunset.slice(11, 16)) : 1080,
    phase =
      n < 420
        ? 'night'
        : n < 540
          ? 'dawn'
          : n < sunset - 40
            ? 'day'
            : n < sunset + 25
              ? 'dusk'
              : 'night',
    sky = h?.code ?? w?.code,
    weather =
      sky == null
        ? 'unknown'
        : (sky >= 71 && sky <= 77) || sky === 85 || sky === 86
          ? 'snow'
          : sky >= 51
            ? 'rain'
            : sky >= 45
              ? 'fog'
              : sky >= 1
                ? 'cloud'
                : 'clear',
    t = s.tasks.find((t) => t.id === i?.taskId),
    key = lunarRole(i, t),
    role = {
      work: 'Concentración',
      gym: 'Entrenamiento',
      read: 'Lectura y aprendizaje',
      home: 'Cuidado del refugio',
      rest: 'En el refugio',
      explore: 'Exploración',
    }[key];
  return (
    '<div class="lunar-banner" data-phase="' +
    phase +
    '" data-weather="' +
    weather +
    '" data-scene="' +
    key +
    '"><div class="lunar-atmosphere" aria-hidden="true"></div><div class="lunar-banner-copy"><span class="eyebrow">REFUGIO LUNAR · NIVEL ' +
    (1 + Math.floor(xp() / 100)) +
    '</span><h2>Bruja guerrera lunar</h2><small>' +
    esc(role) +
    ' · ' +
    { night: 'Noche', dawn: 'Amanecer', day: 'Día', dusk: 'Atardecer' }[phase] +
    '</small><div class="lunar-xp"><small>' +
    (xp() % 100) +
    ' / 100 XP · ' +
    coins() +
    ' monedas</small><div class="bar"><i style="width:' +
    (xp() % 100) +
    '%"></i></div></div></div><div class="lunar-scene-art" role="img" aria-label="' +
    esc(role) +
    '"></div></div>'
  );
}
function lunarEvolution() {
  return panel(
    'Evolución RPG',
    '<div class="lunar-level"><div><span class="eyebrow">BRUJA GUERRERA LUNAR</span><h3>Nivel ' +
      (1 + Math.floor(xp() / 100)) +
      '</h3><small>' +
      xp() +
      ' XP acumulados · ' +
      (100 - (xp() % 100)) +
      ' hasta el próximo nivel</small><div class="bar"><i style="width:' +
      (xp() % 100) +
      '%"></i></div></div><div class="lunar-level-portrait lunar-canonical" role="img" aria-label="Retrato de la protagonista"></div></div><div class="lunar-attributes">' +
      cats
        .map((c, j) => {
          let x = skillXP(c);
          return (
            '<div class="lunar-attribute"><strong>' +
            esc(
              [
                'Fuerza y bienestar',
                'Gestión económica',
                'Hogar',
                'Organización',
                'Conocimiento y creatividad',
              ][j] || c
            ) +
            '</strong><small>Nivel ' +
            (1 + Math.floor(x / 100)) +
            ' · ' +
            x +
            ' XP</small><div class="bar"><i style="width:' +
            (x % 100) +
            '%"></i></div></div>'
          );
        })
        .join('') +
      '</div>'
  );
}
function currentActivityOptions(i) {
  if (i.run || i.status !== 'pending') return '';
  const id = esc(i.id);
  const omit = i.kind === 'fixed' || mandatoryActivity(i) ||
    s.tasks.some((task) => task.id === i.taskId && task.ventilationSource)
    ? ''
    : ` <button data-action="plan-omit" data-id="${id}">Omitir hoy</button>`;
  const defer = i.kind === 'fixed' ? '' : `<button data-action="plan-defer" data-id="${id}">Aplazar</button>`;
  const retire = retirementButton(s.tasks.find((task) => task.id === i.taskId));
  const move = nextDayActivityButton(i);
  const complete = '<button data-action="plan-done" data-id="' + id + '">✓ Hecho</button>';
  return '<details class="slot-more current-options"><summary>Opciones</summary><div class="actions">' +
    complete + continuationControls(i) + defer + omit + move + retire + '</div></details>';
}

function currentActivityCard(item, date) {
  const group=currentRoomMission(s.plans?.[date],item,date);
  const heading=group ? '<p>'+roomMissionTitle(group)+'</p><small>Primer paso pendiente</small>' : '';
  const following=group ? '<ol class="next-activities">'+group.steps.slice(1).map(step=>
    upcomingActivityRow(step,Boolean(item.run),nowMinutes())).join('')+'</ol>' : '';
  const label = item.run ? 'EN CURSO' : item.unscheduled ? 'SIN HUECO' :
    item.start <= nowMinutes() ? 'ACTIVIDAD ACTUAL' : 'PRÓXIMA ACTIVIDAD';
  const priority = s.tasks.some((task) => task.id === item.taskId && task.priority);
  const duration=!item.run && !group && item.duration>0 ? ' · '+item.duration+' min' : '';
  return '<div class="mission"><div class="current-activity"><small class="focus-label">' + label +
    (priority ? ' · ★ PRIORITARIA' : '') + (item.unscheduled ? '' : ' · ' + clock(item.start)) + duration + '</small>' + heading + '<h3>' + esc(item.name) +
    '</h3>' + (s.tasks.find(t=>t.id===item.taskId)?.optionalKey==='poner-una-lavadora' && !item.run ? '<button data-action="laundry-type" data-id="'+esc(item.taskId)+'">Elegir tipo de colada</button>' : '') + (workTask(item) && !isWorkMeeting(s.tasks.find(t=>t.id===item.taskId)) && treadmillOpen()?.treadmillPhase==='walking' ? '<small class="tag">🚶 Caminadora activa</small>' : '') + laundryDryingControls(item,date) + scheduledMealIngredients(item) + executionButtons(item, date, true) +
    (item.run ? '' : chooseActivityButton()) +
    currentActivityOptions(item) + following + '</div></div>';
}

function currentTravelCard(plan,date,slot) {
  const choices=travelActivityChoices(plan,date,nowMinutes(),slot);
  const button=(choice,index)=>'<button'+(index===0?' class="primary"':'')+' data-action="travel-start" data-id="'+esc(choice.key)+'" data-item="'+
    esc(choice.itemId||'')+'">'+esc(choice.name)+' · '+durationText(choice.minutes)+'</button>';
  return '<div class="mission"><div class="current-activity"><small>EN VIAJE · Llegada '+clock(slot.end)+
    '</small><h3>'+esc(slot.name)+'</h3>'+
    (choices.length?'<p class="muted">Si te apetece, puedes aprovechar el trayecto. Hasta las '+clock(slot.until)+'.</p>'+
      '<div class="actions">'+choices.slice(0,3).map(button).join('')+'</div>'+
      (choices.length>3?'<details class="slot-more"><summary>Más ideas</summary><div class="actions">'+
        choices.slice(3).map(choice=>button(choice,-1)).join('')+'</div></details>':'')+
      '<small>También puedes descansar. No se añade nada hasta que lo elijas.</small>'+ (slot.travel==='flight'?'<p class="muted">Usa contenido descargado o actividades sin conexión. Comprueba que tienes el material antes de empezar.</p>':'<p class="muted">Si no tienes conexión, elige contenido descargado o una actividad que puedas hacer sin internet.</p>'):
      '<p class="muted">Puedes descansar y prepararte para continuar el viaje.</p>')+
    '</div></div>';
}

function morningBrief(plan, date, current, visible=new Set()) {
  if (!plan || current?.run || nowMinutes() >= morningBriefEnd) return '';
  const tasks = new Map(s.tasks.map((task) => [task.id, task]));
  const pending = plan.items.filter((item) => item.status === 'pending' && !item.gymMealDeferred &&
    (item.unscheduled || item.end > nowMinutes()));
  const breakfast = pending.find((item) => /:(?:breakfast|postbreakfast)$/.test(tasks.get(item.taskId)?.routineKey || ''));
  const animals = pending.filter((item) => mandatoryActivity(item)).sort((a, b) =>
    (a.unscheduled ? a.from : a.start) - (b.unscheduled ? b.from : b.start))[0];
  const preferences = dayPreferences(date);
  const priority = pending.find((item) => !item.unscheduled &&
    (tasks.get(item.taskId)?.priority || preferences.priorities.includes(tasks.get(item.taskId)?.cat)) &&
    !mandatoryActivity(item) && !item.mealRecipe && !tasks.get(item.taskId)?.mealPreparationFor &&
    item !== current);
  const essentials = [...new Set([animals, breakfast, priority].filter(item=>item && item!==current && !visible.has(item)))].map((item) =>
    '<li>' + esc(item.name) + ' · ' + (item.unscheduled ? '⚠️ Sin hueco' : clock(item.start)) + '</li>').join('');
  return '<section class="morning-brief" aria-labelledby="morning-brief-title">' +
    '<div class="morning-brief-heading"><h2 id="morning-brief-title">Tu mañana</h2>' +
    '<button data-action="ritual-edit">Ajustar mi mañana</button></div>' +
    nextFixedPanel(plan, date) + (essentials ? '<ul>' + essentials + '</ul>' : '') + '</section>';
}

function closedDayPanel(plan, date) {
  const done=plan.items.filter(i=>i.status==='done').length, pending=plan.items.filter(i=>i.status==='pending'&&!i.reservationOnly).length;
  const rows=plan.items.filter(i=>!i.reservationOnly).map(i=>'<li>'+esc(i.name)+' · '+({done:'Completada',pending:'Pendiente',skipped:'Omitida'}[i.status]||'')+'</li>').join('');
  return panel('Jornada terminada', `<p>${done} completadas · ${pending} pendientes conservadas</p><p class="muted">Cerrada a las ${clock(plan.closedAt)}. No se marcaron tareas como realizadas.</p>${rows?fold('Consultar actividades', '<ul>'+rows+'</ul>'):''}${date===day()?'<button class="primary" data-action="day-reopen">Reabrir jornada</button>':''}`);
}
function tasksWithoutPlan(date) {
  const candidates=s.tasks.filter(task=>eligibleTask(task,date));
  if (!candidates.length) return [];
  const remaining=new Set(candidates.map(task=>task.id));
  for (const plan of Object.values(s.plans || {})) {
    for (const item of plan.items) remaining.delete(item.taskId);
    if (!remaining.size) return [];
  }
  return candidates.filter(task=>remaining.has(task.id));
}
function today(deferRest=null) {
  if(s.plans?.[day()]?.closedAt != null) return closedDayPanel(s.plans[day()],day()) + fold('Registro de noche',checkin('night'));
  let d = day(),
    l = s.logs[d]?.morning,
    p = s.plans?.[d],
    pending = (p?.items || [])
      .filter((i) => !i.reservationOnly && i.status === 'pending' && (i.run || (!i.unscheduled && i.end > nowMinutes())))
      .sort((a, b) => a.start - b.start),
    i =
      pending.find((x) => x.run) ||
      pending[0] ||
      p?.items.find(
        (x) =>
          x.status === 'pending' &&
          x.unscheduled &&
          s.tasks.find((t) => t.id === x.taskId)?.routineKey?.endsWith(':gym')
      ),
    done = p?.items.filter((i) => i.status === 'done').length || 0,
    hab = s.habits.filter((h) => habitDays(h).includes(d)).length;
  const meeting = !i?.run && googleBlocks(d).filter(event => googleMeetingEligible(event) &&
    event.start <= nowMinutes() && event.end > nowMinutes()).sort((a,b)=>a.start-b.start)[0];
  const meetingCard = meeting ? '<div class="mission"><div class="current-activity"><small>REUNIÓN LABORAL · ' +
    clock(meeting.start) + '</small><h3>' + esc(meeting.name) + '</h3>' +
    googleMeetingStartButton(meeting,d) + '</div></div>' : '';
  const travel = !meeting && !i?.run ? currentTravelSlot(p,d,nowMinutes()) : null;
  const travelCard = travel ? currentTravelCard(p,d,travel) : '';
  const pauseCard = !meeting && !travel && !i?.run ? opportunityPanel(d,true) : '';
  const visible=new Set();
  const upcoming=nextActivity(p,meeting || travelCard || pauseCard ? null : i,d,meeting,deferRest,visible);
  const brief = morningBrief(p, d, meeting || travelCard || pauseCard ? null : i,visible);
  const conflicts=p ? overdueCommitmentNotice(p,d)+outingConflictPanel(p) : '';
  const ritualPending = !ritualCompleted(d) || ritualEditing;
  return (
    (ritualPending ? panel('Ritual de la mañana', ritual()) : '') +
    `<div class="today-focus">
      ${meeting || travelCard || pauseCard || i || brief || conflicts ? `<section class="panel lunar-command" aria-label="Actividad actual">${meetingCard || travelCard || pauseCard || (i ? currentActivityCard(i, d) : '')}${conflicts}${brief}</section>` : ''}
      <section class="panel today-upcoming" aria-label="Lo que queda hoy">${upcoming}${p ? '<button class="today-schedule" data-action="ritual-view-plan" aria-controls="today-plan">Ver horario e historial</button>' : ''}</section>
      <aside class="lunar-side">${workSummary(p, d)}${brief ? '' : nextFixedPanel(p, d)}</aside></div>` +
    expiredOutingPanel(p, d) +
    dayLoadPanel(p, d) + pastManualConflictPanel(d) +
    chooseActivityPanel(d, !i) +
    shoppingSuggestionLink(d) +
    lunarScene(i, d) +
    '<p class="muted today-progress">' + done + ' completadas · ' + hab + '/' +
      s.habits.length + ' hábitos</p>' +
    fold('Tiempo y ropa', weatherPanel(d)) +
    missionFinder() +
    opportunityPanel(d) +
    starterRoutine() +
    (!ritualPending ? fold('Ritual de la mañana · completado', ritual()) : '') +
    `<details class="fold" id="today-plan"><summary>Horario e historial</summary><div class="fold-body"></div></details>` +
    previousDayPanel(d) +
    homeProjectPanel(d) +
    fold(
      'Misiones pendientes sin programar',
      '<div id="quick-add-target">' +
        addTaskForm() +
        '</div>' +
        tasksWithoutPlan(d)
          .map(taskRow)
          .join('')
    ) +
    fold('Registro de noche', checkin('night')) + (p ? '<button data-action="day-close">Terminar día</button>' : '')
  );
}
;
// js/future-forecast.js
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
