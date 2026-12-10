'use strict';
const client = window.supabase?.createClient(
  'https://vosnnuanbyimgvblngqb.supabase.co',
  'sb_publishable_j4jFwnide7qg-sAVK6QwyA_FmZHHqc6'
);

// ===== AUTENTICACIÓN Y SINCRONIZACIÓN
// Gestiona sesión, copia local, revisiones y conflictos con el almacenamiento remoto.
let account = null,
  revision = null,
  dirty = false,
  busy = false,
  conflict = false,
  ready = false,
  conflictedLocal = null,
  sessionGeneration = 0,
  changeGeneration = 0,
  pendingBackupFailed = false,
  pendingSession = null,
  localPendingConflict = null,
  livePendingConflict = false,
  pendingBackupAttempt = 0,
  offlineNotice = false;
// El almacenamiento nuevo es la ruta principal; la anterior se conserva para compatibilidad de pruebas.
const pendingIndexedEnabled = true;
function useIndexedPending() { return pendingIndexedEnabled; }
const main = document.querySelector('main'),
  auth = $('authbox'),
  msg = $('authmsg');
function status(t, retry = false) {
  $('syncstatus').textContent = t + (pendingBackupFailed ? ' · ⚠️ No se pudo guardar la copia local pendiente.' : '');
  $('retrySync').hidden = !retry && !conflict && !(pendingSession && pendingBackupFailed);
  $('retrySync').textContent = conflict ? 'Resolver conflicto' : 'Reintentar';
}
function backup() {
  if (pendingSession) {
    const session = pendingSession, generation = sessionGeneration, attempt = ++pendingBackupAttempt;
    let write;
    try { write = session.write(JSON.stringify({ data: s, revision, dirty })); }
    catch (error) { write = Promise.reject(error); }
    return Promise.resolve(write)
      .then(() => {
        if (generation === sessionGeneration && attempt === pendingBackupAttempt) pendingBackupFailed = false;
        return true;
      }, () => {
        if (generation === sessionGeneration && attempt === pendingBackupAttempt) {
          pendingBackupFailed = true;
          if (session.blocked) {
            livePendingConflict = true;
            conflict = true;
            conflictedLocal = {data:s, revision};
            $('app').inert = true;
            status('Conflicto entre pestañas. Conserva los cambios de esta sesión antes de recargar.');
          } else status('No se pudo confirmar la copia pendiente', true);
        }
        return false;
      });
  }
  if (account)
    try {
      localStorage.setItem(
        KEY + '-pending-' + account,
        JSON.stringify({ data: s, revision, dirty })
      );
      pendingBackupFailed = false;
    } catch (e) {
      pendingBackupFailed = true;
      status('Guardando…', true);
    }
}
function meaningful(v) {
  return (
    ['tasks', 'habits', 'goals', 'rewards', 'redemptions'].some((k) => v[k]?.length) ||
    Object.keys(v.logs || {}).length ||
    Object.keys(v.plans || {}).length ||
    (v.finance && typeof v.finance === 'object' && Object.keys(v.finance).length > 0)
  );
}
async function readCloud(columns = 'data,updated_at') {
  let { data, error } = await client
    .from('adventure_state')
    .select(columns)
    .eq('user_id', account)
    .maybeSingle();
  if (error) throw error;
  return data;
}
let calendarModuleRetry = null;

function retryCalendarModule() {
  if (calendarModuleRetry) return calendarModuleRetry;
  const source = $('agenda-calendar-script')?.src;
  const loadError = 'No se pudo cargar el módulo de calendario. Vuelve a pulsar Entrar o recarga la página.';
  if (!source) return Promise.reject(Error(loadError));
  calendarModuleRetry = new Promise((resolve, reject) => {
    const url = new URL(source);
    url.searchParams.set('retry', String(Date.now()));
    const script = document.createElement('script');
    const finish = (loaded) => {
      clearTimeout(timeout);
      script.remove();
      if (loaded && typeof googleBlocks === 'function') resolve();
      else reject(Error(loadError));
    };
    const timeout = setTimeout(() => finish(false), 8000);
    script.onload = () => finish(true);
    script.onerror = () => finish(false);
    script.src = url.href;
    document.head.append(script);
  }).finally(() => { calendarModuleRetry = null; });
  return calendarModuleRetry;
}

