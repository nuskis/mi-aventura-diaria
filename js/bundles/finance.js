// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.
// js/finance-vault.js
'use strict';

// Usa el formato portátil de copias para proteger exclusivamente los datos de Dinero.
const financeMigrationFormat = 'mi-aventura-finance-v1';

function financeMigrationRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function prepareFinanceMigration(state, owner, password) {
  if (!financeMigrationRecord(state?.finance) || Object.hasOwn(state, 'financeVault') ||
    typeof owner !== 'string' || !owner)
    throw Error('Estado financiero incompatible con la migración');

  // Captura todo el estado antes de derivar la clave para obtener una revisión coherente.
  const snapshot = structuredClone(state);
  const { finance, ...remainingState } = snapshot;
  const vault = await encryptFinanceVault(finance, owner, password);
  return { ...remainingState, financeVault: vault };
}

async function recoverFinanceMigration(state, owner, password, independentVault = state?.financeVault) {
  if (!financeMigrationRecord(state) || Object.hasOwn(state, 'finance') ||
    typeof owner !== 'string' || !owner)
    throw Error('El estado actual ya contiene datos financieros o no es compatible');

  if (state.financeVault && !sameFinanceVault(state.financeVault, independentVault))
    throw Error('La copia independiente no coincide con la versión financiera actual');

  const snapshot = structuredClone(state);
  const finance = await decryptFinanceVault(independentVault, owner, password);
  delete snapshot.financeVault;
  return { ...snapshot, finance };
}

