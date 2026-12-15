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
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      proposedMealPlan=()=>[{date:day(),meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Pasta integral','600 g en seco']]]}}]}];
      registerAvailableFoods('Mataró',['Pasta integral']);
      updateInventoryProduct('Mataró','pasta integral','quantity','unavailable');
      tab='Compra';
      render();
    }""")
    pasta=page.locator('.shopping-tile').filter(has=page.get_by_role('checkbox',name='Pasta integral',exact=True))
    pasta.get_by_role('button',name='Formato habitual').click()
    editor=page.locator('#food-format-editor')
    editor.locator('[name="quantity"]').fill('750')
    editor.locator('[name="secondSize"]').fill('300')
    editor.locator('[name="unit"]').select_option('g')
    editor.locator('[name="state"]').select_option('dry')
    editor.get_by_role('button',name='Guardar formato').click()
    expect(pasta).to_contain_text('2 envases de 300 g')
    expect(pasta).to_contain_text('Sin sobrante')
    pasta.get_by_role('checkbox',name='Pasta integral',exact=True).click()
    page.get_by_role('button',name='Finalizar compra',exact=True).click()
    dialog=page.locator('#checkout-editor')
    expect(dialog.locator('[name="quantity0"]')).to_have_value('600')
    dialog.get_by_role('button',name='Confirmar compra').click()
    assert page.evaluate("inventoryProduct('Mataró','pasta integral').lots.map(l=>l.quantity).join()==='300,300' && valid(s)")
    assert not errors, errors
    print('Compra móvil de dos envases con el mínimo sobrante')
