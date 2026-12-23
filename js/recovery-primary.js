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
