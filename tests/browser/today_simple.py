from datetime import datetime, timezone
from pathlib import Path
from os import environ
from re import compile as pattern
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'http://mi-aventura.test'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, timezone_id='UTC')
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
      const d = day(), yesterday = datePlus(d, -1);
      const event = {id:'dinner', name:'Cena de prueba', date:yesterday, cat:'Hobbies', kind:'fixed', at:1380, mins:60};
      const sheets = {id:'sheets', name:'Cambiar las sábanas', date:d, cat:'Casa', kind:'flex', mins:20, priority:true};
      const outing = {id:'today-outing', name:'Recados de prueba', date:d, cat:'Casa', kind:'fixed', at:780, mins:30};
      const optional = {id:'optional', name:'Llamada opcional', date:d, cat:'Casa', kind:'window',
        from:420, to:440, mins:10, keepDate:true};
      // Fijar una receta sin cocinado: esta prueba verifica el orden de las misiones, no el sorteo del menú.
      s.mealPlan = {[d]:{mode:'rest', meals:{breakfast:2}}};
      s.tasks = [event, sheets, outing, optional];
      s.outingPreferences = {
        'manual:dinner':{type:'none',return:45}, 'manual:today-outing':{type:'none',outbound:20},
      };
      s.plans = {[yesterday]:{start:420,end:1440,items:[{...planItem(event),start:1380,end:1440}]}};
      buildDay(d, 480, 1320, dayPreferences(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Hoy';
      render();
    }""")
    # El menú principal conserva sus nodos al actualizar la misión.
    page.evaluate("""() => { window.originalTodayNavigation = document.querySelector('#nav button[data-tab="Hoy"]'); }""")
    assert page.evaluate("Boolean(window.originalTodayNavigation)")
    page.evaluate("render()")
    assert page.evaluate("""() => window.originalTodayNavigation === document.querySelector('#nav button[data-tab="Hoy"]')""")
    upcoming = page.locator('.next-preview')
    expect(upcoming.locator('.next-activities > li:visible')).to_have_count(3)
    expect(page.locator('.today-focus').get_by_text('Cambiar las sábanas',exact=False)).to_have_count(1)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    expect(upcoming.locator('time:visible').first).to_have_text('08:42–09:02')
    row = upcoming.locator('li').filter(has_text='Cambiar las sábanas')
    expect(row.get_by_role('button', name='Empezar', exact=True)).to_be_hidden()
    row.get_by_text('Cambiar las sábanas', exact=True).click()
    expect(row.get_by_role('button', name='Empezar', exact=True)).to_be_enabled()
    expect(row.get_by_role('button', name='Hecho', exact=True)).to_be_visible()
    expect(row.get_by_role('button', name='Mañana', exact=True)).to_be_visible()
    remaining = upcoming.get_by_text('Ver todas las pendientes', exact=False)
    expect(upcoming.locator('.fold-body')).to_be_empty()
    remaining.click()
    expect(upcoming.locator('.fold-body li').first).to_be_visible()
    assert upcoming.locator('.next-activities > li:visible').count() > 6
    remaining.click()
    expect(page.locator('.next-fixed')).to_contain_text('13:00 · Recados de prueba')
    expect(page.locator('.next-fixed')).to_contain_text('Salir a las 12:40')
    expect(page.locator('#today-plan')).not_to_have_attribute('open', '')
    body = page.locator('#today-plan > .fold-body')
    expect(body).to_be_empty()
    page.get_by_role('button',name='Ver horario e historial').click()
    expect(body.locator('.timeline')).to_be_visible()
    page.evaluate('render()')
    expect(body.locator('.timeline')).to_be_visible()
    page.get_by_text('Horario e historial', exact=True).click()
    page.evaluate('render()')
    expect(body).to_be_empty()
    optional = page.locator('details.fold').filter(has=page.get_by_text('Otras tareas sin hueco', exact=False))
    expect(optional).to_be_visible()
    expect(optional.get_by_text('Llamada opcional', exact=False)).to_be_hidden()
    pending = page.locator('.notice').filter(has_text='Pendiente de ayer')
    expect(pending).to_be_visible()
    expect(page.get_by_text('Cena de prueba', exact=True)).to_be_hidden()
    assert page.evaluate("""() => {
      const morning = s.plans[day()].items.find(i => i.name === 'Rutina de mañana');
      return morning.bedMakingCovered && !executionSteps(morning, day()).some(s => s.name === 'Hacer la cama');
    }""")
    card = page.locator('[aria-label="Actividad actual"]')
    assert card.bounding_box()['y'] < page.locator('.lunar-banner').bounding_box()['y']
    card.locator('.current-activity').get_by_role('button', name='Empezar ahora', exact=True).click()
    expect(upcoming.get_by_text('Hay una actividad en curso.', exact=True)).to_be_visible()
    assert page.evaluate("""() => window.originalTodayNavigation === document.querySelector('#nav button[data-tab="Hoy"]')""")
    row.get_by_text('Cambiar las sábanas', exact=True).click()
    expect(row.get_by_role('button', name='Empezar', exact=True)).to_be_disabled()
    expect(row.get_by_role('button', name='Hecho', exact=True)).to_be_enabled()
    assert card.bounding_box()['y'] < upcoming.bounding_box()['y']
    page.set_viewport_size({'width': 1173, 'height': 913})
    current_box = card.bounding_box()
    upcoming_box = page.locator('.today-upcoming').bounding_box()
    assert current_box['x'] + current_box['width'] < upcoming_box['x']
    assert abs(current_box['y'] - upcoming_box['y']) < 5
    page.set_viewport_size({'width': 390, 'height': 844})
    expect(card.get_by_role('button', name='Terminar paso', exact=True)).to_be_visible()
    expect(card.get_by_role('button', name='Detener', exact=True)).to_be_hidden()
    card.get_by_text('Opciones', exact=True).click()
    expect(card.get_by_role('button', name='Detener', exact=True)).to_be_visible()
    pending.get_by_text('Resolver', exact=False).click()
    pending.get_by_role('button', name='Ya lo hice').click()
    expect(pending).to_have_count(0)
    assert page.evaluate("""() => {
      const today = s.plans[day()].items;
      const item = today.find(i => i.outingStep === 'return');
      const yesterday = s.plans[datePlus(day(), -1)].items;
      return item.status === 'done' && item.resolvedWithoutTime && !item.actualSteps &&
        yesterday.some(i => i.taskId === 'dinner' && i.start === 1380 && i.end === 1440);
    }""")
    page.get_by_text('Horario e historial', exact=True).click()
    sheets = page.locator('#today-plan [data-mission-id="sheets"]')
    expect(sheets.get_by_role('button', name='✓ Hecho', exact=True)).to_be_hidden()
    sheets.get_by_text('Cambiar las sábanas', exact=True).click()
    expect(sheets.get_by_role('button', name='✓ Hecho', exact=True)).to_be_visible()
    page.locator('.quick-actions').get_by_text('Añadir', exact=True).click()
    expect(page.get_by_role('button', name='Nueva tarea', exact=True)).to_be_visible()
    page.get_by_role('button', name='Reajustar el día', exact=True).click()
    expect(page.locator('#quick-plan-status')).to_have_text('El planning sigue igual.')
    page.get_by_text('Configurar horario', exact=True).click()
    expect(page.get_by_role('button', name='Guardar horario y reajustar', exact=True)).to_be_visible()
    row.get_by_text('Cambiar las sábanas', exact=True).click()
    row.get_by_role('button', name='Mañana', exact=True).click()
    assert page.evaluate("""() => {
      const today = day();
      const tomorrow = datePlus(today, 1);
      return !s.plans[today].items.some(i => i.taskId === 'sheets') &&
        s.plans[tomorrow].items.some(i => i.taskId === 'sheets' && i.status === 'pending');
    }""")
    page.get_by_text('Ver todas las pendientes', exact=False).click()
    teeth = upcoming.locator('li').filter(has_text='Cepillarme los dientes')
    teeth.get_by_text('Cepillarme los dientes', exact=True).click()
    teeth.get_by_role('button', name='Mañana', exact=True).click()
    assert page.evaluate("""() => {
      const current = day(), next = datePlus(current, 1);
      const tasks = s.tasks.filter(task => task.routineKey === 'routine:' + next + ':teeth');
      return tasks.length === 1 && s.plans[next].items.filter(i => i.taskId === tasks[0].id).length === 1 &&
        !s.tasks.some(task => task.routineKey === 'routine:' + current + ':teeth');
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 6, 8, 2, tzinfo=timezone.utc))
    card.get_by_role('button', name='Terminar paso', exact=True).click()
    card.get_by_text('Opciones', exact=True).click()
    card.get_by_role('button', name='Guardar lo hecho y seguir mañana', exact=True).click()
    assert page.evaluate("""() => {
      const today = day(), tomorrow = datePlus(today, 1);
      const tasks = s.tasks.filter(t => t.routineKey === 'routine:' + tomorrow + ':morning');
      return tasks.length === 1 && tasks[0].continuation.records[0].steps.length === 1 &&
        tasks[0].continuation.records[0].elapsed === 2 &&
        s.plans[tomorrow].items.some(i => i.taskId === tasks[0].id && !i.run) &&
        !s.plans[today].items.some(i => i.taskId === tasks[0].id);
    }""")
    page.evaluate("""() => {
      s = fresh();
      ready = true;
      queueSync = () => {};
      const date = day();
      s.tasks = [{ id: 'morning-appointment', name: 'Cita ficticia', date, kind: 'fixed',
        cat: 'Organización', at: 660, mins: 30, done: false, priority: false }];
      s.outingPreferences = { 'manual:morning-appointment': {type: 'none', outbound: 15} };
      render();
    }""")
    brief = page.get_by_role('region', name='Tu mañana')
    expect(brief).to_contain_text('11:00 · Cita ficticia')
    expect(brief).to_contain_text('Salir a las 10:45')
    expect(page.locator('.today-focus').get_by_text('Desayuno', exact=False).first).to_be_visible()
    expect(card.get_by_role('button', name='Empezar ahora')).to_be_visible()
    expect(card.get_by_role('button', name='✓ Hecho', exact=True)).to_be_hidden()
    card.get_by_role('button', name='Elegir otra actividad').click()
    expect(page.locator('#today-alternatives')).to_be_visible()
    card.get_by_role('button', name='Cerrar alternativas').click()
    expect(page.locator('#ritual-form')).to_be_visible()
    assert page.locator('#ritual-form').bounding_box()['y'] < card.bounding_box()['y']
    brief.get_by_role('button', name='Ajustar mi mañana').click()
    expect(page.locator('#ritual-form')).to_be_visible()
    assert page.evaluate("!s.logs[day()]?.morning")
    page.evaluate("""() => {
      const date = day();
      const hour = String(Math.floor(nowMinutes() / 60)).padStart(2, '0');
      weatherCache[weatherCity(date)] = {fetched: Date.now(), data: {
        daily: {time: [date], temperature_2m_min: [3], temperature_2m_max: [10],
          precipitation_probability_max: [70], weather_code: [61], sunset: [date + 'T18:00']},
        hourly: {time: [date + 'T' + hour + ':00'], temperature_2m: [5],
          precipitation_probability: [0], wind_speed_10m: [5], weather_code: [0]},
      }};
      render();
    }""")
    weather = page.locator('details.fold').filter(has=page.get_by_text('Tiempo y ropa', exact=True))
    expect(weather.locator('.weather-temperature')).to_be_hidden()
    weather.locator('summary').click()
    expect(weather.locator('.weather-temperature')).to_have_text('5°')
    expect(weather.locator('.weather-metrics dd')).to_have_text(['3°', '10°', '70%'])
    expect(weather.get_by_text('Qué ponerte', exact=True)).to_be_visible()
    expect(weather.locator('.clothing-tip')).to_contain_text('paraguas o impermeable')
    expect(weather.get_by_role('link', name='Open-Meteo')).to_be_visible()
    page.get_by_text('Buscar misiones', exact=True).click()
    search = page.get_by_role('searchbox', name='Nombre de la misión')
    results = page.locator('.mission-search-results')
    expect(results.get_by_role('button')).to_have_count(0)
    search.fill('sin coincidencia')
    expect(results).to_have_text('No hay coincidencias.')
    search.fill('ficTÍcia cita')
    expect(search).to_be_focused()
    result = results.get_by_role('button', name='Cita ficticia', exact=False)
    expect(result).to_have_count(1)
    result.click()
    preview = page.get_by_role('dialog', name='Cita ficticia')
    expect(preview).to_be_visible()
    expect(preview).to_contain_text('11:00–11:30')
    expect(preview.get_by_role('button', name='Hecho', exact=True)).to_be_visible()
    expect(preview.get_by_role('button', name='Empezar ahora')).to_have_count(0)
    expect(page.locator('#app')).to_have_attribute('data-screen', 'Hoy')
    preview.get_by_role('button', name='Cerrar').click()
    expect(search).to_have_value('ficTÍcia cita')
    result.click()
    preview.get_by_role('button', name='Ver en Agenda').click()
    expect(page.locator('#app')).to_have_attribute('data-screen', 'Agenda')
    expect(page.locator('[data-mission-id="morning-appointment"]')).to_have_class(
        pattern('mission-highlight'))
    assert not errors, errors
    print('Hoy en móvil: resolver ayer, actividad arriba, controles plegados y una sola tarea para la cama')
