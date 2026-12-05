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
