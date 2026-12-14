import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const preferences = {
  '2026-01-01': { context: 'Valladolid', gymMins: 90 },
  '2026-01-02': { context: 'Mataró', gymMins: 80 },
  '2026-01-03': { context: 'De viaje' },
};
const box = vm.createContext({ dayPreferences: (date) => preferences[date] });
vm.runInContext(readFileSync('js/dwelling-profiles.js', 'utf8'), box);
const run = (code) => vm.runInContext(code, box);

test('Housing profiles resolve by date without changing saved preferences', () => {
  const before = JSON.stringify(preferences);
  assert.equal(run("dwellingProfileForDate('2026-01-01').householdMode"), 'primary');
  assert.equal(run("dwellingProfileForDate('2026-01-02').householdMode"), 'collaboration');
  assert.equal(run("dwellingProfileForDate('2026-01-03')"), null);
  assert.equal(JSON.stringify(preferences), before);
});

test('Confirmed secondary dwelling resources and gym defaults stay separate', () => {
  assert.equal(run("getDwellingProfile('Mataró').gym.trainingMinutes"), 120);
  assert.equal(run("getDwellingProfile('Mataró').gym.outboundMinutes"), 20);
  assert.equal(run("getDwellingProfile('Mataró').gym.returnMinutes"), 20);
  assert.equal(run("getDwellingProfile('Mataró').gym.policy"), 'daily');
  assert.equal(run("getDwellingProfile('Mataró').kitchen.dishwasher"), true);
  assert.equal(run("getDwellingProfile('Valladolid').kitchen.dishwasher"), false);
  assert.equal(run("getDwellingProfile('Mataró').laundry.dryer"), false);
  assert.equal(run("getDwellingProfile('Mataró').laundry.indoorRack"), true);
  assert.equal(run("getDwellingProfile('Mataró').treadmill"), true);
  assert.equal(run("getDwellingProfile('Valladolid').gym.policy"), 'existing');
  assert.equal(run("getDwellingProfile('Valladolid').gym.trainingMinutes"), undefined);
});

test('Unknown and inherited object keys do not imply a dwelling', () => {
  for (const context of ['Otro', 'Viaje', 'De viaje', '', 'constructor', '__proto__']) {
    assert.equal(run(`getDwellingProfile(${JSON.stringify(context)})`), null);
  }
  assert.equal(run("Object.isFrozen(getDwellingProfile('Mataró').gym)"), true);
  assert.equal(run("Object.isFrozen(getDwellingProfile('Mataró').kitchen)"), true);
});
