// Ejecutar desde la raíz después de editar los scripts o estilos.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { bundles, bundleSource } from "./bundles.mjs";

mkdirSync("js/bundles", { recursive: true });
for (const [name, sources] of Object.entries(bundles)) {
  writeFileSync("js/bundles/" + name + ".js", bundleSource(sources));
}

const html = readFileSync('index.html', 'utf8');
const updated = html.replace(/((?:src|href)=")((?:js|assets)\/[^"?]+\.(?:js|css))(?:\?[^"]*)?"/g,
  (_, prefix, path) => {
    const key = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16);
    return prefix + path + '?v=' + key + '"';
  });
if (updated !== html) writeFileSync('index.html', updated);
