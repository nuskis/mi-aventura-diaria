// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/recovery-storage.js
'use strict';

// Réplica verificada: localStorage sigue siendo la fuente operativa.
// No se retiran originales ni se modifica la sincronización.
const recoveryMirrorDatabase = 'mi-aventura-recovery-v1';
const recoveryMirrorStatus = new Map();
const recoveryMirrorJobs = new Map();
const recoveryMirrorKnownVersions = new Set();
const recoveryOriginalBlocked = new Set();

function openRecoveryMirror() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(Error('IndexedDB no disponible')); return; }
    let blocked = false;
    const request = indexedDB.open(recoveryMirrorDatabase, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('archives'))
        request.result.createObjectStore('archives');
    };
    request.onerror = () => reject(request.error || Error('No se pudo abrir la base local'));
    request.onblocked = () => {
      blocked = true;
      reject(Error('Base local bloqueada por otra pestaña'));
    };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// El texto se conserva exactamente; los registros inválidos no se descartan.
function readLegacyRecoveryArchive(owner) {
  const versions = localStorage.getItem(KEY + '-versions-' + owner);
  const legacy = localStorage.getItem(KEY + '-recovery-' + owner);
  if (versions !== null) {
    const parsed = JSON.parse(versions);
    if (!Array.isArray(parsed) || parsed.some(entry => !entry || !valid(entry.data)))
      throw Error('Historial original incompatible');
  }
  if (legacy !== null) {
    const parsed = JSON.parse(legacy);
    if (parsed !== null && !valid(parsed.data)) throw Error('Copia original incompatible');
  }
  return { versions, legacy };
}

function readRecoveryMirror(db, owner) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archives', 'readonly');
    const req = tx.objectStore('archives').get(owner);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error || Error('Lectura cancelada'));
    tx.onerror = () => reject(tx.error || Error('Error de lectura'));
  });
}

function copyRecoveryArchive(db, owner) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archives', 'readwrite');
    const store = tx.objectStore('archives');
    const req = store.get(owner);
    let expected, failure;
    req.onsuccess = () => {
      try {
        // Leer dentro de la transacción evita utilizar capturas antiguas de otra pestaña.
        const source = readLegacyRecoveryArchive(owner);
        if (recoveryMirrorKnownVersions.has(owner) && source.versions === null)
          throw Error('Original ausente; se conserva la réplica');
        if (source.versions === null && source.legacy === null) {
          if (req.result) throw Error('Original ausente; se conserva la réplica');
          expected = undefined;
          return;
        }
        expected = {
          versions: source.versions ?? req.result?.versions ?? null,
          legacy: source.legacy ?? req.result?.legacy ?? null,
        };
        if (req.result?.versions !== expected.versions || req.result?.legacy !== expected.legacy)
          store.put(expected, owner);
      } catch (error) { failure = error; tx.abort(); }
    };
    tx.oncomplete = () => resolve(expected);
    tx.onabort = () => reject(failure || tx.error || Error('Copia cancelada'));
    tx.onerror = () => reject(failure || tx.error || Error('Error de escritura'));
  });
}

async function verifyRecoveryMirror(owner) {
  const db = await openRecoveryMirror();
  try {
    if (recoveryOriginalBlocked.has(owner)) throw Error('Original pendiente de recuperación');
    const expected = await copyRecoveryArchive(db, owner);
    const actual = await readRecoveryMirror(db, owner);
    if (JSON.stringify(expected) !== JSON.stringify(actual))
      throw Error('La réplica cambió durante la comprobación');
    if (actual?.versions != null) recoveryMirrorKnownVersions.add(owner);
    return expected ? 'verified' : 'empty';
  } finally { db.close(); }
}

