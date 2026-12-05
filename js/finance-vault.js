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
