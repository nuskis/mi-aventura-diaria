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
      const event = {id:'dinner', name:'Cena con amigos', cat:'Organización', mins:60,
                     kind:'fixed', date:d, at:1260, done:false, priority:false};
      s = fresh();
      s.tasks = [event];
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      buildDay(d, 420, 1440, dayPreferences(d));
      render();
    }""")
    dinner = page.locator('[data-mission-id="dinner"]')
    dinner.get_by_role('button', name='Preparación y trayecto').click()
    dialog = page.get_by_role('dialog')
    expect(dialog.get_by_role('combobox', name='Preparación', exact=True)).to_have_value('full')
    dialog.get_by_label('Trayecto de ida (hh:mm)').fill('00:20')
    dialog.get_by_role('button', name='Guardar y reajustar').click()
    expect(page.locator('.slot').get_by_text('Peinarme', exact=True)).to_be_visible()
    expect(page.locator('.slot').get_by_text('Desplazamiento de ida', exact=True)).to_be_visible()
    assert page.evaluate("""() => s.plans[agendaDate].items.find(i => i.name === 'Elegir ropa y vestirme').start""") == 1180
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Agenda móvil 390 px: edición, ajuste, tramos visibles y sin desbordamiento horizontal')
