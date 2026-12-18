from datetime import datetime, timezone
from pathlib import Path
from mimetypes import guess_type
from os import environ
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
    page.clock.set_fixed_time(datetime(2026, 12, 18, 8, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      s.context='Mataró';
      s.routineConfig={enabled:false,work:false};
      const d=day(), next=datePlus(d,1);
      s.tasks=[
        {id:'a',name:'Cita de prueba A',cat:'Organización',date:next,kind:'fixed',at:600,mins:60},
        {id:'b',name:'Cita de prueba B',cat:'Organización',date:next,kind:'fixed',at:630,mins:60},
        {id:'dust',name:'Quitar polvo',cat:'Casa',date:next,kind:'window',from:600,to:630,mins:30,optionalKey:'limpiar-polvo',priority:true}
      ];
      buildDay(d,480,1320,dayPreferences(d));
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      tab='Hoy';
      render();
    }""")
    warning=page.get_by_role('region', name='Riesgos próximos siete días')
    expect(warning).to_be_visible()
    expect(warning).to_contain_text('Cita de prueba A y Cita de prueba B')
    expect(warning).to_contain_text('Sugerencia:')
    expect(warning).not_to_contain_text('Quitar polvo')
    expect(warning.get_by_role('button',name='Revisar actividad')).to_be_visible()
    assert page.evaluate("""() => {
      const before=JSON.stringify(s);
      futureForecastPanel(day());
      return JSON.stringify(s)===before && !s.plans[datePlus(day(),1)];
    }""")
    page.set_viewport_size({'width': 1160, 'height': 900})
    expect(warning).to_be_visible()
    page.evaluate("""() => {
      s.tasks.find(t=>t.id==='b').at=700;
      render();
    }""")
    expect(warning).to_have_count(0)
    assert not errors, errors
    browser.close()
