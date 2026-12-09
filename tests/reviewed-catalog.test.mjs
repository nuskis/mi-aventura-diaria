import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});
vm.runInContext(readFileSync('js/household-catalog.js','utf8'),context);
test('Catálogo revisado: claves únicas, ocho habitaciones y fases pendientes protegidas',()=>{
const result=vm.runInContext('({all:opportunityCatalog.map(x=>x[0]),reviewed:reviewedRoomActivities.map(x=>[x[0],domesticRoom(x)]),pending:[...pendingRoomActivityKeys],retired:[...retiredRoomActivityKeys]})',context);
assert.equal(new Set(result.all).size,result.all.length);
assert.equal(new Set(result.reviewed.map(x=>x[1])).size,8);
for(const key of [...result.pending,...result.retired]) assert.ok(!result.all.includes(key),key);
assert.ok(result.all.includes('guardar-ropa-en-el-armario'));
});

test('Los ocho fregados requieren aspirado o barrido del mismo día y ubicación',()=>{
const date='2026-12-07';
const rules=vm.runInContext('floorPrerequisites',context);
assert.equal(Object.keys(rules).length,8);
for(const [mop,previous] of Object.entries(rules)) {
 context.s={tasks:[{done:true,doneDate:'2026-12-06',optionalKey:previous,optionalContext:'Valladolid'}]};
 context.key=mop;context.date=date;
 assert.equal(vm.runInContext("floorReady(key,date,'Valladolid')",context),false);
 context.s.tasks[0].doneDate=date;
 assert.equal(vm.runInContext("floorReady(key,date,'Mataró')",context),false);
 assert.equal(vm.runInContext("floorReady(key,date,'Valladolid')",context),true);
}
});

test('Las superficies requieren preparación del mismo día, sin duplicar la rutina de cocina',()=>{
const date='2026-12-07';context.date=date;
const rules=vm.runInContext('surfacePrerequisites',context);
for(const [clean,previous] of Object.entries(rules)) {
 context.key=clean;context.s={tasks:[]};
 assert.equal(vm.runInContext("surfaceReady(key,date,'Valladolid')",context),false);
 context.s.tasks=previous.map(optionalKey=>({done:true,doneDate:date,optionalKey,optionalContext:'Valladolid'}));
 assert.equal(vm.runInContext("surfaceReady(key,date,'Valladolid')",context),true);
 assert.equal(vm.runInContext("surfaceReady(key,date,'Mataró')",context),false);
}
context.key='limpiar-el-fregadero';context.s={tasks:[{done:true,doneDate:date,routineKey:'routine:'+date+':kitchen'}]};
assert.equal(vm.runInContext("surfaceReady(key,date,'Valladolid')",context),true);
});

test('Las alfombras se incluyen en el aspirado de la habitación sin una misión duplicada',()=>{
const rows=vm.runInContext('opportunityCatalog',context);
for(const room of ['salon','dormitorio']) {
 const task=rows.find(x=>x[0]==='aspirar-el-'+room);
 assert.match(task[1],/alfombra/);assert.equal(task[3],20);
 assert.ok(!rows.some(x=>x[0]===room+'-vacuum-rug'));
}
});
test('Retirada conservadora de propuestas antiguas sin borrar el historial ni avances',()=>{
const task={id:'old',autoGap:true,optionalKey:'recoger-objetos-dormitorio'};
const item={taskId:'old',status:'pending'};
context.task=task;context.plans={date:{items:[item]}};context.tasks=[task];
const check=()=>vm.runInContext('removableDomesticProposal(task,plans,tasks)',context);
assert.equal(check(),true);
for(const patch of [{done:true},{priority:true},{continuation:{steps:[]}},{carryContinuation:true},{manualMinutes:5}]) {context.task={...task,...patch};assert.equal(check(),false);}
context.task=task;context.tasks=[task,{continuation:{after:'old'}}];assert.equal(check(),false);
context.tasks=[task];context.plans.date.items=[{...item,run:{}}];assert.equal(check(),false);
context.plans.date.items=[{...item,status:'done'}];assert.equal(check(),false);
});

