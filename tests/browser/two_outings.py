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

    # El retraso se registra en la agenda del día, con historial y temporizador activos.
    page.clock.set_fixed_time(datetime(2026, 12, 5, 12, tzinfo=timezone.utc))
    page.evaluate("""() => {
      const d = day();
      const task = (id, name, mins, timing) => ({
        id, name, mins, cat:'Hobbies', date:d, keepDate:true, done:false, ...timing,
      });
      s = fresh();
      s.tasks = [
        task('done', 'Leer por la mañana', 15, {done:true}),
        task('active', 'Ordenar fotos', 10, {}),
        task('lunch', 'Comida de grupo', 120, {kind:'fixed', at:840}),
        task('next', 'Cita posterior', 30, {kind:'fixed', at:1080}),
        task('pet', 'Comida húmeda de los animales', 5, {kind:'window', from:990, to:1010}),
        task('flex', 'Leer al volver', 10, {kind:'window', from:970, to:1060}),
        task('blocked', 'Llamar a la biblioteca', 15, {kind:'window', from:990, to:1020}),
      ];
      s.outingPreferences = {
        'manual:lunch':{type:'none', outbound:20, return:20},
        'manual:next':{type:'none', outbound:20, return:10},
      };
      const items = s.tasks.map(planItem);
      Object.assign(items[0], {status:'done', start:680, end:695});
      const n = nowMinutes();
      Object.assign(items[1], {start:n - 2, end:n + 8, run:{
        started:n - 2, stepStart:n - 2, index:0, steps:[{name:'Ordenar fotos', mins:10}], actual:[],
      }});
      tab = 'Agenda';
      agendaDate = d;
      const plan = {start:420, end:1320, items};
      s.plans = {[d]: plan};
      reschedule(plan, n, d);
      window.beforeDelay = Object.fromEntries(plan.items.map(i => [i.taskId, structuredClone(i)]));
      render();
    }""")
    page.locator('[data-mission-id="lunch"]').get_by_role('button', name='Editar compromiso').click()
    editor.get_by_role('textbox', name='Duración (hh:mm)').fill('03:00')
    editor.get_by_role('button', name='Guardar y reajustar').click()
    decisions=page.get_by_role('region', name='Decisiones pendientes')
    expect(decisions).to_contain_text('«Comida de grupo» ocupa toda su franja.')
    expect(decisions.get_by_text('Llamar a la biblioteca', exact=True)).to_be_visible()
    expect(decisions.locator('.row').filter(has_text='Llamar a la biblioteca').get_by_role('button', name='Pasar a mañana', exact=True)).to_be_visible()
    changes = page.locator('details').filter(has=page.get_by_text('Cambios en el planning', exact=False))
    page.get_by_text('Cambios en el planning', exact=False).click()
    expect(changes.get_by_text('Leer al volver', exact=True)).to_be_visible()
    assert page.evaluate("""() => {
      const before = window.beforeDelay;
      const after = Object.fromEntries(s.plans[agendaDate].items.map(i => [i.taskId, i]));
      return after.done.status === 'done' && after.done.start === 680 && after.done.end === 695 &&
        JSON.stringify(after.active.run) === JSON.stringify(before.active.run) &&
        after.active.end === before.active.end &&
        after.next.start === 1080 && after.lunch.start === 840 && after.lunch.end === 1020 &&
        !before.pet.outsideMealWindow && !after.pet.unscheduled && after.pet.outsideMealWindow &&
        !before.flex.unscheduled && !after.flex.unscheduled && after.flex.start > before.flex.start &&
        after.blocked.status === 'pending' && after.blocked.unscheduled;
    }"""), page.evaluate("s.plans[agendaDate].items")
    assert not errors, errors
    print('Retraso en móvil: historial y temporizador intactos, cita fija, comida de gatos recolocada y pendiente explicada')

    # Al volver a la app, el tiempo extra se aplica sin tocar el temporizador.
    page.evaluate("""() => {
      const d = day();
      const n = nowMinutes();
      const plan = s.plans[d];
      const task = {id:'nearby', name:'Cita de prueba', date:d, cat:'Hobbies', kind:'fixed',
        at:n+13, mins:10, keepDate:true};
      const flexible = {id:'afternoon', name:'Preparar la mochila', date:d, cat:'Casa',
        kind:'window', from:n+8, to:n+70, mins:5, keepDate:true};
      s.tasks.push(task, flexible);
      plan.items.push(planItem(task), planItem(flexible));
      reschedule(plan, n, d);
      window.beforeResume = structuredClone(plan.items.find(i => i.taskId === 'active').run);
      window.flexStart = plan.items.find(i => i.taskId === 'afternoon').start;
      window.resumeSaves = 0;
      refresh = async () => {};
      queueSync = () => { window.resumeSaves++; };
      ready = true;
      render();
      // El primer render puede guardar el menú inicial. Medir solo el evento de reanudación.
      window.resumeSaves = 0;
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 5, 12, 15, tzinfo=timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(page.get_by_text('La actividad en curso coincide con un compromiso')).to_be_visible()
    expect(page.locator('.notice').filter(has_text='La actividad en curso')).to_contain_text('Cita de prueba')
    assert page.evaluate("""() => {
      const items = Object.fromEntries(s.plans[day()].items.map(i => [i.taskId, i]));
      return items.done.status === 'done' && items.active.status === 'pending' &&
        JSON.stringify(items.active.run) === JSON.stringify(window.beforeResume) &&
        items.active.end === nowMinutes() && items.nearby.start === items.nearby.at &&
        !items.afternoon.unscheduled && items.afternoon.start > window.flexStart &&
        window.resumeSaves === 1;
    }""")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert page.evaluate("window.resumeSaves") == 1
    page.evaluate("""() => {
      const active = s.plans[day()].items.find(i => i.taskId === 'active');
      pauseRun(active, nowMinutes());
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 5, 12, 20, tzinfo=timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    assert page.evaluate("window.resumeSaves") == 1
    assert not errors, errors
    print('Vuelta a la app: tiempo extra aplicado una vez, aviso de cita, tarea recolocada y pausa respetada')

