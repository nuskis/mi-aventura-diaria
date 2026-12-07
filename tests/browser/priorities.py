from datetime import datetime, timezone
from pathlib import Path
from os import environ
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'http://mi-aventura.test'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def asset(route):
        url = route.request.url
        if not url.startswith(origin + '/'):
            route.abort()
            return
        path = root / (url.removeprefix(origin + '/').split('?')[0] or 'index.html')
        if path.is_file():
            route.fulfill(path=path, content_type=guess_type(path)[0])
        else:
            route.fulfill(status=404)
    page.route('**/*', asset)
    page.clock.set_fixed_time(datetime(2026, 12, 6, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      const d = day();
      const n = nowMinutes();
      s = fresh();
      s.routineConfig = { enabled: false };
      const sheets = {id:'sheets', name:'Cambiar las sábanas', cat:'Casa', mins:20,
        date:d, kind:'window', from:n+90, to:n+110, done:false, priority:false,
        autoGap:true, optionalKey:'cambiar-las-sabanas', optionalContext:'Valladolid'};
      const fixed = {id:'fixed', name:'Cita de prueba', cat:'Organización', mins:15,
        date:d, kind:'fixed', at:n+45, done:false, priority:false};
      const pending = {id:'pending', name:'Preparar materiales', cat:'Organización', mins:5,
        kind:'flex', done:false, priority:false};
      s.tasks = [sheets, fixed, pending];
      s.plans = { [d]: { start:n, end:n+180, items:[
        { ...planItem(sheets), start:n+90, end:n+110 },
        { ...planItem(fixed), start:n+45, end:n+60 },
      ] } };
      window.original = { first:n+90, fixed:n+45 };
      // El escenario ya representa un día abierto, sin incorporación inicial de recetas.
      s.plans[d].mealSignature = mealScheduleSignature(scheduledMealProposal(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      render();
    }""")
    page.locator('nav [data-tab="Agenda"]').click()
    sheets = page.locator('.slot[data-mission-id="sheets"]')
    sheets.get_by_text('Opciones', exact=True).click()
    sheets.get_by_role('button', name='Editar misión').click()
    editor = page.get_by_role('dialog')
    editor.get_by_role('checkbox', name='Prioritaria', exact=True).check()
    editor.get_by_role('button', name='Guardar y reajustar').click()
    expect(sheets).to_contain_text('Prioritaria')
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const sheets = items.find(i => i.taskId === 'sheets');
      return sheets.kind === 'flex' && sheets.start < original.first &&
        items.find(i => i.taskId === 'fixed').start === original.fixed;
    }""")
    page.locator('nav [data-tab="Hoy"]').click()
    page.get_by_text('Misiones pendientes sin programar', exact=True).click()
    page.locator('.row[data-mission-id="pending"]').get_by_role('button', name='Cambiar prioridad').click()
    assert page.evaluate("""() => {
      const selected = s.tasks.find(t => t.id === 'pending');
      return selected.priority && s.plans[day()].items.some(i => i.taskId === 'pending');
    }""")
    page.evaluate("""() => {
      const plan = s.plans[day()];
      plan.end = nowMinutes() + 10;
      reschedule(plan, nowMinutes(), day());
      render();
    }""")
    expect(page.get_by_text('⚠️ Prioridad sin hueco', exact=True)).to_be_visible()
    expect(page.locator('.notice.load-warning').filter(has_text='Prioridad sin hueco')).to_contain_text('Cambiar las sábanas')
    assert not errors, errors
    print('Móvil: las sábanas adelantan su hueco, la cita se conserva y la estrella añade una misión pendiente')

    page.evaluate("""() => {
      const d = day();
      const n = nowMinutes();
      s = fresh();
      s.logs[d] = {morning:{priorities:['Casa', 'Organización']}};
      s.routineConfig = {enabled: false};
      s.optionalDisabled = opportunityCatalog.map(x => x[0]);
      s.customActivities = [
        ['fixture-hobby', 'Montar una maqueta', 'Hobbies', 5, 'habitual', 1],
        ['fixture-house', 'Ordenar cajas', 'Casa', 10, 'periodic', 0],
        ['fixture-admin', 'Clasificar notas', 'Organización', 5, 'optional', 0],
      ];
      const fixed = {id:'fixed', name:'Cita de prueba', date:d, kind:'fixed', at:n+20, mins:10, cat:'Hobbies'};
      s.tasks = [fixed];
      const plan = {start:n,end:n+30,items:[{...planItem(fixed),start:n+20,end:n+30}]};
      s.plans = {[d]:plan};
      plan.mealSignature = mealScheduleSignature(scheduledMealProposal(d));
      fillAutoGaps(plan, d, n);
      render();
    }""")
    assert page.evaluate("""() => {
      const items = s.plans[day()].items.slice().sort((a,b) => a.start-b.start);
      return items.map(i => i.name).join('|') ===
        'Ordenar cajas|Clasificar notas|Montar una maqueta|Cita de prueba' &&
        items[3].start === items[3].at;
    }""")
    assert not errors, errors
    print('Ritual: Casa y Organización se programan primero y Hobbies ocupa solo el hueco restante')

    page.evaluate("""() => {
      const d = day(), n = nowMinutes();
      s = fresh();
      s.routineConfig = {enabled:false,microbreaks:true};
      s.optionalDisabled = opportunityCatalog.map(x => x[0]);
      s.customActivities = [['fixture-house','Ordenar cajas','Casa',5,'habitual',1]];
      const work = (id,start) => ({id,name:'Trabajo de prueba',cat:'Trabajo',date:d,kind:'fixed',at:start,mins:30,done:false,priority:false,workPause:5});
      const first=work('work-a',n), second=work('work-b',n+40), third=work('work-c',n+100);
      s.tasks=[first,second,third];
      const plan={start:n,end:n+130,items:s.tasks.map(t=>({...planItem(t),start:t.at,end:t.at+t.mins}))};
      s.plans={[d]:plan};
      fillAutoGaps(plan,d,n);
    }""")
    assert page.evaluate("""() => {
      const n=nowMinutes(), items=s.plans[day()].items;
      return !items.some(i=>i.name==='Ordenar cajas' && i.start<n+40) &&
        items.some(i=>i.name==='Ordenar cajas' && i.start>=n+75 && i.end<=n+100);
    }""")
    assert not errors, errors
    print('Trabajo: pausa corta protegida y mantenimiento doméstico en hueco largo')

    assert page.evaluate("""() => {
      const d=day(), n=nowMinutes();
      s=fresh(); s.routineConfig={enabled:false,microbreaks:false};
      s.optionalDisabled=opportunityCatalog.map(x=>x[0]);
      s.customActivities=[['fixture-cocina','Ordenar cocina','Casa',5,'habitual',1],['fixture-dormitorio','Ordenar dormitorio','Casa',5,'habitual',1]];
      const t={id:'fixture-previous',name:'Fregar platos',cat:'Casa',date:d,optionalKey:'fregar-los-platos',optionalContext:'Valladolid',mins:5,done:true,doneDate:d};
      s.tasks=[t];
      const p={start:n-5,end:n+10,items:[{...planItem(t),status:'done',start:n-5,end:n}]};
      s.plans={[d]:p};
      fillAutoGaps(p,d,n);
      return p.items.find(i=>i.start===n)?.name==='Ordenar cocina' && p.items.some(i=>i.name==='Ordenar dormitorio');
    }""")
    print('Casa: continuidad de habitación en huecos comparables sin eliminar otras tareas')
