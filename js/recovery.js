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