test('El colchón se integra en el cambio de sábanas y respeta frecuencia y orden',()=>{
context.dayPreferences=()=>({context:'Valladolid'});context.datePlus=(d,n)=>{const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};context.s={tasks:[]};
assert.equal(vm.runInContext("mattressDue('2026-12-07')",context),true);
assert.equal(vm.runInContext("opportunityCatalog.some(x=>x[0]==='dormitorio-vacuum-mattress')",context),false);
const steps=vm.runInContext('sheetChangeSteps(30,true)',context);assert.equal(steps.length,3);assert.equal(steps[1].name,'Aspirar el colchón sin sábanas');assert.equal(steps.reduce((n,x)=>n+x.mins,0),30);
context.s.tasks=[{done:true,doneDate:'2026-12-07',optionalContext:'Valladolid',optionalKey:'cambiar-las-sabanas',mattressVacuumed:true}];assert.equal(vm.runInContext("mattressDue('2026-12-08')",context),false);
});

test('Los textiles retirados generan necesidades por tipo y no se duplican al lavar',()=>{
context.s={tasks:[{id:'s',done:true,doneDate:'2026-12-07',optionalKey:'cambiar-las-sabanas',optionalContext:'Valladolid'},{id:'t',done:true,doneDate:'2026-12-07',optionalKey:'cambiar-las-toallas',optionalContext:'Valladolid'}]};
assert.equal(vm.runInContext("textileLaundryProposal('2026-12-07','Valladolid').type",context),'sheets');
context.s.tasks.push({done:true,doneDate:'2026-12-07',optionalKey:'poner-una-lavadora',optionalContext:'Valladolid',laundrySources:['s']});
assert.equal(vm.runInContext("textileLaundryProposal('2026-12-07','Valladolid').type",context),'towels');
assert.equal(vm.runInContext("textileLaundryProposal('2026-12-07','Mataró')",context),null);
});

test('La lavadora requiere hueco posterior y no ocupa el tiempo pasivo',()=>{context.googleBlocks=()=>[];context.plan={end:800,items:[]};context.blocks=[[600,660]];assert.equal(vm.runInContext("laundryAttendanceSlot(plan,'2026-12-07',550,blocks)",context),true);context.blocks=[[610,800]];assert.equal(vm.runInContext("laundryAttendanceSlot(plan,'2026-12-07',550,blocks)",context),false);});

test('Secado: exige compatibilidad confirmada y conserva la ruta de cargas combinadas',()=>{
context.s={tasks:[],plans:{}};context.task={id:'wash',optionalKey:'poner-una-lavadora',laundryType:'dark'};
assert.equal(vm.runInContext("setLaundryDryingMode(task,'dryer',true)",context),false);
context.task.laundryType='towels';
assert.equal(vm.runInContext("setLaundryDryingMode(task,'dryer',false)",context),false);
assert.equal(vm.runInContext("setLaundryDryingMode(task,'mixed',true)",context),true);
assert.equal(vm.runInContext("laundryNextPhase({key:'poner-una-lavadora',mode:'mixed'})",context),'poner-secadora-y-tender');
assert.equal(vm.runInContext("laundryNextPhase({key:'poner-secadora-y-tender',mode:'mixed'})",context),'vaciar-secadora');
assert.equal(vm.runInContext("laundryNextPhase({key:'vaciar-secadora',mode:'mixed'})",context) ,'recoger-la-ropa-seca');
assert.equal(vm.runInContext("laundryNextPhase({key:'poner-una-lavadora',mode:'dryer'})",context),'vaciar-secadora');
assert.equal(vm.runInContext("laundryNextPhase({key:'recoger-la-ropa-seca',mode:'mixed'})",context),'doblar-la-colada');
assert.equal(vm.runInContext("laundryNextPhase({key:'recoger-la-ropa-seca'})",context),'guardar-la-colada');
assert.equal(vm.runInContext("laundryEarliest('recoger-la-ropa-seca','2026-12-08',{key:'vaciar-secadora',mode:'mixed',date:'2026-12-07',end:800,airReady:{date:'2026-12-07',end:600}})",context),600);
});

test('Los textiles domésticos generan necesidades y la disponibilidad de tendederos es explícita',()=>{
context.s={tasks:[],laundryRacks:{Valladolid:{inside:false,outside:false}}};context.dayPreferences=()=>({context:'Valladolid'});context.weatherDay=()=>({rain:80,max:8});
assert.equal(vm.runInContext("laundryRackRecommendation('2026-12-07')",context),null);
context.s.laundryRacks.Valladolid.inside=true;assert.equal(vm.runInContext("laundryRackRecommendation('2026-12-07')",context),'inside');
assert.equal(vm.runInContext("laundryDryingDelay('2026-12-07','inside')",context),2880);
assert.equal(vm.runInContext("opportunityCatalog.some(x=>x[0]==='salon-wash-curtains')",context),true);
assert.equal(vm.runInContext("textileLaundryTypes['pet-textiles-for-wash']",context),'pets');
});