// JSONB puede cambiar el orden de las claves. Las listas, valores y campos
// deben coincidir exactamente: no se fusionan dos versiones diferentes.
function sameConfirmedState(a,b) {
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  if(Array.isArray(a)||Array.isArray(b))
    return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
      a.every((value,index)=>sameConfirmedState(value,b[index]));
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&
    keys.every(key=>Object.hasOwn(b,key)&&sameConfirmedState(a[key],b[key]));
}
async function enter(session) {
  if (!session) return;
  ready = false;
  busy = false;
  account = session.user.id;
  pendingBackupFailed = false;
  offlineNotice = false;
  pendingSession = null;
  localPendingConflict = null;
  livePendingConflict = false;
  const generation = ++sessionGeneration;
  conflictedLocal = null;
  try {
    // Conserva las reservas de calendario. Si falta el módulo, recupéralo antes de leer o reajustar.
    if (typeof googleBlocks !== 'function') {
      msg.textContent = 'Recuperando el calendario…';
      await retryCalendarModule();
      if (generation !== sessionGeneration) return;
    }
    let row = await readCloud();
    if (generation !== sessionGeneration) return;
    let pending = null;
    if (useIndexedPending()) {
      try {
        const session = await openPendingRecoverySession(account);
        if (generation !== sessionGeneration) return;
        pendingSession = session;
        pending = session.initial;
      } catch (error) {
        if (generation !== sessionGeneration) return;
        if (error.candidates?.source !== 'conflict' || !row || !valid(row.data)) throw error;
        localPendingConflict = error.candidates;
      }
    } else {
      try {
        pending = JSON.parse(localStorage.getItem(KEY + '-pending-' + account) || 'null');
      } catch {}
    }
    revision = row?.updated_at || null;
    dirty = false;
    conflict = false;
    if (row) {
      if (!valid(row.data)) throw Error('Datos remotos incompatibles');
      s = row.data;
      if (localPendingConflict) {
        const indexed = decodeLegacyPending(localPendingConflict.indexedRecord.text);
        conflictedLocal = {data:indexed.data, revision:indexed.revision};
        conflict = true;
      }
      if (pending?.dirty && valid(pending.data)) {
        if (sameConfirmedState(pending.data,row.data)) {
          // La escritura pudo llegar a la nube aunque se perdiera su respuesta.
          // Solo retirar la marca pendiente tras confirmar la copia local limpia.
          const confirmedText=JSON.stringify({data:row.data,revision,dirty:false});
          if(pendingSession)await pendingSession.write(confirmedText);
          else localStorage.setItem(KEY+'-pending-'+account,confirmedText);
          if(generation!==sessionGeneration)return;
        } else if (pending.revision === revision) {
          s = pending.data;
          dirty = true;
        } else {
          alert(
            'Hay cambios locales sin sincronizar y una versión más reciente en la nube. Se conserva la copia local; no se sobrescribirá automáticamente.'
          );
          conflictedLocal = { data: pending.data, revision: pending.revision };
          conflict = true;
        }
      }
    } else {
      let old = null;
      try {
        old = JSON.parse(localStorage.getItem(KEY) || 'null');
      } catch {}
      s = pending?.dirty && valid(pending.data) ? pending.data : fresh();
      if (
        !meaningful(s) &&
        valid(old) &&
        meaningful(old) &&
        confirm('¿Guardar en tu cuenta los datos anteriores de este navegador?')
      )
        s = old;
      dirty = true;
    }
    if (typeof initializePrimaryRecovery === 'function') await initializePrimaryRecovery(account);
    if (generation !== sessionGeneration) return;
    const primaryMode = typeof primaryRecoveryMode === 'function' ? primaryRecoveryMode(account) : null;
    if (primaryMode !== 'primary' && primaryMode !== 'blocked' && typeof prepareRecoveryOriginal === 'function')
      await prepareRecoveryOriginal(account);
    if (generation !== sessionGeneration) return;
    ready = true;
    if (primaryMode !== 'primary' && primaryMode !== 'blocked' && typeof scheduleRecoveryMirror === 'function') scheduleRecoveryMirror(account);
    auth.hidden = true;
    main.hidden = false;
    render();
    if (!conflict) enableAlarms();
    if (conflict) {
      status(localPendingConflict ? 'Conflicto: dos copias locales preservadas. Exporta antes de resolver.' :
        'Conflicto: copia local preservada. Exporta antes de resolver.', false);
      $('app').inert = true;
      return;
    }
    $('app').inert = false;
    status('Conectado');
    if (row && !dirty) await recordConfirmedVersion(row.data, revision);
    if (generation !== sessionGeneration) return;
    if (catchUpOverdueRun()) save();
    else if (dirty) queueSync();
  } catch (e) {
    if (generation !== sessionGeneration) return;
    ready = false;
    msg.textContent = 'No se pudo cargar tu aventura: ' + e.message;
    auth.hidden = false;
    main.hidden = true;
  }
}
function queueSync() {
  if (!ready || conflict) return;
  dirty = true;
  changeGeneration++;
  // El envío nuevo confirma su propia copia; si ya hay un envío, guarda la edición enseguida.
  if (!pendingSession || busy) backup();
  flush();
}
function writeCloudSnapshot(snapshot, owner, base) {
  const next = new Date(Math.max(Date.now(), base ? Date.parse(base) + 1 : 0)).toISOString();
  const query = base
    ? client.from('adventure_state').update({ data: snapshot, updated_at: next })
      .eq('user_id', owner).eq('updated_at', base)
    : client.from('adventure_state').insert({ user_id: owner, data: snapshot, updated_at: next });
  return query.select('updated_at').maybeSingle();
}

