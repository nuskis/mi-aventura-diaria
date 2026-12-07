from datetime import datetime, timezone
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
    page.clock.set_fixed_time(datetime(2026, 12, 6, 10, tzinfo=timezone.utc))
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
    summary = page.locator('.money-summary-grid')
    expect(summary.locator('.money-summary-kpi')).to_have_count(4)
    for label, field in [('Saldo operativo actual', 'operating'), ('Ingresos pendientes', 'pendingIncome'),
                         ('Gastos fijos pendientes', 'pendingBills'), ('Presupuesto variable restante', 'remaining')]:
        card = summary.locator('.money-summary-kpi').filter(has_text=label)
        expect(card).to_be_visible()
        expect(card.locator('strong')).to_have_text(page.evaluate("(field) => euros(finCalc()[field])", field))
    page.get_by_text('¿Cómo se calcula el margen?', exact=True).click()
    expect(page.locator('.money-margin-breakdown dd').last).to_have_text(page.evaluate("euros(finCalc().scenarios.real)"))
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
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
    page.evaluate("""() => {
      moneyState().movements.push({type: 'transfer', date: '2026-12-01',
        amount: 25.5, from: 'ing', to: 'revolut', concept: 'Traspaso ficticio'});
      render();
    }""")
    page.get_by_role('button', name='Movimientos', exact=True).click()
    before = page.evaluate("JSON.stringify(s)")
    balances = page.evaluate("JSON.stringify(moneyState().balances)")
    page.get_by_text('Importar extracto', exact=True).click()
    statement = page.locator('.finance-statement')
    upload = statement.get_by_label('Archivo del extracto')
    ing_file = {'name': 'ing-ficticio.csv', 'mimeType': 'text/csv',
        'buffer': 'Fecha operación;Concepto;Importe\n01/12/2026;Traspaso ficticio;-25,50\n02/12/2026;Froiz;-3,25\n02/12/2026;Froiz;-3,25\n03/12/2026;Un gasto a clasificar;-2,00'.encode()}
    upload.set_input_files(ing_file)
    statement.get_by_role('button', name='Leer extracto').click()
    expect(statement.get_by_text('1 para registrar · 1 por clasificar · 2 descartadas')).to_be_visible()
    confirm_import = statement.get_by_role('button', name='Confirmar importación')
    expect(confirm_import).to_be_disabled()
    candidate = statement.locator('.statement-rows li').filter(has_text='Un gasto a clasificar')
    candidate.get_by_label('Clasificación').select_option('expense:Casa, gatos y otros')
    expect(confirm_import).to_be_enabled()
    assert page.evaluate("JSON.stringify(s)") == before
    confirm_import.click()
    expect(statement.get_by_role('status')).to_contain_text('2 movimientos registrados')
    assert page.evaluate("finSpentByCategory()['Supermercado'] === 3.25 && finSpentByCategory()['Casa, gatos y otros'] === 2")
    assert page.evaluate("JSON.stringify(moneyState().balances)") == balances
    upload.set_input_files(ing_file)
    statement.get_by_role('button', name='Leer extracto').click()
    expect(statement.get_by_text('0 para registrar · 0 por clasificar · 4 descartadas')).to_be_visible()
    expect(confirm_import).to_be_disabled()
    statement.get_by_label('Cuenta del extracto').select_option('revolut')
    upload.set_input_files({'name': 'revolut-ficticio.csv', 'mimeType': 'text/csv',
        'buffer': b'Completed Date,Description,Amount,Currency,State,Type\n2026-12-01 10:00:00,"Recarga Revolut, ficticia",25.50,EUR,COMPLETED,TOPUP\n2026-12-01,To pocket EUR Ahorro ficticio from EUR,5.00,EUR,COMPLETED,TRANSFER\n2026-12-02,Pocket Withdrawal,-8.00,EUR,COMPLETED,TRANSFER\n2026-12-02,To EUR Cuenta\xc3\x82 Remunerada,-7.00,EUR,COMPLETED,TRANSFER\n2026-12-03,From EUR Cuenta Remunerada,4.00,EUR,COMPLETED,TRANSFER\n2026-12-04,Synergym,-17.00,EUR,COMPLETED,CARD_PAYMENT\n2026-12-02,Compra exterior,-4.50,USD,COMPLETED,CARD_PAYMENT\n2026-12-03,Por liquidar,-6,EUR,PENDING,CARD_PAYMENT'})
    statement.get_by_role('button', name='Leer extracto').click()
    expect(statement.get_by_text('6 para registrar · 0 por clasificar · 2 descartadas')).to_be_visible()
    expect(statement.get_by_text('Importe en una moneda distinta del euro.', exact=False)).to_be_visible()
    expect(statement.locator('.statement-rows li').filter(has_text='Synergym').get_by_label('Clasificación')).to_have_value('expense:Gimnasio y entrenamiento')
    for label in ('To pocket EUR', 'Pocket Withdrawal', 'To EUR Cuenta', 'From EUR Cuenta'):
        pocket = statement.locator('.statement-rows li').filter(has_text=label)
        expect(pocket.get_by_label('Clasificación')).to_have_value('transfer')
    confirm_import.click()
    expect(statement.get_by_role('status')).to_contain_text('6 movimientos registrados')
    assert page.evaluate("""() => moneyState().movements.filter(m => /pocket|remunerada/i.test(m.concept))
      .every(m => m.budgetAmount === 0 && m.typeLabel === 'Traspaso')""")
    assert page.evaluate("moneyState().movements.find(m => m.concept.startsWith('Recarga')).budgetAmount === 0")
    assert page.evaluate("finSpentByCategory()['Gimnasio y entrenamiento'] === 17")
    assert page.evaluate("JSON.stringify(moneyState().balances)") == balances
    row = page.locator('.row').filter(has_text='Un gasto a clasificar')
    page.once('dialog', lambda dialog: dialog.accept())
    row.get_by_role('button', name='×').click()
    expect(row).to_have_count(0)
    assert page.evaluate("JSON.stringify(moneyState().balances)") == balances
    assert page.evaluate("finSpentByCategory()['Casa, gatos y otros'] === 0")
    assert page.evaluate("document.documentElement.scrollWidth <= 390")
    print('ING y Revolut: presupuesto tras confirmar, duplicados y traspasos protegidos, saldos intactos al registrar y eliminar')
    page.locator('nav [data-tab="Hoy"]').click(timeout=3000)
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