function sameFinanceVault(a, b) {
  return !!a && !!b && ['format', 'version', 'salt', 'iv', 'ciphertext'].every((key) =>
    JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

function encryptFinanceVault(finance, owner, password) {
  return encryptAdventureBackup({ format: financeMigrationFormat, owner, finance }, password);
}

async function decryptFinanceVault(vault, owner, password) {
  const recovery = await decryptAdventureBackup(structuredClone(vault), password);
  if (recovery?.format !== financeMigrationFormat || recovery.owner !== owner ||
    !financeMigrationRecord(recovery.finance))
    throw Error('La copia financiera es incompatible con esta cuenta');

  return recovery.finance;
}

// El contenido y la frase solo viven en memoria mientras se consulta Dinero.
let financeVaultSession = null;
let financeVaultSaving = false;

function clearFinanceVaultSession() {
  financeVaultSession = null;
}

function financeAccessGranted() {
  if (!s.financeVault) return moneyUnlocked;
  const session = financeVaultSession;
  if (session?.owner === account && sameFinanceVault(session.vault, s.financeVault)) return true;
  clearFinanceVaultSession();
  return false;
}

function financeVaultScreen() {
  return '<section class="panel pinbox"><h2>Dinero está cifrado</h2>' +
    '<p>Usa la frase de cifrado que elegiste para Dinero.</p>' +
    '<form data-fin-pin="vault"><label>Frase de cifrado' +
    '<input name="password" type="password" autocomplete="off" required></label>' +
    '<p id="pin-error" role="alert"></p><div class="actions">' +
    '<button class="primary">Desbloquear Dinero</button>' +
    '<button type="button" data-fin-pin-action="back">Volver</button></div></form></section>';
}

async function unlockFinanceVault(form, password) {
  const owner = account;
  const vault = s.financeVault;
  try {
    const finance = await decryptFinanceVault(vault, owner, password);
    if (!form.isConnected || tab !== 'Dinero' || owner !== account ||
      !sameFinanceVault(vault, s.financeVault) || financeVaultSaving) return;
    financeVaultSession = { owner, vault, finance, password };
    render();
  } catch {
    if (form.isConnected) $('pin-error').textContent = '⚠️ No se pudo abrir Dinero con esta frase.';
  }
}

async function saveFinance() {
  if (!s.financeVault) {
    save();
    return;
  }
  if (!financeAccessGranted() || financeVaultSaving) return;
  const session = financeVaultSession;
  financeVaultSaving = true;
  try {
    const next = await encryptFinanceVault(session.finance, session.owner, session.password);
    if (account !== session.owner || !sameFinanceVault(s.financeVault, session.vault))
      throw Error('La versión de Dinero ha cambiado');
    s.financeVault = next;
    session.vault = next;
    save();
  } catch (error) {
    clearFinanceVaultSession();
    render();
    alert('⚠️ No se guardó el cambio en Dinero. ' + error.message);
  } finally {
    financeVaultSaving = false;
  }
}
;
// js/finance-activation.js
'use strict';

function downloadFinanceVault(vault) {
  downloadRecoveryFile(vault, 'mi-aventura-dinero-cifrado-' + day() + '.json');
}

function openFinanceActivation() {
  if (s.financeVault || !financeAccessGranted()) return;
  if (!ready || busy || dirty || conflict || !revision) {
    alert('⚠️ Espera a que termine la sincronización para activar el cifrado.');
    return;
  }
  const owner = account;
  const base = revision;
  const source = JSON.stringify(s.finance);
  const dialog = recoveryDialog('finance-activation',
    '<form><h2>Cifrar Dinero</h2>' +
    '<p>Elige una frase de al menos 16 caracteres. Al activar el cifrado, abrirás Dinero con esta frase. También la necesitarás para recuperar las copias.</p>' +
    '<label>Frase de cifrado<input name="password" type="password" autocomplete="new-password" minlength="16" required></label>' +
    '<label>Repetir frase<input name="repeat" type="password" autocomplete="new-password" minlength="16" required></label>' +
    '<p>Las copias anteriores conservan su formato.</p><p data-message role="status"></p>' +
    '<div class="actions"><button type="button" data-cancel>Cancelar</button>' +
    '<button class="primary">Preparar copia cifrada</button></div></form>');
  const form = dialog.querySelector('form');
  dialog.addEventListener('close', () => form.reset(), { once: true });
  const message = form.querySelector('[data-message]');
  form.querySelector('[data-cancel]').onclick = () => dialog.close();
  form.onsubmit = async (event) => {
    event.preventDefault();
    const password = form.elements.password.value;
    if (password.length < 16 || password !== form.elements.repeat.value) {
      message.textContent = '⚠️ Usa al menos 16 caracteres y repite exactamente la frase.';
      return;
    }
    const button = form.querySelector('button[type="submit"], .primary');
    button.disabled = true;
    try {
      const vault = await encryptFinanceVault(JSON.parse(source), owner, password);
      if (form.isConnected && dialog.open) verifyFinanceActivation(dialog, { owner, revision: base, source, vault }, password);
    } catch {
      message.textContent = '⚠️ No se pudo preparar la copia cifrada.';
      button.disabled = false;
    }
  };
}

function verifyFinanceActivation(dialog, draft, password) {
  dialog.innerHTML = '<form><h2>Comprueba la copia de Dinero</h2>' +
    '<button type="button" data-download>Descargar copia cifrada</button>' +
    '<label>Abre el archivo descargado<input type="file" accept=".json,application/json" required></label>' +
    '<p data-message role="status">Guarda el archivo y la frase en lugares separados.</p>' +
    '<div class="actions"><button type="button" data-cancel>Cancelar</button>' +
    '<button class="primary" data-activate disabled>Activar cifrado</button></div></form>';
  const form = dialog.querySelector('form');
  const message = form.querySelector('[data-message]');
  const file = form.querySelector('input[type="file"]');
  const activate = form.querySelector('[data-activate]');
  const cancel = form.querySelector('[data-cancel]');
  let verified = false;

  dialog.addEventListener('close', () => {
    password = '';
    draft.source = '';
    dialog.replaceChildren();
  }, { once: true });
  form.querySelector('[data-download]').onclick = () => downloadFinanceVault(draft.vault);
  cancel.onclick = () => dialog.close();
  file.onchange = async () => {
    verified = false;
    activate.disabled = true;
    const selected = file.files[0];
    if (!selected) return;
    try {
      const vault = JSON.parse(await selected.text());
      if (!sameFinanceVault(vault, draft.vault)) throw Error('No es la copia descargada en este paso');
      const restored = await decryptFinanceVault(vault, draft.owner, password);
      if (JSON.stringify(restored) !== draft.source) throw Error('La copia no reproduce tus datos');
      if (file.files[0] !== selected || !dialog.open) return;
      verified = true;
      activate.disabled = false;
      message.textContent = 'Copia comprobada. Ya puedes activar el cifrado.';
    } catch (error) {
      if (file.files[0] === selected) message.textContent = '⚠️ ' + error.message;
    }
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!verified || activate.disabled) return;
    if (tab !== 'Dinero' || !financeAccessGranted()) {
      message.textContent = '⚠️ Dinero se ha bloqueado. Cierra el asistente y vuelve a entrar.';
      return;
    }
    activate.disabled = file.disabled = cancel.disabled = true;
    const keepOpen = (event) => event.preventDefault();
    dialog.addEventListener('cancel', keepOpen);
    try {
      await commitInitialFinanceVault(draft);
      moneyUnlocked = false;
      clearFinanceVaultSession();
      dialog.close();
      render();
    } catch (error) {
      message.textContent = '⚠️ ' + error.message;
      activate.disabled = file.disabled = cancel.disabled = false;
    } finally {
      dialog.removeEventListener('cancel', keepOpen);
    }
  };
}
;
// js/finance-restore.js
'use strict';

function matchesEmptyFinance(value, defaults) {
  if (Array.isArray(value)) return Array.isArray(defaults) && value.length === 0 && defaults.length === 0;
  if (financeMigrationRecord(value)) {
    return financeMigrationRecord(defaults) && Object.entries(value).every(([key, entry]) =>
      Object.hasOwn(defaults, key) && matchesEmptyFinance(entry, defaults[key]));
  }
  return value === defaults;
}

function canRecoverEmptyFinance(state = s) {
  if (Object.hasOwn(state, 'financeVault')) return false;
  if (state.finance == null) return true;
  if (!financeMigrationRecord(state.finance) || state.finance.version !== 2) return false;
  const { month, updated, pin, ...data } = state.finance;
  return matchesEmptyFinance(data, moneyDefaults2());
}

function openFinanceRestore() {
  if (!ready || busy || dirty || conflict || !revision) {
    alert('⚠️ Espera a que termine la sincronización para recuperar Dinero.');
    return;
  }
  if (!canRecoverEmptyFinance()) return;
  const draft = { owner: account, revision, source: JSON.stringify(s.finance) };
  const dialog = recoveryDialog('finance-activation',
    '<form><h2>Recuperar copia de Dinero</h2>' +
    '<p>Usa una copia cifrada de esta cuenta. Se conservarán la agenda y el resto de datos actuales.</p>' +
    '<label>Copia cifrada de Dinero<input type="file" name="vault" accept=".json,application/json" required></label>' +
    '<label>Frase de cifrado<input type="password" name="password" autocomplete="off" required></label>' +
    '<p role="status"></p><div class="actions"><button type="button" data-cancel>Cancelar</button>' +
    '<button class="primary">Comprobar copia</button></div></form>');
  const form = dialog.querySelector('form');
  const message = form.querySelector('[role="status"]');
  const confirm = form.querySelector('.primary');
  form.querySelector('[data-cancel]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.replaceChildren(), { once: true });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (confirm.disabled) return;
    confirm.disabled = true;
    try {
      draft.vault = JSON.parse(await form.elements.vault.files[0].text());
      await decryptFinanceVault(draft.vault, draft.owner, form.elements.password.value);
      if (dialog.open && form.isConnected) confirmFinanceRestore(dialog, draft);
    } catch (error) {
      message.textContent = error.message.includes('esta cuenta')
        ? '⚠️ Esta copia de Dinero no pertenece a la cuenta actual.'
        : '⚠️ No se pudo abrir la copia de Dinero con esta frase.';
      confirm.disabled = false;
    }
  };
}

function confirmFinanceRestore(dialog, draft) {
  dialog.innerHTML = '<form><h2>Copia de Dinero comprobada</h2>' +
    '<p>Confirma para recuperar los datos financieros de esta copia en la cuenta actual.</p>' +
    '<p role="status"></p><div class="actions"><button type="button" data-cancel>Cancelar</button>' +
    '<button class="primary">Recuperar Dinero</button></div></form>';
  const form = dialog.querySelector('form');
  const button = form.querySelector('.primary');
  const cancel = form.querySelector('[data-cancel]');
  cancel.onclick = () => dialog.close();
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = cancel.disabled = true;
    const keepOpen = (event) => event.preventDefault();
    dialog.addEventListener('cancel', keepOpen);
    try {
      if (!canRecoverEmptyFinance()) throw Error('Esta cuenta ya tiene datos de Dinero.');
      await commitInitialFinanceVault(draft);
      moneyUnlocked = false;
      clearFinanceVaultSession();
      dialog.close();
      render();
    } catch (error) {
      form.querySelector('[role="status"]').textContent = '⚠️ ' + error.message;
      button.disabled = cancel.disabled = false;
    } finally {
      dialog.removeEventListener('cancel', keepOpen);
    }
  };
}
;
// js/finance-access.js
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
;
// js/finance-statement.js
'use strict';