// Confirma la revisión cifrada antes de sustituir la copia de trabajo.
async function commitInitialFinanceVault(draft) {
  if (!ready || busy || dirty || conflict || !revision || s.financeVault ||
      (pendingSession && (pendingSession.pendingWrites || pendingBackupFailed || pendingSession.blocked)) ||
      account !== draft.owner || revision !== draft.revision ||
      JSON.stringify(s.finance) !== draft.source)
    throw Error('Dinero ha cambiado o hay una sincronización pendiente. Empieza de nuevo.');

  const { finance, ...remainingState } = s;
  const snapshot = structuredClone({ ...remainingState, financeVault: draft.vault });
  if (!valid(snapshot)) throw Error('El sobre financiero no es válido');
  const generation = sessionGeneration;
  busy = true;
  status('Activando el cifrado de Dinero…');
  try {
    const { data, error } = await writeCloudSnapshot(snapshot, draft.owner, draft.revision);
    if (generation !== sessionGeneration) throw Error('La sesión ha cambiado');
    if (error || !data) throw Error('No se pudo confirmar la revisión. Comprueba la sincronización e inténtalo de nuevo.');
    delete s.finance;
    s.financeVault = draft.vault;
    revision = data.updated_at;
    dirty = JSON.stringify(s) !== JSON.stringify(snapshot);
    // La activación financiera confirma primero la nube; no restaura el sobre desde una copia pendiente sin confirmar.
    if (pendingSession) await backup();
    else backup();
    if (generation !== sessionGeneration) throw Error('La sesión ha cambiado');
    status(dirty ? 'Guardando…' : 'Cifrado de Dinero activado ✓', pendingBackupFailed);
    recordConfirmedVersion(snapshot, revision);
  } catch (error) {
    if (generation === sessionGeneration) status('⚠️ ' + error.message, true);
    throw error;
  } finally {
    if (generation === sessionGeneration) {
      busy = false;
      if (dirty) flush();
    }
  }
}

