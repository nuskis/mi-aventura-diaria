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
    dates = page.evaluate("""() => {
      const first = datePlus(day(), 1);
      const next = datePlus(day(), 2);
      s = fresh();
      const event = {id:'moved-dinner', iCalUID:'dinner@example.test', calendarKey:'fixture',
        summary:'Cena con amigos', start:{dateTime:first + 'T21:00:00'},
        end:{dateTime:first + 'T22:00:00'}};
      const blocks = googleEventBlocks(event, day(), datePlus(day(), 31));
      delete blocks[0].identity;
      s.googleAgenda = {from:day(), until:datePlus(day(), 31), fetched:new Date().toISOString(), selected:['fixture'], modes:{fixture:'busy'}, blocks};
      s.outingPreferences = {['google:' + blocks[0].occurrence]:{type:'full', shower:15, outbound:20, return:10}};
      buildDay(first, 420, 1440, dayPreferences(first));
      const finished = s.plans[first].items.find(i => i.name === 'Elegir y dejar lista la ropa');
      finished.status = 'done';
      Object.assign(s.tasks.find(t => t.id === finished.taskId), {done:true, doneDate:first});
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = first;
      render();
      return {first, next};
    }""")
    page.route('https://www.googleapis.com/calendar/v3/**', lambda route: route.fulfill(json={'items': [{
        'id': 'moved-dinner', 'iCalUID': 'dinner@example.test', 'summary': 'Cena con amigos',
        'start': {'dateTime': dates['next'] + 'T21:00:00'}, 'end': {'dateTime': dates['next'] + 'T22:00:00'},
    }]}))
    page.evaluate("""() => {
      gToken = 'token-ficticio';
      gExpiry = Date.now() + 60000;
      gSelected = new Set(['seleccion-sin-guardar']);
      account = 'cuenta-ficticia';
      ready = true;
      render();
    }""")
    calendar = page.get_by_role('region', name='Google Calendar')
    expect(calendar).to_contain_text('Última importación')
    calendar.get_by_role('button', name='Actualizar calendario').click()
    expect(calendar.get_by_role('status')).to_contain_text('Importación completada')
    assert page.evaluate("s.googleAgenda.selected.join(',') === 'fixture'")
    page.evaluate("""() => {
      gExpiry = 0;
      window.google = { accounts: { oauth2: {
        hasGrantedAllScopes: () => true,
        initTokenClient: (config) => ({
          requestAccessToken: () => config.callback({ access_token: 'renovado-ficticio', expires_in: 3600 }),
        }),
      }}};
    }""")
    page.route('https://www.googleapis.com/calendar/v3/users/me/calendarList?**',
               lambda route: route.fulfill(json={'items': [{'id': 'fixture', 'accessRole': 'reader'}]}))
    calendar.get_by_role('button', name='Actualizar calendario').click()
    expect(calendar.get_by_role('status')).to_contain_text('Importación completada')
    assert page.evaluate("gToken === 'renovado-ficticio'")
    page.route('https://www.googleapis.com/calendar/v3/users/me/calendarList?**',
               lambda route: route.fulfill(json={'items': [{'id': 'otro', 'accessRole': 'reader'}]}))
    previous = page.evaluate("JSON.stringify(s.googleAgenda)")
    page.evaluate("gExpiry = 0")
    calendar.get_by_role('button', name='Actualizar calendario').click()
    expect(calendar.get_by_role('status')).to_contain_text('Faltan calendarios')
    assert page.evaluate("JSON.stringify(s.googleAgenda)") == previous
    page.evaluate("ready = false")
    assert page.evaluate("""({first, next}) => {
      const old = s.plans[first].items.filter(i => i.outing);
      const moved = s.plans[next].items.filter(i => i.outing);
      return old.length === 1 && old[0].status === 'done' &&
        moved.some(i => i.name === 'Ducharme antes de salir' && i.start === 1175) &&
        moved.some(i => i.name === 'Desplazamiento de ida' && i.start === 1240) &&
        moved.some(i => i.name === 'Desplazamiento de vuelta' && i.start === 1320);
    }""", dates)
    page.locator('[data-action="agenda-next"]').click()
    expect(page.get_by_text('Desplazamiento de ida', exact=True)).to_be_visible()
    assert not errors, errors
    print('Reimportación móvil: conserva ducha y trayectos en la nueva fecha, retira lo pendiente y mantiene lo completado')

    manual_dates = page.evaluate("""() => {
      const first = datePlus(day(), 3);
      const next = datePlus(day(), 4);
      const event = {id:'manual-dinner', name:'Cena manual', cat:'Organización', mins:60,
                     kind:'fixed', date:first, at:1260, done:false, priority:false};
      s.tasks.push(event);
      s.outingPreferences['manual:' + event.id] = {type:'full', shower:15, outbound:20, return:10};
      buildDay(first, 420, 1440, dayPreferences(first));
      const finished = s.plans[first].items.find(i => i.name === 'Elegir y dejar lista la ropa');
      finished.status = 'done';
      Object.assign(s.tasks.find(t => t.id === finished.taskId), {done:true, doneDate:first});
      agendaDate = first;
      render();
      return {first, next};
    }""")
    appointment = page.locator('[data-mission-id="manual-dinner"]')
    appointment.get_by_role('button', name='Editar compromiso').click()
    editor = page.get_by_role('dialog')
    editor.get_by_label('Fecha', exact=True).fill(manual_dates['next'])
    editor.get_by_role('button', name='Guardar y reajustar').click()
    expect(editor).to_have_count(0)
    assert page.evaluate("""({first, next}) => {
      const old = s.plans[first].items.filter(i => i.outing === 'manual:manual-dinner');
      const moved = s.plans[next].items.filter(i => i.outing === 'manual:manual-dinner');
      return old.length === 1 && old[0].status === 'done' &&
        moved.some(i => i.name === 'Ducharme antes de salir' && i.start === 1175) &&
        moved.some(i => i.name === 'Desplazamiento de ida' && i.start === 1240) &&
        moved.some(i => i.name === 'Desplazamiento de vuelta' && i.start === 1320);
    }""", manual_dates)
    page.locator('[data-action="agenda-next"]').click()
    expect(page.get_by_text('Desplazamiento de ida', exact=True)).to_be_visible()
    assert not errors, errors
    print('Edición manual móvil: traslada preparación y trayectos sin perder el historial')
