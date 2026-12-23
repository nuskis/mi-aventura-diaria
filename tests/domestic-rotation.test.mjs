import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const modules=['routines-state','dwelling-profiles','outings','planning','execution','household-catalog','weather',
  'activities','adventure','missions','habit-history','alarms','activity-library','dashboard',
  'core','interface','state-validation','google-calendar','continuation','today-tasks','shopping',
  'recipes','weekly-recipes','meal-plan','meal-schedule'];
function engine(){
  const time=new Date(2026,11,17,8,0).getTime();
  class FixedDate extends Date{
    constructor(...args){super(...(args.length?args:[time]));}
    static now(){return time;}
  }
  let id=0;
  const box=vm.createContext({Date:FixedDate,console,structuredClone,crypto:{randomUUID:()=> 'fake-'+(++id)},
    localStorage:{getItem:()=>null},document:{addEventListener(){},getElementById:()=>null},window:{},
    alert:message=>{throw Error(message);}});
  for(const name of modules)vm.runInContext(readFileSync('js/'+name+'.js','utf8'),box);
  return code=>vm.runInContext(code,box);
}


test('El cambio de ropa de cama y toallas solo se excluye de las propuestas en Mataró',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day();s=fresh();s.context='Mataró';
    s.dayPreferences={[d]:{context:'Mataró',energy:'Alta',training:'Hoy descanso',workToday:false}};
    s.optionalDisabled=opportunityCatalog.filter(x=>!['cambiar-las-sabanas','cambiar-las-toallas','limpiar-el-inodoro'].includes(x[0])).map(x=>x[0]);
    const choices=()=>optionalChoices(d,'Casa',90,600,true).map(x=>x[0]);
    if(choices().some(k=>k==='cambiar-las-sabanas'||k==='cambiar-las-toallas')||!choices().includes('limpiar-el-inodoro'))return false;
    s.context='Valladolid';s.dayPreferences[d].context='Valladolid';
    s.activityPrefs={'cambiar-las-sabanas':{priority:'alta'},'cambiar-las-toallas':{priority:'alta'}};
    return choices().includes('cambiar-las-sabanas')&&choices().includes('cambiar-las-toallas');
  })()`),true);
});
test('La espera doméstica crece con estancias reales, no con ausencias, y se reinicia al realizar',()=>{
  const run=engine();
  for(const context of ['Mataró','Valladolid']){
    assert.equal(run(`(()=>{
      const d=day(),ctx=${JSON.stringify(context)},other=ctx==='Mataró'?'Valladolid':'Mataró';
      s=fresh();s.context=ctx;s.dayPreferences={[d]:{context:ctx}};
      const a=opportunityCatalog.find(x=>x[0]==='limpiar-el-inodoro');
      const initial=opportunityScore(a,d);
      for(let i=1;i<=10;i++)s.dayPreferences[datePlus(d,-i)]={context:other};
      if(opportunityScore(a,d)!==initial||domesticWaitingDays(a,d)!==1)return false;
      for(let i=1;i<=8;i++)s.dayPreferences[datePlus(d,-i)]={context:ctx};
      if(opportunityScore(a,d)<=initial||domesticWaitingDays(a,d)!==9)return false;
      s.tasks.push({id:'other',name:a[1],optionalKey:a[0],optionalContext:other,done:true,doneDate:d});
      if(domesticWaitingDays(a,d)!==9)return false;
      s.tasks.push({id:'done',name:a[1],optionalKey:a[0],optionalContext:ctx,done:true,doneDate:d});
      return domesticWaitingDays(a,d)===0&&opportunityScore(a,d)<initial+100;
    })()`),true);
  }
});
test('Aspirar y fregar se reservan seguidos y el margen de colaboración no ocupa una cita',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=600;s=fresh();s.context='Mataró';
    s.routineConfig={enabled:false,work:false,microbreaks:false};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:false}};
    s.optionalDisabled=opportunityCatalog.filter(x=>!['aspirar-el-salon','fregar-el-suelo-del-salon'].includes(x[0])).map(x=>x[0]);
    const fixed={id:'meeting',name:'Cita',cat:'Organización',date:d,kind:'fixed',at:635,mins:25,priority:false,done:false};
    s.tasks=[fixed];const p={start:n,end:660,items:[{...planItem(fixed),start:635,end:660,unscheduled:false}]};s.plans={[d]:p};
    fillAutoGaps(p,d,n);
    const find=key=>p.items.find(i=>s.tasks.some(t=>t.id===i.taskId&&t.optionalKey===key));
    const a=find('aspirar-el-salon'),m=find('fregar-el-suelo-del-salon');
    if(!a||!m||a.start!==600||a.end!==m.start||m.end!==635)return false;
    if(floorReady('fregar-el-suelo-del-salon',d,'Mataró'))return false;
    clearAutoGaps(p,d);fillAutoGaps(p,d,n);
    return p.items.filter(i=>i.taskId!==fixed.id).length===2&&domesticUsedMinutes(p,d)===35&&p.items[0].start===635;
  })()`),true);
});
test('Una propuesta omitida no cuenta como hecha ni reaparece en el mismo día, pero vuelve a optar al día siguiente',()=>{
  const run=engine();
  for(const context of ['Mataró','Valladolid']){
    assert.equal(run(`(()=>{
      const d=day(),ctx=${JSON.stringify(context)},n=600;s=fresh();s.context=ctx;
      s.routineConfig={enabled:false,work:false,microbreaks:false};
      s.dayPreferences={[d]:{context:ctx,energy:'Media',training:'Hoy descanso',workToday:false}};
      s.optionalDisabled=opportunityCatalog.filter(x=>x[0]!=='limpiar-el-inodoro').map(x=>x[0]);
      const p={start:n,end:n+10,items:[]};s.plans={[d]:p};
      fillAutoGaps(p,d,n);if(p.items.length!==1)return false;
      p.items[0].status='skipped';clearAutoGaps(p,d);fillAutoGaps(p,d,n);
      if(p.items.length!==1||p.items[0].status!=='skipped'||s.tasks[0].done)return false;
      const tomorrow=datePlus(d,1);s.dayPreferences[tomorrow]=s.dayPreferences[d];
      const q={start:n,end:n+10,items:[]};s.plans[tomorrow]=q;
      fillAutoGaps(q,tomorrow,n);clearAutoGaps(q,tomorrow);fillAutoGaps(q,tomorrow,n);
      return q.items.length===1&&q.items[0].status==='pending'&&p.items[0].status==='skipped'&&s.tasks.length===2;
    })()`),true);
  }
});
test('Una continuación doméstica de otra vivienda no bloquea la propuesta local',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day();s=fresh();s.context='Mataró';s.dayPreferences={[d]:{context:'Mataró'}};
    s.tasks=[{id:'away',name:'Limpiar el inodoro',optionalKey:'limpiar-el-inodoro',optionalContext:'Valladolid',
      cat:'Casa',date:datePlus(d,-1),done:false,carryContinuation:true}];
    return optionalChoices(d,'Casa',20,600,true).some(a=>a[0]==='limpiar-el-inodoro');
  })()`),true);
});
test('Durante estancias sucesivas rotan tareas domésticas sin duplicados ni deuda por ausencia',()=>{
  const run=engine();
  for(const context of ['Mataró','Valladolid']){
    assert.equal(run(`(()=>{
      const begin=day(),ctx=${JSON.stringify(context)},other=ctx==='Mataró'?'Valladolid':'Mataró',n=600;
      s=fresh();s.context=ctx;s.dayPreferences={};s.plans={};s.routineConfig={enabled:false,work:false,microbreaks:false};
      const keys=['limpiar-el-inodoro','quitar-el-polvo-del-dormitorio','quitar-el-polvo-del-salon'];
      s.optionalDisabled=opportunityCatalog.filter(x=>!keys.includes(x[0])).map(x=>x[0]);
      const seen=new Set();
      for(let offset=0;offset<16;offset++){
        const d=datePlus(begin,offset),away=offset>=5&&offset<9;
        s.dayPreferences[d]={context:away?other:ctx,energy:'Media',training:'Hoy descanso',workToday:false};
        if(away)continue;
        const p={start:n,end:n+10,items:[]};s.plans[d]=p;
        fillAutoGaps(p,d,n);clearAutoGaps(p,d);fillAutoGaps(p,d,n);
        if(p.items.length>1)return false;
        for(const i of p.items){
          const t=s.tasks.find(t=>t.id===i.taskId);
          if(t.optionalContext!==ctx)return false;
          seen.add(t.optionalKey);i.status='done';t.done=true;t.doneDate=d;
        }
      }
      return keys.every(k=>seen.has(k));
    })()`),true);
  }
});
test('La limpieza usa únicamente huecos reales, conservando el trabajo, entrenamiento y descanso',()=>{
  const run=engine();
  assert.equal(run(`(()=>{
    const d=day(),n=600;s=fresh();s.context='Mataró';
    s.routineConfig={enabled:false,work:true,microbreaks:false};
    s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy entreno',workToday:true}};
    const keys=['aspirar-el-salon','fregar-el-suelo-del-salon','limpiar-el-inodoro'];
    s.optionalDisabled=opportunityCatalog.filter(x=>!keys.includes(x[0])).map(x=>x[0]);
    const work={id:'w',name:'Trabajo',cat:'Trabajo',date:d,kind:'fixed',at:600,mins:120,workMeeting:true,priority:false,done:false};
    const gym={id:'g',name:'Entrenamiento',cat:'Salud',date:d,kind:'fixed',at:750,mins:120,priority:false,done:false};
    s.tasks=[work,gym];s.restSlots={[d+':720:750']:true};
    const p={start:n,end:875,items:[{...planItem(work),start:600,end:720,unscheduled:false},
      {...planItem(gym),start:750,end:870,unscheduled:false}]};s.plans={[d]:p};
    fillAutoGaps(p,d,n);
    if(p.items.length!==2||workMinutes(p,d,1440,true)!==120)return false;
    const tomorrow=datePlus(d,1);s.dayPreferences[tomorrow]=s.dayPreferences[d];
    const q={start:n,end:640,items:[]};s.plans[tomorrow]=q;
    fillAutoGaps(q,tomorrow,n);
    return q.items.length>0&&p.items[0].end===720&&p.items[1].start===750&&p.items[1].end===870;
  })()`),true);
});

test('El fregado adelanta los dos pasos previos sin saltar descartes ni dar por hecha la limpieza',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day();s=fresh();s.context='Valladolid';s.plans={};
    const keys=['cagadero-shake-mats','cagadero-vacuum','limpiar-suelo-cagadero'];
    s.optionalDisabled=activityCatalog(d).filter(x=>!keys.includes(x[0])).map(x=>x[0]);
    s.tasks=keys.map((optionalKey,j)=>{
      const date=datePlus(d,j===2?-3:-1);
      return {id:'old'+j,optionalKey,optionalContext:s.context,done:true,name:optionalKey,date,doneDate:date};
    });
    const p=s.plans[d]={start:600,end:640,items:[]};
    const check=omit=>{
      clearAutoGaps(p,d);
      s.autoGapDismissed={[d]:omit};
      fillAutoGaps(p,d,600);
      return p.items.map(i=>s.tasks.find(t=>t.id===i.taskId).optionalKey);
    };
    return [check([keys[2]]),check([keys[1]]),check([]),floorReady(keys[2],d,s.context)];
  })()`);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[[],[],['cagadero-shake-mats','cagadero-vacuum','limpiar-suelo-cagadero'],false]);
});

