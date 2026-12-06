'use strict';

const statementFileLimit = 2 * 1024 * 1024;
const statementPageSize = 30;
const openStatements = new WeakMap();
const statementLabels = {
  match: 'Posible coincidencia',
  review: 'Sin coincidencia',
  duplicate: 'Línea repetida en el extracto',
  skipped: 'Fuera de revisión',
};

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

function statementMovementKeys(movements, accountKey) {
  const keys = new Map();
  for (const entry of movements) {
    const amount = Math.round(moneyNum(entry.amount) * 100);
    const outgoing = ['expense', 'shared', 'bill', 'transfer', 'saving'].includes(entry.type);
    const incoming = ['income', 'refund', 'repayment'].includes(entry.type);
    const transfer = ['transfer', 'saving'].includes(entry.type);
    const directions = [];
    if (entry.from === accountKey && (outgoing || incoming)) directions.push(outgoing ? -amount : amount);
    if (transfer && entry.to === accountKey) directions.push(amount);
    for (const cents of directions) {
      const key = entry.date + ':' + cents;
      if (!keys.has(key)) keys.set(key, []);
      keys.get(key).push(entry.concept);
    }
  }
  return keys;
}

function compareStatement(data, columns, movements, accountKey, bills) {
  const keys = statementMovementKeys(movements, accountKey);
  const seen = new Set();
  return data.map((row) => {
    const date = statementDate(row[columns.date]);
    const concept = (row[columns.concept] || '').slice(0, 220);
    const cents = statementCents(row[columns.amount]);
    const currency = normalizeStatementText(row[columns.currency]);
    const state = normalizeStatementText(row[columns.state]);
    const key = date + ':' + cents;
    const duplicateKey = JSON.stringify([key, normalizeStatementText(concept)]);
    let kind = 'review', detail = 'Revisa si falta en tus movimientos.';
    if (!date || cents === null || !concept) {
      kind = 'skipped';
      detail = 'Fecha, concepto o importe sin interpretar.';
    } else if (currency && currency !== 'eur' && currency !== '€') {
      kind = 'skipped';
      detail = 'Importe en una moneda distinta del euro.';
    } else if (state && !['completed', 'completado', 'completada', 'liquidado', 'contabilizado', 'procesado'].includes(state)) {
      kind = 'skipped';
      detail = 'El extracto no marca esta línea como completada.';
    } else {
      const matches = keys.get(key);
      if (seen.has(duplicateKey)) {
        kind = 'duplicate';
        detail = 'La misma fecha, importe y concepto aparecen en otra línea.';
      } else if (matches) {
        kind = 'match';
        detail = matches.length > 1 ? matches.length + ' movimientos con la misma fecha e importe.'
          : 'Misma fecha e importe que «' + (matches[0] || 'movimiento registrado') + '».';
      }
      if (kind === 'review' && cents < 0 && bills.some((bill) => {
        const name = normalizeStatementText(bill.name);
        return name.length >= 3 && normalizeStatementText(concept).includes(name) &&
          Math.round(moneyNum(bill.amount) * 100) === -cents &&
          !bill.chargedMonths?.includes(date.slice(0, 7));
      })) detail = 'Podría corresponder a un recibo pendiente.';
      seen.add(duplicateKey);
    }
    return { date, concept, cents, currency, kind, detail };
  });
}

function financeStatementPanel() {
  return '<details class="fold finance-statement"><summary>Revisar extracto</summary><div class="fold-body">' +
    '<p class="muted">Compara un CSV o TSV de ING o Revolut. La vista previa se abre en este dispositivo y no modifica Dinero.</p>' +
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
    '<button type="button" data-statement-compare>Comparar movimientos</button>';
}

function statementDisplayAmount({ cents, currency }) {
  if (cents === null) return '';
  if (!currency || currency === 'eur' || currency === '€') return ' · ' + euros(cents / 100);
  return ' · ' + (cents / 100).toLocaleString('es-ES', { minimumFractionDigits: 2 }) +
    ' ' + esc(currency.toUpperCase());
}

function renderStatementPage(form, offset) {
  const preview = openStatements.get(form);
  if (!preview?.comparison || !financeAccessGranted()) return;
  const { comparison } = preview;
  const end = Math.min(comparison.length, offset + statementPageSize);
  const ordered = ['review', 'duplicate', 'skipped', 'match'];
  const counts = ordered.map((kind) => comparison.filter((line) => line.kind === kind).length);
  form.querySelector('[data-statement-result]').innerHTML =
    '<p>' + counts[0] + ' por revisar · ' + counts[1] + ' repetidas · ' + counts[2] +
    ' fuera de revisión · ' + counts[3] + ' posibles coincidencias</p><p class="muted">Líneas ' +
    (offset + 1) + '–' + end + ' de ' + comparison.length + '</p><ul class="statement-rows">' +
    comparison.slice(offset, end).map((line) => '<li><strong>' + esc(line.concept || 'Línea sin concepto') +
      '</strong><br><span>' + esc(line.date || 'Sin fecha válida') + statementDisplayAmount(line) +
      '</span><br><small>' + statementLabels[line.kind] + ' · ' + esc(line.detail) + '</small></li>').join('') +
    '</ul><div class="actions">' +
    (offset > 0 ? '<button type="button" data-statement-page="' + (offset - statementPageSize) + '">Anterior</button>' : '') +
    (end < comparison.length ? '<button type="button" data-statement-page="' + end + '">Siguiente</button>' : '') + '</div>';
}

function compareOpenStatement(form) {
  const preview = openStatements.get(form);
  if (!preview || !financeAccessGranted()) return;
  const status = form.querySelector('[data-statement-status]');
  const fields = statementColumns(preview.headers);
  const values = ['date', 'concept', 'amount'].map((key) => form.elements[key]?.value);
  if (values.some((value) => !value) || new Set(values).size !== values.length) {
    status.textContent = '⚠️ Elige tres columnas distintas para comparar.';
    form.querySelector('[data-statement-result]').replaceChildren();
    return;
  }
  [fields.date, fields.concept, fields.amount] = values.map(Number);
  const finance = s.financeVault ? financeVaultSession.finance : s.finance;
  const order = { review: 0, duplicate: 1, skipped: 2, match: 3 };
  preview.comparison = compareStatement(preview.data, fields, finance?.movements || [],
    form.elements.statementAccount.value, finance?.bills || [])
    .sort((a, b) => order[a.kind] - order[b.kind]);
  status.textContent = 'Comparación lista.';
  renderStatementPage(form, 0);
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
    status.textContent = 'Revisa las columnas antes de comparar.';
    if (['date', 'concept', 'amount'].every((field) => form.elements[field].value)) compareOpenStatement(form);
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
  else if (openStatements.has(form)) compareOpenStatement(form);
});
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-statement-compare], [data-statement-page]');
  if (!button) return;
  const form = button.closest('[data-fin-statement]');
  if (button.hasAttribute('data-statement-compare')) compareOpenStatement(form);
  else renderStatementPage(form, Number(button.dataset.statementPage));
});
