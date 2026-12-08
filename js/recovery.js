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

// Primera fase: réplica adicional, sin retirar las copias originales ni cambiar su lectura.
const recoveryMirrorJobs = new Map();
const recoveryMirrorStates = new Map();
function openRecoveryMirror() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(KEY + '-recovery-mirror', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('accounts');
    let blocked = false;
    request.onblocked = () => { blocked = true; reject(Error('Almacenamiento adicional bloqueado')); };
    request.onerror = () => reject(request.error || Error('No se pudo abrir IndexedDB'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close();
      else resolve(db);
    };
  });
}
function validateMirrorSource(raw, history) {
  const value = JSON.parse(raw);
  if (history ? !Array.isArray(value) || value.some(entry => !entry || !valid(entry.data))
    : !value || !valid(value.data)) throw Error('Copia original incompatible');
}
// Lee el original dentro de la transacción para que una réplica tardía no use
// una instantánea capturada antes de otra escritura en esta u otra pestaña.
async function mirrorRecoveryVersions(owner) {
  if (!owner || typeof indexedDB === 'undefined') return false;
  const db = await openRecoveryMirror();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('accounts', 'readwrite');
      const store = tx.objectStore('accounts');
      const request = store.get(owner);
      let verified = false, failure;
      tx.oncomplete = () => resolve(verified);
      tx.onabort = () => reject(failure || tx.error || Error('Réplica cancelada'));
      tx.onerror = () => reject(tx.error || Error('Error de almacenamiento adicional'));
      request.onsuccess = () => {
        try {
          const previous = request.result || {};
          const next = { ...previous };
          for (const [field, suffix] of [['history', '-versions-'], ['legacy', '-recovery-']]) {
            const raw = localStorage.getItem(KEY + suffix + owner);
            // Una ausencia del original nunca borra una réplica existente.
            if (raw === null || raw === previous[field]) continue;
            validateMirrorSource(raw, field === 'history');
            next[field] = raw;
          }
          if (next.history === previous.history && next.legacy === previous.legacy) {
            verified = !!(previous.history || previous.legacy);
            return;
          }
          next.verifiedAt = new Date().toISOString();
          store.put(next, owner);
          const check = store.get(owner);
          check.onsuccess = () => {
            if (check.result?.history !== next.history || check.result?.legacy !== next.legacy) {
              failure = Error('La verificación de la réplica no coincide');
              tx.abort();
            } else verified = true;
          };
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  } finally { db.close(); }
}
async function readRecoveryMirror(owner) {
  if (!owner || typeof indexedDB === 'undefined') return undefined;
  const db = await openRecoveryMirror();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('accounts', 'readonly');
      const request = tx.objectStore('accounts').get(owner);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || Error('Lectura cancelada'));
      tx.onerror = () => reject(tx.error || Error('No se pudo leer la réplica'));
    });
  } finally { db.close(); }
}
function queueRecoveryMirror(owner) {
  if (!owner || typeof indexedDB === 'undefined') return;
  const current = recoveryMirrorJobs.get(owner);
  if (current) { current.again = true; return; }
  const job = { again: false };
  recoveryMirrorJobs.set(owner, job);
  const run = async () => {
    do {
      job.again = false;
      try {
        recoveryMirrorStates.set(owner, await mirrorRecoveryVersions(owner) ? 'verified' : 'empty');
      } catch {
        recoveryMirrorStates.set(owner, 'failed');
      }
    } while (job.again);
    recoveryMirrorJobs.delete(owner);
  };
  run();
}

function listVersions(owner) {
  if (!owner) return [];
  const records = JSON.parse(localStorage.getItem(KEY + '-versions-' + owner) || '[]');
  if (!Array.isArray(records)) throw Error('Historial incompatible');
  return records.filter((entry) => entry && valid(entry.data));
}

// Conserva la última revisión confirmada de cada día y las copias de seguridad
// creadas al importar, restaurar o resolver un conflicto.
function storeVersions(owner, entries) {
  if (!owner || entries.some(({ data }) => !valid(data))) throw Error('Copia incompatible');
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
  queueRecoveryMirror(owner);
}

function recoveryVersions(owner) {
  const versions = listVersions(owner);
  const old = JSON.parse(localStorage.getItem(KEY + '-recovery-' + owner) || 'null');
  if (old && valid(old.data)) versions.push({ id: 'legacy', kind: 'legacy', ...old });
  return versions;
}

function recoveryPanel() {
  let records;
  try {
    records = recoveryVersions(account);
  } catch {
    return '<p>⚠️ No se pudo leer el historial local.</p>';
  }
  return '<details class="fold"><summary>Historial y recuperación</summary><div class="fold-body">' +
    '<p>Se guardan hasta siete días con sincronización confirmada y cuatro copias de seguridad en este navegador. Las copias locales incluyen tus datos privados sin cifrar.</p>' +
    (recoveryMirrorStates.get(account) === 'verified' ? '<small>Copia adicional local verificada (IndexedDB).</small>' :
      recoveryMirrorStates.get(account) === 'failed' ? '<small>⚠️ No se pudo actualizar la copia adicional. Se conserva el almacenamiento original.</small>' : '') +
    (records.length ? records.map((entry) =>
      '<div class="row"><div class="grow">' + esc(recoveryLabels[entry.kind] || 'Copia anterior') +
      (entry.date ? '<br><small>' + esc(dateTimeText(entry.date)) + '</small>' : '') +
      '</div><div class="actions"><button data-action="version-export" data-id="' + esc(entry.id) +
      '">Exportar cifrada</button><button data-action="version-restore" data-id="' + esc(entry.id) +
      '">Restaurar</button></div></div>').join('') : '<p>Todavía no hay versiones guardadas.</p>') +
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
  recoveryDialog('sync-conflict', '<h2>⚠️ Conflicto de sincronización</h2>' +
    '<p>Otro dispositivo guardó cambios. Puedes descargar tus cambios locales cifrados. ' +
    'Si continúas con la nube, ambas versiones quedarán en el historial de este navegador.</p>' +
    '<div class="actions"><button data-action="conflict-export">Exportar cambios locales</button>' +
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
