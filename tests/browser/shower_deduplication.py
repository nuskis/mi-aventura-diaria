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
    expect(page.locator('.slot').get_by_text('Ducha y arreglo personal', exact=True)).to_be_visible()
    dinner = page.locator('[data-mission-id="dinner"]')
    dinner.get_by_role('button', name='Preparación y trayecto').click()
    dialog = page.get_by_role('dialog')
    dialog.get_by_label('Ducha antes del evento (hh:mm)').fill('00:15')
    dialog.get_by_role('button', name='Guardar y reajustar').click()
    expect(page.locator('.slot').get_by_text('Ducharme antes de salir', exact=True)).to_be_visible()
    expect(page.locator('.slot').get_by_text('Elegir y dejar lista la ropa', exact=True)).to_be_visible()
    expect(page.locator('.slot').get_by_text('Peinarme y vestirme', exact=True)).to_be_visible()
    assert page.evaluate("""() => {
      const steps = s.plans[agendaDate].items.filter(item => item.outing === 'manual:dinner');
      const [clothes, shower, hair, makeup] = ['clothes', 'shower', 'hair', 'makeup']
        .map(key => steps.find(item => item.outingStep === key));
      return clothes.end <= shower.start && shower.end <= hair.start && hair.end <= makeup.start;
    }""")
    care = page.locator('.slot').filter(has_text='Arreglo personal')
    expect(care).to_be_visible()
    care.get_by_text('Ver pasos de la rutina', exact=True).click()
    expect(care.locator('.gym-step').filter(has_text='Cuidado facial')).to_be_visible()
    expect(care.locator('.gym-step').filter(has_text='Ducharme')).to_have_count(0)
    dinner.get_by_role('button', name='Preparación y trayecto').click()
    dialog.get_by_label('Ducha antes del evento (hh:mm)').fill('00:00')
    dialog.get_by_role('button', name='Guardar y reajustar').click()
    expect(page.locator('.slot').get_by_text('Ducha y arreglo personal', exact=True)).to_be_visible()
    expect(page.locator('.slot').get_by_text('Ducharme antes de salir', exact=True)).to_have_count(0)
    assert not errors, errors
    print('Móvil: una sola ducha, cuidados conservados y rutina restaurada al retirar la ducha del evento')
