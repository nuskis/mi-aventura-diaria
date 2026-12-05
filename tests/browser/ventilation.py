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
    page.clock.set_fixed_time(datetime(2026, 12, 5, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = day(), now = nowMinutes();
      s.routine = {enabled: false};
      s.tasks = [
        {id:'open', name:'Ventilar las habitaciones', cat:'Casa', date:d, mins:5,
          optionalKey:'ventilar-las-habitaciones', optionalContext:'Valladolid', priority:true},
        {id:'outing', name:'Recados', cat:'Organización', date:d, mins:30, kind:'fixed', at:now+15},
      ];
      s.outingPreferences = {'manual:outing':{type:'none', outbound:5}};
      buildDay(d, 420, 1320, dayPreferences(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      render();
    }""")
    page.locator('[data-mission-id="open"]').get_by_role('button', name='✓ Hecho', exact=True).click()
    assert page.evaluate("""() => {
      const tasks = s.tasks.filter(task => task.ventilationSource === 'open');
      const [task] = tasks;
      const items = s.plans[day()].items;
      const closing = items.find(item => item.taskId === task.id);
      const outbound = items.find(item => item.outingStep === 'outbound');
      return tasks.length === 1 && !closing.unscheduled && closing.end <= outbound.start &&
        items.find(item => item.taskId === 'outing').start === nowMinutes()+15;
    }""")
    page.evaluate("""() => {
      const plan = s.plans[day()];
      s.outingPreferences['manual:outing'].outbound = 14;
      reschedule(plan, nowMinutes(), day());
      tab = 'Hoy';
      render();
    }""")
    notice = page.locator('.notice').filter(has_text='Cerrar ventanas sigue pendiente')
    expect(notice).to_be_visible()
    expect(notice.get_by_role('button', name='Empezar ahora (sin hueco)', exact=True)).to_be_visible()
    page.evaluate("tab = 'Ajustes'; render()")
    settings = page.locator('[data-form="context"]')
    page.get_by_text('Tu contexto', exact=True).click()
    settings.get_by_label('Ubicación actual').select_option('Mataró')
    settings.get_by_role('button', name='Guardar', exact=True).click()
    page.get_by_role('button', name='Hoy', exact=True).first.click()
    expect(notice).to_have_count(0)
    assert page.evaluate("""() => {
      const task = s.tasks.find(task => task.ventilationSource === 'open');
      return task.optionalContext === 'Valladolid' &&
        !s.plans[day()].items.some(item => item.taskId === task.id) && !task.done;
    }""")
    page.evaluate("tab = 'Ajustes'; render()")
    page.get_by_text('Tu contexto', exact=True).click()
    settings.get_by_label('Ubicación actual').select_option('Valladolid')
    settings.get_by_role('button', name='Guardar', exact=True).click()
    page.get_by_role('button', name='Hoy', exact=True).first.click()
    expect(notice).to_be_visible()
    page.once('dialog', lambda dialog: dialog.accept())
    notice.get_by_role('button', name='Empezar ahora (sin hueco)', exact=True).click()
    card = page.locator('[aria-label="Actividad actual"]')
    expect(card).to_contain_text('Cerrar ventanas')
    page.clock.set_fixed_time(datetime(2026, 12, 5, 10, 2, tzinfo=timezone.utc))
    card.get_by_role('button', name='Finalizar actividad', exact=True).click()
    expect(notice).to_have_count(0)
    assert page.evaluate("""() => {
      const tasks = s.tasks.filter(task => task.ventilationSource === 'open');
      return tasks.length === 1 && tasks[0].done;
    }""")
    assert not errors, errors
    print('Móvil: cierre antes del trayecto, aviso si no cabe y pendiente conservado en la vivienda original')
