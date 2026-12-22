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
    page.clock.set_fixed_time(datetime(2026, 10, 10, 10, 20, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      const d = day();
      s.context='Mataró';
      s.googleAgenda={blocks:[
        {date:d,name:'Train to Ciudad A',start:600,end:780,busy:true,type:'fromGmail',key:'train-a'},
        {date:d,name:'Train to Ciudad B',start:840,end:900,busy:true,type:'fromGmail',key:'train-b'}
      ]};
      s.tasks = [{id:'transfer',date:d,name:'Transbordo entre trenes',cat:'Organización',kind:'fixed',at:780,mins:50,priority:true}];
      buildDay(d,480,1440,dayPreferences(d));
      queueSync=()=>{};
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      tab='Hoy';
      render();
    }""")
    card=page.locator('.current-activity').first
    expect(card).to_contain_text('EN VIAJE')
    expect(card).to_contain_text('Train to Ciudad A')
    expect(card).to_contain_text('También puedes descansar')
    button=card.locator('[data-action="travel-start"]').first
    expect(button).to_be_visible()
    assert page.locator('.next-preview').get_by_text('Transbordo entre trenes',exact=True).count()>0
    before=page.evaluate("JSON.stringify(s.googleAgenda)")
    button.click()
    expect(card).to_contain_text('EN CURSO')
    assert page.evaluate("s.plans[day()].items.filter(i=>i.run).length===1")
    assert page.evaluate("JSON.stringify(s.googleAgenda)") == before
    assert page.evaluate("s.plans[day()].items.some(i=>i.taskId==='transfer' && i.at===780 && i.duration===50)")
    deadline=page.evaluate('runDeadline(s.plans[day()].items.find(i=>i.run).run)')+1
    page.clock.set_fixed_time(datetime(2026, 10, 10, deadline//60, deadline%60, tzinfo=timezone.utc))
    page.evaluate('render()')
    expect(page.get_by_text('La actividad en curso coincide con un compromiso')).to_have_count(0)
    page.clock.set_fixed_time(datetime(2026, 10, 10, 12, 50, tzinfo=timezone.utc))
    page.evaluate('render()')
    expect(page.get_by_text('Termina la actividad y prepárate para continuar el viaje.',exact=False)).to_be_visible()
    card.get_by_role('button',name='Finalizar actividad',exact=True).click()
    expect(card).to_contain_text('EN VIAJE')
    page.clock.set_fixed_time(datetime(2026, 10, 10, 12, 53, tzinfo=timezone.utc))
    page.evaluate("render()")
    expect(card).to_contain_text('EN VIAJE')
    expect(card.locator('[data-action="travel-start"]')).to_have_count(0)
    page.clock.set_fixed_time(datetime(2026, 10, 10, 13, 0, tzinfo=timezone.utc))
    page.evaluate("render()")
    expect(card).not_to_contain_text('EN VIAJE')
    expect(card).to_contain_text('Transbordo entre trenes')
    assert not errors,errors
    print('Viaje móvil: sugerencia voluntaria, temporizador, conexión intacta y margen de llegada')
