import { bundles, bundleSource } from '../scripts/bundles.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

// Comprueba que las rutas activas existen y que los scripts comparten un ámbito válido.
const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script (?:id="agenda-calendar-script" )?src="(js\/[^"?]+)\?[^"]+"[^>]*><\/script>/g)].map(match => match[1]);
test('Active scripts exist and compile together', () => {
  assert.ok(scripts.length >= 16);
  assert.equal(new Set(scripts).size, scripts.length);
  for (const path of scripts) assert.ok(existsSync(path), path);
  new vm.Script(scripts.map(path => readFileSync(path, 'utf8')).join('\n;\n'));
});
test('Local styles exist', () => {
  const styles = [...html.matchAll(/href="(assets\/[^"?]+)\?/g)].map(match => match[1]);
  assert.ok(styles.length >= 2);
  for (const path of styles) assert.ok(existsSync(path), path);
});

test('La versión visible coincide y cada recurso identifica su contenido', () => {
  const version = html.match(/class="app-version-badge">v([\d.]+)/)[1];
  assert.ok(html.includes('Versión ' + version));
  const paths = [...html.matchAll(/(?:src|href)="((?:js|assets)\/[^"?]+)([^"]*)"/g)];
  assert.equal(paths.length, scripts.length + 6);
  for (const [, path, query] of paths) {
    const key = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16);
    assert.equal(query, '?v=' + key, path + ' · Ejecuta node scripts/refresh-assets.mjs');
  }
  for (const [tag] of html.matchAll(/<script [^>]*src="(?:js\/|https:\/\/cdn\.jsdelivr\.net\/)[^>]+>/g))
    assert.match(tag, /\sdefer\b/);
  for (const path of scripts) assert.doesNotMatch(readFileSync(path, 'utf8'), /footer small'\)\.textContent\s*=\s*'Versión \d/);
});

test('Finance uses the shared screen renderer', () => {
  const ui = readFileSync('js/interface.js', 'utf8');
  assert.match(ui, /Dinero: \(\) => financeAccessGranted\(\) \? money\(\) : moneyPinScreen\(\)/);
  for (const path of ['js/finance.js', 'js/finance-access.js']) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /^render\s*=/m);
  }
});

// El orden de la cascada es intencionado: no ordenar alfabéticamente.
test('Stylesheets preserve cascade order', () => {
  const styles = [...html.matchAll(/href="(assets\/[^"?]+\.css)\?/g)].map(match => match[1]);
  assert.deepEqual(styles, ['assets/finance.css','assets/app.css','assets/lunar-theme.css','assets/lunar-components.css','assets/lunar-art.css','assets/overrides.css']);
});

 test('Settings has one owner and delegates finance settings', () => {
  const ui = readFileSync('js/interface.js', 'utf8');
  assert.match(ui, /financeSettings\(\) \+/);
  for (const path of scripts) assert.doesNotMatch(readFileSync(path, 'utf8'), /^settings\s*=/m);
});
test('Historical test entry cannot load obsolete application or connect to live data', () => {
  const page = readFileSync('pruebas/index.html', 'utf8');
  assert.doesNotMatch(page, /<script\b/i);
  assert.doesNotMatch(page, /supabase|localStorage/i);
});

test('Los paquetes publicados incluyen cada fuente una sola vez y están actualizados', () => {
  const sources = scripts.flatMap(path => {
    if (!path.startsWith('js/bundles/')) return [path];
    const names = bundles[path.slice('js/bundles/'.length, -3)];
    assert.ok(names, path);
    assert.ok(readFileSync(path, 'utf8') === bundleSource(names),
      path + ' · Ejecuta node scripts/refresh-assets.mjs');
    return names.map(name => 'js/' + name + '.js');
  });
  const expected = readdirSync('js').filter(name => name.endsWith('.js')).map(name => 'js/' + name);
  assert.deepEqual(sources.sort(), expected.sort());
  assert.ok(scripts.length <= 20, 'Revisar el número de solicitudes en frío');
});
