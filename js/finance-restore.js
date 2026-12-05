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
