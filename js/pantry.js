'use strict';

// Una existencia desconocida nunca equivale a cero ni a cantidad suficiente.
// Las cantidades se comparan solo en la misma unidad y estado del alimento.
const pantryUnits = ['g','ml','unidad','pieza'];
const pantryStates = ['', 'dry', 'raw', 'cooked', 'cooked,drained', 'frozen', 'cleaned'];
function pantryLocation(date) {
  const context = dayPreferences(date).context;
  return context === 'Valladolid' || context === 'Mataró' ? context : null;
}
function pantryEntries(context) {
  return ['Valladolid','Mataró'].includes(context) && Array.isArray(s.pantry?.[context]) ? s.pantry[context] : [];
}
function savePantryEntry(context, values) {
  if (!['Valladolid','Mataró'].includes(context)) return false;
  const name = String(values.name || '').trim();
  const mode = values.mode;
  const amount = String(values.amount ?? '').trim().replace(',','.');
  const quantity = Number(amount);
  const unit = values.unit, state = values.state || '';
  if (!name || name.length > 120 || !['quantity','available','unavailable'].includes(mode)) return false;
  if (mode === 'quantity' && (!amount || !Number.isFinite(quantity) || quantity < 0 ||
      !pantryUnits.includes(unit) || !pantryStates.includes(state))) return false;
  const entries = pantryEntries(context);
  const entry = {name, mode, ...(mode === 'quantity' ? {quantity,unit,state} : {})};
  const key = shoppingProductKey(name);
  s.pantry ??= {};
  s.pantry[context] = [...entries.filter(item=>shoppingProductKey(item.name)!==key),entry];
  return true;
}
function removePantryEntry(context, key) {
  if (!['Valladolid','Mataró'].includes(context) || !s.pantry?.[context]) return false;
  const entries = pantryEntries(context);
  s.pantry[context] = entries.filter(item=>shoppingProductKey(item.name)!==key);
  return entries.length !== s.pantry[context].length;
}
function pantryAmountText(entry) {
  if (entry.mode === 'available') return 'Disponible · cantidad sin confirmar';
  if (entry.mode === 'unavailable') return 'No disponible';
  const labels = {'dry':'en seco','raw':'crudo','cooked':'cocido','cooked,drained':'cocido y escurrido','frozen':'congelado','cleaned':'limpio'};
  return entry.quantity + ' ' + entry.unit + (entry.state ? ' · ' + (labels[entry.state] || entry.state) : '');
}
function pantryPanel(date) {
  const context = pantryLocation(date);
  if (!context) return '<details class="fold"><summary>Despensa</summary><p>Confirma una vivienda para consultar existencias.</p></details>';
  const entries = pantryEntries(context).slice().sort((a,b)=>a.name.localeCompare(b.name,'es'));
  return '<details class="fold" data-pantry><summary>Despensa · '+esc(context)+'</summary>'+
    '<p class="muted">Registra cantidades personales o disponibilidad de básicos y alimentos compartidos. Guardar un producto existente actualiza su ficha.</p>'+
    (entries.length ? '<ul>'+entries.map(entry=>'<li>'+esc(entry.name)+' · '+esc(pantryAmountText(entry))+
      ' <button type="button" data-action="pantry-remove" data-name="'+esc(shoppingProductKey(entry.name))+'" aria-label="Quitar de despensa '+esc(entry.name)+'">×</button></li>').join('')+'</ul>' : '<p class="muted">Todavía no hay existencias registradas.</p>')+
    '<form data-form="pantry-entry"><label>Alimento<input name="name" maxlength="120" required></label>'+
    '<label>Existencias<select name="mode"><option value="quantity">Cantidad personal</option><option value="available">Disponible sin cantidad</option><option value="unavailable">No disponible</option></select></label>'+
    '<label>Cantidad (si se conoce)<input name="amount" type="number" min="0" step="any"></label>'+
    '<label>Unidad<select name="unit">'+pantryUnits.map(unit=>'<option>'+unit+'</option>').join('')+'</select></label>'+
    '<label>Estado<select name="state"><option value="">Sin especificar</option><option value="dry">En seco</option><option value="raw">Crudo</option><option value="cooked">Cocido</option><option value="cooked,drained">Cocido y escurrido</option><option value="frozen">Congelado</option><option value="cleaned">Limpio</option></select></label>'+
    '<button class="primary">Guardar existencia</button></form></details>';
}

// Solo se descuentan necesidades homogéneas verificables de la vivienda actual.
// Los rangos, las cantidades aproximadas y los estados distintos requieren revisión.
function pantryNeed(product, amounts, context) {
  const entry = pantryEntries(context).find(item=>shoppingProductKey(item.name)===shoppingProductKey(product));
  const original = [...amounts].map(([amount,count])=>count>1 ? count+' × '+amount : amount).join(' + ');
  if (!entry || entry.mode !== 'quantity') return {text:original,covered:false,
    note:entry?.mode==='available'?'Disponible · comprobar cantidad':entry?.mode==='unavailable'?'No disponible':''};
  const parsed = [...amounts].map(([amount,count])=>({ ...parseRecipeAmount(amount), count }));
  if (!parsed.length || !parsed.every(a=>a.kind==='exact' && a.unit===entry.unit &&
      a.states.slice().sort().join(',')===entry.state && Number.isFinite(a.min)))
    return {text:original,covered:false,note:'Existencia registrada · comprobar unidad y cantidad'};
  const total = parsed.reduce((sum,a)=>sum+a.min*a.count,0);
  const missing = Math.max(0,Math.round((total-entry.quantity)*1000)/1000);
  return {text:missing+' '+entry.unit,covered:missing===0,note:'Necesidad neta · hay '+pantryAmountText(entry)};
}
