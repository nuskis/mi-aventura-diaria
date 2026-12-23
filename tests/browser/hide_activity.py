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
    page.clock.set_fixed_time(datetime(2026, 12, 5, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = day(), next = datePlus(d, 1), n = nowMinutes();
      const task = (id, name, extra) => ({id, name, cat:'Casa', date:d, mins:5, ...extra});
      const project = {optionalKey:'aspirar-el-salon', optionalContext:'Valladolid'};
      s.tasks = [
        task('old','Aspirar el salón', {...project, date:datePlus(d,-1), done:true, doneDate:datePlus(d,-1)}),
        task('current','Aspirar el salón', project),
        task('next','Aspirar el salón', {...project, date:next}),
        task('manual','Revisar el paquete', {priority:true}),
      ];
      const [old, current, tomorrow, manual] = s.tasks.map(planItem);
      s.plans = {
        [datePlus(d,-1)]:{start:420,end:1320,items:[{...old,status:'done',start:n,end:n+5}]},
        [d]:{start:420,end:1320,items:[
          {...current,start:n,end:n+5},{...manual,start:n+5,end:n+10}]},
        [next]:{start:420,end:1320,items:[{...tomorrow,start:n,end:n+5}]},
      };
      // El escenario ya representa un día abierto, sin incorporación inicial de recetas.
      s.plans[d].mealSignature = mealScheduleSignature(scheduledMealProposal(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Hoy';
      render();
    }""")
    current = page.locator('[aria-label="Actividad actual"]')
    current.get_by_text('Opciones', exact=True).click()
    current.get_by_role('button', name='No volver a proponer').click()
    assert page.evaluate("""() => {
      const d = day(), next = datePlus(d, 1);
      return s.optionalDisabled.includes('aspirar-el-salon') &&
        ![d,next].some(date => s.plans[date].items.some(i => ['current','next'].includes(i.taskId))) &&
        s.plans[datePlus(d,-1)].items.some(i => i.taskId === 'old' && i.status === 'done') &&
        !todayTaskChoices(next).pending.some(t => ['task:current','task:next'].includes(t.value)) &&
        !todayTaskChoices(next).suggestions.some(t => t.key === 'aspirar-el-salon');
    }""")
    page.get_by_role('button', name='Agenda', exact=True).click()
    manual = page.locator('[data-mission-id="manual"]')
    manual.get_by_text('Opciones', exact=True).click()
    page.once('dialog', lambda dialog: dialog.accept())
    manual.get_by_role('button', name='Eliminar misión').click()
    expect(manual).to_have_count(0)
    assert page.evaluate("!s.tasks.some(t => t.id === 'manual')")
    page.evaluate("""() => {
      tab = 'Ajustes';
      librarySearch = 'aspirar el salón';
      render();
    }""")
    page.get_by_text('Actividades opcionales', exact=True).click()
    row = page.locator('[data-library-list] .row').filter(has_text='Aspirar el salón')
    expect(row).to_contain_text('Desactivada')
    row.get_by_role('button', name='Editar').click()
    page.get_by_label('Proponer esta actividad').check()
    page.get_by_role('button', name='Guardar cambios', exact=True).click()
    assert page.evaluate("!s.optionalDisabled.includes('aspirar-el-salon')")
    assert page.evaluate("s.activityPrefs['aspirar-el-salon'].mins == null")
    if not row.is_visible():
        page.get_by_text('Actividades opcionales', exact=True).click()
    row.get_by_role('button', name='Editar').click()
    editor = page.locator('[data-form="activity-edit"]')
    fixed = editor.get_by_label('Fijar esta duración en ambas viviendas')
    expect(fixed).not_to_be_checked()
    editor.locator('[name=mins]').fill('00:23')
    expect(fixed).to_be_checked()
    editor.locator('[name=freq]').fill('6')
    editor.get_by_role('button', name='Guardar cambios').click()
    assert page.evaluate("s.activityPrefs['aspirar-el-salon'].mins === 23")
    if not row.is_visible():
        page.get_by_text('Actividades opcionales', exact=True).click()
    row.get_by_role('button', name='Editar').click()
    fixed.uncheck()
    editor.get_by_role('button', name='Guardar cambios').click()
    assert page.evaluate("s.activityPrefs['aspirar-el-salon'].mins == null && s.activityPrefs['aspirar-el-salon'].freq === 6")
    assert not errors, errors
    print('Móvil: retirar de Hoy y mañana, conservar el historial, eliminar una misión y reactivar desde Ajustes')
