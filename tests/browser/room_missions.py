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
    page.evaluate("""() => {
      const d = day();
      const n = nowMinutes();
      const task = { id: 'bedroom', name: 'Recoger la mesilla izquierda · dormitorio',
        cat: 'Casa', mins: 5, kind: 'window', from: n, to: n + 5, date: d,
        done: false, priority: false, autoGap: true, optionalKey: 'dormitorio-clear-left',
        optionalContext: 'Valladolid' };
      s = fresh();
      s.routineConfig = {...routineConfig(), enabled:false, work:false, petMeals:false};
      s.dayPreferences = {[d]:{context:'Valladolid', training:'Hoy descanso', workToday:false}};
      const next = { ...task, id:'later', name:'Recoger mesilla derecha', optionalKey:'dormitorio-clear-right', from:n+5, to:n+10,
        done: false, priority: false };
      s.tasks = [task, next];
      s.plans = { [d]: { start: n, end: n + 180, items: [
        { ...planItem(task), start: n, end: n + 5 },
        { ...planItem(next), start: n + 5, end: n + 10 },
      ] } };
      // El escenario ya representa un día abierto, sin incorporación inicial de recetas.
      s.plans[d].mealSignature = mealScheduleSignature(scheduledMealProposal(d));
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      render();
    }""")
    current = page.locator('[aria-label="Actividad actual"]')
    expect(current).to_contain_text('Casa · dormitorio')
    expect(current).to_contain_text('2 pasos · 10 min')
    expect(current).to_contain_text('Recoger mesilla derecha')
    expect(page.locator('.today-upcoming')).not_to_contain_text('Recoger mesilla derecha')
    assert page.evaluate("""() => {
      const [a,b]=s.plans[day()].items;
      const count=rows=>roomMissions(rows).length;
      return count([a,b])===1 && count([a,{...b,start:b.start+1}])===2 &&
        count([a,{...b,end:b.start+11}])===2 &&
        count([a,{start:a.end,end:b.end},b])===3 &&
        nextActivity(s.plans[day()],null,day()).includes('2 pasos') &&
        planner().includes('2 pasos');
    }""")
    assert page.evaluate("""() => {
      const plan=structuredClone(s.plans[day()]);
      const [a,b]=plan.items;
      const original=s.tasks;
      s.tasks=structuredClone(original);
      try {
        a.run={started:a.start,stepStart:a.start,index:0,steps:[{name:a.name,mins:5}],actual:[]};
        executionAdvance(plan,a,a.end,day());
        clearAutoGaps(plan,day());
        return a.status==='done' && plan.items.includes(b) && b.status==='pending';
      } finally {s.tasks=original}
    }""")
    page.set_default_timeout(8000)
    current.get_by_text('Opciones',exact=True).click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    current.get_by_role('button',name='✓ Hecho',exact=True).click()
    assert page.evaluate("""() => s.tasks.some(t=>t.id==='bedroom' && t.done) &&
        s.tasks.some(t=>t.optionalKey==='dormitorio-clear-right' && !t.done)""")
    assert not errors, errors
    browser.close()