function recoveryMirrorMessage(owner) {
  switch (recoveryMirrorStatus.get(owner)) {
    case 'verified': return 'Copia adicional en el navegador verificada. Se conservan las originales.';
    case 'empty': return 'Todavía no hay copias que replicar.';
    case 'failed': return '⚠️ No se ha podido verificar la copia adicional. Se conserva el sistema original.';
    default: return 'Comprobando la copia adicional del historial…';
  }
}

function setRecoveryMirrorStatus(owner, value) {
  recoveryMirrorStatus.set(owner, value);
  if (typeof account !== 'undefined' && account === owner) {
    const element = document.getElementById('recovery-mirror-status');
    if (element) element.textContent = recoveryMirrorMessage(owner);
  }
}

// Agrupa solicitudes concurrentes. Un fallo de la réplica nunca bloquea el original.
function scheduleRecoveryMirror(owner) {
  if (!owner) return Promise.resolve(false);
  const active = recoveryMirrorJobs.get(owner);
  if (active) { active.again = true; return active.promise; }
  const job = { again: false, promise: null };
  recoveryMirrorJobs.set(owner, job);
  job.promise = (async () => {
    do {
      job.again = false;
      try { setRecoveryMirrorStatus(owner, await verifyRecoveryMirror(owner)); }
      catch { setRecoveryMirrorStatus(owner, 'failed'); }
    } while (job.again);
    return recoveryMirrorStatus.get(owner) === 'verified';
  })().finally(() => recoveryMirrorJobs.delete(owner));
  return job.promise;
}


// Lee las copias sin tocar el original. Una réplica incompatible no se ofrece para restaurar.
function decodeRecoveryMirror(archive) {
  if (!archive) return [];
  const records = JSON.parse(archive.versions ?? '[]');
  if (!Array.isArray(records) || records.some(entry => !entry || typeof entry.id !== 'string' || !valid(entry.data)))
    throw Error('Historial adicional incompatible');
  const legacy = JSON.parse(archive.legacy ?? 'null');
  if (legacy !== null) {
    if (!valid(legacy.data)) throw Error('Copia adicional anterior incompatible');
    records.push({ ...legacy, id: 'legacy', kind: 'legacy' });
  }
  return records;
}

async function mirrorRecoveryVersions(owner) {
  const db = await openRecoveryMirror();
  try { return decodeRecoveryMirror(await readRecoveryMirror(db, owner)); }
  finally { db.close(); }
}

// Antes de crear una copia diaria, recupera un archivo desaparecido si existe una réplica.
// Solo repone claves ausentes; nunca sobrescribe una clave existente ni un archivo corrupto.
async function prepareRecoveryOriginal(owner) {
  if (!owner || !globalThis.indexedDB) return;
  const versionsKey = KEY + '-versions-' + owner;
  const legacyKey = KEY + '-recovery-' + owner;
  let db;
  try {
    if (localStorage.getItem(versionsKey) !== null) return;
    recoveryOriginalBlocked.add(owner);
    db = await openRecoveryMirror();
    const archive = await readRecoveryMirror(db, owner);
    decodeRecoveryMirror(archive);
    if (archive?.versions != null) {
      recoveryMirrorKnownVersions.add(owner);
      if (localStorage.getItem(versionsKey) === null)
        localStorage.setItem(versionsKey, archive.versions);
    }
    if (archive?.legacy != null && localStorage.getItem(legacyKey) === null)
      localStorage.setItem(legacyKey, archive.legacy);
    recoveryOriginalBlocked.delete(owner);
  } catch {
    // Si hay incertidumbre o falta de cuota, conserva la réplica y no crea un historial vacío.
    setRecoveryMirrorStatus(owner, 'failed');
  } finally { db?.close(); }
}

function assertRecoveryOriginalWritable(owner) {
  if (recoveryOriginalBlocked.has(owner) ||
      (recoveryMirrorKnownVersions.has(owner) && localStorage.getItem(KEY + '-versions-' + owner) === null))
    throw Error('El historial original no está disponible. Conserva la copia adicional antes de restaurar.');
}
;
// js/recovery-primary.js
'use strict';

