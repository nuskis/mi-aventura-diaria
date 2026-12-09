'use strict';

// Almacén independiente de la copia pendiente, todavía sin activar en sincronización.
const pendingRecoveryDatabase = 'mi-aventura-pending-v1';

function openPendingRecovery() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(Error('IndexedDB no disponible')); return; }
    let blocked = false;
    const request = indexedDB.open(pendingRecoveryDatabase, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('pending');
    request.onerror = () => reject(request.error || Error('No se pudo abrir la copia pendiente'));
    request.onblocked = () => { blocked = true; reject(Error('Copia pendiente bloqueada')); };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

function validatePendingRecoveryRecord(record) {
  if (!record || record.version !== 1 || typeof record.token !== 'string' ||
      !record.token || typeof record.text !== 'string' ||
      (record.legacyDigest !== undefined && !/^[a-f0-9]{64}$/.test(record.legacyDigest)))
    throw Error('Copia pendiente incompatible');
  const pending = JSON.parse(record.text);
  if (!pending || typeof pending.dirty !== 'boolean' ||
      !(pending.revision === null || typeof pending.revision === 'string') ||
      !valid(pending.data))
    throw Error('Datos pendientes incompatibles');
  return record;
}

async function readPendingRecovery(owner) {
  if (typeof owner !== 'string' || !owner) throw Error('Cuenta inválida');
  const db = await openPendingRecovery();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('pending', 'readonly');
      const request = tx.objectStore('pending').get(owner);
      tx.oncomplete = () => {
        try {
          resolve(request.result === undefined ? null : validatePendingRecoveryRecord(request.result));
        } catch (error) { reject(error); }
      };
      tx.onabort = () => reject(tx.error || Error('Lectura cancelada'));
      tx.onerror = () => reject(tx.error || Error('Error de lectura'));
    });
  } finally { db.close(); }
}

// La comparación y la escritura son atómicas entre pestañas; nunca se elige una copia por fecha.
async function writePendingRecovery(owner, text, expectedToken, legacyDigest = undefined) {
  if (typeof owner !== 'string' || !owner ||
      !(expectedToken === null || typeof expectedToken === 'string'))
    throw Error('Cuenta o revisión local inválida');
  const record = validatePendingRecoveryRecord({
    version: 1, token: globalThis.crypto.randomUUID(), text,
    ...(legacyDigest === undefined ? {} : { legacyDigest }),
  });
  const db = await openPendingRecovery();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('pending', 'readwrite');
      const store = tx.objectStore('pending');
      const request = store.get(owner);
      let failure;
      request.onsuccess = () => {
        try {
          const previous = request.result === undefined ? null : validatePendingRecoveryRecord(request.result);
          if ((previous?.token ?? null) !== expectedToken)
            throw Error('Otra pestaña ha cambiado la copia pendiente');
          if (record.legacyDigest === undefined && previous?.legacyDigest !== undefined)
            record.legacyDigest = previous.legacyDigest;
          store.put(record, owner);
        } catch (error) { failure = error; tx.abort(); }
      };
      tx.oncomplete = () => resolve(record.token);
      tx.onabort = () => reject(failure || tx.error || Error('Escritura cancelada'));
      tx.onerror = () => reject(failure || tx.error || Error('Error de escritura'));
    });
  } finally { db.close(); }
}


// La huella identifica exactamente la copia anterior ya incorporada; no indica antigüedad.
async function pendingLegacyDigest(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function decodeLegacyPending(text) {
  if (text === null) return null;
  return JSON.parse(validatePendingRecoveryRecord({version: 1, token: 'legacy', text}).text);
}

// Una copia antigua sin cambios no puede reactivar una revisión ya incorporada.
// Las dos copias pendientes distintas se preservan hasta resolver el conflicto.
function choosePendingRecovery(legacyText, legacyDigest, indexedRecord) {
  const legacy = decodeLegacyPending(legacyText);
  const indexed = indexedRecord ? JSON.parse(validatePendingRecoveryRecord(indexedRecord).text) : null;
  if (!legacy) return indexed ? 'indexed' : 'empty';
  if (!indexed) return 'legacy';
  if (legacyText === indexedRecord.text || (legacyDigest && legacyDigest === indexedRecord.legacyDigest))
    return 'indexed';
  if (legacy.dirty && indexed.dirty) return 'conflict';
  if (legacy.dirty) return 'legacy';
  return 'indexed';
}

async function readPendingRecoveryCandidates(owner) {
  if (typeof owner !== 'string' || !owner) throw Error('Cuenta inválida');
  const key = KEY + '-pending-' + owner;
  const legacyText = localStorage.getItem(key);
  const legacyDigest = legacyText === null ? null : await pendingLegacyDigest(legacyText);
  const indexedRecord = await readPendingRecovery(owner);
  if (localStorage.getItem(key) !== legacyText)
    throw Error('Otra pestaña ha cambiado la copia anterior');
  return {
    source: choosePendingRecovery(legacyText, legacyDigest, indexedRecord),
    legacyText, legacyDigest, indexedRecord,
  };
}

// No retirar ni modificar la copia original, incluso después de verificar la réplica.
async function importLegacyPendingRecovery(owner) {
  const candidates = await readPendingRecoveryCandidates(owner);
  if (candidates.source !== 'legacy') return candidates;
  const key = KEY + '-pending-' + owner;
  if (localStorage.getItem(key) !== candidates.legacyText)
    throw Error('Otra pestaña ha cambiado la copia anterior');
  const token = await writePendingRecovery(owner, candidates.legacyText,
    candidates.indexedRecord?.token ?? null, candidates.legacyDigest);
  const verified = await readPendingRecoveryCandidates(owner);
  if (verified.indexedRecord?.token !== token ||
      verified.legacyText !== candidates.legacyText || verified.source !== 'indexed')
    throw Error('No se pudo verificar la incorporación de la copia anterior');
  return verified;
}
