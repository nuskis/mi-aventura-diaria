from os import environ
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
origin = 'http://localhost:8765'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox']
    )
    context = browser.new_context()
    context.route(origin + '/**', lambda route: route.fulfill(
        body='<html><body></body></html>', content_type='text/html'))
    first, second = context.new_page(), context.new_page()
    for page in [first, second]:
        page.goto(origin)
        page.add_script_tag(path=root / 'js/state-validation.js')
        page.add_script_tag(path=root / 'js/pending-recovery.js')
    # Datos ficticios, incluidos estados mayores que la cuota habitual de localStorage.
    first.evaluate("""() => {
      window.sample = JSON.stringify({revision:null,dirty:true,data:{
        version:1,context:'Prueba',tasks:[],habits:[],goals:[],rewards:[],
        redemptions:[],logs:{},padding:'x'.repeat(6*1024*1024)
      }});
      localStorage.setItem('legacy-original','original');
    }""")
    assert first.evaluate("readPendingRecovery('ana')") is None
    token = first.evaluate("writePendingRecovery('ana', sample, null)")
    assert first.evaluate("""async token => {
      const record = await readPendingRecovery('ana');
      return record.token === token && record.text === sample;
    }""", token)
    assert second.evaluate("readPendingRecovery('otra')") is None
    # Dos pestañas con la misma revisión: solo una puede confirmar la escritura.
    assert first.evaluate("""async token => {
      const results = await Promise.allSettled([
        writePendingRecovery('ana', sample, token),
        writePendingRecovery('ana', sample, token)
      ]);
      return results.filter(r => r.status === 'fulfilled').length === 1;
    }""", token)
    assert second.evaluate("""async token => {
      try {
        const record = await readPendingRecovery('ana');
        await writePendingRecovery('ana', record.text, token);
        return false;
      } catch (e) { return e.message.includes('Otra pestaña'); }
    }""", token)
    assert first.evaluate("""async () => {
      const before = await readPendingRecovery('ana');
      try { await writePendingRecovery('ana','{}',before.token); return false; }
      catch { return (await readPendingRecovery('ana')).token === before.token; }
    }""")
    first.reload()
    first.add_script_tag(path=root / 'js/state-validation.js')
    first.add_script_tag(path=root / 'js/pending-recovery.js')
    assert first.evaluate("""async () =>
      (await readPendingRecovery('ana')).text.length > 6*1024*1024 &&
      localStorage.getItem('legacy-original') === 'original'""")
    # Migración de la copia antigua sin borrarla ni reactivar sus cambios ya incorporados.
    first.evaluate("""() => {
      window.KEY = 'mi-aventura-diaria-v1';
      window.legacy = JSON.stringify({revision:'2026-01-01',dirty:true,data:{
        version:1,context:'Original',tasks:[],habits:[],goals:[],rewards:[],
        redemptions:[],logs:{}
      }});
      localStorage.setItem(KEY + '-pending-migration', legacy);
    }""")
    assert first.evaluate("""async () => {
      const result = await importLegacyPendingRecovery('migration');
      return result.source === 'indexed' && result.indexedRecord.text === legacy &&
        result.indexedRecord.legacyDigest.length === 64 &&
        localStorage.getItem(KEY + '-pending-migration') === legacy;
    }""")
    assert first.evaluate("""async () => {
      const old = await readPendingRecovery('migration');
      const clean = JSON.parse(old.text);
      clean.dirty = false;
      clean.revision = '2026-01-02';
      await writePendingRecovery('migration', JSON.stringify(clean), old.token);
      return (await readPendingRecoveryCandidates('migration')).source === 'indexed';
    }""")
    # Una edición real de una versión antigua no se confunde con la copia original incorporada.
    assert first.evaluate("""async () => {
      const changed = JSON.parse(legacy);
      changed.data.context = 'Edición antigua nueva';
      localStorage.setItem(KEY + '-pending-migration', JSON.stringify(changed));
      return (await readPendingRecoveryCandidates('migration')).source === 'legacy';
    }""")
    assert first.evaluate("""async () => {
      const old = await readPendingRecovery('migration');
      const dirty = JSON.parse(old.text);
      dirty.dirty = true;
      dirty.data.context = 'Edición de IndexedDB';
      const token = await writePendingRecovery('migration', JSON.stringify(dirty), old.token);
      const result = await importLegacyPendingRecovery('migration');
      return result.source === 'conflict' && result.indexedRecord.token === token &&
        JSON.parse(result.legacyText).data.context === 'Edición antigua nueva' &&
        JSON.parse(result.indexedRecord.text).data.context === 'Edición de IndexedDB';
    }""")
    assert first.evaluate("""async () => {
      const before = await readPendingRecovery('migration');
      localStorage.setItem(KEY + '-pending-migration', '{invalid');
      try { await importLegacyPendingRecovery('migration'); return false; }
      catch { return (await readPendingRecovery('migration')).token === before.token &&
        localStorage.getItem(KEY + '-pending-migration') === '{invalid'; }
    }""")
    # Varias acciones seguidas se guardan en orden, sin perder la última.
    assert first.evaluate("""async () => {
      const session = await openPendingRecoverySession('queue');
      const snapshot = JSON.parse(legacy);
      const writes = [];
      for (const context of ['Primera', 'Segunda', 'Tercera']) {
        snapshot.data.context = context;
        writes.push(session.write(JSON.stringify(snapshot)));
      }
      if (session.pendingWrites !== 3) return false;
      await Promise.all(writes);
      await session.drain();
      return session.pendingWrites === 0 &&
        JSON.parse((await readPendingRecovery('queue')).text).data.context === 'Tercera';
    }""")
    # Una transacción fallida conserva la copia anterior y permite reintentar.
    assert first.evaluate("""async () => {
      const session = await openPendingRecoverySession('queue');
      const original = await readPendingRecovery('queue');
      const snapshot = JSON.parse(original.text);
      snapshot.data.context = 'Reintento';
      const originalWrite = writePendingRecovery;
      try {
        writePendingRecovery = async () => { throw new DOMException('Cuota agotada', 'QuotaExceededError'); };
        let rejected = false, drainRejected = false;
        try { await session.write(JSON.stringify(snapshot)); } catch { rejected = true; }
        try { await session.drain(); } catch { drainRejected = true; }
        if (!rejected || !drainRejected || session.blocked ||
            (await readPendingRecovery('queue')).token !== original.token) return false;
      } finally { writePendingRecovery = originalWrite; }
      await session.write(JSON.stringify(snapshot));
      await session.drain();
      return JSON.parse((await readPendingRecovery('queue')).text).data.context === 'Reintento';
    }""")
    # Dos sesiones de la misma cuenta no pueden sobrescribir cambios ajenos.
    assert first.evaluate("""async () => {
      const a = await openPendingRecoverySession('queue');
      const b = await openPendingRecoverySession('queue');
      const snapshot = JSON.parse(legacy);
      snapshot.data.context = 'Sesión A';
      await a.write(JSON.stringify(snapshot));
      snapshot.data.context = 'Sesión B';
      try { await b.write(JSON.stringify(snapshot)); return false; }
      catch { return b.blocked && JSON.parse((await readPendingRecovery('queue')).text).data.context === 'Sesión A'; }
    }""")
    # Un cliente antiguo puede escribir mientras está abierta la sesión nueva.
    assert first.evaluate("""async () => {
      const session = await openPendingRecoverySession('old-client');
      localStorage.setItem(KEY + '-pending-old-client', legacy);
      try { await session.write(legacy); return false; }
      catch { return session.blocked && await readPendingRecovery('old-client') === null &&
        localStorage.getItem(KEY + '-pending-old-client') === legacy; }
    }""")
    # No resolver dos cambios locales distintos sin conservar ambos y la nube.
    assert first.evaluate("""async () => {
      const owner = 'resolve-local';
      const original = JSON.parse(legacy);
      localStorage.setItem(KEY + '-pending-' + owner, legacy);
      await importLegacyPendingRecovery(owner);
      const old = await readPendingRecovery(owner);
      const indexed = JSON.parse(old.text);
      indexed.data.context = 'IndexedDB';
      await writePendingRecovery(owner, JSON.stringify(indexed), old.token);
      original.data.context = 'Cliente antiguo';
      localStorage.setItem(KEY + '-pending-' + owner, JSON.stringify(original));
      const expected = await readPendingRecoveryCandidates(owner);
      const cloud = {...original, dirty:false, revision:'2026-01-03',
        data:{...original.data,context:'Nube'}};
      const cloudText = JSON.stringify(cloud);
      let rejected = false;
      try {
        await resolvePendingRecoveryConflict(owner, expected, cloudText,
          async () => { throw Error('No se pudo conservar el historial'); });
      } catch { rejected = true; }
      if (!rejected || (await readPendingRecoveryCandidates(owner)).source !== 'conflict' ||
          (await readPendingRecovery(owner)).token !== expected.indexedRecord.token) return false;
      let saved;
      const result = await resolvePendingRecoveryConflict(owner, expected, cloudText,
        async (account, entries) => { saved = {account, entries}; });
      return result.source === 'indexed' && result.indexedRecord.text === cloudText &&
        result.legacyText === expected.legacyText && saved.account === owner &&
        saved.entries.map(e => e.data.context).join(',') === 'Cliente antiguo,IndexedDB,Nube';
    }""")
    # Repetir exactamente la misma copia no genera una escritura ni un token nuevo.
    assert first.evaluate("""async () => {
      const session = await openPendingRecoverySession('deduplicate');
      await session.write(legacy);
      const original = await readPendingRecovery('deduplicate');
      await Promise.all([session.write(legacy), session.write(legacy)]);
      const same = await readPendingRecovery('deduplicate');
      if (same.token !== original.token) return false;
      const changed = JSON.parse(legacy);
      changed.data.context = 'Cambio real';
      await session.write(JSON.stringify(changed));
      const next = await readPendingRecovery('deduplicate');
      if (next.token === same.token) return false;
      // Ni siquiera una copia idéntica puede ocultar un token ajeno.
      await writePendingRecovery('deduplicate', next.text, next.token);
      try { await session.write(next.text); return false; }
      catch { return session.blocked; }
    }""")
    browser.close()