// Base independiente: los clientes anteriores pueden seguir utilizando la réplica v1.
const primaryRecoveryDatabase = 'mi-aventura-recovery-primary-v1';
const primaryRecoveryModes = new Map();
const primaryRecoveryCache = new Map();
const primaryRecoveryMarker = owner => KEY + '-primary-history-' + owner;

function primaryRecoveryMode(owner) {
  return primaryRecoveryModes.get(owner);
}

function openPrimaryRecovery() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(Error('IndexedDB no disponible')); return; }
    let blocked = false;
    const req = indexedDB.open(primaryRecoveryDatabase, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('history');
    req.onerror = () => reject(req.error || Error('No se pudo abrir el historial'));
    req.onblocked = () => { blocked = true; reject(Error('Historial bloqueado')); };
    req.onsuccess = () => {
      const db = req.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// El orden de retención se calcula por fecha, no por el orden de importación.
function mergePrimaryRecoveryVersions(...groups) {
  const versions = new Map();
  for (const group of groups) for (const entry of group) {
    if (!entry || typeof entry.id !== 'string' || !valid(entry.data))
      throw Error('Copia de historial incompatible');
    const old = versions.get(entry.id);
    if (!old) { versions.set(entry.id, entry); continue; }
    if (entry.kind === 'daily' && old.kind === 'daily') {
      if (entry.revision && entry.revision === old.revision) continue;
      const a = Date.parse(entry.revision), b = Date.parse(old.revision);
      if (Number.isFinite(a) && Number.isFinite(b) ? a > b :
          String(entry.date || '') > String(old.date || ''))
        versions.set(entry.id, entry);
    } else if (JSON.stringify(old) !== JSON.stringify(entry)) {
      throw Error('Dos copias de seguridad tienen el mismo identificador');
    }
  }
  const ordered = [...versions.values()].sort((a,b) =>
    String(b.date || '').localeCompare(String(a.date || '')));
  return ordered.filter(e => e.kind === 'daily').slice(0, dailyVersions)
    .concat(ordered.filter(e => e.kind !== 'daily').slice(0, safetyVersions));
}

function validatePrimaryArchive(archive) {
  if (!archive || archive.version !== 1 || !Array.isArray(archive.versions) ||
      archive.versions.some(e => !e || typeof e.id !== 'string' || !valid(e.data)))
    throw Error('Historial principal incompatible');
  if (archive.legacy !== null && !valid(JSON.parse(archive.legacy)?.data))
    throw Error('Copia anterior incompatible');
  if (archive.retiredSource !== null) decodeRecoveryMirror({versions:archive.retiredSource,legacy:null});
  return archive;
}

function readPrimaryArchive(db, owner, existenceOnly = false) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('history', 'readonly');
    const store = tx.objectStore('history');
    const req = existenceOnly ? store.count(owner) : store.get(owner);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error || Error('Lectura cancelada'));
    tx.onerror = () => reject(tx.error || Error('Error de lectura'));
  });
}

// La mezcla conserva los objetos de la lectura actual si su revisión no cambia.
// Comparar solo dentro de la misma transacción, nunca entre lecturas de IndexedDB.
function unchangedPrimaryArchive(previous, result) {
  return previous && previous.legacy === result.legacy &&
    previous.retiredSource === result.retiredSource &&
    previous.versions.length === result.versions.length &&
    previous.versions.every((entry, index) => entry === result.versions[index]);
}

