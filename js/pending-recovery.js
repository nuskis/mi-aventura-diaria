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
      !record.token || typeof record.text !== 'string')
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
async function writePendingRecovery(owner, text, expectedToken) {
  if (typeof owner !== 'string' || !owner ||
      !(expectedToken === null || typeof expectedToken === 'string'))
    throw Error('Cuenta o revisión local inválida');
  const record = validatePendingRecoveryRecord({
    version: 1, token: globalThis.crypto.randomUUID(), text,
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
          store.put(record, owner);
        } catch (error) { failure = error; tx.abort(); }
      };
      tx.oncomplete = () => resolve(record.token);
      tx.onabort = () => reject(failure || tx.error || Error('Escritura cancelada'));
      tx.onerror = () => reject(failure || tx.error || Error('Error de escritura'));
    });
  } finally { db.close(); }
}