const statementFileLimit = 2 * 1024 * 1024;
const statementPageSize = 30;
const openStatements = new WeakMap();
const statementCategories = [
  ['Supermercado', /\b(?:froiz|mercadona|lidl|aldi|carrefour|alcampo|dia supermercado)\b/],
  ['Gasolina', /\b(?:repsol|cepsa|moeve|petronor|gasolinera|ballenoil)\b/],
  ['Restaurantes, ocio y planes', /\b(?:restaurante|cafeteria|burger king|mcdonald|telepizza|just eat)\b/],
  ['Ropa, libros, juegos y caprichos', /\b(?:zara|mango|primark|casa del libro|steam)\b/],
  ['Belleza, farmacia y salud', /\b(?:farmacia|parafarmacia|sephora|primor)\b/],
  ['Gimnasio y entrenamiento', /\b(?:synergym|sg mataro|basic-fit|fitness park|vivagym)\b/],
  ['Viajes y Dídac', /\b(?:renfe|vueling|iberia|iryo|ouigo)\b/],
  ['Casa, gatos y otros', /\b(?:kiwoko|tiendanimal|zooplus|leroy merlin|ikea)\b/],
];

function normalizeStatementText(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

function splitStatement(text, separator) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const finishCell = () => { row.push(cell.trim()); cell = ''; };
  const finishRow = () => {
    finishCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"' && (quoted || !cell)) {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else quoted = !quoted;
    } else if (!quoted && char === separator) finishCell();
    else if (!quoted && (char === '\r' || char === '\n')) {
      finishRow();
      if (char === '\r' && text[index + 1] === '\n') index++;
    } else cell += char;
  }
  if (quoted) throw Error('Hay una columna entre comillas sin cerrar.');
  finishRow();
  return rows;
}

