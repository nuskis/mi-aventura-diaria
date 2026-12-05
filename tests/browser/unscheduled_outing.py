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
    page.clock.set_fixed_time(datetime(2026, 12, 5, 12, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = day(), now = nowMinutes();
      s.tasks = [{id:'dinner', name:'Cena con amigos', cat:'Organización', mins:60,
        date:d, kind:'fixed', at:now+5}];
      s.outingPreferences = {'manual:dinner':{type:'full', shower:10}};
      buildDay(d, 420, 1320, dayPreferences(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      render();
    }""")
    page.locator('.timeline-archive').get_by_text('Sin hueco', exact=False).first.click()
    shower = page.locator('.slot').filter(has_text='Ducharme antes de salir')
    start = shower.get_by_role('button', name='Empezar ahora (sin hueco)', exact=True)
    expect(start).to_be_visible()
    messages = []
    def cancel(dialog):
        messages.append(dialog.message)
        dialog.dismiss()
    page.once('dialog', cancel)
    start.click()
    expect(start).to_be_visible()
    assert messages and 'compromiso fijo' in messages[0]

    page.once('dialog', lambda dialog: dialog.accept())
    start.click()
    expect(shower.get_by_role('button', name='Finalizar actividad')).to_be_visible()
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const shower = items.find(i => i.outingStep === 'shower');
      const event = items.find(i => i.taskId === 'dinner');
      return shower.run.started === nowMinutes() && !shower.unscheduled &&
        event.start === event.at && event.at === nowMinutes()+5;
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 5, 12, 8, tzinfo=timezone.utc))
    shower.get_by_role('button', name='Finalizar actividad').click()
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const shower = items.find(i => i.outingStep === 'shower');
      return shower.status === 'done' && shower.end - shower.start === 8 &&
        items.find(i => i.taskId === 'dinner').start === nowMinutes()-3;
    }""")
    page.locator('.timeline-archive').get_by_text('Sin hueco', exact=False).first.click()
    clothes = page.locator('.slot').filter(has_text='Elegir y dejar lista la ropa')
    clothes.get_by_role('button', name='✓ Hecho', exact=True).click()
    assert page.evaluate("""() => {
      const item = s.plans[day()].items.find(i => i.outingStep === 'clothes');
      return item.status === 'done' && item.end === nowMinutes();
    }""")
    assert not errors, errors
    print('Móvil: iniciar sin hueco, cancelar o confirmar el solapamiento y guardar el tiempo real')
