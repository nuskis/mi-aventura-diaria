from mimetypes import guess_type
from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[2]
origin = 'http://localhost:8765'
fixture = """
window.fixtureOffline = false;
window.fixtureWrites = 0;
window.supabase = {createClient: () => {
  // La nube ficticia debe conservar su revisión al recargar la página.
  const cloudKey = 'test-cloud-row';
  let row = JSON.parse(sessionStorage.getItem(cloudKey) || 'null');
  return {
    auth: {
      getSession: async () => ({data:{}}),
      signInWithPassword: async ({email}) => ({data:{session:{user:{id:email}}}}),
    },
    from() {
      const filters = {};
      let update;
      return {
        select() { return this; },
        eq(key,value) { filters[key] = value; return this; },
        update(value) { update = value; return this; },
        async maybeSingle() {
          row ??= {data:fresh(),updated_at:'2026-01-02T00:00:00.000Z'};
          if (!update) return {data:structuredClone(row)};
          window.fixtureWrites++;
          if (window.fixtureOffline) return {error:{message:'Sin conexión ficticia'}};
          if (filters.updated_at !== row.updated_at) return {data:null};
          row = structuredClone(update);
          sessionStorage.setItem(cloudKey, JSON.stringify(row));
          return {data:{updated_at:row.updated_at}};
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
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())

    def asset(route):
        url = route.request.url
        if url.startswith('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'):
            route.fulfill(body=fixture, content_type='application/javascript')
        elif url.startswith(origin + '/'):
            path = root / (url.removeprefix(origin + '/').split('?')[0] or 'index.html')
            route.fulfill(path=path, content_type=guess_type(path)[0]) if path.is_file() else route.abort()
        else:
            route.abort()

    def login():
        page.evaluate("useIndexedPending = () => true")
        page.get_by_label('Correo electrónico').fill('pending@example.test')
        page.get_by_label('Contraseña', exact=True).fill('Cuenta de prueba')
        page.get_by_role('button', name='Entrar', exact=True).click()
        expect(page.locator('main')).to_be_visible()
        page.wait_for_function("ready && !busy && pendingSession && pendingSession.pendingWrites === 0")

    page.route('**/*', asset)
    page.goto(origin)
    login()
    assert page.evaluate("Boolean(pendingSession) && isSecureContext && typeof crypto.randomUUID === 'function'")
    # Fallo de red durante una sesión abierta: la copia local se confirma antes de enviar.
    page.evaluate("""() => {
      window.fixtureOffline = true;
      s.context = 'Mataró';
      queueSync();
    }""")
    page.wait_for_function("dirty && !busy && window.fixtureWrites > 0 && pendingSession.pendingWrites === 0")
    assert page.evaluate("""async () => {
      const record = await readPendingRecovery(account);
      const pending = JSON.parse(record.text);
      return pending.dirty && pending.data.context === 'Mataró' &&
        pending.revision === (JSON.parse(sessionStorage.getItem('test-cloud-row') || 'null')?.updated_at || '2026-01-02T00:00:00.000Z');
    }""")
    # Recargar con la misma revisión remota recupera el cambio local y lo envía.
    page.reload()
    login()
    page.wait_for_function("!dirty && !busy && !conflict && window.fixtureWrites > 0 && pendingSession.pendingWrites === 0")
    recovered = page.evaluate("""async () => ({
      context:s.context, writes:window.fixtureWrites, revision, dirty, conflict,
      initialContext:pendingSession.initial?.data.context,
      initialDirty:pendingSession.initial?.dirty,
      status:document.getElementById('syncstatus').textContent,
      persisted:JSON.parse((await readPendingRecovery(account)).text).data.context
    })""")
    assert recovered['context'] == 'Mataró' and recovered['writes'] > 0, recovered
    assert page.evaluate("""async () => {
      const pending = JSON.parse((await readPendingRecovery(account)).text);
      return !pending.dirty && pending.revision === revision;
    }""")
    # Si falla la copia local, no se envía la revisión ni se pierde la anterior.
    assert page.evaluate("""async () => {
      const previous = await readPendingRecovery(account);
      const originalWrite = writePendingRecovery;
      const writes = window.fixtureWrites;
      writePendingRecovery = async () => { throw new DOMException('Cuota agotada','QuotaExceededError'); };
      try {
        s.context = 'Otro';
        dirty = true;
        await flush();
        return pendingBackupFailed && dirty && !busy && window.fixtureWrites === writes &&
          (await readPendingRecovery(account)).token === previous.token;
      } finally { writePendingRecovery = originalWrite; }
    }""")
    page.evaluate("flush()")
    page.wait_for_function("!dirty && !busy && !pendingBackupFailed && pendingSession.pendingWrites === 0")
    assert page.evaluate("s.context === 'Otro'")
    # Dos copias locales divergentes: abrir el diálogo y conservar las tres versiones.
    page.evaluate("""async () => {
      const current = await readPendingRecovery(account);
      const old = JSON.parse(current.text);
      old.dirty = true;
      old.data.context = 'Copia antigua';
      localStorage.setItem(KEY + '-pending-' + account, JSON.stringify(old));
      const next = JSON.parse(current.text);
      next.dirty = true;
      next.data.context = 'Copia nueva';
      await writePendingRecovery(account, JSON.stringify(next), current.token);
    }""")
    page.reload()
    page.evaluate("useIndexedPending = () => true")
    page.get_by_label('Correo electrónico').fill('pending@example.test')
    page.get_by_label('Contraseña', exact=True).fill('Cuenta de prueba')
    page.get_by_role('button', name='Entrar', exact=True).click()
    expect(page.locator('main')).to_be_visible()
    page.wait_for_function("ready && conflict && Boolean(localPendingConflict)")
    page.get_by_role('button', name='Resolver conflicto').click()
    expect(page.get_by_role('button', name='Exportar copia nueva')).to_be_visible()
    expect(page.get_by_role('button', name='Exportar copia anterior')).to_be_visible()
    page.get_by_role('button', name='Continuar con la nube').click()
    expect(page.locator('#syncstatus')).to_contain_text('Las tres versiones')
    assert page.evaluate("""async () => {
      const versions = await refreshPrimaryRecoveryVersions(account);
      const contexts = versions.filter(v => v.kind === 'local').map(v => v.data.context);
      const candidate = await readPendingRecoveryCandidates(account);
      return !conflict && !!pendingSession && !localPendingConflict &&
        contexts.includes('Copia antigua') && contexts.includes('Copia nueva') &&
        candidate.source === 'indexed' && !JSON.parse(candidate.indexedRecord.text).dirty &&
        s.context === 'Otro';
    }""")
    # Una segunda pestaña cambia la copia mientras la primera sigue abierta.
    page.evaluate("""async () => {
      const current = await readPendingRecovery(account);
      const other = JSON.parse(current.text);
      other.data.context = 'Otra pestaña';
      other.dirty = true;
      await writePendingRecovery(account, JSON.stringify(other), current.token);
      s.context = 'Esta sesión';
      queueSync();
    }""")
    page.wait_for_function("livePendingConflict && conflict && !busy && pendingSession.pendingWrites === 0")
    assert page.evaluate("""async () => {
      const record = JSON.parse((await readPendingRecovery(account)).text);
      return record.data.context === 'Otra pestaña' && s.context === 'Esta sesión' &&
        document.getElementById('app').inert;
    }""")
    page.get_by_role('button', name='Resolver conflicto').click()
    expect(page.get_by_role('button', name='Exportar cambios de esta sesión')).to_be_visible()
    # Si el archivo falla, se conserva la sesión abierta y no se autoriza recargar.
    assert page.evaluate("""async () => {
      const originalStore = storeVersions;
      storeVersions = async () => { throw Error('Fallo de archivo ficticio'); };
      try {
        await preserveLivePendingConflict();
        return false;
      } catch {
        return ready && conflict && livePendingConflict && dirty && !busy &&
          s.context === 'Esta sesión';
      } finally { storeVersions = originalStore; }
    }""")
    page.get_by_role('button', name='Conservar cambios y recargar').click()
    expect(page.get_by_role('button', name='Entrar', exact=True)).to_be_visible()
    login()
    page.wait_for_function("!dirty && !busy && !conflict && pendingSession.pendingWrites === 0")
    assert page.evaluate("""async () => {
      const versions = await refreshPrimaryRecoveryVersions(account);
      return s.context === 'Otra pestaña' &&
        versions.some(v => v.kind === 'local' && v.data.context === 'Esta sesión');
    }""")
    assert not errors, errors
    browser.close()
