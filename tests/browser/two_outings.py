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
      const lunch = {id:'lunch', name:'Comer con las chicas', cat:'Hobbies', mins:120,
        kind:'fixed', date:d, at:840, done:false, priority:false};
      const next = {id:'next', name:'Tomar algo', cat:'Hobbies', mins:30,
        kind:'fixed', date:d, at:1080, done:false, priority:false};
      const flexible = {id:'reading', name:'Leer un rato', cat:'Hobbies', mins:10,
        kind:'window', date:d, from:1040, to:1060, done:false, priority:false, keepDate:true};
      s = fresh();
      s.tasks = [lunch, next, flexible];
      s.outingPreferences = {
        'manual:lunch':{type:'full', outbound:20, return:20},
        'manual:next':{type:'full', outbound:20, return:10},
      };
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      buildDay(d, 420, 1320, dayPreferences(d));
      render();
    }""")
    lunch = page.locator('[data-mission-id="lunch"]')
    next_event = page.locator('[data-mission-id="next"]')
    lunch.get_by_role('button', name='Editar compromiso').click()
    editor = page.get_by_role('dialog')
    editor.get_by_role('textbox', name='Duración (hh:mm)').fill('03:00')
    editor.get_by_role('button', name='Guardar y reajustar').click()
    expect(editor).to_have_count(0)
    warning = page.locator('.notice').filter(has_text='⚠️ Tomar algo')
    expect(warning).to_contain_text('Elegir ropa y vestirme')
    expect(warning).to_contain_text('16:40–16:50')
    expect(warning).to_contain_text('coincide con «Comer con las chicas»')

    next_event.get_by_role('button', name='Preparación y trayecto').click()
    editor.get_by_role('checkbox', name='Ya voy arreglada para este plan').check()
    editor.get_by_role('button', name='Guardar y reajustar').click()
    expect(warning).to_have_count(0)
    assert page.evaluate("""() => {
      const items = s.plans[agendaDate].items;
      const back = items.find(i => i.outing === 'manual:lunch' && i.name === 'Desplazamiento de vuelta');
      const reading = items.find(i => i.taskId === 'reading');
      const nextOuting = items.filter(i => i.outing === 'manual:next');
      return back.start === 1020 && back.end === 1040 && !back.unscheduled &&
        reading.start >= 1040 && reading.end <= 1060 && !reading.unscheduled &&
        nextOuting.length === 2 && nextOuting.some(i => i.start === 1060 && i.end === 1080) &&
        items.find(i => i.taskId === 'next').start === 1080;
    }""")
    next_event.get_by_role('button', name='Preparación y trayecto').click()
    expect(editor.get_by_role('checkbox', name='Ya voy arreglada para este plan')).to_be_checked()
    assert not errors, errors
    print('Dos salidas: vuelta reajustada, conflicto con nombre y hora, y preparación reutilizada sin mover el segundo evento')


    editor.get_by_role('button', name='Cancelar').click()
    page.evaluate("""() => {
      const pet = {id:'pet-meal', name:'Comida húmeda de los animales', cat:'Casa',
        kind:'window', date:agendaDate, from:780, to:785, mins:5, done:false, priority:true};
      const plan = s.plans[agendaDate];
      s.tasks.push(pet);
      plan.items.push(planItem(pet));
      s.outingPreferences['manual:lunch'].outbound = 40;
      reschedule(plan, plan.start, agendaDate);
      render();
    }""")
    expect(page.locator('[data-mission-id="pet-meal"]')).to_be_visible()
    assert page.evaluate("""() => {
      const items = s.plans[agendaDate].items;
      const meal = items.find(i => i.taskId === 'pet-meal');
      const makeup = items.find(i => i.outing === 'manual:lunch' && i.name === 'Maquillarme');
      const buffer = items.find(i => i.outing === 'manual:lunch' && i.name === 'Margen y retoques');
      const outbound = items.find(i => i.outing === 'manual:lunch' && i.name === 'Desplazamiento de ida');
      return meal.start === 780 && meal.end === 785 && !meal.unscheduled &&
        makeup.end <= meal.start && buffer.start >= meal.end && outbound.start === 800 &&
        items.find(i => i.taskId === 'lunch').start === 840;
    }""")
    assert not errors, errors
    print('Alimentación obligatoria: cabe entre los pasos de preparación y conserva la salida de las 13:20')
