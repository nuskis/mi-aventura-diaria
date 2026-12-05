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
      const event = {id:'lunch', name:'Comer con las chicas', cat:'Hobbies', mins:240,
                     kind:'fixed', date:d, at:840, done:false, priority:false};
      s = fresh();
      s.tasks = [event];
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      buildDay(d, 420, 1320, dayPreferences(d));
      render();
    }""")
    event = page.locator('[data-mission-id="lunch"]')
    event.get_by_role('button', name='Editar compromiso').click()
    editor = page.get_by_role('dialog')
    duration = editor.get_by_role('textbox', name='Duración (hh:mm)')
    expect(duration).to_have_value('04:00')
    duration.fill('04:60')
    assert duration.evaluate('input => !input.validity.valid')
    duration.fill('02:30')
    editor.get_by_role('button', name='Guardar y reajustar').click()
    expect(editor).to_have_count(0)
    assert page.evaluate("""() => {
      const task = s.tasks.find(t => t.id === 'lunch');
      const item = s.plans[agendaDate].items.find(i => i.taskId === 'lunch');
      return task.mins === 150 && item.start === 840 && item.end === 990;
    }""")
    event.get_by_role('button', name='Editar compromiso').click()
    expect(duration).to_have_value('02:30')
    assert not errors, errors
    print('Móvil: 04:00 inicial, minutos inválidos rechazados y 02:30 guardado como 150 minutos')