// Sin conexión declarada por el navegador, conserva cambios sin intentar escribir en la nube.
// Una conexión disponible no garantiza que Supabase responda: sigue vigente la gestión de errores.
function browserOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}
function offlineStatus() {
  offlineNotice = true;
  status(dirty ? 'Sin conexión · cambios pendientes de sincronizar' : 'Sin conexión · última versión disponible', dirty || pendingBackupFailed);
}
async function flush() {
  if (!ready || busy || conflict || !dirty) return;
  busy = true;
  status('Guardando…');
  const base = revision;
  const owner = account;
  const generation = sessionGeneration;
  try {
    // Serializar una vez la revisión enviada; comparar el estado actual al confirmar.
    const snapshotText = JSON.stringify(s);
    const snapshot = JSON.parse(snapshotText);
    if (!valid(snapshot))
      throw Error('Datos locales incompatibles: se conserva la copia y no se sobrescribe la nube');
    // La nube no se modifica hasta confirmar que los cambios tienen una copia local recuperable.
    if (pendingSession) {
      if (!await backup()) throw Error('Copia local pendiente no confirmada');
      if (generation !== sessionGeneration) return;
    }
    if (browserOffline()) {
      // La copia pendiente ya se ha confirmado antes de llegar aquí.
      busy = false;
      offlineStatus();
      return;
    }
    const { data, error } = await writeCloudSnapshot(snapshot, owner, base);
    if (generation !== sessionGeneration) return;
    if (error) {
      if (error.code === '23505') conflict = true;
      throw error;
    }
    if (!data) {
      conflict = true;
      throw Error('Otro dispositivo ha modificado los datos');
    }
    revision = data.updated_at;
    dirty = JSON.stringify(s) !== snapshotText;
    if (pendingSession) await backup();
    else backup();
    if (generation !== sessionGeneration) return;
    if (pendingSession && livePendingConflict) status('Conflicto entre pestañas. Conserva los cambios de esta sesión antes de recargar.');
    else if(browserOffline()) offlineStatus();
    else {
      offlineNotice=false;
      status(dirty ? 'Guardando…' : 'Sincronizado ✓', pendingBackupFailed);
    }
    recordConfirmedVersion(snapshot, revision);
  } catch (e) {
    if (generation !== sessionGeneration) return;
    if (conflict) conflictedLocal = { data: s, revision: base };
    if (pendingSession && livePendingConflict) status('Conflicto entre pestañas. Conserva los cambios de esta sesión antes de recargar.');
    else status(
      (conflict
        ? 'Conflicto entre dispositivos. No se sobrescribieron los datos. '
        : 'Sin guardar en la nube. ') + e.message,
      !conflict
    );
    if (conflict) $('app').inert = true;
    busy = false;
    return;
  }
  busy = false;
  if (dirty) flush();
}
function recordConfirmedVersion(data, confirmedRevision) {
  const owner = account, generation = sessionGeneration;
  const failed = () => {
    if (owner === account && generation === sessionGeneration && !conflict)
      status((dirty ? 'Guardando…' : 'Sincronizado ✓') + ' · ⚠️ El historial local no se pudo actualizar.');
  };
  try {
    const result = storeVersions(owner, [{ kind: 'daily', data, revision: confirmedRevision }]);
    return result?.catch(failed);
  } catch { failed(); }
}

function canUpdateVisibleState() {
  return ready && (typeof financeVaultSaving === 'undefined' || !financeVaultSaving) &&
    !conflict && !document.hidden &&
    !ritualEditing && ritualStep === 0 && !document.querySelector('dialog[open]') &&
    !document.querySelector('[data-form="prepare-day"]')?.closest('details')?.open &&
    !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
}

function canRefresh() {
  return !browserOffline() && !busy && !dirty && (!pendingSession || (!pendingSession.pendingWrites && !pendingBackupFailed && !pendingSession.blocked)) && canUpdateVisibleState();
}

async function refresh() {
  if (!canRefresh()) return;
  const generation = sessionGeneration;
  const changes = changeGeneration;
  const base = revision;
  const current = () => generation === sessionGeneration && changes === changeGeneration && base === revision;
  try {
    // La consulta periódica solo descarga la revisión, no el histórico completo.
    const remote = await readCloud('updated_at');
    if (!current() || !canRefresh() || !remote) return;
    if(remote.updated_at===base){
      if(offlineNotice){offlineNotice=false;status('Sincronizado ✓');}
      return;
    }
    if (Date.parse(remote.updated_at) < Date.parse(base)) return;
    const row = await readCloud();
    // Una escritura local o una lectura más reciente invalida ambas consultas.
    if (!current() || !canRefresh() || !row || row.updated_at === base) return;
    if (Date.parse(row.updated_at) < Date.parse(base) ||
        Date.parse(row.updated_at) < Date.parse(remote.updated_at)) return;
    if (!valid(row.data)) {
      status('⚠️ Los datos recibidos son incompatibles. Se conserva la versión actual.', true);
      return;
    }
    s = row.data;
    revision = row.updated_at;
    backup();
    render();
    offlineNotice=false;
    status('Sincronizado ✓');
    recordConfirmedVersion(s, revision);
  } catch {
    if (current() && canRefresh()) status('No se pudo consultar la nube', true);
  }
}

