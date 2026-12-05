"""Prueba con Auth y PostgREST reales en Supabase local. Solo usa datos ficticios."""
import json
from datetime import datetime, timedelta
import re
from mimetypes import guess_type
from os import environ
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import ProxyHandler, Request, build_opener
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[2]
api = 'http://127.0.0.1:54321'
origin = api
public_key = environ['ADVENTURE_TEST_SUPABASE_KEY']
client_bundle = Path(environ['ADVENTURE_TEST_SUPABASE_JS'])
local_http = build_opener(ProxyHandler({}))


def request(path, method='GET', payload=None, token=None):
    headers = {'apikey': public_key, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    data = json.dumps(payload).encode() if payload is not None else None
    with local_http.open(Request(api + path, data=data, headers=headers, method=method), timeout=10) as response:
        return json.load(response)


def state(context):
    return {'version': 1, 'tasks': [], 'habits': [], 'goals': [], 'rewards': [],
            'redemptions': [], 'logs': {}, 'context': context}


def account(context):
    email = f'aventura-{uuid4().hex}@example.com'
    password = uuid4().hex
    session = request('/auth/v1/signup', 'POST', {'email': email, 'password': password})
    owner = session['user']['id']
    token = session['access_token']
    request('/rest/v1/adventure_state', 'POST', {'user_id': owner, 'data': state(context)}, token)
    return owner, email, password, token


def rows(token, owner=None):
    query = '?select=user_id,data,updated_at'
    if owner:
        query += '&user_id=eq.' + owner
    return request('/rest/v1/adventure_state' + query, token=token)


def serve(route):
    url = route.request.url
    if url.startswith((api + '/auth/v1/', api + '/rest/v1/')):
        request = route.request
        upstream = Request(url, method=request.method, data=request.post_data_buffer,
                           headers=request.headers)
        try:
            response = local_http.open(upstream, timeout=10)
        except HTTPError as error:
            response = error
        headers = {key: value for key, value in response.headers.items()
                   if key.lower() not in ('content-length', 'content-encoding', 'transfer-encoding')}
        route.fulfill(status=response.code, headers=headers, body=response.read())
        return
    if url == 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2':
        route.fulfill(path=client_bundle, content_type='application/javascript')
        return
    if not url.startswith(origin + '/'):
        route.abort()
        return
    relative = url.removeprefix(origin + '/').split('?')[0] or 'index.html'
    path = root / relative
    if relative == 'js/sync.js':
        source = path.read_text()
        # Sustituye todo el bloque del cliente antes de que el navegador lo ejecute.
        client = f'const client = window.supabase?.createClient({json.dumps(api)}, {json.dumps(public_key)});'
        source, count = re.subn(r'const client = window\.supabase\?\.createClient\([\s\S]*?\);', client, source, count=1)
        assert count == 1
        route.fulfill(body=source, content_type='application/javascript')
    elif path.is_file():
        route.fulfill(path=path, content_type=guess_type(path)[0])
    else:
        route.fulfill(status=404)


def login(page, email, password):
    page.get_by_label('Correo electrónico').fill(email)
    page.get_by_label('Contraseña', exact=True).fill(password)
    page.get_by_role('button', name='Entrar', exact=True).click()
    expect(page.locator('main')).to_be_visible()


def open_history(page):
    page.locator('nav [data-tab="Más"]').click()
    page.get_by_text('Datos y copias de seguridad', exact=True).click()
    page.get_by_text('Historial y recuperación', exact=True).click()


first, first_email, first_password, first_token = account('Viaje')
initial_revision = rows(first_token)[0]['updated_at']
# Una sesión de la misma cuenta guarda una versión posterior antes de reabrir el navegador.
changed = request('/rest/v1/adventure_state?user_id=eq.' + first, 'PATCH',
                  {'data': state('Mataró'), 'updated_at': (datetime.fromisoformat(initial_revision) + timedelta(seconds=1)).isoformat()}, first_token)
assert len(changed) == 1
second, second_email, second_password, second_token = account('Otro')
assert [row['user_id'] for row in rows(first_token)] == [first]
assert [row['user_id'] for row in rows(second_token)] == [second]
assert rows(first_token, second) == []
assert request('/rest/v1/adventure_state?user_id=eq.' + second, 'PATCH',
               {'data': state('Viaje')}, first_token) == []
assert rows(second_token)[0]['data']['context'] == 'Otro'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    errors = []

    def tab():
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.route('**/*', serve)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(origin)
        return page

    first_page = tab()
    first_page.evaluate("""([owner, revision]) => localStorage.setItem(KEY + '-pending-' + owner,
      JSON.stringify({ data: {...fresh(), context:'Valladolid'}, revision, dirty:true }))
      """, [first, initial_revision])
    login(first_page, first_email, first_password)
    second_page = tab()
    login(second_page, second_email, second_password)

    first_page.get_by_role('button', name='Resolver conflicto').click()
    first_page.get_by_role('button', name='Continuar con la nube').click()
    expect(first_page.locator('#syncstatus')).to_contain_text('Ambas versiones')
    assert rows(first_token)[0]['data']['context'] == 'Mataró'
    open_history(first_page)
    local = first_page.locator('.row').filter(has_text='Cambios locales en conflicto')
    local.get_by_role('button', name='Restaurar', exact=True).click()
    expect(first_page.locator('#syncstatus')).to_contain_text('Sincronizado')
    assert rows(first_token)[0]['data']['context'] == 'Valladolid'

    open_history(second_page)
    expect(second_page.locator('.row').filter(has_text='Copia diaria')).to_be_visible()
    expect(second_page.locator('.row').filter(has_text='Cambios locales en conflicto')).to_have_count(0)
    assert rows(second_token)[0]['data']['context'] == 'Otro'
    assert not errors, errors
    print('Supabase local real: dos cuentas, RLS de lectura/escritura, conflicto y restauración en navegador')

    # El ensayo del cifrado usa páginas separadas del cliente activo y dos sesiones reales.
    def migration_device():
        page = browser.new_page()
        page.route('**/*', lambda route: route.fulfill(
            body='<!doctype html><title>Ensayo local de migración</title>', content_type='text/html'
        ) if route.request.url == origin + '/migration-fixture' else route.abort())
        page.goto(origin + '/migration-fixture')
        for script in ('js/backup-crypto.js', 'js/finance-vault.js'):
            page.add_script_tag(path=root / script)
        return page

    def write_revision(token, row, data):
        next_revision = (datetime.fromisoformat(row['updated_at']) + timedelta(seconds=1)).isoformat()
        query = '?user_id=eq.' + row['user_id'] + '&updated_at=eq.' + quote(row['updated_at'], safe='')
        return request('/rest/v1/adventure_state' + query, 'PATCH',
                       {'data': data, 'updated_at': next_revision}, token)

    financial_original = {
        'version': 2, 'balances': {'test': 23.50},
        'movements': [{'amount': 4.25, 'note': 'Operación ficticia para el ensayo'}],
        'closes': [{'month': '2026-11'}],
    }
    source = rows(first_token)[0]
    assert len(write_revision(first_token, source, {**source['data'], 'finance': financial_original})) == 1
    source = rows(first_token)[0]
    password = 'frase independiente para la migración de prueba'
    first_device = migration_device()
    locked = first_device.evaluate('args => prepareFinanceMigration(...args)', [source['data'], first, password])
    # La copia puede viajar fuera del almacenamiento de origen.
    independent = json.dumps(locked['financeVault'])
    first_device.close()
    assert 'finance' not in locked
    assert len(write_revision(first_token, source, locked)) == 1

    peer = request('/auth/v1/token?grant_type=password', 'POST',
                   {'email': first_email, 'password': first_password})['access_token']
    previous = rows(peer)[0]
    assert previous['data']['financeVault'] == locked['financeVault']
    assert len(write_revision(peer, previous, {**previous['data'], 'context': 'Mataró'})) == 1
    latest = rows(peer)[0]
    assert latest['data']['financeVault'] == locked['financeVault']
    stale = {**source['data'], 'context': 'Viaje'}
    assert write_revision(first_token, previous, stale) == []

    second_device = migration_device()
    restored = second_device.evaluate('args => recoverFinanceMigration(...args)',
                                      [latest['data'], first, password, json.loads(independent)])
    assert restored['finance'] == financial_original
    assert restored['context'] == 'Mataró'
    if environ.get('ADVENTURE_TEST_FINANCE_GUARD') == '1':
        # Un cliente antiguo puede leer la revisión actual y aun así emitir un estado incompatible.
        for unsafe in (restored, {**latest['data'], 'finance': financial_original}):
            try:
                write_revision(peer, latest, unsafe)
            except HTTPError as error:
                assert error.code == 400
                assert json.load(error)['code'] == '23514'
            else:
                raise AssertionError('La versión antigua pudo sobrescribir el cifrado')
        assert rows(first_token)[0]['data'] == latest['data']
        rotated = second_device.evaluate('args => prepareFinanceMigration(...args)', [restored, first, password])
        assert len(write_revision(peer, latest, rotated)) == 1
        assert rows(first_token)[0]['data']['financeVault'] == rotated['financeVault']
        print('Protección local: rechaza sobres sin cifrado o mezclados y permite una actualización cifrada')
    else:
        assert len(write_revision(peer, latest, restored)) == 1
        assert rows(first_token)[0]['data'] == restored
    assert rows(second_token)[0]['data']['context'] == 'Otro'
    print('Migración local: dos navegadores aislados, copia independiente, revisión obsoleta rechazada y reversión exacta')


    if environ.get('ADVENTURE_TEST_FINANCE_GUARD') == '1':
        # La segunda cuenta sigue sin cifrar. Recorre el asistente real, incluida la descarga.
        second_page.locator('.subnav [data-tab="Dinero"]').click()
        second_page.get_by_label('PIN', exact=True).fill('7268')
        second_page.get_by_label('Repite el PIN', exact=True).fill('7268')
        second_page.get_by_role('button', name='Guardar y entrar').click()
        expect(second_page.locator('#syncstatus')).to_contain_text('Sincronizado')
        first_finance = rows(second_token)[0]['data']['finance']
        second_page.get_by_role('button', name='Cifrar Dinero', exact=True).click()
        activation = second_page.locator('#finance-activation')
        activation.get_by_label('Frase de cifrado', exact=True).fill(password)
        activation.get_by_label('Repetir frase', exact=True).fill(password)
        activation.get_by_role('button', name='Preparar copia cifrada').click()
        confirm_activation = activation.get_by_role('button', name='Activar cifrado', exact=True)
        expect(confirm_activation).to_be_disabled()
        activation.locator('input[type="file"]').set_input_files({
            'name': 'copia-incorrecta.json', 'mimeType': 'application/json', 'buffer': b'{}',
        })
        expect(activation.get_by_role('status')).to_contain_text('No es la copia descargada')
        expect(confirm_activation).to_be_disabled()
        assert rows(second_token)[0]['data']['finance'] == first_finance
        with TemporaryDirectory() as directory:
            with second_page.expect_download() as downloaded:
                activation.get_by_role('button', name='Descargar copia cifrada').click()
            file = Path(directory) / 'dinero.json'
            downloaded.value.save_as(file)
            activation.locator('input[type="file"]').set_input_files(file)
            expect(confirm_activation).to_be_enabled()
            confirm_activation.click()
            expect(second_page.get_by_role('heading', name='Dinero está cifrado')).to_be_visible()
            row = rows(second_token)[0]
            assert 'finance' not in row['data']
            assert row['data']['financeVault'] == json.loads(file.read_text())
        second_page.get_by_label('Frase de cifrado').fill(password)
        second_page.get_by_role('button', name='Desbloquear Dinero').click()
        expect(second_page.get_by_role('heading', name='Dinero', exact=True)).to_be_visible()
        assert second_page.evaluate('moneyState()') == first_finance
        assert not errors, errors
        print('Activación real: descarga verificada, revisión cifrada en Supabase y reapertura de Dinero')

        recover_owner, recover_email, recover_password, recover_token = account('Viaje')
        recover_page = tab()
        login(recover_page, recover_email, recover_password)
        recover_page.locator('nav [data-tab="Más"]').click()
        recover_page.locator('.subnav [data-tab="Dinero"]').click()
        recover_page.get_by_role('button', name='Recuperar copia de Dinero').click()
        restore = recover_page.locator('#finance-activation')
        fixture_data = {**state('Mataró'), 'finance': {**first_finance, 'balances': {'ing': 61}}}
        independent_copy = second_device.evaluate('args => prepareFinanceMigration(...args)',
                                                [fixture_data, recover_owner, password])['financeVault']

        def select_copy(vault, phrase):
            restore.locator('input[type="file"]').set_input_files({
                'name': 'copia-dinero.json', 'mimeType': 'application/json',
                'buffer': json.dumps(vault).encode(),
            })
            restore.get_by_label('Frase de cifrado').fill(phrase)
            restore.get_by_role('button', name='Comprobar copia').click()

        select_copy(locked['financeVault'], password)
        expect(restore.get_by_role('status')).to_contain_text('no pertenece a la cuenta actual')
        select_copy(independent_copy, 'Frase incorrecta')
        expect(restore.get_by_role('status')).to_contain_text('No se pudo abrir')
        select_copy(independent_copy, password)
        expect(restore.get_by_role('heading', name='Copia de Dinero comprobada')).to_be_visible()
        assert 'financeVault' not in rows(recover_token)[0]['data']
        restore.get_by_role('button', name='Recuperar Dinero', exact=True).click()
        expect(recover_page.get_by_role('heading', name='Dinero está cifrado')).to_be_visible()
        recovered_row = rows(recover_token)[0]['data']
        assert recovered_row['financeVault'] == independent_copy
        assert 'finance' not in recovered_row
        assert recovered_row['context'] == 'Viaje'
        recover_page.get_by_label('Frase de cifrado').fill(password)
        recover_page.get_by_role('button', name='Desbloquear Dinero').click()
        expect(recover_page.get_by_role('heading', name='Dinero', exact=True)).to_be_visible()
        assert recover_page.evaluate('moneyState().balances.ing') == 61
        assert not errors, errors
        print('Recuperación independiente: rechaza otra cuenta y frase errónea, restaura Dinero y conserva la agenda')