function statementColumns(row) {
  const names = row.map(normalizeStatementText);
  const find = (patterns) => patterns.map((pattern) => names.findIndex((name) => pattern.test(name)))
    .find((index) => index >= 0) ?? -1;
  return {
    date: find([/^completed date$/, /^fecha (?:operacion|movimiento)$/, /^fecha$/, /^start(?:ed)? date$/, /^date$/]),
    concept: find([/^(?:concepto|descripcion|description|detalle|movimiento|merchant)$/]),
    amount: find([/^(?:importe|amount)(?: \(?eur\)?)?$/, /^cantidad$/]),
    currency: find([/^(?:moneda|currency|divisa)$/]),
    state: find([/^(?:estado|state|status)$/]),
    reference: find([/^(?:transaction id|id de transaccion|referencia unica)$/]),
    type: find([/^(?:tipo|type)$/]),
  };
}

function readStatement(text) {
  let best;
  for (const separator of [';', '\t', ',']) {
    try {
      const rows = splitStatement(text.replace(/^\uFEFF/, ''), separator);
      const header = rows.slice(0, 20).findIndex((row) => {
        const { date, concept, amount } = statementColumns(row);
        return [date, concept, amount].every((index) => index >= 0);
      });
      const firstMultiColumn = rows.findIndex((row) => row.length >= 3);
      if (firstMultiColumn < 0) continue;
      const start = header >= 0 ? header : firstMultiColumn;
      const headers = rows[start];
      const data = rows.slice(start + 1);
      const score = (header >= 0 ? 100 : 0) + data.slice(0, 20).filter((row) => row.length === headers.length).length;
      if (!best || score > best.score) best = { headers, data, score };
    } catch (error) {
      // Un separador incorrecto puede interpretar mal las comillas del archivo.
    }
  }
  if (!best?.data.length || best.headers.length > 100)
    throw Error('No se encontraron encabezados y movimientos en un CSV o TSV válido.');
  if (best.data.length > 10000) throw Error('El extracto supera las 10.000 líneas. Elige un periodo más corto.');
  return best;
}

