'use strict';

// Prototipo aislado. Usa el cifrado existente y no escribe en el almacenamiento.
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
  const vault = await encryptAdventureBackup({
    format: financeMigrationFormat, owner, finance,
  }, password);
  return { ...remainingState, financeVault: vault };
}

async function recoverFinanceMigration(state, owner, password, independentVault = state?.financeVault) {
  if (!financeMigrationRecord(state) || Object.hasOwn(state, 'finance') ||
    typeof owner !== 'string' || !owner)
    throw Error('El estado actual ya contiene datos financieros o no es compatible');

  const keys = ['format', 'version', 'salt', 'iv', 'ciphertext'];
  if (state.financeVault && keys.some((key) =>
    JSON.stringify(state.financeVault[key]) !== JSON.stringify(independentVault?.[key])))
    throw Error('La copia independiente no coincide con la versión financiera actual');

  const snapshot = structuredClone(state);
  const recovery = await decryptAdventureBackup(structuredClone(independentVault), password);
  if (recovery?.format !== financeMigrationFormat || recovery.owner !== owner ||
    !financeMigrationRecord(recovery.finance))
    throw Error('La copia financiera es incompatible con esta cuenta');

  // La reversión conserva la revisión actual del resto de la app.
  delete snapshot.financeVault;
  return { ...snapshot, finance: recovery.finance };
}
