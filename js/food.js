'use strict';

// La navegación separa el menú de la lista; ambos siguen utilizando el mismo estado.
function foodPanel(date) {
  return '<section class="panel food-page"><header class="shopping-heading"><h2>Alimentación</h2>'+
    '<button type="button" data-tab="Compra">Abrir lista de la compra</button></header>'+
    '<p class="muted">Menú y recetario · '+esc(dayPreferences(date).context)+'</p>'+
    shoppingMealPlan()+inventoryPanel(date)+shoppingWeeklyRecipes()+shoppingRecipes()+'</section>';
}