// Las escrituras de todas las pestañas nuevas se serializan dentro de IndexedDB.
function updatePrimaryArchive(db, owner, entries, seed, retire = false) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('history', 'readwrite');
    const store = tx.objectStore('history');
    const req = store.get(owner);
    let result, failure;
    req.onsuccess = () => {
      try {
        const previous = req.result ? validatePrimaryArchive(req.result) : null;
        let source;
        try { source = readLegacyRecoveryArchive(owner); }
        catch (error) {
          if (!previous || retire) throw error;
          source = {versions:null,legacy:null};
        }
        if (!previous && seed === undefined && source.versions === null)
          throw Error('No se pudo comprobar el historial anterior');
        const original = JSON.parse(source.versions ?? '[]');
        const initial = previous ? previous.versions : JSON.parse(seed?.versions ?? '[]');
        const legacy = source.legacy ?? previous?.legacy ?? seed?.legacy ?? null;
        result = validatePrimaryArchive({
          version: 1,
          versions: mergePrimaryRecoveryVersions(initial, original, entries),
          legacy: legacy === 'null' ? null : legacy,
          retiredSource: previous?.retiredSource ?? null,
        });
        if (retire) {
          if (source.versions === null) throw Error('No hay archivo antiguo para liberar');
          if (result.retiredSource !== null && result.retiredSource !== source.versions)
            throw Error('Hay otro archivo antiguo; consérvalo y actualiza las demás pestañas');
          // Conserva una copia exacta del archivo antes de liberar la clave antigua.
          result.retiredSource = source.versions;
        }
        if (!unchangedPrimaryArchive(previous, result)) store.put(result, owner);
      } catch (error) { failure = error; tx.abort(); }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure || tx.error || Error('Escritura cancelada'));
    tx.onerror = () => reject(failure || tx.error || Error('Error de escritura'));
  });
}

function primaryArchiveRecords(archive) {
  const records = archive.versions.slice();
  if (archive.legacy !== null)
    records.push({...JSON.parse(archive.legacy), id:'legacy',kind:'legacy'});
  return records;
}

async function initializePrimaryRecovery(owner) {
  let db, oldDb, seed, migrated = false, existing = false;
  try {
    migrated = localStorage.getItem(primaryRecoveryMarker(owner)) === '1';
    if (!globalThis.indexedDB) {
      if (migrated) primaryRecoveryModes.set(owner,'blocked');
      return;
    }
    try {
      oldDb = await openRecoveryMirror();
      seed = await readRecoveryMirror(oldDb, owner) ?? null;
      decodeRecoveryMirror(seed);
    } catch { seed = undefined; }
    finally { oldDb?.close(); }
    db = await openPrimaryRecovery();
    existing = Boolean(await readPrimaryArchive(db,owner,true));
    if (migrated && !existing) throw Error('Falta el historial principal');
    const archive = await updatePrimaryArchive(db,owner,[],seed);
    const confirmed = await readPrimaryArchive(db,owner);
    validatePrimaryArchive(confirmed);
    // Si otra pestaña avanzó el archivo, se conserva su revisión más reciente.
    primaryRecoveryCache.set(owner, confirmed);
    primaryRecoveryModes.set(owner,'primary');
    try { localStorage.setItem(primaryRecoveryMarker(owner),'1'); }
    catch { /* No se libera el original sin poder guardar el marcador. */ }
  } catch {
    primaryRecoveryModes.set(owner, migrated || existing ? 'blocked' : 'legacy');
  } finally { db?.close(); }
}

function cachedPrimaryRecoveryVersions(owner) {
  const archive = primaryRecoveryCache.get(owner);
  return archive ? primaryArchiveRecords(archive) : [];
}

async function persistPrimaryRecoveryVersions(owner, entries) {
  // Captura los datos antes de cualquier espera, incluso si cambia la sesión.
  const date = new Date().toISOString();
  const prepared = JSON.parse(JSON.stringify(entries)).map(entry => ({
    ...entry, id: entry.kind === 'daily' ? 'daily:' + day() : uid(), date,
  })).reverse();
  const db = await openPrimaryRecovery();
  try {
    const archive = await updatePrimaryArchive(db,owner,prepared,undefined);
    primaryRecoveryCache.set(owner,archive);
  } finally { db.close(); }
}

