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
    page.goto(origin)
    page.evaluate("""() => {
      const d = datePlus(day(), 1);
      const event = {id:'late-dinner', name:'Cena con amigos', cat:'Organización', mins:50,
                     kind:'fixed', date:d, at:1380, done:false, priority:false};
      s = fresh();
      s.tasks = [event];
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      buildDay(d, 420, 1320, dayPreferences(d));
      render();
    }""")
    dinner = page.locator('[data-mission-id="late-dinner"]')
    dinner.get_by_role('button', name='Preparación y trayecto').click()
    dialog = page.get_by_role('dialog')
    dialog.get_by_role('combobox', name='Preparación', exact=True).select_option('none')
    dialog.get_by_label('Trayecto de vuelta (hh:mm)').fill('00:30')
    dialog.get_by_role('button', name='Guardar y reajustar').click()
    expect(page.get_by_text('Desplazamiento de vuelta · antes de medianoche', exact=True)).to_be_visible()
    page.locator('[data-action="agenda-next"]').click()
    following = page.locator('.slot').filter(has_text='Desplazamiento de vuelta · después de medianoche')
    expect(following).to_be_visible()
    assert page.evaluate("""() => {
      const item = s.plans[agendaDate].items.find(i => i.name.includes('después de medianoche'));
      return item.start === 0 && item.end === 20 && !item.unscheduled;
    }""")
    following.get_by_role('button', name='Preparación y trayecto').click()
    expect(dialog.get_by_role('heading', name='Cena con amigos')).to_be_visible()
    dialog.get_by_label('Trayecto de vuelta (hh:mm)').fill('00:10')
    dialog.get_by_role('button', name='Guardar y reajustar').click()
    expect(following).to_have_count(0)
    assert not errors, errors
    print('Agenda móvil: trayecto repartido entre dos fechas y edición desde el segundo tramo')
