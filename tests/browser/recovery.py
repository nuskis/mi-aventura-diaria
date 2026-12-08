from mimetypes import guess_type
from os import environ
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[2]
origin = 'http://mi-aventura.test'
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
    page.on('dialog', lambda dialog: dialog.accept())

    calendar_retries = []
    calendar_initial = []

    def asset(route):
        url = route.request.url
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
    page.goto(origin)
    page.evaluate("""() => localStorage.setItem(KEY + '-pending-ana@example.test', JSON.stringify({
      data: { ...fresh(), context: 'Valladolid' }, revision: '2026-01-01T00:00:00.000Z', dirty: true
    }))""")
    page.evaluate("""() => localStorage.setItem(KEY + '-recovery-ana@example.test', JSON.stringify({
      data: { ...fresh(), context: 'Copia anterior ficticia' }, revision: '2025-12-01T00:00:00.000Z'
    }))""")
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
    assert page.evaluate("scheduleRecoveryMirror('ana@example.test')") is True
    assert page.evaluate("""async () => {
      const db = await openRecoveryMirror();
      try {
        const copy = await readRecoveryMirror(db, 'ana@example.test');
        return copy.versions === localStorage.getItem(KEY + '-versions-ana@example.test') &&
          copy.legacy === localStorage.getItem(KEY + '-recovery-ana@example.test') &&
          JSON.parse(copy.versions).some(entry => entry.kind === 'previous');
      } finally { db.close(); }
    }""")
    expect(page.locator('#recovery-mirror-status')).to_contain_text('verificada')
    # Restauración a través de la interfaz real, leyendo la copia adicional.
    page.get_by_role('button', name='Ver copia adicional').click()
    mirror = page.locator('#mirror-recovery-dialog')
    expect(mirror).to_be_visible()
    mirror.locator('.row').filter(has_text='Antes de importar').get_by_role('button', name='Restaurar', exact=True).click()
    expect(page.locator('#location')).to_contain_text('Copia anterior ficticia')
    expect(page.locator('#syncstatus')).to_contain_text('Sincronizado')
    assert page.evaluate('window.fixtureWrites') == 2

    page.locator('[data-action=logout-proxy]').click()
    login('bea@example.test')
    open_history()
    expect(page.locator('.row').filter(has_text='Copia diaria')).to_be_visible()
    expect(page.locator('.row').filter(has_text='Cambios locales en conflicto')).to_have_count(0)
    assert page.evaluate("scheduleRecoveryMirror('bea@example.test')") is True
    assert page.evaluate("""async () => {
      const db = await openRecoveryMirror();
      try {
        const ana = await readRecoveryMirror(db, 'ana@example.test');
        const bea = await readRecoveryMirror(db, 'bea@example.test');
        return !!ana.legacy && bea.legacy === null &&
          !JSON.parse(bea.versions).some(entry => entry.kind === 'local') &&
          (await readRecoveryMirror(db, 'unknown')) === undefined;
      } finally { db.close(); }
    }""")
    assert page.evaluate("""async () => {
      const owner = 'mirror-test', key = KEY + '-versions-' + owner;
      const original = JSON.stringify([{id:'test',kind:'daily',data:fresh()}]);
      localStorage.setItem(key, original);
      if (!await scheduleRecoveryMirror(owner)) return false;
      localStorage.setItem(key, '{invalid');
      if (await scheduleRecoveryMirror(owner)) return false;
      localStorage.removeItem(key);
      if (await scheduleRecoveryMirror(owner)) return false;
      const db = await openRecoveryMirror();
      try { return (await readRecoveryMirror(db, owner)).versions === original; }
      finally { db.close(); }
    }""")
    # Reponer un original ausente sin sobrescribir uno existente.
    assert page.evaluate("""async () => {
      const owner = 'bea@example.test', key = KEY + '-versions-' + owner;
      const original = localStorage.getItem(key);
      localStorage.removeItem(key);
      let blocked = false;
      try { assertRecoveryOriginalWritable(owner); } catch { blocked = true; }
      await prepareRecoveryOriginal(owner);
      if (!blocked || localStorage.getItem(key) !== original) return false;
      localStorage.setItem(key, '{corrupt');
      await prepareRecoveryOriginal(owner);
      let preserved = false;
      try { storeVersions(owner, [{kind:'daily',data:fresh(),revision:'new'}]); }
      catch { preserved = localStorage.getItem(key) === '{corrupt'; }
      const copies = await mirrorRecoveryVersions(owner);
      localStorage.setItem(key, original);
      return preserved && copies.length > 0;
    }""")
    # Ensayo aislado: no se conecta al almacenamiento real de la aplicación.
    pilot = (root / 'tests/browser/indexeddb-recovery-pilot.js').read_text()
    assert page.evaluate(pilot) == {'copies': 11, 'isolated': True, 'rollback': True, 'legacyPreserved': True}
    assert not errors, errors
    print('Dos cuentas ficticias: conflicto, contraseña protegida, restauración y separación de historiales')
