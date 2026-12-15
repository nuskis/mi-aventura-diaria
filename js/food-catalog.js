'use strict';

// El identificador coincide con el de Compra; no se fusionan alimentos distintos.
const foodTrackingLabels = Object.freeze({quantity:'Cantidad',basic:'Básico',shared:'Compartido'});
const foodStorageLabels = Object.freeze({pantry:'Despensa',fridge:'Nevera',freezer:'Congelador'});
const foodAvailabilityLabels = Object.freeze({unknown:'Sin comprobar',available:'Disponible',low:'Queda poco',unavailable:'Agotado'});
const foodUnits = ['g','ml','unidad','pieza'];
const foodStates = {'':'Sin especificar',dry:'En seco',raw:'Crudo',cooked:'Cocinado',drained:'Escurrido','cooked,drained':'Cocido y escurrido',frozen:'Congelado',cleaned:'Limpio'};
const basicFoodKeys = new Set(['cafe','canela','aceite de oliva virgen extra','vinagre','sal','pimienta negra','perejil','oregano','albahaca','pimenton','hierbas provenzales']);
const unitFoodKeys = new Set(['huevos','platano','manzana','limon','tomate','tomates cherry','lubina','dorada','yogur bifidus','yogur natural desnatado','yogur de proteinas']);
const fridgeFoodKeys = new Set(['salmón fresco','bacalao fresco','pimiento rojo','huevos','leche semidesnatada','brotes tiernos','espinacas','lechuga','fresas','champiñones','setas','esparragos verdes','brocoli','judias verdes','zanahoria'].map(shoppingProductKey));
function foodProductId(name) {
  return typeof name === 'string' ? shoppingProductKey(name).replace(/\s+/g,' ') : '';
}
function foodCatalog() {
  const products = new Map();
  for (const [category,names] of Object.entries(shoppingCatalog)) {
    if (category === 'Hogar y animales') continue;
    for (const name of names) products.set(foodProductId(name),{id:foodProductId(name),name,category});
  }
  for (const recipe of Object.values(recipesByMoment).flat()) {
    for (const [name] of recipe[3]) {
      const id = foodProductId(name);
      if (id && !products.has(id)) products.set(id,{id,name,category:'Otros alimentos'});
    }
  }
  return [...products.values()];
}
function foodProductDefaults(name) {
  const id = foodProductId(name);
  const known = foodCatalog().find(product=>product.id===id);
  const category = known?.category;
  const storage = category==='Congelados'?'freezer':
    category==='Lácteos y refrigerados'||category==='Carne, pescado y huevos'||fridgeFoodKeys.has(id)?'fridge':'pantry';
  return {id,name:known?.name || name.trim(),category:category||'Otros alimentos',
    tracking:basicFoodKeys.has(id)?'basic':'quantity',storage,
    unit:id.startsWith('leche ')?'ml':unitFoodKeys.has(id)?'unidad':'g'};
}
