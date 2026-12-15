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
    page.clock.set_fixed_time(datetime(2026, 12, 9, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s=fresh();
      s.context='Mataró';
      s.mealPlanLength=2;
      s.mealPlan={[day()]:{mode:'training',meals:{lunch:0,dinner:'none'}},
        [datePlus(day(),1)]:{mode:'training',meals:{dinner:'none'}}};
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      render=()=>{document.querySelector('#app').innerHTML=shoppingMealPlan()};
      render();
    }""")
    page.locator('.meal-plan > summary').click()
    days=page.locator('.meal-plan-day')
    expect(days.first).to_contain_text('Preparar 2 raciones')
    expect(days.last).to_contain_text('Ración prevista')
    days.last.get_by_role('button',name='Cocinar por separado').click()
    expect(days.first).not_to_contain_text('Preparar 2 raciones')
    days.last.get_by_role('button',name='Volver a agrupar').click()
    expect(days.first).to_contain_text('Preparar 2 raciones')
    assert not errors, errors
    print('Ración extra y separación manual en móvil')
