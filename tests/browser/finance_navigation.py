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
    page.evaluate("""() => {
      const f = moneyState(), month = finMonth();
      f.bills = [
        {id:'paid', name:'Recibo ficticio pagado', group:'Prueba', amount:12, chargedMonths:[month]},
        {id:'pending', name:'Recibo ficticio pendiente', group:'Prueba', amount:8, chargedMonths:[]},
      ];
      f.incomes = [{id:'income', name:'Ingreso ficticio pendiente', amount:20, confirmedMonths:[]}];
      render();
    }""")
    expect(page.get_by_role('heading', name='Margen realista del mes')).to_be_visible()
    register = page.get_by_role('button', name='Registrar movimiento')
    expect(register).to_be_visible()
    assert register.bounding_box()['y'] < page.locator('.money-pending').bounding_box()['y']
    register.click()
    expect(page.locator('[data-fin-form="movement"] [name="amount"]')).to_be_focused()
    page.get_by_role('button', name='Resumen', exact=True).click()
    expect(page.locator('.money-scenarios')).to_be_hidden()
    page.get_by_text('Escenarios de gasto', exact=True).click()
    expect(page.locator('.money-scenarios > div')).to_have_count(3)
    expect(page.locator('.money-scenarios > div').first).to_contain_text('Realista')
    expect(page.locator('#fin-reconcile')).to_be_hidden()
    page.get_by_role('button', name='Conciliar hoy').click()
    expect(page.locator('#fin-reconcile')).to_be_visible()
    pending = page.locator('.money-pending')
    expect(pending.locator('.row')).to_have_count(1)
    expect(pending).to_contain_text('Recibo ficticio pendiente')
    page.once('dialog', lambda dialog: dialog.dismiss())
    pending.get_by_role('button', name='Confirmar pago').click()
    assert page.evaluate("!moneyState().bills.find(b => b.id === 'pending').chargedMonths.includes(finMonth())")
    page.once('dialog', lambda dialog: dialog.accept('ING'))
    pending.get_by_role('button', name='Confirmar pago').click()
    expect(pending).to_contain_text('No quedan recibos pendientes')
    assert page.evaluate("moneyState().bills.find(b => b.id === 'pending').chargedMonths.includes(finMonth())")
    pending.get_by_role('button', name='Ver recibos e ingresos').click()
    bills = page.locator('.money-bills')
    expect(bills.locator('.row')).to_have_count(3)
    expect(bills.locator('.row').first).to_contain_text('Ingreso ficticio pendiente')
    expect(bills.get_by_role('button', name='Confirmar ingreso')).to_be_visible()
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

    page.evaluate("""async () => {
      s.finance.balances.ing = 25.75;
      s = await prepareFinanceMigration(s, account, 'frase de cifrado ficticia extensa');
      finLock();
    }""")
    expect(page.get_by_role('heading', name='Dinero está cifrado')).to_be_visible()
    page.get_by_label('Frase de cifrado').fill('frase incorrecta')
    page.get_by_role('button', name='Desbloquear Dinero').click()
    expect(page.locator('#pin-error')).to_contain_text('No se pudo abrir')
    page.get_by_label('Frase de cifrado').fill('frase de cifrado ficticia extensa')
    page.get_by_role('button', name='Desbloquear Dinero').click()
    expect(page.get_by_role('heading', name='Dinero', exact=True)).to_be_visible()
    assert page.evaluate('moneyState().balances.ing') == 25.75
    page.evaluate("""async () => { moneyState().balances.ing = 42; await saveFinance(); }""")
    assert page.evaluate("""async () => {
      const decoded = await decryptFinanceVault(s.financeVault, account, 'frase de cifrado ficticia extensa');
      return !Object.hasOwn(s, 'finance') && decoded.balances.ing === 42;
    }""")
    page.locator('nav [data-tab="Hoy"]').click()
    assert page.evaluate('financeVaultSession === null')
    page.locator('nav [data-tab="Más"]').click()
    page.locator('.subnav [data-tab="Dinero"]').click()
    expect(page.get_by_role('heading', name='Dinero está cifrado')).to_be_visible()
    assert not errors, errors
    print('Dinero cifrado: error de frase, desbloqueo, guardado cifrado y cierre al salir')
