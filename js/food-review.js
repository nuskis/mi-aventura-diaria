'use strict';

// La comprobación de suficiencia se refiere a estas necesidades y existencias, no a una cantidad inventada.
function foodReviewSignature(group,entry) {
  return JSON.stringify([group.demands.map(demand=>[demand.date,demand.moment,demand.sourceText]),
    entry.tracking,entry.availability,entry.quantityConfirmed===true,entry.lots]);
}
function reviewedFoodNeed(group) {
  const result=foodNeedResult(group);
  const entry=group.home?inventoryProduct(group.home,group.id):null;
  const review=entry?.menuReview;
  if(!review||review.signature!==foodReviewSignature(group,entry))return result;
  return {...result,reviewed:true,shortages:[],status:review.decision==='enough'?'covered':'buy',
    note:review.decision==='enough'?'Suficiente para las necesidades comprobadas':'Necesito comprar · cantidad por confirmar'};
}
function reviewFoodNeeds(date,decisions,days=proposedMealPlan()) {
  const home=foodHome(date);
  if(!home)return 0;
  let changed=0;
  for(const group of collectFoodNeeds(days)){
    if(group.home!==home||!decisions.has(group.id))continue;
    const decision=decisions.get(group.id);
    const previous=reviewedFoodNeed(group);
    if(decision==='reset'&&previous.reviewed){
      delete inventoryProduct(home,group.id).menuReview;
      changed++;
      continue;
    }
    if(!['enough','buy'].includes(decision)||previous.status!=='review')continue;
    const entry=ensureInventoryProduct(home,group.name);
    if(!entry)continue;
    // Se registra lo conocido, sin crear lotes ni declarar agotado un alimento compartido.
    // Una revisión de menú no sustituye una cantidad explícita.
    if(!entry.lots.length&&!entry.quantityConfirmed&&entry.availability!=='unavailable'){
      entry.availability=decision==='enough'?'available':'low';
    }
    entry.menuReview={decision,signature:foodReviewSignature(group,entry)};
    changed++;
  }
  return changed;
}
function foodReviewPanel(date,needs) {
  const home=foodHome(date);
  if(!home)return '';
  const review=needs.filter(need=>need.home===home&&(need.status==='review'||need.reviewed));
  if(!review.length)return '';
  const pending=review.filter(need=>need.status==='review').length;
  return '<details class="fold" data-food-review><summary>Revisar antes de comprar ('+pending+')</summary>'+
    '<p class="muted">Comprueba solo lo que necesitas para las próximas comidas. Deja sin responder lo que no sepas.</p>'+
    '<form data-form="food-review"><input type="hidden" name="home" value="'+esc(home)+'">'+
    review.map(need=>{
      const amounts=need.demands.map(demand=>demand.sourceText).join(' + ');
      return '<div class="row"><div><strong>'+esc(need.name)+'</strong><p class="muted">'+esc(need.note)+
        (amounts?' · '+esc(amounts):'')+'</p></div><label>Comprobación de '+esc(need.name)+
        '<select name="review:'+esc(need.id)+'">'+(need.reviewed?
          '<option value="">Conservar comprobación</option><option value="reset">Volver a comprobar</option>':
          '<option value="">Sin comprobar</option><option value="enough">Tengo suficiente</option><option value="buy">Necesito comprar</option>')+
        '</select></label></div>';
    }).join('')+'<button class="primary">Guardar comprobaciones</button></form></details>';
}
