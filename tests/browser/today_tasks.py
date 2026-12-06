from pathlib import Path
from os import environ
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'https://mi-aventura.test'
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
      s = fresh();
      const d = day();
      s.tasks = [
        { id:'pending', name:'Preparar documentación', cat:'Organización', mins:15,
          kind:'flex', done:false, priority:false },
        { id:'other', name:'Pedir cita médica', cat:'Organización', mins:10,
          kind:'flex', done:false, priority:false },
      ];
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      render();
    }""")
    page.on('dialog', lambda dialog: dialog.accept())
    page.locator('.quick-actions').get_by_text('Añadir', exact=True).click()
    page.get_by_role('button', name='Elegir tarea existente').click()
    dialog = page.get_by_role('dialog')
    search = dialog.get_by_role('searchbox', name='Buscar tarea')
    search.fill('medica')
    expect(dialog.get_by_role('button', name='Pedir cita médica', exact=False)).to_be_visible()
    expect(dialog.get_by_role('button', name='Preparar documentación', exact=False)).to_have_count(0)
    search.fill('frase sin coincidencia')
    expect(dialog.get_by_role('status')).to_have_text('No hay tareas que coincidan.')
    search.fill('preparar documentacion')
    dialog.get_by_role('checkbox', name='Marcar la tarea elegida como prioritaria').check()
    search.press('Enter')
    expect(dialog).to_be_visible()
    dialog.get_by_role('button', name='Preparar documentación', exact=False).click()
    expect(dialog).to_have_count(0)
    assert page.evaluate("s.plans[day()].items.filter(i => i.taskId === 'pending').length") == 1
    assert page.evaluate("!s.plans[day()].items.some(i => i.taskId === 'other')")
    assert page.evaluate("s.tasks.find(t => t.id === 'pending').priority")
    page.locator('.quick-actions').get_by_text('Añadir', exact=True).click()
    page.get_by_role('button', name='Elegir tarea existente').click()
    search.fill('preparar documentacion')
    expect(dialog.get_by_role('status')).to_have_text('No hay tareas que coincidan.')
    assert not errors, errors
    print('Hoy: búsqueda sin tildes, resultados vacíos, elección individual y protección contra duplicados')