async function refreshPrimaryRecoveryVersions(owner) {
  const db = await openPrimaryRecovery();
  try {
    const archive = await updatePrimaryArchive(db,owner,[],undefined);
    primaryRecoveryCache.set(owner,archive);
    return primaryArchiveRecords(archive);
  } finally { db.close(); }
}

async function retirePrimaryRecoveryOriginal(owner) {
  if (primaryRecoveryMode(owner) !== 'primary' ||
      localStorage.getItem(primaryRecoveryMarker(owner)) !== '1')
    throw Error('El nuevo historial todavía no está verificado');
  const db = await openPrimaryRecovery();
  try {
    const saved = await updatePrimaryArchive(db,owner,[],undefined,true);
    const actual = validatePrimaryArchive(await readPrimaryArchive(db,owner));
    const key = KEY + '-versions-' + owner;
    if (actual.retiredSource !== saved.retiredSource ||
        localStorage.getItem(key) !== saved.retiredSource)
      throw Error('El archivo antiguo cambió. No se ha retirado');
    localStorage.removeItem(key);
    primaryRecoveryCache.set(owner,actual);
    return true;
  } finally { db.close(); }
}

function primaryRecoveryNotice(owner) {
  if (primaryRecoveryMode(owner) === 'blocked')
    return '⚠️ No se ha podido abrir el historial de IndexedDB. No se sobrescribirán las copias.';
  return 'Historial guardado en IndexedDB. La copia pendiente de sincronización conserva su sistema actual.';
}

// El archivo retirado sigue siendo consultable aunque sus copias ya hayan caducado
// en el historial principal. No se mezcla ni sustituye automáticamente el estado.
async function previousPrimaryRecoveryVersions(owner) {
  const db = await openPrimaryRecovery();
  try {
    const archive = validatePrimaryArchive(await readPrimaryArchive(db,owner));
    if (archive.retiredSource !== null)
      return decodeRecoveryMirror({versions:archive.retiredSource,legacy:archive.legacy});
    try {
      const source = readLegacyRecoveryArchive(owner);
      if (source.versions !== null || source.legacy !== null)
        return decodeRecoveryMirror(source);
    } catch { /* El original dañado se conserva y se intenta leer la réplica anterior. */ }
    const previous = await mirrorRecoveryVersions(owner);
    return previous.length ? previous : decodeRecoveryMirror({versions:null,legacy:archive.legacy});
  } finally { db.close(); }
}
;
// js/recovery.js
'use strict';

const dailyVersions = 7;
const safetyVersions = 4;
const recoveryLabels = {
  daily: 'Copia diaria',
  previous: 'Antes de restaurar',
  local: 'Cambios locales en conflicto',
  remote: 'Versión de la nube en conflicto',
  legacy: 'Antes de importar',
};

function listVersions(owner) {
  if (!owner) return [];
  const records = JSON.parse(localStorage.getItem(KEY + '-versions-' + owner) || '[]');
  if (!Array.isArray(records)) throw Error('Historial incompatible');
  if (records.some(entry => !entry || !valid(entry.data))) throw Error('Historial incompatible');
  return records;
}

