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

function validFoodInventory(inventory) {
  if(!inventory||typeof inventory!=='object'||Array.isArray(inventory))return false;
  return Object.entries(inventory).every(([home,entries])=>
    ['Valladolid','Mataró'].includes(home)&&Array.isArray(entries)&&
    entries.every(entry=>entry&&typeof entry.id==='string'&&entry.id.length>0&&typeof entry.name==='string'&&
      ['quantity','basic','shared'].includes(entry.tracking)&&['unknown','available','low','unavailable'].includes(entry.availability)&&
      (!Object.hasOwn(entry,'quantityConfirmed')||typeof entry.quantityConfirmed==='boolean')&&
      (!Object.hasOwn(entry,'menuReview')||(entry.menuReview&&['enough','buy'].includes(entry.menuReview.decision)&&typeof entry.menuReview.signature==='string'))&&
      Array.isArray(entry.lots)&&entry.lots.every(lot=>lot&&typeof lot.id==='string'&&Number.isFinite(lot.quantity)&&lot.quantity>0&&
        (!Object.hasOwn(lot,'opened')||typeof lot.opened==='boolean')&&
        (!Object.hasOwn(lot,'packaged')||typeof lot.packaged==='boolean')&&
        ['g','ml','unidad','pieza'].includes(lot.unit)&&['pantry','fridge','freezer'].includes(lot.storage)&&
        ['','dry','raw','cooked','drained','cooked,drained','frozen','cleaned'].includes(lot.state)&&typeof lot.expiry==='string'&&
        (!lot.expiry||/^\d{4}-\d{2}-\d{2}$/.test(lot.expiry)))&&
      new Set(entry.lots.map(lot=>lot.id)).size===entry.lots.length)&&
    new Set(entries.map(entry=>entry.id)).size===entries.length);
}

function validFoodPurchaseFormats(formats) {
  return formats&&typeof formats==='object'&&!Array.isArray(formats)&&
    Object.entries(formats).every(([home,entries])=>['Valladolid','Mataró'].includes(home)&&Array.isArray(entries)&&
      entries.every(entry=>entry&&typeof entry.product==='string'&&entry.product.length>0&&Number.isFinite(entry.quantity)&&entry.quantity>0&&
        (!Object.hasOwn(entry,'sizes')||(Array.isArray(entry.sizes)&&entry.sizes.length<=2&&
          entry.sizes.every(size=>Number.isFinite(size)&&size>0)))&&
        ['g','ml','unidad','pieza'].includes(entry.unit)&&['','dry','raw','cooked','drained','cooked,drained','frozen','cleaned'].includes(entry.state))&&
      new Set(entries.map(entry=>entry.product)).size===entries.length);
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
    (!Object.hasOwn(v,'alarmSoundEnabled')||bool(v.alarmSoundEnabled)) &&
    (!Object.hasOwn(v,'weeklyWorkEnabled')||bool(v.weeklyWorkEnabled)) &&
    (!Object.hasOwn(v,'workDayCorrections')||(v.workDayCorrections&&typeof v.workDayCorrections==='object'&&
      !Array.isArray(v.workDayCorrections)&&Object.entries(v.workDayCorrections).every(([d,c])=>date(d)&&c&&
        Number.isInteger(c.manual)&&Math.abs(c.manual)<=1440&&Number.isInteger(c.waived)&&c.waived>=0&&c.waived<=1440&&bool(c.zeroed)))) &&
    (!Object.hasOwn(v,'workWeekCorrections')||(v.workWeekCorrections&&typeof v.workWeekCorrections==='object'&&
      !Array.isArray(v.workWeekCorrections)&&Object.entries(v.workWeekCorrections).every(([d,m])=>date(d)&&Number.isInteger(m)&&m>=0&&m<=2400))) &&
    (!Object.hasOwn(v, 'foodInventory') || validFoodInventory(v.foodInventory)) &&
    (!Object.hasOwn(v, 'foodPurchaseFormats') || validFoodPurchaseFormats(v.foodPurchaseFormats)) &&
    (!Object.hasOwn(v, 'financeVault') || (!Object.hasOwn(v, 'finance') && validFinanceVault(v.financeVault))) &&
    (!v.plans ||
      (typeof v.plans === 'object' &&
        Object.values(v.plans).every(
          (p) =>
            p &&
            num(p.start) &&
            num(p.end) &&
            (!Object.hasOwn(p, 'closedAt') || (num(p.closedAt) && p.closedAt >= 0 && p.closedAt < 1440)) &&
            (!Object.hasOwn(p, 'openEnded') || bool(p.openEnded)) &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i &&
                str(i.id) &&
                str(i.name) &&
                (!Object.hasOwn(i, 'needsDecision') || bool(i.needsDecision)) &&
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
        (!Object.hasOwn(x,'conflictOmittedThrough') || date(x.conflictOmittedThrough)) &&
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