test('Los textiles solo vuelven a su sitio después del guardado de su propia colada',()=>{context.s={tasks:[{id:'curtain',optionalKey:'salon-wash-curtains',done:true,doneDate:'2026-12-01',optionalContext:'Valladolid'},{id:'wash',optionalKey:'poner-una-lavadora',done:true,doneDate:'2026-12-02',optionalContext:'Valladolid',laundrySources:['curtain']}],plans:{}};assert.equal(vm.runInContext("textileReturnNeeds('2026-12-07','Valladolid').length",context),0);context.s.tasks.push({id:'store',optionalKey:'guardar-la-colada',done:true,doneDate:'2026-12-03',optionalContext:'Valladolid'});assert.equal(vm.runInContext("textileReturnNeeds('2026-12-07','Valladolid').length",context),1);context.s.tasks.push({textileReturnSource:'curtain',done:false});assert.equal(vm.runInContext("textileReturnNeeds('2026-12-07','Valladolid').length",context),0);assert.equal(vm.runInContext("textileStillRemoved('salon-wash-curtains','2026-12-07','Valladolid')",context),true);});

test('El lavado del arenero se integra en el cambio completo cada tres días',()=>{const rows=vm.runInContext('opportunityCatalog',context);const change=rows.find(x=>x[0]==='cambiar-la-arena-completamente');assert.equal(change[3],25);assert.equal(change[5],3);assert.ok(!rows.some(x=>['limpiar-el-arenero','cagadero-wash-tray'].includes(x[0])));const steps=vm.runInContext('litterChangeSteps(25)',context);assert.equal(steps.length,4);assert.match(steps[2].name,/Secar/);assert.equal(steps.reduce((n,x)=>n+x.mins,0),25);});

test('El cuidado de plantas es una única actividad periódica y conserva la clave histórica',()=>{const rows=vm.runInContext('opportunityCatalog',context);const plant=rows.find(x=>x[0]==='revisar-el-estado-de-las-plantas');assert.equal(plant[1],'Revisar y cuidar las plantas');assert.equal(plant[5],7);assert.ok(!rows.some(x=>['revisar-la-humedad-de-la-tierra-de-las-plantas','regar-las-plantas-que-lo-necesiten','limpiar-las-hojas-de-las-plantas'].includes(x[0])));});

test('La revisión de plantas adapta su frecuencia a la estación',()=>{for(const [date,days] of [['2026-12-07',10],['2027-02-01',10],['2027-04-01',7],['2027-07-01',5],['2027-10-01',7]]){context.date=date;assert.equal(vm.runInContext('plantReviewFrequency(date)',context),days);}});

test('Mantenimiento general por habitación sin propuestas globales duplicadas',()=>{const rows=vm.runInContext('opportunityCatalog',context);for(const room of ['cocina','salon','dormitorio','vestidor','bano','entrada','despacho','cagadero']){assert.ok(rows.some(x=>x[0]===room+'-clean-skirting'&&x[3]===10&&x[5]===30));assert.ok(rows.some(x=>x[0]===room+'-remove-cobwebs'&&x[5]===15));}assert.ok(!rows.some(x=>['limpiar-rodapies','limpiar-puertas-e-interruptores','limpiar-detras-de-los-muebles'].includes(x[0])));assert.equal(new Set(rows.map(x=>x[0])).size,rows.length);});

test('Los cuidados de animales y plantas se identifican como propios de la vivienda habitual',()=>{for(const key of ['pet-companionship','pet-food-stock','cagadero-vacuum','revisar-el-estado-de-las-plantas','cambiar-la-arena-completamente']){context.key=key;assert.equal(vm.runInContext('homeCareActivity(key)',context),true);}context.key='recoger-la-mesa';assert.equal(vm.runInContext('homeCareActivity(key)',context),false);});

test('Los textiles con recambio se lavan sin generar una reposición posterior',()=>{for(const key of ['salon-wash-blankets','bano-wash-mat','pet-textiles-for-wash']){context.key=key;assert.equal(vm.runInContext('Boolean(textileLaundryTypes[key])',context),true);assert.equal(vm.runInContext('Boolean(textileReturnRules[key])',context),false);}});

