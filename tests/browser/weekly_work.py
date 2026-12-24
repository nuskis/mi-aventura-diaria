from datetime import datetime, timezone
from pathlib import Path
from mimetypes import guess_type
from os import environ
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[2]
origin='http://mi-aventura.test'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    def asset(route):
        url=route.request.url
        if not url.startswith(origin+'/'):
            route.abort();return
        path=root/(url.removeprefix(origin+'/').split('?')[0] or 'index.html')
        if path.is_file():route.fulfill(path=path,content_type=guess_type(path)[0])
        else:route.fulfill(status=404)
    page.route('**/*',asset)
    page.clock.set_fixed_time(datetime(2026,12,16,8,tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:true};
      const d=day();s.tasks=[];s.plans={};s.googleAgenda={blocks:[]};
      buildDay(d,480,1320,dayPreferences(d));
      document.querySelector('main').hidden=false;document.querySelector('#authbox').hidden=true;
      tab='Hoy';render();
    }""")
    page.get_by_text('Objetivo semanal',exact=True).click()
    page.get_by_role('button',name='Activar objetivo semanal').click()
    def open_adjustments():
        details=page.locator('details').filter(has=page.get_by_text('Horas y ajustes laborales',exact=True))
        if details.get_attribute('open') is None:details.locator('summary').click()
    open_adjustments()
    page.get_by_role('button',name='Poner retraso semanal a cero').click()
    assert page.evaluate("workPriorBalance(day())===0 && workTarget(datePlus(day(),1))===510 && workTarget(datePlus(day(),2))===360")
    open_adjustments()
    page.get_by_label('Ajuste de tiempo real (minutos +/−)').fill('60')
    page.get_by_role('button',name='Guardar tiempo trabajado').click()
    assert page.evaluate("workDayCorrection(day()).manual===60 && workActualOn(day())===60 && valid(s)")
    open_adjustments()
    page.get_by_role('button',name='Poner pendiente de hoy a cero').click()
    assert page.evaluate("workTarget(day())===0 && workActualOn(day())===60 && workTarget(datePlus(day(),1))===510")
    open_adjustments()
    page.get_by_role('button',name='Restaurar objetivo diario').click()
    assert page.evaluate("workTarget(day())===510 && workActualOn(day())===60 && valid(s)")
    # Reunión importada: mismo temporizador y cierre directo, sin preguntas extra.
    page.evaluate("""() => {
      const d=day();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false};
      s.tasks=[];s.plans={};s.googleAgenda={blocks:[{date:d,key:'test-meeting',name:'Reunión de prueba',
        start:480,end:540,busy:true}]};s.googleWork={'test-meeting':true};
      buildDay(d,480,1320,dayPreferences(d));tab='Hoy';render();
    }""")
    focus=page.get_by_role('region',name='Actividad actual')
    expect(focus.get_by_text('Reunión de prueba',exact=True)).to_be_visible()
    focus.get_by_role('button',name='Empezar',exact=True).click()
    expect(focus.get_by_role('button',name='Finalizar actividad')).to_be_visible()
    assert page.evaluate("googleBlocks(day()).length===0 && s.plans[day()].items.filter(i=>i.run).length===1")
    page.clock.set_fixed_time(datetime(2026,12,16,8,20,tzinfo=timezone.utc))
    focus.get_by_role('button',name='Finalizar actividad').click()
    assert page.evaluate("workMinutes(s.plans[day()],day(),nowMinutes())===20 && googleBlocks(day()).length===0 && valid(s)")
    # Pausa laboral real: la propuesta es voluntaria, y descansar es reversible.
    page.evaluate("""() => {
      const d=day();s=fresh();s.context='Valladolid';s.routineConfig={enabled:false,work:true,breakMins:10};
      const previous={id:'focus-done',name:'Trabajo · concentración',cat:'Organización',mins:50,done:true,
        doneDate:d,date:d,priority:false,kind:'window',workFlexible:true,workPause:10,routineKey:'routine:'+d+':work0'};
      const next={...previous,id:'focus-next',done:false,doneDate:null,routineKey:'routine:'+d+':work1'};
      s.tasks=[previous,next];s.googleAgenda={blocks:[]};
      s.plans={[d]:{start:420,end:1320,items:[
        {id:'done-1',taskId:previous.id,name:previous.name,status:'done',kind:'window',duration:50,start:450,end:500},
        {id:'todo-1',taskId:next.id,name:next.name,status:'pending',kind:'window',duration:50,start:510,end:560}]}};
      tab='Hoy';render();
    }""")
    focus=page.get_by_role('region',name='Actividad actual')
    expect(focus.get_by_text('Pausa laboral',exact=True)).to_be_visible()
    expect(focus.get_by_role('button',name='Descansar',exact=True)).to_be_visible()
    expect(focus.get_by_role('button',name='Elegir otra actividad',exact=True)).to_be_visible()
    focus.get_by_role('button',name='Descansar',exact=True).click()
    expect(focus.get_by_text('Descanso elegido. Disfrútalo.')).to_be_visible()
    assert page.evaluate("s.gapRest[day()]===510 && s.restSlots[day()+':500:510']===true && workActualOn(day())===50")
    focus.get_by_role('button',name='Ver propuestas',exact=True).click()
    expect(focus.get_by_role('button',name='Descansar',exact=True)).to_be_visible()
    assert page.evaluate("!s.restSlots[day()+':500:510'] && !s.plans[day()].items.some(i=>i.run) && workActualOn(day())===50 && valid(s)")
    # Adelantar una tarea desde una pausa reutiliza la misión original.
    page.evaluate("""() => {
      const t={id:'chores',name:'Recoger la mesa',cat:'Casa',kind:'flex',date:day(),mins:5,priority:true,done:false};
      s.tasks.push(t);
      s.plans[day()].items.push({...planItem(t),start:600,end:605});
      render();
    }""")
    card=focus.locator('.assistant-pick').filter(has_text='Recoger la mesa')
    expect(card).to_have_count(1)
    card.get_by_role('button',name='Empezar',exact=True).click()
    assert page.evaluate("""() => {
      const rows=s.plans[day()].items.filter(i=>i.taskId==='chores');
      return rows.length===1 && !!rows[0].run && workActualOn(day())===50;
    }""")
    # Reproduce la propuesta de hacer la cama en Mataró, sin iniciar el reloj.
    page.clock.set_fixed_time(datetime(2026,12,16,10,55,tzinfo=timezone.utc))
    page.evaluate("""() => {
      const d=day();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false,breakMins:5};
      const previous={id:'focus-done',name:'Trabajo · concentración',cat:'Organización',mins:50,done:true,
        doneDate:d,date:d,priority:false,kind:'window',workFlexible:true,workPause:5,routineKey:'routine:'+d+':work0'};
      s.tasks=[previous];s.optionalDisabled=activityCatalog(d).filter(x=>x[0]!=='hacer-la-cama-colaboracion').map(x=>x[0]);
      s.googleAgenda={blocks:[{date:d,key:'meeting',name:'Compromiso',start:660,end:1440,busy:true}]};
      s.plans={[d]:{start:420,end:1320,items:[
        {id:'done-1',taskId:previous.id,name:previous.name,status:'done',kind:'window',duration:50,start:605,end:655}]}};
      tab='Hoy';render();
    }""")
    focus=page.get_by_role('region',name='Actividad actual')
    expect(focus.get_by_text('Hacer la cama si está libre',exact=True)).to_be_visible()
    focus.get_by_role('button',name='✓ Hecho',exact=True).click()
    assert page.evaluate("""() => {
      const d=day(),t=s.tasks.filter(t=>t.optionalKey==='hacer-la-cama-colaboracion');
      const i=s.plans[d].items.find(i=>i.taskId===t[0]?.id);
      return t.length===1 && t[0].done && i?.status==='done' && i.resolvedWithoutTime &&
        i.start===i.end && !i.run && workActualOn(d)===50 && valid(s);
    }""")
    expect(focus.get_by_text('Hacer la cama si está libre',exact=True)).to_have_count(0)
    # Aplazar una propuesta de la pausa directamente, sin completar ni contar tiempo.
    page.clock.set_fixed_time(datetime(2026,12,16,11,45,tzinfo=timezone.utc))
    page.evaluate("""() => {
      const d=day();s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:false,breakMins:15};
      const previous={id:'focus-done',name:'Trabajo · concentración',cat:'Organización',mins:50,done:true,
        doneDate:d,date:d,priority:false,kind:'window',workFlexible:true,workPause:15,routineKey:'routine:'+d+':work0'};
      s.tasks=[previous];s.optionalDisabled=activityCatalog(d).filter(x=>x[0]!=='registrar-medidas-corporales').map(x=>x[0]);
      s.googleAgenda={blocks:[{date:d,key:'meeting',name:'Compromiso',start:720,end:1440,busy:true}]};
      s.plans={[d]:{start:420,end:1320,items:[
        {id:'done-1',taskId:previous.id,name:previous.name,status:'done',kind:'window',duration:50,start:655,end:705}]}};
      tab='Hoy';render();
    }""")
    focus=page.get_by_role('region',name='Actividad actual')
    expect(focus.get_by_text('Registrar medidas corporales',exact=True)).to_be_visible()
    focus.get_by_role('button',name='Mañana',exact=True).click()
    assert page.evaluate("""() => {
      const d=day(),next=datePlus(d,1),t=s.tasks.filter(t=>t.optionalKey==='registrar-medidas-corporales');
      return t.length===1 && t[0].date===next && !t[0].done &&
        s.plans[next].items.some(i=>i.taskId===t[0].id&&i.status==='pending') &&
        !s.plans[d].items.some(i=>i.taskId===t[0].id) &&
        s.autoGapDismissed[d].includes('registrar-medidas-corporales') && workActualOn(d)===50 && valid(s);
    }""")
    expect(focus.get_by_text('Registrar medidas corporales',exact=True)).to_have_count(0)
    # Repetir la pausa con una única sugerencia y descartarla de forma permanente.
    page.evaluate('''() => {
      const d=day();
      s.tasks=s.tasks.filter(t=>!t.optionalKey);
      delete s.plans[datePlus(d,1)];
      s.autoGapDismissed={};
      render();
    }''')
    hide = focus.locator('.break-more button[data-action="gap-hide"]')
    expect(hide).to_have_count(1)
    expect(hide).to_be_hidden()
    focus.get_by_text('Más opciones',exact=True).click(timeout=3000)
    focus.get_by_role('button',name='No volver a proponer',exact=True).click(timeout=3000)
    assert page.evaluate("s.optionalDisabled.includes('registrar-medidas-corporales') && valid(s)")
    page.evaluate('render()')
    expect(focus.get_by_text('Registrar medidas corporales',exact=True)).to_have_count(0)
    # El trabajo usa el hueco matinal antes de limpieza flexible y de una cita.
    page.clock.set_fixed_time(datetime(2026,12,16,8,tzinfo=timezone.utc))
    page.evaluate("""() => {
      const d=day(),m=workWeekStart(d);
      s=fresh();s.context='Mataró';s.routineConfig={enabled:false,work:true};s.weeklyWorkEnabled=true;
      updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
      s.optionalDisabled=['poner-una-lavadora'];
      s.tasks=[{id:'house',name:'Limpiar la casa',cat:'Casa',date:d,kind:'window',keepDate:true,from:480,to:1320,mins:60,done:false,priority:false}];
      s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Cita',start:520,end:550,busy:true}]};
      buildDay(d,480,1320,dayPreferences(d));tab='Hoy';render();
    }""")
    focus=page.get_by_role('region',name='Actividad actual')
    expect(focus.get_by_text('Trabajo · concentración',exact=True)).to_be_visible()
    assert page.evaluate("""() => {
      const d=day(),p=s.plans[d],house=p.items.find(i=>i.taskId==='house');
      const work=p.items.filter(i=>!i.unscheduled&&isAutoWork(s.tasks.find(t=>t.id===i.taskId))).sort((a,b)=>a.start-b.start);
      return work[0].start===480&&work[0].end<=520&&house.start>=work[0].end&&workMinutes(p,d,1440,true)===510&&valid(s);
    }""")
    # El gimnasio elegido se conserva; el límite de las 19:00 exige avisar del déficit semanal.
    page.evaluate("""() => {
      const d=day(),m=workWeekStart(d);s=fresh();s.context='Mataró';
      s.routineConfig={enabled:false,work:true};s.weeklyWorkEnabled=true;
      updateWorkDayCorrection(m,510);updateWorkDayCorrection(datePlus(m,1),510);
      s.dayPreferences={[d]:{context:'Mataró',training:'Sí'}};
      s.googleAgenda={blocks:[{date:d,key:'appointment',name:'Compromiso',start:480,end:720,busy:true}]};
      s.optionalDisabled=['poner-una-lavadora'];
      buildDay(d,480,1320,dayPreferences(d));tab='Hoy';render();
    }""")
    expect(page.locator('[data-work-forecast]')).to_contain_text('Riesgo semanal')
    assert page.evaluate("""() => {
      const d=day(),p=s.plans[d],gym=p.items.find(i=>s.tasks.find(t=>t.id===i.taskId)?.routineKey==='routine:'+d+':gym');
      return p.gymAfternoon===true&&!gym.unscheduled&&gym.duration===170&&workMinutes(p,d,1440,true)<510&&
        Object.keys(s.plans).every(x=>x<=d)&&valid(s);
    }""")
    assert not errors,errors
    browser.close()
