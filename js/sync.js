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
  ready = false;
const main = document.querySelector('main'),
  auth = $('authbox'),
  msg = $('authmsg');
function status(t, retry = false) {
  $('syncstatus').textContent = t;
  $('retrySync').hidden = !retry;
}
function backup() {
  if (account)
    try {
      localStorage.setItem(
        KEY + '-pending-' + account,
        JSON.stringify({ data: s, revision, dirty })
      );
    } catch (e) {
      status('No se pudo guardar la copia local', true);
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
async function readCloud() {
  let { data, error } = await client
    .from('adventure_state')
    .select('data,updated_at')
    .eq('user_id', account)
    .maybeSingle();
  if (error) throw error;
  return data;
}
async function enter(session) {
  if (!session) return;
  ready = false;
  account = session.user.id;
  try {
    let row = await readCloud();
    let pending = null;
    try {
      pending = JSON.parse(localStorage.getItem(KEY + '-pending-' + account) || 'null');
    } catch {}
    revision = row?.updated_at || null;
    dirty = false;
    conflict = false;
    if (row) {
      if (!valid(row.data)) throw Error('Datos remotos incompatibles');
      s = row.data;
      if (pending?.dirty && valid(pending.data)) {
        if (pending.revision === revision) {
          s = pending.data;
          dirty = true;
        } else {
          alert(
            'Hay cambios locales sin sincronizar y una versión más reciente en la nube. Se conserva la copia local; no se sobrescribirá automáticamente.'
          );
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
    ready = true;
    auth.hidden = true;
    main.hidden = false;
    render();
    if (!conflict) enableAlarms();
    if (conflict) {
      status('Conflicto: copia local preservada. Exporta antes de resolver.', false);
      $('app').inert = true;
      return;
    }
    $('app').inert = false;
    status('Conectado');
    if (dirty) queueSync();
  } catch (e) {
    msg.textContent = 'No se pudo cargar tu aventura: ' + e.message;
    auth.hidden = false;
    main.hidden = true;
  }
}
function queueSync() {
  if (!ready || conflict) return;
  dirty = true;
  backup();
  flush();
}
async function flush() {
  if (!ready || busy || conflict || !dirty) return;
  busy = true;
  status('Guardando…');
  let snapshot = JSON.parse(JSON.stringify(s)),
    base = revision;
  try {
    if (!valid(snapshot))
      throw Error('Datos locales incompatibles: se conserva la copia y no se sobrescribe la nube');
    let next = new Date(Math.max(Date.now(), base ? Date.parse(base) + 1 : 0)).toISOString();
    let q = base
      ? client
          .from('adventure_state')
          .update({ data: snapshot, updated_at: next })
          .eq('user_id', account)
          .eq('updated_at', base)
      : client
          .from('adventure_state')
          .insert({ user_id: account, data: snapshot, updated_at: next });
    let { data, error } = await q.select('updated_at').maybeSingle();
    if (error) {
      if (error.code === '23505') conflict = true;
      throw error;
    }
    if (!data) {
      conflict = true;
      throw Error('Otro dispositivo ha modificado los datos');
    }
    revision = data.updated_at;
    dirty = JSON.stringify(s) !== JSON.stringify(snapshot);
    backup();
    status(dirty ? 'Guardando…' : 'Sincronizado ✓');
  } catch (e) {
    status(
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
async function refresh() {
  if (
    !ready ||
    busy ||
    dirty ||
    conflict ||
    document.hidden ||
    ritualEditing ||
    ritualStep > 0 ||
    document.querySelector('[data-form="prepare-day"]')?.closest('details')?.open ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
  )
    return;
  try {
    let row = await readCloud();
    if (!busy && !dirty && row && row.updated_at !== revision && valid(row.data)) {
      s = row.data;
      revision = row.updated_at;
      backup();
      render();
      status('Sincronizado ✓');
    }
  } catch (e) {
    status('No se pudo consultar la nube', true);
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
$('retrySync').onclick = () => (dirty ? flush() : refresh());
$('logout').onclick = async () => {
  if (busy || dirty || conflict) {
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
}, 1000);
document.addEventListener('visibilitychange', alarmTick);
setInterval(() => {
  if (dirty) flush();
  else refresh();
}, 15000);
document.addEventListener('visibilitychange', refresh);
window.addEventListener('focus', refresh);
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});