// Conserva la última revisión confirmada de cada día y las copias de seguridad
// creadas al importar, restaurar o resolver un conflicto.
function storeVersions(owner, entries) {
  if (!owner || entries.some(({ data }) => !valid(data))) throw Error('Copia incompatible');
  const mode = typeof primaryRecoveryMode === 'function' ? primaryRecoveryMode(owner) : null;
  if (mode === 'primary') return persistPrimaryRecoveryVersions(owner, entries);
  if (mode === 'blocked') throw Error('No se pudo abrir el historial principal');
  if (typeof assertRecoveryOriginalWritable === 'function') assertRecoveryOriginalWritable(owner);
  const current = listVersions(owner);
  let changed = false;
  for (const entry of entries) {
    const id = entry.kind === 'daily' ? 'daily:' + day() : uid();
    const previous = current.findIndex((version) => version.id === id);
    if (entry.kind === 'daily' && previous >= 0) {
      const existing = current[previous];
      // Una revisión confirmada identifica un estado; no repetir la escritura al iniciar sesión.
      if (entry.revision && existing.revision === entry.revision) continue;
      const older = Date.parse(entry.revision), newer = Date.parse(existing.revision);
      if (Number.isFinite(older) && Number.isFinite(newer) && older < newer) continue;
    }
    if (previous >= 0) current.splice(previous, 1);
    current.unshift({ id, date: new Date().toISOString(), ...entry });
    changed = true;
  }
  if (!changed) return;
  const retained = current.filter((entry) => entry.kind === 'daily').slice(0, dailyVersions)
    .concat(current.filter((entry) => entry.kind !== 'daily').slice(0, safetyVersions));
  localStorage.setItem(KEY + '-versions-' + owner, JSON.stringify(retained));
  if (typeof scheduleRecoveryMirror === 'function') scheduleRecoveryMirror(owner);
}

function recoveryVersions(owner) {
  const mode = typeof primaryRecoveryMode === 'function' ? primaryRecoveryMode(owner) : null;
  if (mode === 'primary') return cachedPrimaryRecoveryVersions(owner);
  const versions = listVersions(owner);
  const old = JSON.parse(localStorage.getItem(KEY + '-recovery-' + owner) || 'null');
  if (old && valid(old.data)) versions.push({ id: 'legacy', kind: 'legacy', ...old });
  return versions;
}

let visibleRecoverySelection = null;

function recoveryPanel() {
  let records;
  try {
    records = recoveryVersions(account);
    visibleRecoverySelection = { owner: account, records };
  } catch {
    visibleRecoverySelection = null;
    return '<p>⚠️ No se pudo leer el historial local.</p>' + recoveryMirrorButton();
  }
  const mode = typeof primaryRecoveryMode === 'function' ? primaryRecoveryMode(account) : null;
  const notice = mode === 'primary' || mode === 'blocked' ? primaryRecoveryNotice(account) :
    typeof recoveryMirrorMessage === 'function' ? recoveryMirrorMessage(account) : '⚠️ Copia adicional no disponible.';
  let canRetire = false;
  try { canRetire = mode === 'primary' && localStorage.getItem(KEY + '-versions-' + account) !== null; } catch {}
  return '<details class="fold" id="recovery-history"><summary>Historial y recuperación</summary><div class="fold-body">' +
    '<p>Se guardan hasta siete días con sincronización confirmada y cuatro copias de seguridad en este navegador. Las copias locales incluyen tus datos privados sin cifrar.</p>' +
    '<small id="recovery-mirror-status">' + esc(notice) + '</small>' + recoveryMirrorButton() +
    (canRetire ? '<div class="actions"><button data-action="retire-history">Liberar espacio del historial antiguo</button></div>' : '') +
    '<div id="recovery-history-rows">' + recoveryHistoryRows(records) + '</div>' +
    '</div></details>';
}

function recoveryDialog(id, content) {
  let dialog = document.getElementById(id);
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = id;
    document.body.append(dialog);
  }
  dialog.innerHTML = content;
  if (!dialog.open) dialog.showModal();
  return dialog;
}