function statementDate(value) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(value || '');
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\s.*)?$/.exec(value || '');
  if (!iso && !local) return '';
  const [, year, month, date] = iso || [null, local[3], local[2], local[1]];
  const key = year + '-' + month.padStart(2, '0') + '-' + date.padStart(2, '0');
  const parsed = new Date(key + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === key ? key : '';
}

function statementCents(value) {
  const input = (value || '').replace(/[\s\u00A0€]/g, '').replace(/EUR/gi, '').replace(/−/g, '-');
  const signed = input.replace(/^\((.*)\)$/, '-$1');
  const decimal = /[,.]\d{1,2}$/.test(signed) ? signed.match(/[,.](?=\d{1,2}$)/)[0] : '';
  const [whole, fraction = ''] = decimal ? signed.split(decimal) : [signed];
  const grouping = decimal === ',' ? '\\.' : decimal === '.' ? ',' : '[.,]';
  if (!new RegExp('^[+-]?(?:\\d+|\\d{1,3}(?:' + grouping + '\\d{3})+)$').test(whole) ||
      !/^\d{0,2}$/.test(fraction)) return null;
  const number = Number(whole.replace(/[.,]/g, ''));
  const cents = number * 100 + (whole.startsWith('-') ? -1 : 1) * Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

function statementKey(accountKey, date, cents, concept, reference = '') {
  return JSON.stringify(reference
    ? [accountKey, 'reference', reference]
    : [accountKey, date, cents, normalizeStatementText(concept).replace(/\s+/g, ' ')]);
}

function existingStatementKeys(movements) {
  const keys = new Set();
  for (const entry of movements) {
    if (entry.statementKey) {
      keys.add(entry.statementKey);
      continue;
    }
    const cents = Math.round(moneyNum(entry.amount) * 100);
    if (['expense', 'shared', 'bill', 'transfer', 'saving'].includes(entry.type))
      keys.add(statementKey(entry.from, entry.date, -cents, entry.concept));
    if (['income', 'refund', 'repayment'].includes(entry.type))
      keys.add(statementKey(entry.from, entry.date, cents, entry.concept));
    if (['transfer', 'saving'].includes(entry.type))
      keys.add(statementKey(entry.to, entry.date, cents, entry.concept));
  }
  return keys;
}

function statementSuggestion(line, movements, bills, accountKey) {
  const concept = normalizeStatementText(line.concept);
  const known = movements.findLast((entry) => FIN_CATEGORIES.includes(entry.category) &&
    normalizeStatementText(entry.concept) === concept);
  const category = known?.category || statementCategories.find(([, pattern]) => pattern.test(concept))?.[0];
  const transfer = /\b(?:top[ -]?up|entre mis cuentas|a mi cuenta|de mi cuenta|recarga revolut|traspaso propio)\b/.test(concept);
  const revolutPocket = accountKey === 'revolut' && (
    /^(?:(?:to|from) pocket\s+\S|pocket (?:withdrawal|deposit)\b)/.test(concept) ||
    /^pocket[ _-](?:withdrawal|deposit)$/.test(line.bankType)
  );
  // Algunos extractos incluyen un «Â» junto al espacio de «Cuenta remunerada».
  const savingsConcept = normalizeStatementText(line.concept.replace(/Â(?=\s|$)/g, ''));
  const revolutSavings = accountKey === 'revolut' &&
    /^(?:to|from)\s+(?:eur\s+)?cuenta\s+remunerada(?:\s+(?:to|from)\s+eur)?$/.test(savingsConcept);
  if (transfer || revolutPocket || revolutSavings || /\b(?:topup|top_up)\b/.test(line.bankType)) return 'transfer';
  if (/\b(?:transferencia|traspaso|transfer)\b/.test(concept) || /^(?:transfer|transferencia)$/.test(line.bankType)) return '';
  const fixedReceipt = line.cents < 0 && bills.some((bill) => {
    const name = normalizeStatementText(bill.name);
    return name.length >= 3 && concept.includes(name) && Math.round(moneyNum(bill.amount) * 100) === -line.cents;
  });
  if (fixedReceipt) return 'outside';
  if (line.cents > 0) {
    if (/\b(?:refund|devolucion|reembolso)\b/.test(concept + ' ' + line.bankType)) return category ? 'refund:' + category : '';
    return 'income';
  }
  return category ? 'expense:' + category : '';
}

function prepareStatement(data, columns, movements, accountKey, bills) {
  const existing = existingStatementKeys(movements);
  const seen = new Set();
  return data.map((row, index) => {
    const date = statementDate(row[columns.date]);
    const concept = (row[columns.concept] || '').slice(0, 220);
    const cents = statementCents(row[columns.amount]);
    const currency = normalizeStatementText(row[columns.currency]);
    const state = normalizeStatementText(row[columns.state]);
    const bankType = normalizeStatementText(row[columns.type]);
    const reference = (row[columns.reference] || '').slice(0, 220);
    const key = statementKey(accountKey, date, cents, concept, reference);
    const comparableKey = statementKey(accountKey, date, cents, concept);
    const line = { index, date, concept, cents, currency, bankType, key, comparableKey, choice: '', detail: '' };
    if (!date || cents === null || cents === 0 || !concept) {
      line.detail = 'Fecha, concepto o importe sin interpretar, o importe cero.';
    } else if (currency && currency !== 'eur' && currency !== '€') {
      line.detail = 'Importe en una moneda distinta del euro.';
    } else if (state && !['completed', 'completado', 'completada', 'liquidado', 'contabilizado', 'procesado'].includes(state)) {
      line.detail = 'El extracto no marca esta línea como completada.';
    } else if (existing.has(key) || existing.has(comparableKey) || seen.has(key)) {
      line.detail = 'Ya registrado o repetido en este archivo.';
    } else {
      line.choice = statementSuggestion(line, movements, bills, accountKey);
      seen.add(key);
    }
    return line;
  });
}

function statementChoices(line) {
  const categories = FIN_CATEGORIES.map((category) => [
    (line.cents < 0 ? 'expense:' : 'refund:') + category,
    (line.cents > 0 ? 'Devolución · ' : '') + category,
  ]);
  return [['', 'Por clasificar'], ...categories, ...(line.cents > 0 ? [['income', 'Ingreso']] : []),
    ['transfer', 'Traspaso entre mis cuentas'], ['outside', 'Fuera del presupuesto'], ['omit', 'Omitir esta línea']];
}

function financeStatementPanel() {
  return '<details class="fold finance-statement"><summary>Importar extracto</summary><div class="fold-body">' +
    '<p class="muted">Carga un CSV o TSV de ING o Revolut. Revisa las categorías y confirma para actualizar el presupuesto. Los saldos se actualizan por separado.</p>' +
    '<form data-fin-statement><label>Cuenta del extracto<select name="statementAccount">' +
    '<option value="ing">ING</option><option value="revolut">Revolut</option></select></label>' +
    '<label>Archivo del extracto<input type="file" name="statementFile" accept=".csv,.tsv,text/csv,text/tab-separated-values" required></label>' +
    '<button>Leer extracto</button><button type="reset">Limpiar vista previa</button>' +
    '<p role="status" data-statement-status></p><div data-statement-columns></div><div data-statement-result></div></form></div></details>';
}

function statementMappingMarkup(headers) {
  const guessed = statementColumns(headers);
  return Object.entries({ date: 'Fecha', concept: 'Concepto', amount: 'Importe con signo' }).map(([field, label]) =>
    '<label>' + label + '<select name="' + field + '"><option value="">Elige una columna</option>' +
    headers.map((header, index) => '<option value="' + index + '"' + (guessed[field] === index ? ' selected' : '') + '>' +
      esc(header || 'Columna ' + (index + 1)) + '</option>').join('') + '</select></label>').join('') +
    '<button type="button" data-statement-compare>Preparar importación</button>';
}

function statementDisplayAmount({ cents, currency }) {
  if (cents === null) return '';
  if (!currency || currency === 'eur' || currency === '€') return ' · ' + euros(cents / 100);
  return ' · ' + (cents / 100).toLocaleString('es-ES', { minimumFractionDigits: 2 }) +
    ' ' + esc(currency.toUpperCase());
}

function renderStatementSummary(form, lines) {
  const budget = new Map();
  let unresolved = 0, selected = 0;
  for (const line of lines) {
    if (line.detail) continue;
    if (!line.choice) unresolved++;
    else if (line.choice !== 'omit') {
      selected++;
      const [type, category] = line.choice.split(':');
      if (category) {
        const key = line.date.slice(0, 7) + ' · ' + category;
        budget.set(key, (budget.get(key) || 0) + (type === 'expense' ? 1 : -1) * Math.abs(line.cents));
      }
    }
  }
  form.querySelector('[data-statement-summary]').innerHTML =
    '<p>' + selected + ' para registrar · ' + unresolved + ' por clasificar · ' +
    lines.filter((line) => line.detail).length + ' descartadas</p>' +
    (budget.size ? '<details><summary>Ver impacto por mes y presupuesto</summary><ul>' +
      [...budget].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([label, cents]) =>
        '<li>' + esc(label) + ' · ' + euros(cents / 100) + '</li>').join('') + '</ul></details>' : '') +
    '<button type="button" class="primary" data-statement-import' + (!selected || unresolved ? ' disabled' : '') +
    '>Confirmar importación</button>';
}