// Un conflicto durante la sesión puede incluir cambios que aún solo existen en memoria.
// Conserva esa versión por separado; no reemplaza ninguna de las dos copias pendientes.
async function preserveLivePendingConflict() {
  if (!ready || !livePendingConflict || !conflict || busy || !conflictedLocal ||
      pendingSession?.pendingWrites || (typeof financeVaultSaving !== 'undefined' && financeVaultSaving))
    throw Error('Espera a que termine el guardado antes de conservar los cambios');
  const owner = account, generation = sessionGeneration;
  const snapshot = JSON.parse(JSON.stringify(s));
  if (!valid(snapshot)) throw Error('La copia de esta sesión no es compatible');
  busy = true;
  try {
    await storeVersions(owner, [{kind:'local', data:snapshot, revision}]);
    if (owner !== account || generation !== sessionGeneration ||
        JSON.stringify(s) !== JSON.stringify(snapshot))
      throw Error('Los datos cambiaron durante el guardado; vuelve a intentarlo');
    // La recarga solo se permite después de confirmar el archivo de la sesión.
    ready = false;
    dirty = false;
    pendingBackupFailed = false;
    pendingSession = null;
    location.reload();
  } finally {
    if (generation === sessionGeneration) busy = false;
  }
}

async function resolveWithCloud() {
  if (!ready || !conflict || busy || !conflictedLocal || livePendingConflict) return;
  const generation = sessionGeneration;
  busy = true;
  try {
    const row = await readCloud();
    if (generation !== sessionGeneration) return;
    if (!row || !valid(row.data)) throw Error('No se pudo validar la versión de la nube');
    const owner = account;
    const multiple = Boolean(localPendingConflict);
    const resolvedText = JSON.stringify({ data: row.data, revision: row.updated_at, dirty: false });
    if (multiple) {
      await resolvePendingRecoveryConflict(owner, localPendingConflict, resolvedText, async (id, entries) => {
        if (generation !== sessionGeneration) throw Error('La sesión ha cambiado');
        await storeVersions(id, entries);
        if (generation !== sessionGeneration) throw Error('La sesión ha cambiado');
      });
      if (generation !== sessionGeneration) return;
      const nextSession = await openPendingRecoverySession(owner);
      if (generation !== sessionGeneration) return;
      if (nextSession.initial?.dirty || nextSession.initial?.revision !== row.updated_at)
        throw Error('La copia local ha cambiado; recarga antes de continuar');
      pendingSession = nextSession;
    } else {
      await storeVersions(owner, [
        { kind: 'local', ...conflictedLocal },
        { kind: 'remote', data: row.data, revision: row.updated_at },
      ]);
      if (generation !== sessionGeneration) return;
      // Solo se retira la marca pendiente tras conservar las dos versiones.
      if (pendingSession) await pendingSession.write(resolvedText);
      else localStorage.setItem(KEY + '-pending-' + owner, resolvedText);
    }
    if (generation !== sessionGeneration) return;
    pendingBackupFailed = false;
    s = row.data;
    revision = row.updated_at;
    conflictedLocal = null;
    localPendingConflict = null;
    dirty = false;
    // Durante la resolución no se generan actividades ni escrituras automáticas.
    document.getElementById('sync-conflict')?.close();
    render();
    conflict = false;
    $('app').inert = false;
    status(multiple ? 'Sincronizado ✓ · Las tres versiones se guardaron en el historial' :
      'Sincronizado ✓ · Ambas versiones se guardaron en el historial');
  } catch (error) {
    if (generation === sessionGeneration) status('⚠️ Se mantiene el conflicto: ' + error.message);
  } finally {
    if (generation === sessionGeneration) busy = false;
  }
}