function openSyncConflict() {
  if (livePendingConflict) {
    recoveryDialog('sync-conflict', '<h2>⚠️ Conflicto entre pestañas</h2>' +
      '<p>Otra pestaña ha cambiado la copia pendiente. Conserva los cambios de esta sesión en el historial antes de recargar. No se sobrescribirá ninguna otra copia.</p>' +
      '<div class="actions"><button data-action="conflict-export">Exportar cambios de esta sesión</button>' +
      '<button data-action="conflict-preserve-session">Conservar cambios y recargar</button></div>' +
      '<form method="dialog"><button>Cerrar</button></form>');
    return;
  }
  const multiple = Boolean(localPendingConflict);
  recoveryDialog('sync-conflict', '<h2>⚠️ Conflicto de sincronización</h2>' +
    (multiple ? '<p>Hay dos copias locales diferentes. Puedes exportar cada una cifrada. Si continúas con la nube, se conservarán las tres versiones en el historial.</p>' :
      '<p>Otro dispositivo guardó cambios. Puedes descargar tus cambios locales cifrados. Si continúas con la nube, ambas versiones quedarán en el historial de este navegador.</p>') +
    '<div class="actions"><button data-action="conflict-export">' + (multiple ? 'Exportar copia nueva' : 'Exportar cambios locales') + '</button>' +
    (multiple ? '<button data-action="conflict-export-legacy">Exportar copia anterior</button>' : '') +
    '<button data-action="conflict-cloud">Continuar con la nube</button></div>' +
    '<form method="dialog"><button>Cerrar</button></form>');
}

function backupPassword(repeat) {
  return new Promise((resolve) => {
    const dialog = recoveryDialog('backup-password',
      '<form method="dialog"><h2>Contraseña de la copia cifrada</h2>' +
      '<label>Contraseña<input name="password" type="password" required ' +
      (repeat ? 'minlength="12"' : '') + ' autocomplete="' +
      (repeat ? 'new-password' : 'off') + '"></label>' +
      (repeat ? '<label>Repetir contraseña<input name="repeat" type="password" required autocomplete="new-password"></label>' : '') +
      '<div class="actions"><button type="button" value="cancel">Cancelar</button>' +
      '<button class="primary" value="accept">Continuar</button></div></form>');
    dialog.returnValue = '';
    const form = dialog.querySelector('form');
    const password = form.elements.password;
    form.querySelector('[value="cancel"]').onclick = () => dialog.close();
    if (repeat) {
      const confirmation = form.elements.repeat;
      form.oninput = () => confirmation.setCustomValidity(
        confirmation.value === password.value ? '' : 'Las contraseñas no coinciden.'
      );
    }
    dialog.addEventListener('close', () => {
      const result = dialog.returnValue === 'accept' ? password.value : null;
      form.reset();
      resolve(result);
    }, { once: true });
  });
}

// Comprobar el archivo descargado sin modificar estado, historial ni revisión.
async function verifyPortableBackup(file) {
  const generation=sessionGeneration;
  const envelope=JSON.parse(await file.text());
  if(envelope?.format!=='adventure-encrypted')throw Error('Selecciona una copia cifrada de la aventura');
  if(generation!==sessionGeneration)throw Error('La sesión ha cambiado');
  const password=await backupPassword(false);
  if(!password)return false;
  const snapshot=await decryptAdventureBackup(envelope,password);
  if(generation!==sessionGeneration)throw Error('La sesión ha cambiado');
  if(!valid(snapshot))throw Error('Datos incompatibles');
  alert('Copia cifrada comprobada correctamente. Los datos actuales no se han modificado. Si incluye Dinero cifrado, conserva también su frase independiente.');
  return true;
}

async function exportEncryptedVersion(data) {
  // Captura la versión antes de abrir el diálogo y antes de derivar la clave.
  const snapshot = JSON.parse(JSON.stringify(data));
  const password = await backupPassword(true);
  if (!password) return;
  const envelope = await encryptAdventureBackup(snapshot, password);
  downloadRecoveryFile(envelope, 'mi-aventura-cifrada-' + day() + '.json');
}

