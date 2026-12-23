import { readFileSync } from 'node:fs';

// Solo scripts clásicos consecutivos en modo estricto. Mantener el orden de ejecución.
export const bundles = {
  travel: ['dwelling-profiles', 'outings', 'weekly-work'],
  suggestions: ['weather', 'activities'],
  overview: ['adventure', 'missions', 'habit-history', 'alarms', 'activity-library', 'dashboard', 'future-forecast'],
  interface: ['interface', 'state-validation', 'backup-crypto'],
  recovery: ['recovery-storage', 'recovery-primary', 'recovery'],
  tasks: ['continuation', 'today-tasks', 'shopping'],
  recipes: ['recipes', 'weekly-recipes', 'recipe-options', 'recipe-nutrition'],
  menu: ['meal-shopping-priority', 'meal-plan', 'meal-schedule'],
  inventory: ['food-catalog', 'food-inventory', 'food-inventory-ui', 'food-needs', 'food-shopping',
    'meal-batches', 'food-consumption', 'food-checkout', 'food-review', 'food-formats', 'food'],
  finance: ['finance-vault', 'finance-activation', 'finance-restore', 'finance-access', 'finance-statement'],
};

export function bundleSource(names) {
  const sources = names.map(name => {
    const source = readFileSync('js/' + name + '.js', 'utf8');
    if (!source.startsWith("'use strict';")) throw Error('Revisar el modo estricto de ' + name);
    return '// js/' + name + '.js\n' + source.trimEnd();
  });
  return '// Generado por scripts/refresh-assets.mjs. Editar las fuentes en js/.\n' +
    sources.join('\n;\n') + '\n';
}