async function restoreVersion(data) {
  if (!ready || busy || dirty || conflict || (pendingSession && (pendingSession.pendingWrites || pendingBackupFailed || pendingSession.blocked)))
    throw Error('Espera a que termine la sincronización');
  if (!valid(data)) throw Error('Formato incompatible');
  if ((s.financeVault || data.financeVault) &&
    (typeof sameFinanceVault === 'undefined' || !sameFinanceVault(s.financeVault, data.financeVault)))
    throw Error('Esta copia cambia el estado cifrado de Dinero. Conserva la versión actual.');
  const owner = account, generation = sessionGeneration, changes = changeGeneration, base = revision;
  const original = JSON.stringify(s);
  let applied = false;
  busy = true;
  try {
    await storeVersions(owner, [{ kind: 'previous', data: s, revision: base }]);
    if (owner !== account || generation !== sessionGeneration || changes !== changeGeneration ||
        base !== revision || dirty || conflict || JSON.stringify(s) !== original)
      throw Error('Los datos cambiaron durante la recuperación. Vuelve a seleccionar la copia.');
    s = data;
    busy = false;
    applied = true;
    save();
  } finally {
    if (!applied && owner === account && generation === sessionGeneration) {
      busy = false;
      if (dirty) flush();
    }
  }
}

$('loginform').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!client) return;
  let f = e.target,
    b = f.querySelector('button');
  b.disabled = true;
  msg.textContent = 'Iniciando sesión…';
  try {
    let { data, error } = await client.auth.signInWithPassword({
      email: f.email.value,
      password: f.password.value,
    });
    f.password.value = '';
    if (error) throw error;
    await enter(data.session);
  } catch (e) {
    msg.textContent = e.message;
  } finally {
    b.disabled = false;
  }
});
$('retrySync').onclick = async () => {
  if (conflict) return openSyncConflict();
  if (dirty) return flush();
  if (pendingSession && pendingBackupFailed) {
    const generation = sessionGeneration;
    const saved = await backup();
    if (generation === sessionGeneration && saved) status(dirty ? 'Guardando…' : 'Sincronizado ✓');
    return;
  }
  return refresh();
};
$('logout').onclick = async () => {
  if (busy || dirty || conflict || pendingSession?.pendingWrites || (pendingSession && pendingBackupFailed) || (typeof financeVaultSaving !== 'undefined' && financeVaultSaving)) {
    alert('Hay cambios pendientes o un conflicto. No cierres sesión hasta resolverlo.');
    return;
  }
  await client.auth.signOut({ scope: 'local' });
  location.reload();
};
if (client)
  client.auth
    .getSession()
    .then(({ data, error }) => {
      if (error) msg.textContent = error.message;
      else if (data.session) enter(data.session);
      else msg.textContent = 'Introduce tu correo y contraseña.';
    })
    .catch((e) => (msg.textContent = e.message));
else msg.textContent = 'No se pudo cargar la conexión. Recarga la página.';
document.addEventListener('click', autoUnlockAlarm, true);
document.addEventListener('keydown', autoUnlockAlarm, true);
document.addEventListener('pointerup', autoUnlockAlarm, true);
setInterval(() => {
  updateRunClocks();
  updateWorkProgress();
  alarmTick();
  if (typeof refreshTreadmillClock === 'function') refreshTreadmillClock();
}, 1000);
document.addEventListener('visibilitychange', alarmTick);
setInterval(() => {
  if (browserOffline()) {
    // Solo reintentar localmente si falló la copia. Las ediciones nuevas llaman a queueSync.
    if (dirty && pendingBackupFailed) flush();
    return;
  }
  if (dirty) flush();
  else refresh();
}, 15000);
window.addEventListener('offline', () => {
  if (ready && !conflict && !busy) offlineStatus();
});
window.addEventListener('online', () => {
  if (!ready || conflict) return;
  if (dirty) flush();
  else if (pendingSession && pendingBackupFailed) $('retrySync').onclick();
  else refresh();
});
async function resumeAdventure() {
  if (!canUpdateVisibleState()) return;
  await refresh();
  if (canUpdateVisibleState() && catchUpOverdueRun()) save();
}
document.addEventListener('visibilitychange', resumeAdventure);
window.addEventListener('focus', resumeAdventure);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) resumeAdventure();
});
window.addEventListener('beforeunload', (e) => {
  if (dirty || pendingSession?.pendingWrites || (pendingSession && pendingBackupFailed) || (typeof financeVaultSaving !== 'undefined' && financeVaultSaving)) {
    e.preventDefault();
    e.returnValue = '';
  }
});
