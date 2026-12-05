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
      const event = (id, name, at, mins) => ({
        id, name, at, mins, kind:'fixed', date:d, cat:'Hobbies', done:false, priority:false
      });
      const meal = (id, from, to) => ({
        id, name:'Comida húmeda de los animales', kind:'window', date:d,
        from, to, cat:'Casa', mins:5, done:false, priority:true
      });
      s = fresh();
      s.tasks = [
        event('lunch', 'Comer fuera', 770, 250), event('evening', 'Plan de tarde', 1165, 140),
        meal('day-meal', 780, 870), meal('evening-meal', 1170, 1290),
      ];
      s.outingPreferences = {
        'manual:lunch':{type:'full', outbound:10, return:20},
        'manual:evening':{type:'full', outbound:10, return:10},
      };
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      buildDay(d, 420, 1320, dayPreferences(d));
      render();
    }""")
    warning = page.locator('.notice').filter(has_text='Alimentación en horario alternativo')
    expect(warning).to_contain_text('12:35–12:40')
    expect(warning).to_contain_text('19:10–19:15')
    expect(page.get_by_text('Alimentación obligatoria pendiente: decide una hora', exact=False)).to_have_count(0)
    assert page.evaluate("""() => {
      const items = s.plans[agendaDate].items;
      const at = id => items.find(i => i.taskId === id).start;
      return at('lunch') === 770 && at('evening') === 1165 &&
        items.filter(i => i.outsideMealWindow && !i.unscheduled).length === 2;
    }""")
    assert not errors, errors
    print('Móvil: dos comidas en horario alternativo, con sus avisos y las citas intactas')