test('No se recomienda tender fuera con lluvia ni sin previsión cuando el interior está ocupado',()=>{context.s={tasks:[],laundryRacks:{Valladolid:{inside:false,outside:true}}};context.dayPreferences=()=>({context:'Valladolid'});context.weatherDay=()=>({rain:80,max:17});assert.equal(vm.runInContext("laundryRackRecommendation('2026-12-07')",context),null);context.weatherDay=()=>({rain:0,max:17});assert.equal(vm.runInContext("laundryRackRecommendation('2026-12-07')",context),'outside');context.weatherDay=()=>null;assert.equal(vm.runInContext("laundryRackRecommendation('2026-12-07')",context),null);});

test('No se propone revisar el cesto de ropa como misión independiente',()=>{const rows=vm.runInContext('opportunityCatalog',context);assert.ok(!rows.some(x=>x[0]==='vestidor-check-hamper'));assert.ok(rows.some(x=>x[0]==='vestidor-clean-hamper'));});

// Una reserva habilita la planificación, no la ejecución anticipada.
test('Domestic dependencies may be reserved before a later slot but must finish before execution',()=>{
  const date='2026-12-07';
  context.s={tasks:[{id:'vacuum',optionalKey:'aspirar-el-salon',optionalContext:'Valladolid',done:false}]};
  context.plan={items:[{taskId:'vacuum',status:'pending',start:600,end:610}]};
  context.date=date;
  const ready=(minute,location='Valladolid')=>vm.runInContext("domesticReadyForSlot('fregar-el-suelo-del-salon',date,"+JSON.stringify(location)+",plan,"+minute+")",context);
  assert.equal(ready(609),false);
  assert.equal(ready(610),true);
  assert.equal(ready(630),true);
  assert.equal(ready(630,'Mataró'),false);
  assert.equal(vm.runInContext("floorReady('fregar-el-suelo-del-salon',date,'Valladolid')",context),false);
  for(const flag of ['unscheduled','reservationOnly']) {
    context.plan.items[0][flag]=true;
    assert.equal(ready(630),false);
    delete context.plan.items[0][flag];
  }
  context.plan.items[0].status='skipped';
  assert.equal(ready(630),false);
  context.s.tasks[0].done=true;
  context.s.tasks[0].doneDate=date;
  assert.equal(ready(630),true);
  assert.equal(vm.runInContext("floorReady('fregar-el-suelo-del-salon',date,'Valladolid')",context),true);
});


test('Las seis decisiones automatizadas dejan de generar propuestas independientes',()=>{
  const keys=['reservar-tiempo-para-mis-aficiones','reservar-tiempo-para-descansar',
    'revisar-necesidades-de-limpieza-de-la-casa','mirar-redes-sociales-durante-un-rato-limitado',
    'planificar-las-comidas-de-la-semana','establecer-prioridades-del-dia'];
  const rows=vm.runInContext('opportunityCatalog',context);
  for(const key of keys)assert.ok(!rows.some(x=>x[0]===key),key);
  for(const key of ['preparar-la-lista-de-la-compra','revisar-los-alimentos-disponibles-en-casa','elegir-prioridades-semanales','jugar-a-un-videojuego'])
    assert.ok(rows.some(x=>x[0]===key),key);
});
test('Retirada de planificación redundante solo afecta a propuestas automáticas futuras o de hoy sin avances',()=>{
  context.day=()=> '2026-12-09';
  const base={id:'old-planning',date:'2026-12-09',autoGap:true,optionalKey:'mirar-redes-sociales-durante-un-rato-limitado'};
  const item={taskId:base.id,status:'pending'};
  context.task=base;context.plans={'2026-12-09':{items:[item]}};context.tasks=[base];
  const check=()=>vm.runInContext('removableDomesticProposal(task,plans,tasks)',context);
  assert.equal(check(),true);
  for(const patch of [{date:'2026-12-08'},{date:undefined},{autoGap:false},{done:true},{priority:true},{keepDate:true},{manualMinutes:10},{continuation:{steps:[]}},{carryContinuation:true}]){
    context.task={...base,...patch};assert.equal(check(),false,JSON.stringify(patch));
  }
  context.task=base;
  for(const patch of [{run:{}},{status:'skipped'},{status:'done'},{actualSteps:[{}]},{actualPauses:[{}]},{deferUntil:1000}]){
    context.plans={'2026-12-09':{items:[{...item,...patch}]}};
    assert.equal(check(),false,JSON.stringify(patch));
  }
  context.plans={'2026-12-09':{items:[item]}};
  context.tasks=[base,{continuation:{after:base.id}}];assert.equal(check(),false);
});