function renderStatementPage(form, offset) {
  const preview = openStatements.get(form);
  if (!preview?.lines || !financeAccessGranted()) return;
  const { lines } = preview;
  const end = Math.min(lines.length, offset + statementPageSize);
  form.querySelector('[data-statement-result]').innerHTML =
    '<div data-statement-summary></div><p class="muted">Líneas ' +
    (offset + 1) + '–' + end + ' de ' + lines.length + '</p><ul class="statement-rows">' +
    lines.slice(offset, end).map((line) => '<li><strong>' + esc(line.concept || 'Línea sin concepto') +
      '</strong><br><span>' + esc(line.date || 'Sin fecha válida') + statementDisplayAmount(line) + '</span>' +
      (line.detail ? '<br><small>' + esc(line.detail) + '</small>' :
        '<label>Clasificación<select data-statement-choice="' + line.index + '">' +
        statementChoices(line).map(([value, name]) => '<option value="' + esc(value) + '"' +
          (value === line.choice ? ' selected' : '') + '>' + esc(name) + '</option>').join('') +
        '</select></label>') + '</li>').join('') + '</ul><div class="actions">' +
    (offset > 0 ? '<button type="button" data-statement-page="' + (offset - statementPageSize) + '">Anterior</button>' : '') +
    (end < lines.length ? '<button type="button" data-statement-page="' + end + '">Siguiente</button>' : '') + '</div>';
  renderStatementSummary(form, lines);
}

