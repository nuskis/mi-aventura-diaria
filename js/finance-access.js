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

const renderWithoutMoney = render;
render = function () {
  if (tab !== 'Dinero') {
    renderWithoutMoney();
    if (tab === 'Ajustes')
      $('app').insertAdjacentHTML(
        'afterbegin',
        `<div class="subnav">${navGroups.Más.map((t) => `<button data-tab="${t}" class="${tab === t ? 'active' : ''}">${t}</button>`).join('')}</div>`
      );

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
    money();

};

const renderWithoutMoneyPin = render;
render = function () {
  if (tab !== 'Dinero' || moneyUnlocked) {
    renderWithoutMoneyPin();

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

};

const settingsWithoutMoneyPin = settings;
// Bloquea al salir mediante los botones de navegación.
document.addEventListener('click', (event) => {
  const tabButton = event.target.closest('[data-tab]');
  if (tabButton && tab === 'Dinero' && tabButton.dataset.tab !== 'Dinero') moneyUnlocked = false;
}, true);
