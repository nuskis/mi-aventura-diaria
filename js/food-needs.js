'use strict';

// Demanda por fecha y vivienda. No cambia el menú, las existencias ni la lista manual.
function collectFoodNeeds(days) {
  const groups=new Map();
  function group(home,name){
    const id=foodProductId(name),key=JSON.stringify([home,id]);
    if(!groups.has(key))groups.set(key,{home,id,name,demands:[],restock:false});
    return groups.get(key);
  }
  for(const {date,meals} of days){
    const home=foodHome(date);
    for(const {moment,selected,locked,servings} of meals){
      if(locked||!selected)continue;
      const meal=typeof consumptionServings==='function'&&typeof mealPlanProgress==='function'?mealPlanProgress(date,moment).task:null;
      const count=servings??(meal?consumptionServings(meal,selected.recipe[0]):1);
      if(!count||meal?.foodReceipt)continue;
      for(const ingredient of recipeIngredients(selected.recipe)){
        if(count!==1&&ingredient.max!=null){ingredient.max*=count;ingredient.min*=count;}
        group(home,ingredient.product).demands.push({...ingredient,date,moment});
      }
    }
  }
  // La reposición se propone solo para viviendas incluidas en el horizonte.
  const homes=new Set(days.map(({date})=>foodHome(date)).filter(Boolean));
  for(const home of homes){
    for(const entry of inventoryAt(home)){
      if(entry.tracking==='basic'&&['low','unavailable'].includes(entry.availability))
        group(home,entry.name).restock=true;
    }
  }
  return [...groups.values()].sort((a,b)=>(a.home||'').localeCompare(b.home||'','es')||a.name.localeCompare(b.name,'es'));
}
// A igualdad de caducidad se termina primero el envase abierto.
function compareFoodLots(a,b) {
  return (a.expiry||'9999-12-31').localeCompare(b.expiry||'9999-12-31')||
    Number(Boolean(b.opened))-Number(Boolean(a.opened));
}
function usableFoodLot(lot,demand){
  if(lot.expiry&&lot.expiry<demand.date)return false;
  const state=demand.states.slice().sort().join(',');
  // No se presume que un alimento congelado esté descongelado ni se convierte
  // de crudo a cocinado, peso escurrido o unidades sin equivalencias comprobadas.
  if(lot.storage==='freezer'&&!demand.states.includes('frozen'))return false;
  return lot.unit===demand.unit&&lot.state===state;
}
function foodNeedResult(group){
  const {home,id,demands,restock}=group;
  const entry=home?inventoryProduct(home,id):null;
  const result={...group,status:'review',shortages:[],note:'Existencias sin comprobar'};
  if(!home)return {...result,note:'Vivienda sin confirmar'};
  if(restock)return {...result,status:'buy',note:entry.availability==='low'?'Reponer básico: queda poco':'Reponer básico: agotado'};
  if(entry?.tracking==='basic'&&entry.availability==='available')
    return {...result,status:'covered',note:'Básico disponible; no se ha verificado la cantidad exacta'};
  if(!entry||entry.availability==='unknown')return result;
  if(entry.tracking==='shared')return {...result,note:'Alimento compartido: comprobar cantidad disponible'};
  if(entry.availability==='low'&&entry.tracking==='quantity')
    return {...result,note:'Queda poco: comprobar cantidad'};
  if(entry.availability==='unavailable'&&entry.lots.length)
    return {...result,note:'Existencia agotada y cantidades registradas: comprobar'};
  const confirmed=entry.availability==='unavailable'||entry.quantityConfirmed===true;
  const lots=entry.lots.map(lot=>({...lot,remaining:lot.quantity})).sort(compareFoodLots);
  let uncertain=false;
  for(const demand of demands.slice().sort((a,b)=>a.date.localeCompare(b.date))){
    if(!['exact','range'].includes(demand.kind)||!foodUnits.includes(demand.unit)||!Number.isFinite(demand.max)){
      uncertain=true;continue;
    }
    let remaining=demand.max;
    if(entry.availability==='unavailable') {
      result.shortages.push({unit:demand.unit,state:demand.states.slice().sort().join(','),amount:remaining,date:demand.date});
      continue;
    }
    for(const lot of lots){
      if(!usableFoodLot(lot,demand))continue;
      const used=Math.min(lot.remaining,remaining);
      lot.remaining-=used;remaining-=used;
      if(remaining<=1e-8)break;
    }
    if(remaining>1e-8){
      // Si hay otra presentación, estado o conservación, revisar antes de comprar.
      if(lots.some(lot=>lot.remaining>1e-8&&(!lot.expiry||lot.expiry>=demand.date)&&!usableFoodLot(lot,demand)))uncertain=true;
      result.shortages.push({unit:demand.unit,state:demand.states.slice().sort().join(','),amount:Math.round(remaining*1e6)/1e6,date:demand.date});
    }
  }
  if(uncertain)return {...result,note:'Comprobar cantidades, unidades, estado o conservación'};
  if(result.shortages.length)return {...result,status:confirmed?'buy':'review',
    note:confirmed?'Falta cantidad según existencias confirmadas':'Cantidad registrada insuficiente; comprobar existencias restantes'};
  if(demands.length)return {...result,status:'covered',note:'Cantidad registrada suficiente según el menú'};
  return result;
}
function calculateFoodNeeds(days){
  return collectFoodNeeds(days).map(typeof reviewedFoodNeed==='function'?reviewedFoodNeed:foodNeedResult);
}
function formatFoodShortages(shortages){
  const totals=new Map();
  for(const {unit,state,amount} of shortages){
    const key=JSON.stringify([unit,state]);
    totals.set(key,(totals.get(key)||0)+amount);
  }
  return [...totals].map(([key,amount])=>{
    const [unit,state]=JSON.parse(key);
    return new Intl.NumberFormat('es-ES',{maximumFractionDigits:3}).format(amount)+' '+unit+
      (state?' · '+foodStates[state]:'');
  }).join(' + ');
}
function foodNeedsPanel(date,needs=calculateFoodNeeds(proposedMealPlan())){
  const home=foodHome(date);
  const sections=[...new Set(needs.map(entry=>entry.home))].sort((a,b)=>Number(b===home)-Number(a===home));
  return '<details class="fold"><summary>Necesidades del menú</summary>'+
    '<p class="muted">Los faltantes confirmados de esta vivienda aparecen automáticamente en la lista. Revisa las existencias desconocidas antes de comprar.</p>'+
    (sections.map(location=>{
      const entries=needs.filter(entry=>entry.home===location);
      return '<h3>'+esc(location||'Ubicación sin confirmar')+'</h3>'+
        [['buy','Comprar o reponer'],['review','Comprobar'],['covered','Disponible']].map(([status,label])=>{
          const rows=entries.filter(entry=>entry.status===status);
          if(!rows.length)return '';
          return '<h4>'+label+'</h4><ul>'+rows.map(entry=>'<li><strong>'+esc(entry.name)+'</strong> · '+esc(entry.note)+
            (entry.shortages.length?' · Cantidad pendiente de cubrir: '+esc(formatFoodShortages(entry.shortages)):'')+'</li>').join('')+'</ul>';
        }).join('');
    }).join('')||'<p class="muted">Sin necesidades calculadas.</p>')+'</details>';
}
