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
    page.clock.set_fixed_time(datetime(2026, 12, 11, 8, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      ready = true;
      queueSync = () => {};
      const date = day(), yesterday = datePlus(date, -1);
      s.context = 'Valladolid';
      s.dayPreferences = {[date]:{context:'Valladolid',training:'Hoy descanso',workToday:false}};
      s.googleAgenda = {from:yesterday,until:datePlus(date,31),blocks:[
        {date:yesterday,start:540,end:600,name:'Flight to Barcelona (XX 1234)',busy:true,type:'fromGmail',key:'test-flight'}
      ]};
      const completed = {id:'completed',name:'Lectura ficticia anterior',cat:'Hobbies',date,mins:10,kind:'flex',done:true,doneDate:date};
      const running = {id:'running',name:'Actividad ficticia en curso',cat:'Hobbies',date,mins:15,kind:'flex',done:false};
      const fixed = {id:'fixed',name:'Compromiso ficticio',cat:'Organización',date,mins:30,kind:'fixed',at:660,done:false};
      const priority = {id:'priority',name:'Prioridad ficticia',cat:'Hobbies',date,mins:10,kind:'flex',done:false,priority:true};
      s.tasks = [completed,running,fixed,priority];
      s.plans = {[date]:{start:420,end:1320,items:[
        {...planItem(completed),status:'done',start:460,end:470},
        {...planItem(running),start:480,end:495,run:{started:480,stepStart:480,index:0,steps:[{name:running.name,mins:15}],actual:[]}},
        {...planItem(fixed),start:660,end:690},
        {...planItem(priority),start:700,end:710}
      ]}};
      s.plans[date].mealSignature = mealScheduleSignature(scheduledMealProposal(date));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Hoy';
      render();
    }""")
    ritual = page.locator('#ritual-form')
    expect(ritual).to_be_visible()
    expect(ritual.locator('input[name="context"][value="Mataró"]')).to_be_checked()
    assert page.evaluate("s.context === 'Valladolid' && !s.logs[day()]?.morning")
    assert ritual.bounding_box()['y'] < page.locator('[aria-label="Actividad actual"]').bounding_box()['y']
    expect(page.locator('[aria-label="Actividad actual"]')).to_contain_text('Actividad ficticia en curso')
    expect(ritual.locator('.ritual-step')).to_have_count(2)
    assert ritual.locator('input[name="end"]').count() == 0
    ritual.locator('[data-action="ritual-next"]').click()
    expect(ritual.locator('input[name="start"]')).to_have_value('08:00')
    ritual.get_by_role('button', name='Guardar y organizar mi día').click()
    expect(page.locator('#location')).to_contain_text('Mataró')
    expect(ritual).to_have_count(0)
    assert page.evaluate("""() => {
      const d = day(), plan = s.plans[d];
      const byId = id => plan.items.find(i => i.taskId === id);
      return s.logs[d].morning.context === 'Mataró' && s.logs[d].morning.ritualCompleted === true && plan.openEnded && plan.end === 1440 &&
        s.dayPreferences[d].contextConfirmed && byId('completed')?.status === 'done' &&
        byId('running')?.run?.started === 480 && byId('running')?.run?.steps[0].mins === 15 &&
        byId('fixed')?.at === 660 && byId('fixed')?.start === 660 &&
        s.tasks.find(t=>t.id==='priority')?.priority === true;
    }""")
    assert page.evaluate("""() => {
      const d = day();
      const morning = baseRoutineSteps('morning', d).map(x => x[0]);
      const templates = routineTemplates(d, dayPreferences(d));
      return !morning.includes('Hacer la cama') &&
        morning.includes('Abrir ventanas para ventilar estancias libres') &&
        morning.includes('Cerrar ventanas abiertas') &&
        templates.some(t => t[0] === 'kitchen' && t[1].includes('lavavajillas'));
    }""")
    # El cierre no descarta una ejecución; una vez resuelta, es reversible.
    page.on('dialog', lambda dialog: dialog.accept())
    page.get_by_role('button', name='Terminar día', exact=True).click()
    assert page.evaluate("s.plans[day()].closedAt == null")
    page.get_by_role('button', name='Finalizar actividad', exact=True).click()
    page.get_by_role('button', name='Terminar día', exact=True).click()
    expect(page.get_by_role('heading', name='Jornada terminada')).to_be_visible()
    assert page.evaluate("""() => {
      const d=day(), p=s.plans[d], before=JSON.stringify(p.items);
      reschedule(p, nowMinutes(), d);
      return p.closedAt===480 && before===JSON.stringify(p.items) &&
        p.items.some(i=>i.taskId==='completed' && i.status==='done') &&
        p.items.some(i=>i.taskId==='fixed' && i.status==='pending');
    }""")
    page.get_by_role('button', name='Reabrir jornada').click()
    assert page.evaluate("s.plans[day()].closedAt == null && s.plans[day()].end===1440")
    assert not errors, errors
    print('Ritual visible, sugerencia sin confirmar, confirmación y conservación de jornada en curso')
    browser.close()

