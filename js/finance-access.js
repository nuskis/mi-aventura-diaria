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
function pinBytes() {
  let a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}
async function pinHash(pin, salt) {
  let bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

const euros = (n) =>
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0),
  moneyNum = (v) => Math.round((Number(String(v ?? 0).replace(',', '.')) || 0) * 100) / 100;

// Bloquea al salir mediante los botones de navegación.
document.addEventListener('click', (event) => {
  const tabButton = event.target.closest('[data-tab]');
  if (tabButton && tab === 'Dinero' && tabButton.dataset.tab !== 'Dinero') {
    moneyUnlocked = false;
    clearFinanceVaultSession();
  }
}, true);
