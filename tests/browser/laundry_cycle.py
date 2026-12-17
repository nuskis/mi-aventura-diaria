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
    dialog_messages = []
    def handle_dialog(dialog):
        dialog_messages.append(dialog.message)
        if dialog.type == 'prompt' and dialog.message.startswith('Tipo de colada:'):
            dialog.accept('1')
        else:
            dialog.accept()
    page.on('dialog', handle_dialog)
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
    page.clock.set_fixed_time(datetime(2026, 12, 5, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = day();
      const tomorrow = datePlus(d, 1);
      const appointment = {id:'appointment', name:'Cita de prueba', date:tomorrow,
        at:660, mins:60, kind:'fixed', cat:'Organización'};
      s.tasks = [appointment];
      s.plans = {[tomorrow]: {start:420, end:1320, items:[planItem(appointment)]}};
      buildDay(d, 420, 1320, dayPreferences(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Agenda';
      agendaDate = d;
      render();
    }""")

    def complete(key):
        task_id = page.evaluate("(key) => s.tasks.find(t => t.optionalKey === key && !t.done).id", key)
        page.locator('[data-mission-id="' + task_id + '"]').get_by_role('button', name='✓ Hecho', exact=True).click()

    complete('poner-una-lavadora')
    assert page.evaluate("""() => {
      const tasks = s.tasks;
      const d = day();
      const hang = tasks.find(t => t.optionalKey === 'tender-la-ropa');
      const plan = s.plans[d];
      return hang.date === d && plan.items.find(i => i.taskId === hang.id).start >= nowMinutes() + 60 &&
        !tasks.some(t => t.optionalKey === 'recoger-la-ropa-seca');
    }""")

    page.clock.set_fixed_time(datetime(2026, 12, 5, 11, 10, tzinfo=timezone.utc))
    complete('tender-la-ropa')
    assert page.evaluate("""() => {
      const d = datePlus(day(), 1);
      const collect = s.tasks.find(t => t.optionalKey === 'recoger-la-ropa-seca');
      const plan = s.plans[d];
      return collect.date === d && collect.from === nowMinutes() &&
        plan.items.find(i => i.taskId === collect.id).start >= 720 &&
        plan.items.find(i => i.taskId === 'appointment').start === 660 &&
        !s.tasks.some(t => t.optionalKey === 'guardar-la-colada');
    }""")

    page.clock.set_fixed_time(datetime(2026, 12, 6, 12, 30, tzinfo=timezone.utc))
    page.get_by_role('button', name='Hoy', exact=True).last.click()
    complete('recoger-la-ropa-seca')
    complete('doblar-la-colada')
    assert page.evaluate("""() => {
      const store = s.tasks.filter(t => t.optionalKey === 'guardar-la-colada');
      const plan = s.plans[day()];
      return store.length === 1 && store[0].date === day() &&
        plan.items.find(i => i.taskId === store[0].id).start >= nowMinutes() &&
        !optionalChoices(day(), 'Casa', 30).some(x => x[0] === 'guardar-ropa-en-el-armario') &&
        !plan.items.some(i => i.status === 'pending' && s.tasks.some(t =>
          t.id === i.taskId && t.optionalKey === 'guardar-ropa-en-el-armario' && t.autoGap));
    }""")
    # Una tarea bloqueada por ubicación permanece visible, sin ser una alarma de tiempo.
    page.evaluate("""() => {
      const t = s.tasks.find(t => t.optionalKey === 'guardar-la-colada');
      const p = s.plans[day()];
      t.optionalContext = 'Mataró';
      p.items.find(i => i.taskId === t.id).unscheduled = true;
      tab = 'Hoy';
      render();
    }""")
    waiting = page.locator('details.fold').filter(has=page.get_by_text('Actividades en espera', exact=False))
    expect(waiting).to_be_visible()
    waiting.locator('summary').click()
    expect(waiting).to_contain_text('Cuando vuelvas a Mataró')
    expect(page.locator('.notice.load-warning').filter(has_text='Prioridad sin hueco').get_by_text('Guardar la ropa de la colada', exact=False)).to_have_count(0)
    page.evaluate("""() => {
      s.tasks.find(t => t.optionalKey === 'guardar-la-colada').optionalContext = 'Valladolid';
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 6, 22, 21, tzinfo=timezone.utc))
    task_id = page.evaluate("""() => {
      const t = s.tasks.find(t => t.optionalKey === 'guardar-la-colada');
      const p = s.plans[day()];
      const item = p.items.find(i => i.taskId === t.id);
      t.from = item.from = 1340;
      t.to = item.to = 1345;
      tab = 'Hoy';
      reschedule(p, nowMinutes(), day());
      render();
      return t.id;
    }""")
    pending = page.locator('.notice.load-warning').filter(has_text='Prioridad sin hueco')
    expect(pending).to_contain_text('Guardar la ropa de la colada')
    pending.get_by_role('button', name='Pasar a mañana', exact=True).click()
    assert page.evaluate("""(id) => {
      const tomorrow = datePlus(day(), 1);
      const entries = Object.entries(s.plans).flatMap(([date, plan]) =>
        plan.items.filter(i => i.taskId === id).map(i => ({date, i})));
      return entries.length === 1 && entries[0].date === tomorrow &&
        entries[0].i.status === 'pending' && !entries[0].i.unscheduled &&
        entries[0].i.end <= s.plans[tomorrow].end &&
        s.tasks.filter(t => t.optionalKey === 'guardar-la-colada').length === 1;
    }""", task_id)
    expect(pending.get_by_text('Guardar la ropa de la colada', exact=True)).to_have_count(0)
    print('Móvil: colada sin hueco trasladada una sola vez y programada en el horario de mañana')
    page.clock.set_fixed_time(datetime(2026, 12, 7, 8, tzinfo=timezone.utc))
    page.get_by_role('button', name='Agenda', exact=True).click()
    page.locator('#agenda-date').fill('2026-12-07')
    complete('guardar-la-colada')
    assert page.evaluate("laundryState(day()).key") == 'guardar-la-colada'
    assert page.evaluate("opportunityLast(activityCatalog().find(x => x[0] === 'guardar-ropa-en-el-armario'), day())") == '2026-12-07'
    assert not errors, errors
    print('Colada: fases por orden, plazos reales y cita protegida al día siguiente')

    # En la segunda vivienda la necesidad personal no depende del cupo de colaboración.
    page.evaluate("""() => {
      s=fresh(); const d=day(), n=nowMinutes();
      s.context='Mataró';
      s.routineConfig={enabled:false,work:false};
      s.dayPreferences={[d]:{context:'Mataró',energy:'Media',training:'Hoy descanso',workToday:false}};
      s.optionalDisabled=opportunityCatalog.filter(x=>x[0]!=='poner-una-lavadora').map(x=>x[0]);
      const p={start:n,end:n+240,items:[]};s.plans={[d]:p};
      reschedule(p,n,d);reschedule(p,n,d);
      tab='Agenda';agendaDate=d;render();
    }""")
    wash_id=page.evaluate("s.tasks.find(t=>t.optionalKey==='poner-una-lavadora' && t.optionalContext==='Mataró').id")
    wash=page.locator('.slot[data-mission-id="'+wash_id+'"]')
    expect(wash).to_be_visible()
    expect(wash).to_contain_text('Prioritaria')
    expect(wash.get_by_role('button',name='Lavado + secado',exact=False)).to_have_count(0)
    assert page.evaluate("""() => s.plans[day()].items.filter(i=>s.tasks.some(t=>t.id===i.taskId &&
      t.optionalKey==='poner-una-lavadora' && t.optionalContext==='Mataró')).length===1""")
    page.get_by_role('button', name='Hoy', exact=True).first.click()
    page.get_by_role('button', name='Elegir tipo de colada').click()
    assert dialog_messages[-1].startswith('Tipo de colada:\n1. ropa oscura\n2. ropa blanca')
    page.get_by_role('button', name='Agenda', exact=True).click()
    complete('poner-una-lavadora')
    assert page.evaluate("laundryNextPhase(laundryState(day())) === 'tender-la-ropa'")
    assert not errors, errors
    print('Mataró: propuesta prioritaria e independiente, sin secadora, con seguimiento del ciclo')
