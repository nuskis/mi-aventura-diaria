async () => {
  // Prototipo de migración: solo usa una base y claves de prueba independientes.
  const key = 'pilot-recovery-legacy';
  const original = Array.from({length: 11}, (_, i) => ({
    id: 'copy-' + i, kind: i < 7 ? 'daily' : 'previous',
    revision: 'revision-' + i, data: {tasks: [{name: 'Ficticia ' + i}]},
  }));
  localStorage.setItem(key, JSON.stringify(original));
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('pilot-recovery-test', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('versions');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const put = (owner, records, abort = false) => new Promise((resolve, reject) => {
    const tx = db.transaction('versions', 'readwrite');
    tx.oncomplete = () => resolve(true);
    tx.onabort = () => abort ? resolve(false) : reject(tx.error);
    tx.onerror = () => { if (!abort) reject(tx.error || Error('Error de transacción')); };
    tx.objectStore('versions').put(records, owner);
    if (abort) tx.abort();
  });
  const get = owner => new Promise((resolve, reject) => {
    const tx = db.transaction('versions', 'readonly');
    const req = tx.objectStore('versions').get(owner);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
  try {
    await put('pilot-a', JSON.parse(localStorage.getItem(key)));
    const copy = await get('pilot-a');
    if (JSON.stringify(copy) !== JSON.stringify(original)) throw Error('Copia distinta');
    await put('pilot-b', [{id: 'different'}]);
    const isolated = (await get('pilot-b'))[0].id === 'different' &&
      JSON.stringify(await get('pilot-a')) === JSON.stringify(original) &&
      (await get('unknown')) === undefined;
    const aborted = await put('pilot-a', [], true);
    const rollback = aborted === false && JSON.stringify(await get('pilot-a')) === JSON.stringify(original);
    return {copies: copy.length, isolated, rollback,
      legacyPreserved: localStorage.getItem(key) === JSON.stringify(original)};
  } finally {
    db.close();
    localStorage.removeItem(key);
    indexedDB.deleteDatabase('pilot-recovery-test');
  }
}