'use strict';
// ===== ACCESO AL APARTADO DINERO
// PIN local asociado a la cuenta; no sustituye la autenticación del servicio remoto.
/* --- PIN exclusivo para el apartado Dinero --- */
let moneyUnlocked = false,
  pinFailures = 0,
  pinBlockedUntil = 0;
function pinKey() {
  return KEY + '-money-pin-' + account;
}
function pinRecord() {
  try {
    return JSON.parse(localStorage.getItem(pinKey()) || 'null');
  } catch {
    return null;
  }
}
function pinBytes() {
  let a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}
async function pinHash(pin, salt) {
  let bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}
function moneyPinScreen() {
  let setup = !pinRecord();
  return `<section class="panel pinbox"><span class="eyebrow">✦ ZONA PRIVADA</span><h2>${setup ? 'Crea el PIN de Dinero' : 'Dinero está protegido'}</h2><p>${setup ? 'Elige entre 4 y 6 cifras. Solo se guardará en este dispositivo.' : 'Introduce tu PIN para consultar cuentas, presupuestos y movimientos.'}</p><form data-pin-form="money"><label>PIN<input name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,6}" minlength="4" maxlength="6" required autofocus></label><label ${setup ? '' : 'hidden'}>Repite el PIN<input name="confirmPin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{4,6}" minlength="4" maxlength="6" ${setup ? 'required' : ''}></label><p id="pin-error" class="pin-error" role="alert"></p><div class="actions"><button class="primary">${setup ? 'Guardar y entrar' : 'Entrar en Dinero'}</button><button type="button" data-pin-action="back">Volver</button></div></form>${setup ? '' : `<button type="button" data-pin-action="forgot" class="danger">He olvidado el PIN</button>`}<p class="pin-note">El resto de Mi aventura diaria no está bloqueado.</p></section>`;
}
const renderWithoutMoneyPin = render;
render = function () {
  if (tab !== 'Dinero' || moneyUnlocked) {
    renderWithoutMoneyPin();
    document.querySelector('footer small').textContent = 'Versión 0.16.58 · Sincronización privada';
    return;
  }
  $('app').dataset.screen = tab;
  document.querySelector('main').dataset.screen = tab;
  $('date').textContent = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full' }).format(
    new Date()
  );
  $('location').textContent = '⌖ ' + s.context;
  $('nav').innerHTML = tabs
    .map(
      (t) =>
        `<button data-tab="${t}" class="${t === 'Más' ? 'active' : ''}" ${t === 'Más' ? 'aria-current="page"' : ''}><span aria-hidden="true">${navIcons[t]}</span>${t}</button>`
    )
    .join('');
  $('app').innerHTML =
    alarmBanner() +
    `<div class="subnav">${navGroups.Más.map((t) => `<button data-tab="${t}" class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>` +
    moneyPinScreen();
  document.querySelector('footer small').textContent = 'Versión 0.16.58 · Sincronización privada';
};
document.addEventListener(
  'submit',
  async (e) => {
    let form = e.target;
    if (form.dataset.pinForm !== 'money') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    let pin = form.pin.value,
      record = pinRecord(),
      now = Date.now();
    if (now < pinBlockedUntil) {
      $('pin-error').textContent =
        'Espera ' +
        Math.ceil((pinBlockedUntil - now) / 1000) +
        ' segundos antes de intentarlo de nuevo.';
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      $('pin-error').textContent = 'El PIN debe tener entre 4 y 6 cifras.';
      return;
    }
    if (!record) {
      if (pin !== form.confirmPin.value) {
        $('pin-error').textContent = 'Los dos PIN no coinciden.';
        return;
      }
      let salt = pinBytes(),
        hash = await pinHash(pin, salt);
      localStorage.setItem(
        pinKey(),
        JSON.stringify({ salt, hash, created: new Date().toISOString() })
      );
      moneyUnlocked = true;
      render();
      return;
    }
    if ((await pinHash(pin, record.salt)) === record.hash) {
      pinFailures = 0;
      moneyUnlocked = true;
      render();
      return;
    }
    pinFailures++;
    form.pin.value = '';
    if (pinFailures >= 5) {
      pinBlockedUntil = Date.now() + 30000;
      pinFailures = 0;
      $('pin-error').textContent = 'Demasiados intentos. Espera 30 segundos.';
    } else
      $('pin-error').textContent =
        'PIN incorrecto. Te quedan ' + (5 - pinFailures) + ' intentos antes de la pausa.';
  },
  true
);
const settingsWithoutMoneyPin = settings;
settings = function () {
  let has = !!pinRecord();
  return (
    settingsWithoutMoneyPin() +
    fold(
      'PIN del apartado Dinero',
      `<p>${has ? 'Dinero está protegido con un PIN local.' : 'Todavía no hay PIN para Dinero en este dispositivo.'}</p><button data-pin-action="change">${has ? 'Cambiar PIN' : 'Crear PIN'}</button><p class="muted">La agenda, hábitos y el resto de la app nunca se bloquean.</p>`
    )
  );
};
document.addEventListener(
  'click',
  async (e) => {
    let tabButton = e.target.closest('[data-tab]');
    if (tabButton && tab === 'Dinero' && tabButton.dataset.tab !== 'Dinero') moneyUnlocked = false;
    let b = e.target.closest('[data-pin-action]');
    if (!b) return;
    e.stopImmediatePropagation();
    if (b.dataset.pinAction === 'back') {
      moneyUnlocked = false;
      tab = 'Hoy';
      render();
      window.scrollTo(0, 0);
    } else if (b.dataset.pinAction === 'change') {
      localStorage.removeItem(pinKey());
      moneyUnlocked = false;
      tab = 'Dinero';
      render();
      window.scrollTo(0, 0);
    } else if (b.dataset.pinAction === 'forgot') {
      if (
        !confirm(
          'Se cerrará la sesión y se eliminará únicamente el PIN de Dinero de este dispositivo. Para crear otro tendrás que iniciar sesión de nuevo.'
        )
      )
        return;
      localStorage.removeItem(pinKey());
      await client.auth.signOut({ scope: 'local' });
      location.reload();
    }
  },
  true
);
