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
