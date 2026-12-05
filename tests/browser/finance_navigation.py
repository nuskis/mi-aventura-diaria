from pathlib import Path
from os import environ
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'https://mi-aventura.test'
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
      s = fresh();
      account = 'finance-browser-test';
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      render();
    }""")
    page.locator('nav [data-tab="Más"]').click()
    page.locator('.subnav [data-tab="Dinero"]').click()
    expect(page.get_by_role('heading', name='Crea el PIN de Dinero')).to_be_visible()
    page.get_by_label('PIN', exact=True).fill('7268')
    page.get_by_label('Repite el PIN', exact=True).fill('7268')
    page.get_by_role('button', name='Guardar y entrar').click()
    expect(page.get_by_role('heading', name='Dinero', exact=True)).to_be_visible()
    page.locator('nav [data-tab="Hoy"]').click()
    page.locator('nav [data-tab="Más"]').click()
    page.locator('.subnav [data-tab="Dinero"]').click()
    expect(page.get_by_role('heading', name='Dinero está protegido')).to_be_visible()
    expect(page.get_by_role('heading', name='Dinero', exact=True)).to_have_count(0)
    page.get_by_label('PIN', exact=True).fill('7268')
    page.get_by_role('button', name='Entrar en Dinero').click()
    expect(page.get_by_role('heading', name='Dinero', exact=True)).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Móvil: Más → Dinero, creación del PIN, bloqueo al salir y desbloqueo')
