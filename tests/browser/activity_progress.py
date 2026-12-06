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
      const d = day();
      const n = nowMinutes();
      const task = { id: 'bedroom', name: 'Recoger objetos fuera de sitio del dormitorio',
        cat: 'Casa', mins: 5, kind: 'window', from: n, to: n + 5, date: d,
        done: false, priority: false, autoGap: true, optionalKey: 'recoger-objetos-dormitorio',
        optionalContext: 'Valladolid' };
      s = fresh();
      const next = { id: 'later', name: 'Leer', cat: 'Hobbies', mins: 10, date: d,
        done: false, priority: false };
      s.tasks = [task, next];
      s.plans = { [d]: { start: n, end: n + 180, items: [
        { ...planItem(task), start: n, end: n + 5 },
        { ...planItem(next), start: n + 5, end: n + 15 },
      ] } };
      // El escenario ya representa un día abierto, sin incorporación inicial de recetas.
      s.plans[d].mealSignature = mealScheduleSignature(scheduledMealProposal(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      render();
    }""")
    current = page.locator('[aria-label="Actividad actual"]')
    page.set_viewport_size({'width': 1173, 'height': 913})
    partial = current.get_by_role('button', name='Hecho en parte', exact=True)
    complete = current.get_by_role('button', name='✓ Hecho', exact=True)
    expect(partial).to_be_hidden()
    current.get_by_text('Opciones', exact=True).click()
    expect(partial).to_be_visible()
    assert partial.evaluate("button => button.parentElement === button.previousElementSibling.parentElement")
    assert abs(partial.bounding_box()['y'] - complete.bounding_box()['y']) < 5
    assert partial.bounding_box()['x'] + partial.bounding_box()['width'] < page.locator('.today-upcoming').bounding_box()['x']
    page.set_viewport_size({'width': 390, 'height': 844})
    partial.click()
    dialog = page.get_by_role('dialog')
    dialog.get_by_label('Tiempo que falta (hh:mm)').fill('00:07')
    dialog.get_by_role('combobox').select_option('dressing-room')
    dialog.get_by_role('button', name='Guardar avance').click()
    expect(dialog).to_have_count(0)
    assert page.evaluate("""() => {
      const bedroom = s.tasks.find(t => t.id === 'bedroom');
      return !bedroom.done && bedroom.mins === 7 &&
        s.plans[day()].items.find(i => i.taskId === 'bedroom').unscheduled;
    }""")
    page.locator('nav [data-tab="Agenda"]').click()
    closet = page.locator('.slot').filter(has_text='Recoger objetos fuera de sitio del vestidor')
    closet.get_by_role('button', name='✓ Hecho', exact=True).click()
    assert page.evaluate("""() => !s.plans[day()].items.find(i => i.taskId === 'bedroom').unscheduled""")
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Escritorio: Hecho y Hecho en parte juntos. Móvil: avance y desbloqueo por dependencia')