test('Cuatro semanas de estancia dan paso a tareas frecuentes sin historial dentro del cupo',()=>{
  const run=engine();
  const result=run(`(()=>{
    s=fresh();s.context='Valladolid';s.dayPreferences={};s.plans={};
    s.routineConfig={enabled:false,work:false};
    s.optionalDisabled=activityCatalog(day()).filter(x=>x[2]!=='Casa').map(x=>x[0]);
    const seen=new Set(),loads=[];
    for(let n=0;n<28;n++){
      const d=datePlus(day(),n);
      s.dayPreferences[d]={context:s.context,energy:'Media',workToday:false};
      const p=s.plans[d]={start:600,end:710,items:[]};
      fillAutoGaps(p,d,600);
      loads.push(domesticUsedMinutes(p,d));
      for(const i of p.items){
        const t=s.tasks.find(t=>t.id===i.taskId);
        t.done=true;t.doneDate=d;i.status='done';seen.add(t.optionalKey);
      }
    }
    return [Math.max(...loads),...['limpiar-el-inodoro','barrer-la-cocina','limpiar-comederos-y-bebederos']
      .map(key=>seen.has(key))];
  })()`);
  assert.ok(result[0]<=45);
  assert.ok(result.slice(1).every(Boolean));
});

test('Una franja doméstica puede abrir dentro del hueco sin invadir reservas ni recuperar descartes',()=>{
  const run=engine();
  const result=run(`(()=>{
    const d=day(),key='sacar-la-basura';
    function check(context,start,end,mode){
      s=fresh();s.context=context;s.plans={};s.routineConfig={enabled:false,work:false};
      s.optionalDisabled=activityCatalog(d).filter(x=>x[0]!==key||mode==='disabled').map(x=>x[0]);
      if(mode==='dismissed')s.autoGapDismissed={[d]:[key]};
      if(mode==='rest')s.restSlots={[d+':1080:1095']:true};
      if(mode==='morning')s.activityPrefs={[key]:{time:'morning'}};
      const p=s.plans[d]={start,end,items:[]};
      fillAutoGaps(p,d,start);
      return p.items.map(i=>[i.name,i.start,i.end]);
    }
    return [check('Valladolid',1070,1090),check('Mataró',1070,1100),
      check('Valladolid',1070,1089),...['disabled','dismissed','rest','morning']
        .map(mode=>check('Valladolid',1070,1100,mode))];
  })()`);
  const trash=[['Sacar la basura',1080,1090]];
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[trash,trash,[],[],[],[],[]]);
});
