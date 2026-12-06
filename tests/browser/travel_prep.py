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
    page.clock.set_fixed_time(datetime(2026, 12, 6, 8, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = datePlus(day(), 1);
      s.dayPreferences = {[d]:{wake:'07:00'}};
      const event = {id:'flight', iCalUID:'flight@example.test', calendarKey:'fixture',
        summary:'Flight to Costa Azul (ZZ 1234)', eventType:'fromGmail',
        start:{dateTime:d + 'T09:50:00'}, end:{dateTime:d + 'T11:10:00'}};
      const other = {...event, id:'other', iCalUID:'other@example.test', summary:'Confirmación de hotel'};
      s.googleAgenda = {from:d, until:datePlus(d,1), fetched:Date.now(),
        blocks:[...googleEventBlocks(event,d,datePlus(d,1)), ...googleEventBlocks(other,d,datePlus(d,1))]};
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      render();
    }""")
    expect(page.get_by_role('button', name='Preparar viaje', exact=True)).to_have_count(1)
    page.get_by_role('button', name='Preparar viaje', exact=True).click()
    editor = page.get_by_role('dialog')
    editor.get_by_label('Aeropuerto de salida').fill('Aeropuerto de prueba')
    editor.get_by_label('Tiempo hasta el aeropuerto (hh:mm)').fill('01:00')
    editor.get_by_label('Antelación al llegar (hh:mm)').fill('02:00')
    editor.get_by_role('button', name='Guardar viaje').click()
    expect(editor).to_have_count(0)
    expect(page.get_by_text('Trayecto desde Casa hasta Aeropuerto de prueba', exact=True)).to_be_visible()
    expect(page.locator('.travel-departure')).to_contain_text('Salir a las 06:50 · Llegar a Aeropuerto de prueba a las 07:50')
    assert page.evaluate("""() => {
      const plan = s.plans[agendaDate];
      const route = plan.items.find(i => i.outingStep === 'outbound');
      const margin = plan.items.find(i => i.outingStep === 'travel-buffer');
      const flight = googleEvents(agendaDate).find(e => e.name.startsWith('Flight'));
      return route.start === 410 && route.end === 470 && !route.unscheduled &&
        margin.start === 470 && margin.end === 590 && !margin.unscheduled &&
        plan.start > route.start && flight.start === 590;
    }""")
    page.evaluate("""() => {
      const d = datePlus(agendaDate, 1);
      const train = {id:'train', name:'Tren a Ciudad de prueba', cat:'Organización', mins:60,
        date:d, kind:'fixed', at:30, priority:false, done:false};
      s.tasks.push(train);
      s.plans[d] = {start:0, end:1320, items:[planItem(train)]};
      agendaDate = d;
      reschedule(s.plans[d], 0, d);
      render();
    }""")
    page.locator('[data-mission-id="train"]').get_by_role('button', name='Preparar viaje', exact=True).click()
    editor.get_by_label('Estación de salida').fill('Estación de prueba')
    editor.get_by_label('Tiempo hasta la estación (hh:mm)').fill('00:35')
    editor.get_by_label('Antelación al llegar (hh:mm)').fill('00:15')
    editor.get_by_role('button', name='Guardar viaje').click()
    assert page.evaluate("""() => {
      const current = s.plans[agendaDate], previous = s.plans[datePlus(agendaDate, -1)];
      const tripEnd = current.items.find(i => i.outing === 'manual:train' && i.outingStep === 'outbound');
      const tripStart = previous.items.find(i => i.outing === 'manual:train' && i.name.startsWith('Trayecto'));
      const margin = current.items.find(i => i.outing === 'manual:train' && i.outingStep === 'travel-buffer');
      return tripStart.start === 1420 && tripStart.end === 1440 && !tripStart.unscheduled &&
        tripEnd.start === 0 && tripEnd.end === 15 && !tripEnd.unscheduled &&
        margin.start === 15 && margin.end === 30;
    }""")
    assert not errors, errors
    print('Móvil: vuelo desde Gmail antes del horario habitual y tren manual con salida el día anterior')
