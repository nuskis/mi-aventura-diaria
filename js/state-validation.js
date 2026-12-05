'use strict';

// Reparación y validación de datos persistidos.
function repairState(v) {
  if (!v || !Array.isArray(v.tasks)) return v;
  for (const t of v.tasks) {
    if (
      t &&
      t.priority === undefined &&
      (t.workFlexible ||
        t.optionalKey ||
        (typeof t.routineKey === 'string' && /:work\d+$/.test(t.routineKey)))
    )
      t.priority = false;
  }
  return v;
}
function validFinanceVault(vault) {
  const bytes = (value, length) => Array.isArray(value) &&
    (length === undefined || value.length === length) &&
    value.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255);
  return vault?.format === 'adventure-encrypted' && vault.version === 1 &&
    bytes(vault.salt, 16) && bytes(vault.iv, 12) &&
    bytes(vault.ciphertext) && vault.ciphertext.length >= 16;
}

function valid(v) {
  v = repairState(v);
  const str = (x) => typeof x === 'string',
    num = (x) => Number.isFinite(x),
    base = (x) => x && str(x.id) && str(x.name),
    date = (x) => str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x),
    bool = (x) => typeof x === 'boolean';
  return (
    v &&
    (!Object.hasOwn(v, 'financeVault') || (!Object.hasOwn(v, 'finance') && validFinanceVault(v.financeVault))) &&
    (!v.plans ||
      (typeof v.plans === 'object' &&
        Object.values(v.plans).every(
          (p) =>
            p &&
            num(p.start) &&
            num(p.end) &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i &&
                str(i.id) &&
                str(i.name) &&
                num(i.duration) &&
                i.duration > 0 &&
                num(i.start) &&
                num(i.end) &&
                ['pending', 'done', 'skipped'].includes(i.status)
            )
        ))) &&
    v.version === 1 &&
    str(v.context) &&
    ['tasks', 'habits', 'goals', 'rewards', 'redemptions'].every((k) => Array.isArray(v[k])) &&
    v.tasks.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        num(x.mins) &&
        x.mins > 0 &&
        bool(x.done) &&
        bool(x.priority) &&
        (!x.done || date(x.doneDate))
    ) &&
    v.habits.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        num(x.target) &&
        x.target >= 1 &&
        x.target <= 7 &&
        Array.isArray(x.days) &&
        x.days.every(date)
    ) &&
    v.goals.every(
      (x) =>
        base(x) &&
        str(x.cat) &&
        bool(x.done) &&
        (!x.done || date(x.doneDate)) &&
        Array.isArray(x.steps) &&
        x.steps.every((m) => base(m) && bool(m.done))
    ) &&
    v.rewards.every((x) => base(x) && num(x.cost) && x.cost > 0) &&
    v.redemptions.every((x) => x && str(x.name) && num(x.cost) && x.cost > 0 && date(x.date)) &&
    v.logs &&
    typeof v.logs === 'object' &&
    !Array.isArray(v.logs) &&
    Object.entries(v.logs).every(
      ([d, l]) =>
        date(d) &&
        l &&
        typeof l === 'object' &&
        Object.values(l).every(
          (q) =>
            q &&
            str(q.energy) &&
            str(q.mood) &&
            (q.time === undefined || num(q.time)) &&
            str(q.note)
        )
    )
  );
}