function prepareOpenStatement(form) {
  const preview = openStatements.get(form);
  if (!preview || !financeAccessGranted()) return;
  const status = form.querySelector('[data-statement-status]');
  const fields = statementColumns(preview.headers);
  const values = ['date', 'concept', 'amount'].map((key) => form.elements[key]?.value);
  if (values.some((value) => !value) || new Set(values).size !== values.length) {
    status.textContent = '⚠️ Elige tres columnas distintas.';
    preview.lines = null;
    form.querySelector('[data-statement-result]').replaceChildren();
    return;
  }
  [fields.date, fields.concept, fields.amount] = values.map(Number);
  const finance = s.financeVault ? financeVaultSession.finance : s.finance;
  const accountKey = form.elements.statementAccount.value;
  preview.accountKey = accountKey;
  preview.lines = prepareStatement(preview.data, fields, finance?.movements || [], accountKey, finance?.bills || [])
    .sort((a, b) => Number(!!a.detail) - Number(!!b.detail) || Number(!!a.choice) - Number(!!b.choice));
  status.textContent = 'Revisa las líneas por clasificar y confirma la importación.';
  renderStatementPage(form, 0);
}

async function commitStatement(form) {
  const preview = openStatements.get(form);
  if (!preview?.lines || preview.saving || financeVaultSaving || !financeAccessGranted() || conflict) return;
  const candidates = preview.lines.filter((line) => !line.detail);
  if (candidates.some((line) => !line.choice)) return;
  const finance = moneyState();
  const existing = existingStatementKeys(finance.movements);
  const entries = [];
  for (const line of candidates) {
    if (line.choice === 'omit' || existing.has(line.key) || existing.has(line.comparableKey)) continue;
    const [choice, category] = line.choice.split(':');
    const type = choice === 'outside' || choice === 'transfer' ? 'statement' : choice;
    const amount = Math.abs(line.cents) / 100;
    entries.push({
      id: uid(), date: line.date, concept: line.concept, type,
      typeLabel: { expense: 'Gasto', refund: 'Devolución', income: 'Ingreso', transfer: 'Traspaso',
        outside: 'Fuera del presupuesto' }[choice],
      from: preview.accountKey, amount, category: category || '',
      budgetAmount: type === 'expense' ? amount : type === 'refund' ? -amount : 0,
      statementKey: line.key, statementCents: line.cents,
    });
    existing.add(line.key);
  }
  if (!entries.length) {
    prepareOpenStatement(form);
    form.querySelector('[data-statement-status]').textContent = 'No hay movimientos nuevos que registrar.';
    return;
  }
  preview.saving = true;
  const button = form.querySelector('[data-statement-import]');
  if (button) button.disabled = true;
  finance.movements.push(...entries);
  try {
    await saveFinance();
    const status = document.querySelector('[data-statement-status]');
    if (status && financeAccessGranted())
      status.textContent = entries.length + (entries.length === 1 ? ' movimiento registrado. Saldos intactos.'
        : ' movimientos registrados. Saldos intactos.');
  } finally {
    preview.saving = false;
  }
}

