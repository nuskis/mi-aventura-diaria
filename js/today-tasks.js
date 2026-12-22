'use strict';

function previousDayTasks(date) {
  if (date!==day() || s.plans?.[date]?.closedAt!=null) return [];
  return pastMissionCandidates(s.plans?.[date],date,true);
}

function previousDayPanel(date) {
  const entries=previousDayTasks(date);
  if (!entries.length) return '';
  const resumable=entry=>!entry.waiting && Boolean(entry.task.continuation || entry.task.carryContinuation);
  const ordered=[...entries].sort((a,b)=>Number(resumable(b))-Number(resumable(a)));
  const rows=ordered.map(({task,previous:{item,source},waiting})=>{
    const details=[spanishDate(item.movedFrom||source),durationText(item.duration)];
    if (task.continuation || task.carryContinuation) details.push('Continuación pendiente');
    if (waiting) details.push(waiting);
    else if (task.keepDate) details.push('Fecha protegida');
    return '<div class="row"><div class="grow"><strong>'+esc(task.name)+'</strong><br><small>'+
      esc(details.join(' · '))+'</small></div>'+(waiting?'':'<button data-action="recover-today" data-id="'+
      esc(task.id)+'">Programar hoy</button>')+'</div>';
  });
  const title='Pendientes de días anteriores · '+entries.length;
  if(ordered.some(resumable)) return '<details class="fold" open><summary>'+title+'</summary><div class="fold-body">'+rows.join('')+'</div></details>';
  return fold(title,rows.join(''));
}

function todayTaskChoices(date = day()) {
  const assigned = new Set(Object.entries(s.plans || {}).flatMap(([planDay, plan]) =>
    plan.items.filter((item) => item.status !== 'skipped' || planDay >= date).map((item) => item.taskId)
  ));
  const pending = s.tasks.filter((task) => eligibleTask(task, date) && !assigned.has(task.id))
    .map((task) => ({ value: 'task:' + task.id, name: task.name, mins: task.mins, task }));
  for (const {task,previous,waiting} of previousDayTasks(date)) {
    if (!waiting) pending.push({value:'task:'+task.id,name:task.name,mins:previous.item.duration,task,previous});
  }
  const suggestions = optionalChoices(date, null, 1440, nowMinutes(), true)
    .filter((entry) => entry[4] !== 'conditional')
    .map(([key, name, category, mins]) => ({ value: 'catalog:' + key, key, name, category, mins }));
  return { pending, suggestions };
}

function todayTaskResults({ pending, suggestions }, query) {
  const words = libraryNormalize(query).split(/\s+/).filter(Boolean);
  const group = (title, choices) => {
    const matches = choices.filter((choice) =>
      words.every((word) => libraryNormalize(choice.name).includes(word)));
    if (!matches.length) return '';
    return '<fieldset><legend>' + title + '</legend>' + matches.map((choice) =>
      '<button class="today-task-result" name="choice" value="' + esc(choice.value) + '">' +
      '<span>' + esc(choice.name) + '</span><small>' + esc(durationText(choice.mins)) +
      '</small></button>').join('') + '</fieldset>';
  };
  return group('Misiones pendientes', pending) + group('Sugerencias', suggestions) ||
    '<p role="status">No hay tareas que coincidan.</p>';
}

function openTodayTaskPicker() {
  const choices = todayTaskChoices();
  const dialog = recoveryDialog('today-task-picker',
    '<form data-form="today-add-task"><h2>Añadir tarea a hoy</h2>' +
    '<label>Buscar tarea<input type="search" autocomplete="off" autofocus></label>' +
    '<label class="wish-check"><input type="checkbox" name="priority"><span>Marcar la tarea elegida como prioritaria</span></label>' +
    '<div class="today-task-results"></div>' +
    '<div class="actions"><button type="button" data-action="today-task-close">Cancelar</button></div></form>');
  const search = dialog.querySelector('input');
  const results = dialog.querySelector('.today-task-results');
  const refreshResults = () => { results.innerHTML = todayTaskResults(choices, search.value); };
  search.addEventListener('input', refreshResults);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });
  refreshResults();
}

function addTaskToToday(value, priority = false) {
  const date = day();
  const { pending, suggestions } = todayTaskChoices(date);
  const choice = [...pending, ...suggestions].find((entry) => entry.value === value);
  if (!choice || s.plans?.[date]?.closedAt!=null) return null;
  const preferences = dayPreferences(date);
  const now = nowMinutes();
  const plan = getOrCreateDayPlan(date);
  const task = choice.task || {
    id: uid(), name: choice.name, cat: choice.category, mins: choice.mins, date,
    optionalKey: choice.key, optionalContext: preferences.context,
    kind: 'flex', priority: false, done: false,
  };
  if (!choice.task) s.tasks.push(task);
  if (priority) task.priority = true;
  task.keepDate = true;
  const item = choice.previous?.item || planItem(task);
  if (choice.previous) {
    const {old,source}=choice.previous;
    old.items=old.items.filter(entry=>entry!==item);
    item.movedFrom??=source;
    delete item.deferUntil;
  }
  task.date=date;
  if (task.cat==='Casa') task.optionalContext??=preferences.context;
  plan.items.push(item);
  reschedule(plan, now, date);
  return item;
}

function homeProjectGroups(context) {
  const groups=new Map();
  for(const task of s.tasks) {
    if(task.cat!=='Casa'||!task.homeProject||task.optionalContext!==context)continue;
    if(!groups.has(task.homeProject))groups.set(task.homeProject,[]);
    groups.get(task.homeProject).push(task);
  }
  return groups;
}
function homeProjectPanel(date) {
  const context=dayPreferences(date).context;
  if(!['Valladolid','Mataró'].includes(context))return '';
  const groups=homeProjectGroups(context);
  const rows=[...groups].map(([name,tasks])=>{
    const pending=tasks.filter(t=>!t.done);
    return '<div class="row"><div class="grow"><strong>'+esc(name)+'</strong><br><small>'+
      tasks.filter(t=>t.done).length+' pasos realizados · '+(pending.length?'Siguiente: '+esc(pending[0].name):'Sin pasos pendientes')+'</small></div></div>';
  }).join('');
  return fold('Proyectos de casa · '+esc(context),rows+
    '<form data-form="home-project-step"><label>Proyecto<input name="project" maxlength="100" required list="home-project-names"></label>'+
    '<datalist id="home-project-names">'+[...groups.keys()].map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'+
    '<label>Siguiente paso<input name="name" maxlength="160" required></label>'+
    '<label>Minutos<input name="mins" type="number" min="5" max="60" value="15" required></label>'+
    '<button class="primary">Añadir paso</button></form>');
}
function addHomeProjectStep(date,project,name,mins) {
  const context=dayPreferences(date).context;
  project=String(project||'').trim();name=String(name||'').trim();
  if(!['Valladolid','Mataró'].includes(context)||!project||project.length>100||!name||name.length>160||
     !Number.isInteger(mins)||mins<5||mins>60||s.plans?.[date]?.closedAt!=null)return false;
  if(homeProjectGroups(context).get(project)?.some(t=>!t.done))return false;
  s.tasks.push({id:uid(),name,homeProject:project,cat:'Casa',optionalContext:context,mins,date,kind:'flex',done:false,priority:false});
  return true;
}
