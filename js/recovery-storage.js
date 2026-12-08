'use strict';

// Réplica verificada: localStorage sigue siendo la fuente operativa.
// No se retiran originales ni se modifica la sincronización.
const recoveryMirrorDatabase = 'mi-aventura-recovery-v1';
const recoveryMirrorStatus = new Map();
const recoveryMirrorJobs = new Map();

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
    const expected = await copyRecoveryArchive(db, owner);
    const actual = await readRecoveryMirror(db, owner);
    if (JSON.stringify(expected) !== JSON.stringify(actual))
      throw Error('La réplica cambió durante la comprobación');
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
