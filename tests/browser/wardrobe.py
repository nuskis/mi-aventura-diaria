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
    assert page.locator('.realm-gallery button:disabled').count()==3
    page.evaluate("""() => {
      s.tasks=Array.from({length:160},(_,i)=>({id:String(i),name:'Actividad',cat:'Hobbies',priority:false,done:true,doneDate:day(),mins:10}));
      render();
    }""")
    assert page.locator('.realm-gallery button:disabled').count()==0
    page.locator('[data-action="landscape"][data-id="aurora"]').click()
    assert page.evaluate("s.lunarLandscape==='aurora'")
    for i in range(4):
        page.locator('[data-action="equip"]').nth(i).click()
    assert page.evaluate('s.equipped.length===4 && valid(s)')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if environ.get('PREVIEW'):
        page.locator('.realm-avatar').screenshot(path='/tmp/avatar.png')
    page.locator('[data-action="landscape"][data-id="auto"]').click()
    assert page.evaluate("activeLandscape(xp()).id==='eclipse'")
    page.locator('[data-action="equip"]').last.click()
    assert page.evaluate('s.equipped.length===3')
    assert not errors,errors
    browser.close()
