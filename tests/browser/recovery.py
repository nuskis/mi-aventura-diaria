from mimetypes import guess_type
from os import environ
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[2]
origin = 'http://localhost:8765'
supabase_fixture = """
window.supabase = { createClient: () => {
  const fixtures = new Map();
  return {
    auth: {
      getSession: async () => ({ data: {} }),
      signInWithPassword: async ({email}) => ({ data: {session: {user: {id: email}}} }),
      signOut: async () => ({}),
    },
    from() {
      const filters = {};
      let update;
      return {
        select() { return this; },
        eq(key, value) { filters[key] = value; return this; },
        update(value) { update = value; return this; },
        async maybeSingle() {
          const owner = filters.user_id;
          if (!fixtures.has(owner)) fixtures.set(owner, {
            data: {...fresh(), context: owner.startsWith('ana') ? 'Mataró' : 'Otro'},
            updated_at: '2026-01-02T00:00:00.000Z',
          });
          const row = fixtures.get(owner);
          if (!update) return {data: structuredClone(row)};
          if (filters.updated_at !== row.updated_at) return {data: null};
          fixtures.set(owner, update);
          window.fixtureWrites = (window.fixtureWrites || 0) + 1;
          return {data: {updated_at: update.updated_at}};
        },
      };
    },
  };
}};
"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox']
    )
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    dialog_messages = []
    def accept_dialog(dialog):
        dialog_messages.append(dialog.message)
        dialog.accept()
    page.on('dialog', accept_dialog)

    calendar_retries = []
    calendar_initial = []
    delayed_sync = []

    def asset(route):
        url = route.request.url
        if 'js/sync.js?' in url and not delayed_sync:
            delayed_sync.append(route)
            return
        if 'js/google-calendar.js?' in url:
            if '&retry=' in url:
                calendar_retries.append(url)
            elif not calendar_initial:
                calendar_initial.append(url)
                route.abort()
                return
        if url.startswith('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'):
            route.fulfill(body=supabase_fixture, content_type='application/javascript')
        elif url.startswith(origin + '/'):
            path = root / (url.removeprefix(origin + '/').split('?')[0] or 'index.html')
            route.fulfill(path=path, content_type=guess_type(path)[0]) if path.is_file() else route.abort()
        else:
            route.abort()

    def login(owner):
        page.get_by_label('Correo electrónico').fill(owner)
        page.get_by_label('Contraseña', exact=True).fill('Cuenta de prueba')
        page.get_by_role('button', name='Entrar', exact=True).click()
        expect(page.locator('main')).to_be_visible()

    def open_history():
        page.get_by_role('button', name='Más', exact=False).first.click()
        page.get_by_role('button', name='Ajustes', exact=True).click()
        page.get_by_text('Datos y copias de seguridad', exact=True).click()
        page.get_by_text('Historial y recuperación', exact=True).click()

    page.route('**/*', asset)
    with page.expect_request('**/js/sync.js?*'):
        page.goto(origin, wait_until='commit')
    expect(page.get_by_role('button', name='Entrar', exact=True)).to_be_disabled()
    assert delayed_sync
    asset(delayed_sync[0])
    page.wait_for_load_state('load')
    page.evaluate("""() => localStorage.setItem(KEY + '-pending-ana@example.test', JSON.stringify({
      data: { ...fresh(), context: 'Valladolid' }, revision: '2026-01-01T00:00:00.000Z', dirty: true
    }))""")
    page.evaluate("""() => localStorage.setItem(KEY + '-recovery-ana@example.test', JSON.stringify({
      data: { ...fresh(), context: 'Copia anterior ficticia' }, revision: '2025-12-01T00:00:00.000Z'
    }))""")
    page.evaluate("""() => localStorage.setItem(KEY + '-versions-ana@example.test', JSON.stringify([
      {id:'daily:2025-12-01',kind:'daily',date:'2025-12-01T10:00:00Z',revision:'2025-12-01T10:00:00Z',data:fresh()}
    ]))""")
    assert page.evaluate("typeof googleBlocks") == 'undefined'
    login('ana@example.test')
    assert len(calendar_retries) == 1
    assert page.evaluate("typeof googleBlocks") == 'function'
    page.get_by_role('button', name='Resolver conflicto').click()
    page.get_by_role('button', name='Exportar cambios locales').click()
    password_dialog = page.locator('#backup-password')
    expect(password_dialog.get_by_label('Contraseña', exact=True)).to_have_attribute('type', 'password')
    password_dialog.get_by_role('button', name='Cancelar').click()
    page.get_by_role('button', name='Continuar con la nube').click()
    expect(page.locator('#syncstatus')).to_contain_text('Ambas versiones')
    assert page.evaluate('window.fixtureWrites || 0') == 0
    open_history()
    local = page.locator('.row').filter(has_text='Cambios locales en conflicto')
    local.get_by_role('button', name='Restaurar', exact=True).click()
    expect(page.locator('#location')).to_contain_text('Valladolid')
    expect(page.locator('#syncstatus')).to_contain_text('Sincronizado')
    assert page.evaluate('window.fixtureWrites') == 1
    assert page.evaluate("primaryRecoveryMode('ana@example.test')") == 'primary'
    assert page.evaluate("""async () => {
      const owner = 'ana@example.test';
      const records = await refreshPrimaryRecoveryVersions(owner);
      return records.some(e => e.kind === 'previous') &&
        records.some(e => e.kind === 'local') && records.some(e => e.kind === 'legacy') &&
        localStorage.getItem(KEY + '-versions-' + owner) !== null;
    }""")
    # La copia antigua se retira solo después de comprobar el archivo exacto.
    assert page.evaluate("""async () => {
      const owner = 'ana@example.test', key = KEY + '-versions-' + owner;
      const original = localStorage.getItem(key);
      await retirePrimaryRecoveryOriginal(owner);
      const db = await openPrimaryRecovery();
      try {
        const archive = await readPrimaryArchive(db,owner);
        return localStorage.getItem(key) === null && archive.retiredSource === original &&
          localStorage.getItem(KEY + '-pending-' + owner) !== null &&
          localStorage.getItem(KEY + '-recovery-' + owner) !== null;
      } finally { db.close(); }
    }""")
    # El archivo anterior permanece accesible y la recuperación usa el flujo real.
    page.evaluate("render()")
    # Render conserva los apartados abiertos; abrir únicamente los que estén cerrados.
    for title in ['Datos y copias de seguridad', 'Historial y recuperación']:
        summary = page.get_by_text(title, exact=True)
        expect(summary).to_be_visible()
        if not summary.locator('..').evaluate('(element) => element.open'):
            summary.click()
    page.get_by_role('button', name='Ver archivo anterior').click()
    mirror = page.locator('#mirror-recovery-dialog')
    expect(mirror).to_be_visible()
    mirror.locator('.row').filter(has_text='Antes de importar').get_by_role('button', name='Restaurar', exact=True).click()
    expect(page.locator('#location')).to_contain_text('Copia anterior ficticia')
    expect(page.locator('#syncstatus')).to_contain_text('Sincronizado')
    assert page.evaluate('window.fixtureWrites') == 2

    page.locator('[data-action=logout-proxy]').click()
    login('bea@example.test')
    expect(page.locator('#syncstatus')).not_to_contain_text('Guardando')
    open_history()
    expect(page.locator('.row').filter(has_text='Copia diaria')).to_be_visible()
    expect(page.locator('.row').filter(has_text='Cambios locales en conflicto')).to_have_count(0)
    assert page.evaluate("""async () => {
      const db = await openPrimaryRecovery();
      try {
        const ana = await readPrimaryArchive(db,'ana@example.test');
        const bea = await readPrimaryArchive(db,'bea@example.test');
        return !!ana.retiredSource && bea.legacy === null &&
          !bea.versions.some(entry => entry.kind === 'local') &&
          (await readPrimaryArchive(db,'unknown')) === undefined;
      } finally { db.close(); }
    }""")
    # La copia descargada puede verificarse sin restaurar, guardar ni cambiar la cuenta.
    before = page.evaluate("JSON.stringify({s,revision,dirty,writes:window.fixtureWrites||0})")
    page.get_by_role('button', name='Exportar copia cifrada', exact=True).click()
    password_dialog = page.locator('#backup-password')
    password_dialog.get_by_label('Contraseña', exact=True).fill('frase ficticia de copia')
    password_dialog.get_by_label('Repetir contraseña').fill('frase ficticia de copia')
    with page.expect_download() as downloaded:
        password_dialog.get_by_role('button', name='Continuar').click()
    backup_path = downloaded.value.path()
    page.locator('#verify-backup-file').set_input_files(backup_path)
    expect(password_dialog).to_be_visible()
    password_dialog.get_by_label('Contraseña', exact=True).fill('frase incorrecta')
    password_dialog.get_by_role('button', name='Continuar').click()
    page.wait_for_function("!document.getElementById('backup-password').open")
    # Esperar al resultado de la comprobación, no solo al cierre del diálogo.
    from time import monotonic
    until = monotonic() + 10
    while not any('No se pudo comprobar la copia' in message for message in dialog_messages):
        assert monotonic() < until, dialog_messages
        page.wait_for_timeout(50)
    page.locator('#verify-backup-file').set_input_files(backup_path)
    expect(password_dialog).to_be_visible()
    password_dialog.get_by_label('Contraseña', exact=True).fill('frase ficticia de copia')
    password_dialog.get_by_role('button', name='Continuar').click()
    until = monotonic() + 10
    while not any('Copia cifrada comprobada correctamente' in message for message in dialog_messages):
        assert monotonic() < until, dialog_messages
        page.wait_for_timeout(50)
    assert page.evaluate("JSON.stringify({s,revision,dirty,writes:window.fixtureWrites||0})") == before
    # Una pestaña anterior puede volver a escribir el archivo original. Se incorpora
    # su copia de seguridad sin sustituir el historial principal ni borrarla.
    assert page.evaluate("""async () => {
      const owner = 'ana@example.test', key = KEY + '-versions-' + owner;
      const old = [{id:'old-client',kind:'previous',date:new Date().toISOString(),data:fresh()}];
      localStorage.setItem(key,JSON.stringify(old));
      const records = await refreshPrimaryRecoveryVersions(owner);
      return records.some(e=>e.id==='old-client') &&
        localStorage.getItem(key) === JSON.stringify(old);
    }""")
    # Una cuota local agotada no impide escribir el historial principal.
    assert page.evaluate("""async () => {
      const owner='bea@example.test', key=KEY+'-versions-'+owner;
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===key) throw Error('Cuota agotada');
        return original.call(this,k,v);
      };
      try {
        await storeVersions(owner,[{kind:'previous',data:fresh(),revision:'quota-test'}]);
        const records=await refreshPrimaryRecoveryVersions(owner);
        return records.some(e=>e.revision==='quota-test');
      } finally { Storage.prototype.setItem=original; }
    }""")
    # Si una transacción falla, se conserva el historial principal existente.
    assert page.evaluate("""async () => {
      const owner='bea@example.test';
      const before=JSON.stringify(await refreshPrimaryRecoveryVersions(owner));
      const db=await openPrimaryRecovery();
      let failed=false;
      try {
        await updatePrimaryArchive(db,owner,[{id:'invalid',kind:'daily',data:null}],undefined);
      } catch { failed=true; }
      finally { db.close(); }
      return failed && before===JSON.stringify(await refreshPrimaryRecoveryVersions(owner));
    }""")
    # Ensayo aislado: no se conecta al almacenamiento real de la aplicación.
    pilot = (root / 'tests/browser/indexeddb-recovery-pilot.js').read_text()
    assert page.evaluate(pilot) == {'copies': 11, 'isolated': True, 'rollback': True, 'legacyPreserved': True}
    assert not errors, errors
    print('Dos cuentas ficticias: conflicto, contraseña protegida, restauración y separación de historiales')
