from datetime import datetime, timezone
from pathlib import Path
from os import environ
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'http://mi-aventura.test'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, timezone_id='Europe/Madrid')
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
    # La prueba de continuación necesita un hueco controlado, no depende de la hora del runner.
    page.clock.set_fixed_time(datetime(2026, 12, 14, 9, 0, tzinfo=timezone.utc))
    page.goto(origin)
    page.set_default_timeout(10000)
    page.on('dialog',lambda dialog: (print(dialog.message,flush=True),dialog.dismiss()))
    page.evaluate("""() => {
      s=fresh();s.tasks=[];s.habits=[];s.goals=[];s.plans={};
      s.dayPreferences={[day()]:{context:'Valladolid',workToday:false,energy:'Media'}};
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      tab='Personaje'; render();
    }""")
    expect(page.get_by_text('Empezar un proyecto',exact=True)).to_be_visible()
    page.get_by_text('Empezar un proyecto',exact=True).click()
    form=page.locator('form[data-form="personal-step"]').first
    form.locator('[name=project]').fill('Puzle lunar')
    form.locator('[name=name]').fill('Montar el borde')
    form.locator('button').click()
    expect(page.get_by_text('Puzle lunar',exact=True)).to_be_visible()
    assert page.evaluate("""() => {
      const t=s.tasks.find(t=>t.personalProject);
      if(!t||!valid(s))return false;
      buildDay(day(),300,1320,dayPreferences(day()));
      const item=s.plans[day()].items.find(i=>i.taskId===t.id);
      if(!item||item.unscheduled)return false;
      const saved=s.tasks.find(x=>x.id===t.id);saved.done=true;saved.doneDate=day();item.status='done';tab='Personaje';render();return true;
    }""")
    page.get_by_text('Continuar proyecto',exact=True).click()
    next_step=page.locator('form[data-form="personal-step"]').last
    next_step.locator('[name=name]').fill('Separar piezas azules')
    next_step.locator('button').click()
    expect(page.get_by_text('Pendiente · Separar piezas azules',exact=False)).to_be_visible()
    assert page.evaluate("""() => valid(s) && s.tasks.filter(t=>t.personalProject).length===2 &&
      document.documentElement.scrollWidth<=innerWidth""")
    assert not errors,errors
    browser.close()