document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (!form.matches('[data-fin-statement]')) return;
  event.preventDefault();
  if (!financeAccessGranted()) return;
  const file = form.elements.statementFile.files[0];
  const status = form.querySelector('[data-statement-status]');
  openStatements.delete(form);
  form.querySelector('[data-statement-columns]').replaceChildren();
  form.querySelector('[data-statement-result]').replaceChildren();
  if (!file || !/\.(csv|tsv)$/i.test(file.name) || file.size > statementFileLimit) {
    status.textContent = '⚠️ Elige un archivo CSV o TSV de hasta 2 MB.';
    return;
  }
  status.textContent = 'Leyendo el extracto…';
  try {
    const bytes = await file.arrayBuffer();
    if (!form.isConnected || form.elements.statementFile.files[0] !== file || !financeAccessGranted()) return;
    let input;
    try {
      input = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      input = new TextDecoder('windows-1252').decode(bytes);
    }
    const preview = readStatement(input);
    openStatements.set(form, preview);
    form.querySelector('[data-statement-columns]').innerHTML = statementMappingMarkup(preview.headers);
    status.textContent = 'Revisa las columnas antes de preparar la importación.';
    if (['date', 'concept', 'amount'].every((field) => form.elements[field].value)) prepareOpenStatement(form);
  } catch (error) {
    if (form.isConnected && form.elements.statementFile.files[0] === file)
      status.textContent = '⚠️ ' + error.message;
  }
});
function clearStatementPreview(form) {
  openStatements.delete(form);
  for (const target of ['status', 'columns', 'result']) form.querySelector('[data-statement-' + target + ']').replaceChildren();
}
document.addEventListener('reset', (event) => {
  if (event.target.matches('[data-fin-statement]')) clearStatementPreview(event.target);
});
document.addEventListener('change', (event) => {
  const form = event.target.closest('[data-fin-statement]');
  if (!form) return;
  if (event.target.name === 'statementFile') clearStatementPreview(form);
  else if (event.target.hasAttribute('data-statement-choice')) {
    const lines = openStatements.get(form)?.lines;
    const line = lines?.find((entry) => entry.index === Number(event.target.dataset.statementChoice));
    if (!line || !statementChoices(line).some(([option]) => option === event.target.value)) return;
    line.choice = event.target.value;
    renderStatementSummary(form, lines);
  } else if (openStatements.has(form)) prepareOpenStatement(form);
});
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-statement-compare], [data-statement-page], [data-statement-import]');
  if (!button) return;
  const form = button.closest('[data-fin-statement]');
  if (button.hasAttribute('data-statement-compare')) prepareOpenStatement(form);
  else if (button.hasAttribute('data-statement-import')) commitStatement(form);
  else renderStatementPage(form, Number(button.dataset.statementPage));
});