function downloadRecoveryFile(envelope, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(envelope)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


let mirrorRecoverySelection = null;

function recoveryMirrorButton() {
  return typeof mirrorRecoveryVersions === 'function'
    ? '<div class="actions"><button data-action="mirror-history">' +
      (typeof primaryRecoveryMode === 'function' && primaryRecoveryMode(account) === 'primary' ? 'Ver archivo anterior' : 'Ver copia adicional') + '</button></div>' : '';
}

async function openMirrorRecoveryHistory() {
  const owner = account;
  const generation = sessionGeneration;
  if (!ready || !owner) return;
  const records = typeof primaryRecoveryMode === 'function' && primaryRecoveryMode(owner) === 'primary'
    ? await previousPrimaryRecoveryVersions(owner) : await mirrorRecoveryVersions(owner);
  if (!ready || account !== owner || generation !== sessionGeneration) return;
  mirrorRecoverySelection = { owner, generation, records };
  recoveryDialog('mirror-recovery-dialog', '<h2>Copia anterior del navegador</h2>' +
    '<p>Se lee desde IndexedDB. Restaurar conserva primero el estado actual y requiere una sincronización sin conflictos.</p>' +
    (records.length ? records.map((entry, index) =>
      '<div class="row"><div class="grow">' + esc(recoveryLabels[entry.kind] || 'Copia anterior') +
      (entry.date ? '<br><small>' + esc(dateTimeText(entry.date)) + '</small>' : '') +
      '</div><div class="actions"><button data-action="mirror-export" data-id="' + index +
      '">Exportar cifrada</button><button data-action="mirror-restore" data-id="' + index +
      '">Restaurar</button></div></div>').join('') : '<p>Todavía no hay copias adicionales.</p>') +
    '<form method="dialog"><button>Cerrar</button></form>')
    .addEventListener('close', () => { mirrorRecoverySelection = null; }, { once: true });
}

function selectedMirrorRecoveryVersion(id) {
  const selected = mirrorRecoverySelection;
  if (!ready || !selected || selected.owner !== account || selected.generation !== sessionGeneration ||
      !document.getElementById('mirror-recovery-dialog')?.open)
    throw Error('La selección ya no está disponible');
  const entry = selected.records[Number(id)];
  if (!entry || !valid(entry.data)) throw Error('Copia incompatible');
  return entry.data;
}

function selectedVisibleRecoveryVersion(id) {
  if (!ready || visibleRecoverySelection?.owner !== account) throw Error('La selección ya no está disponible');
  const entry = visibleRecoverySelection.records.find(record => record.id === id);
  if (!entry || !valid(entry.data)) throw Error('Copia incompatible');
  return entry.data;
}

// Actualiza las filas al abrir el historial, sin reconstruir el resto de Ajustes.
function recoveryHistoryRows(records) {
  return (records.length ? records.map((entry) =>
      '<div class="row"><div class="grow">' + esc(recoveryLabels[entry.kind] || 'Copia anterior') +
      (entry.date ? '<br><small>' + esc(dateTimeText(entry.date)) + '</small>' : '') +
      '</div><div class="actions"><button data-action="version-export" data-id="' + esc(entry.id) +
      '">Exportar cifrada</button><button data-action="version-restore" data-id="' + esc(entry.id) +
      '">Restaurar</button></div></div>').join('') : '<p>Todavía no hay versiones guardadas.</p>');
}

if (typeof document !== 'undefined') document.addEventListener('toggle', async event => {
  const panel = event.target;
  if (panel.id !== 'recovery-history' || !panel.open ||
      typeof primaryRecoveryMode !== 'function' || primaryRecoveryMode(account) !== 'primary') return;
  const owner = account, generation = sessionGeneration;
  try {
    const records = await refreshPrimaryRecoveryVersions(owner);
    if (!ready || owner !== account || generation !== sessionGeneration ||
        document.getElementById('recovery-history') !== panel || !panel.open) return;
    const rows = document.getElementById('recovery-history-rows');
    if (!rows) return;
    visibleRecoverySelection = {owner, records};
    rows.innerHTML = recoveryHistoryRows(records);
  } catch {
    const notice = document.getElementById('recovery-mirror-status');
    if (owner === account && generation === sessionGeneration && notice)
      notice.textContent = '⚠️ No se ha podido actualizar el historial. Se conservan las copias.';
  }
}, true);
