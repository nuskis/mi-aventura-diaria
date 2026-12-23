from datetime import datetime, timezone
from pathlib import Path
from os import environ
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[2]
origin = 'http://mi-aventura.test'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def asset(route):
        url = route.request.url
        if not url.startswith(origin + '/'):
            route.abort()
            return
        path = root / (url.removeprefix(origin + '/').split('?')[0] or 'index.html')
        if path.is_file():
            route.fulfill(path=path, content_type=guess_type(path)[0])
        else:
            route.fulfill(status=404)
    page.route('**/*', asset)
    page.clock.set_fixed_time(datetime(2026, 12, 9, 10, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      s = fresh();
      document.querySelector('main').hidden = false;
      document.querySelector('#authbox').hidden = true;
      tab = 'Hoy';
      render();
    }""")
    expect(page.get_by_role('heading', name='Lista de la compra')).to_have_count(0)
    page.locator('nav [data-tab="Comidas"]').click()
    page.locator('.subnav [data-tab="Compra"]').click()
    expect(page.get_by_role('heading', name='Lista de la compra')).to_be_visible()
    assert page.locator('nav [data-tab]').evaluate_all("(tabs) => tabs.map(tab => tab.dataset.tab)") == [
        'Hoy', 'Agenda', 'Progreso', 'Aventura', 'Comidas', 'Más',
    ]
    expect(page.locator('nav [data-tab="Comidas"]')).to_have_attribute('aria-current', 'page')
    page.set_viewport_size({'width': 320, 'height': 820})
    nav = page.locator('#nav')
    assert nav.evaluate('el => el.scrollWidth <= el.clientWidth')
    assert all(button['y'] == nav.locator('button').first.bounding_box()['y']
               for button in nav.locator('button').evaluate_all('(buttons) => buttons.map(b => ({y: b.getBoundingClientRect().y}))'))
    page.set_viewport_size({'width': 390, 'height': 844})
    expect(page.get_by_text('No hay productos pendientes.', exact=True)).to_be_visible()
    search = page.get_by_label('Producto', exact=True)
    search.fill('platano')
    banana_tile = page.get_by_role('button', name='Plátano', exact=True)
    expect(banana_tile).to_be_visible()
    expect(page.get_by_role('button', name='Huevos', exact=True)).to_have_count(0)
    banana_tile.click()
    banana = page.get_by_role('checkbox', name='Plátano')
    expect(banana).to_be_visible()
    expect(page.get_by_role('button', name='Plátano ✓', exact=True)).to_be_disabled()
    banana.click()
    banana_tile.click()
    expect(banana).not_to_be_checked()
    page.get_by_role('button', name='Quitar Plátano', exact=True).click()
    page.evaluate("""() => {
      s.dayPreferences = { '2026-12-09': {training: 'Sí'}, '2026-12-10': {training: 'Hoy descanso'} };
      render();
    }""")
    expect(page.locator('.meal-plan')).to_have_count(0)
    page.locator('.subnav [data-tab="Alimentación"]').click()
    expect(page.get_by_role('heading', name='Alimentación', exact=True)).to_be_visible()
    expect(page.get_by_role('heading', name='Lista de la compra')).to_have_count(0)
    expect(page.locator('nav [data-tab="Comidas"]')).to_have_attribute('aria-current', 'page')
    # Alta rápida, cantidades independientes y persistencia al cambiar de vivienda.
    page.get_by_text('Despensa · Valladolid', exact=True).click()
    inventory = page.locator('[data-food-inventory]')
    inventory.get_by_text('Seleccionar alimentos del catálogo', exact=True).click()
    inventory.get_by_role('checkbox', name='Huevos', exact=True).check()
    inventory.get_by_role('checkbox', name='Canela', exact=True).check()
    inventory.get_by_role('button', name='Guardar seleccionados').click()
    eggs = inventory.locator('.inventory-entry').filter(has_text='Huevos')
    expect(eggs).to_contain_text('Cantidad sin confirmar')
    eggs.get_by_role('button', name='Añadir cantidad').click()
    editor = page.locator('#food-editor')
    editor.get_by_label('Cantidad', exact=True).fill('6')
    expect(editor.get_by_role('combobox', name='Unidad', exact=True)).to_have_value('unidad')
    editor.get_by_role('button', name='Guardar cantidad').click()
    expect(eggs).to_contain_text('6 unidad')
    eggs.get_by_role('button', name='Editar cantidad').click()
    editor.get_by_label('Cantidad', exact=True).fill('4')
    editor.get_by_role('button', name='Guardar cantidad').click()
    expect(eggs).to_contain_text('4 unidad')
    assert page.evaluate("inventoryProduct('Valladolid','huevos').lots.length === 1 && valid(s)")
    page.evaluate("s.dayPreferences[day()].context = 'Mataró'; render()")
    page.get_by_text('Despensa · Mataró', exact=True).click()
    expect(inventory).to_contain_text('Todavía no hay alimentos registrados.')
    page.evaluate("s.dayPreferences[day()].context = 'Valladolid'; render()")
    page.get_by_text('Despensa · Valladolid', exact=True).click()
    expect(eggs).to_contain_text('4 unidad')
    page.get_by_text('Despensa · Valladolid', exact=True).click()
    page.get_by_text('Plan de comidas', exact=True).click()
    plan = page.locator('.meal-plan')
    length = plan.get_by_label('¿Cuántos días quieres planificar?')
    expect(length).to_have_value('3')
    expect(plan.locator('.meal-plan-day')).to_have_count(3)
    length.select_option('1')
    expect(plan.locator('.meal-plan-day')).to_have_count(1)
    length.select_option('7')
    expect(plan.locator('.meal-plan-day')).to_have_count(7)
    length.select_option('2')
    expect(plan.locator('.meal-plan-day')).to_have_count(2)
    expect(plan.get_by_label('Antes de entrenar · 09/12/2026')).not_to_have_value('none')
    expect(plan.get_by_label('Antes de entrenar · 10/12/2026')).to_have_count(0)
    expect(plan.get_by_label('Almuerzo · media mañana · 09/12/2026')).not_to_have_value('none')
    expect(plan.get_by_label('Merienda · 09/12/2026')).not_to_have_value('none')
    plan.get_by_label('Tipo de día · 09/12/2026').select_option('rest')
    expect(plan.get_by_label('Antes de entrenar · 09/12/2026')).to_have_count(0)
    expect(plan.get_by_label('Desayuno · 09/12/2026')).not_to_have_value('none')
    plan.get_by_label('Comida · 09/12/2026').select_option('none')
    plan.get_by_label('Tipo de día · 09/12/2026').select_option('auto')
    expect(plan.get_by_label('Comida · 09/12/2026')).to_have_value('none')
    plan.get_by_label('Antes de entrenar · 09/12/2026').select_option('0')
    plan.get_by_text('Usar primero lo que tengo', exact=True).click()
    plan.locator('.meal-plan-pantry').get_by_role('checkbox', name='Plátano', exact=True).check()
    expect(plan.locator('[name="mealProduct"][value="Plátano"]')).not_to_be_checked()
    plan.get_by_role('button', name='Generar menú').click()
    expect(plan.get_by_label('Antes de entrenar · 09/12/2026')).to_have_value('0')
    expect(plan.get_by_label('Comida · 09/12/2026')).to_have_value('none')
    expect(plan.get_by_label('Después de entrenar · 09/12/2026')).to_have_value('0')
    expect(plan.locator('[name="mealProduct"][value="Plátano"]')).not_to_be_checked()
    products = plan.locator('[name="mealProduct"]')
    products.evaluate_all("(boxes) => boxes.forEach(box => { box.checked = box.value === 'Plátano'; })")
    expect(plan.locator('[name="mealProduct"][value="Plátano"]')).to_have_count(1)
    plan.get_by_role('button', name='Añadir seleccionados a Compra').click()
    expect(plan.locator('[data-meal-status]')).to_contain_text('1 ingrediente añadido')
    page.locator('.subnav [data-tab="Compra"]').click()
    expect(page.locator('.shopping-tile').get_by_text('Plátano', exact=True)).to_have_count(1)
    assert page.evaluate("s.shoppingList.length === 1 && s.tasks.length === 0")
    page.get_by_role('button', name='Quitar Plátano', exact=True).click()
    page.evaluate("""() => {
      s.dayPreferences['2026-12-09'].training = 'Hoy descanso';
      render();
    }""")
    page.locator('.subnav [data-tab="Alimentación"]').click()
    page.get_by_text('Plan de comidas', exact=True).click()
    expect(length).to_have_value('2')
    expect(plan.get_by_label('Antes de entrenar · 09/12/2026')).to_have_count(0)
    expect(plan.get_by_label('Comida · 09/12/2026')).to_have_value('none')
    page.get_by_text('Plan de comidas', exact=True).click()
    page.get_by_text('Recetario', exact=True).click()
    page.get_by_label('Tipo de día', exact=True).select_option('rest')
    expect(page.locator('.recipe-book').get_by_text('Café con leche y medio plátano', exact=True)).to_be_hidden()
    page.get_by_label('Tipo de día', exact=True).select_option('training')
    page.get_by_label('Momento', exact=True).select_option('before')
    expect(page.locator('.recipe-book').get_by_text('Porridge de plátano con huevos revueltos', exact=True)).to_be_hidden()
    page.locator('.recipe-book').get_by_text('Café con leche y medio plátano', exact=True).click()
    recipe = page.locator('.recipe-card[open]')
    recipe.get_by_role('checkbox', name='Plátano · ½ unidad').check()
    recipe.get_by_role('button', name='Añadir a Compra').click()
    expect(recipe.get_by_role('status')).to_have_text('1 ingrediente añadido a Compra.')
    expect(page.get_by_label('Momento', exact=True)).to_have_value('before')
    assert page.evaluate("s.shoppingList.length === 1 && s.shoppingList[0].name === 'Plátano'")
    recipe.get_by_role('checkbox', name='Plátano · ½ unidad').check()
    recipe.get_by_role('button', name='Añadir a Compra').click()
    expect(recipe.get_by_role('status')).to_have_text('Los ingredientes seleccionados ya están pendientes.')
    page.locator('.subnav [data-tab="Compra"]').click()
    expect(page.get_by_role('checkbox', name='Plátano', exact=True)).to_be_visible()
    expect(page.locator('.shopping-tile').get_by_text('Café', exact=True)).to_have_count(0)
    page.get_by_role('button', name='Quitar Plátano', exact=True).click()
    page.locator('.subnav [data-tab="Alimentación"]').click()
    page.get_by_text('Recetas de la semana', exact=True).click()
    weekly = page.locator('.weekly-recipes')
    card = weekly.locator('section').first
    title = card.get_by_role('heading').inner_text()
    expect(weekly.locator('section')).not_to_have_count(0)
    assert weekly.locator('section').count() <= 2
    assert page.evaluate("""() => {
      const days = proposedMealPlan();
      const selected = days.flatMap(day => day.meals).filter(meal => meal.selected);
      return selected.every(meal => !weeklyRecipeEntry(meal.moment, meal.selected.index));
    }""")
    card.get_by_role('button', name='Guardar en Recetario').click()
    expect(card.get_by_role('button', name='Guardada en Recetario')).to_be_disabled()
    if card.get_by_role('button', name='Añadir al menú').count() == 0:
        page.evaluate("""() => {
          s.dayPreferences[day()].training = 'Sí';
          render();
        }""")
        page.get_by_text('Recetas de la semana', exact=True).click()
    card.get_by_role('button', name='Añadir al menú').click()
    expect(page.locator('[data-meal-status]')).to_contain_text('Receta añadida al menú')
    assert page.locator('.meal-plan select option:checked').all_text_contents().count(title) == 1
    page.get_by_text('Recetario', exact=True).click()
    expect(page.locator('.recipe-book').get_by_text(title, exact=True)).to_be_visible()
    page.get_by_role('button', name='Abrir lista de la compra').click()
    expect(page.locator('.meal-plan')).to_have_count(0)
    page.get_by_label('Producto', exact=True).fill('Producto de prueba')
    page.get_by_role('button', name='Añadir producto', exact=True).click()
    expect(page.get_by_text('Compra sugerida en Froiz.')).to_be_visible()
    product = page.get_by_role('checkbox', name='Producto de prueba')
    product.click()
    expect(page.get_by_text('No hay productos pendientes.', exact=True)).to_be_visible()
    page.get_by_text('Comprados', exact=True).click()
    expect(product).to_be_checked()
    expect(page.get_by_text('Compra sugerida en Froiz.')).to_have_count(0)
    product.click()
    page.get_by_role('button', name='Hacer la compra hoy').click()
    dialog = page.get_by_role('dialog')
    expect(dialog.get_by_label('Comercio')).to_have_value('froiz')
    deadline = dialog.locator('[name=mealDeadline]')
    start = dialog.locator('[name=fixedStart]')
    deadline.fill('09:01')
    start.fill('16:00')
    dialog.get_by_label('Comercio').select_option('corte')
    expect(deadline).to_have_value('09:01')
    expect(start).to_have_value('16:00')
    dialog.get_by_role('button', name='Buscar hueco').click()
    expect(dialog.get_by_role('alert')).to_contain_text('16:51')
    dialog.get_by_label('Comercio').select_option('froiz')
    deadline.fill('')
    start.fill('')
    dialog.get_by_label('Tiempo de ida (hh:mm)').fill('00:06')
    dialog.get_by_label('Tiempo en tienda (hh:mm)').fill('00:29')
    dialog.get_by_label('Tiempo de vuelta (hh:mm)').fill('00:07')
    dialog.get_by_role('button', name='Buscar hueco').click()
    expect(dialog).to_have_count(0)
    assert page.evaluate("""() => {
      const shop = s.tasks.find(t => t.shoppingStore === 'froiz');
      const planned = s.plans[day()].items.find(i => i.taskId === shop.id);
      return shop.mins === 47 && shop.date === day() && !planned.unscheduled &&
        planned.start >= nowMinutes() && planned.end - planned.start === 47 &&
        executionSteps(planned, day()).map(step => step.mins).join(',') === '5,6,29,7';
    }""")
    page.clock.set_fixed_time(datetime(2026, 12, 9, 11, 40, tzinfo=timezone.utc))
    assert page.evaluate("""() => {
      const date = day();
      const plan = s.plans[date];
      s.routineConfig = { ...s.routineConfig, enabled: true };
      const shop = s.tasks.find(t => t.shoppingStore === 'froiz');
      const planned = plan.items.find(i => i.taskId === shop.id);
      // Emula una compra ya planificada por la versión anterior.
      delete shop.shoppingMinutes.review;
      shop.mins = planned.duration = 42;
      shop.from = planned.from += 5;
      reschedule(plan, nowMinutes(), date);
      reschedule(plan, nowMinutes(), date);
      const breakfast = plan.items.find(i => i.name.startsWith('Desayuno'));
      return breakfast && !breakfast.unscheduled && breakfast.start >= nowMinutes() &&
        breakfast.end <= planned.start && planned.duration === 47 &&
        executionSteps(planned, date)[0].name === 'Revisar la lista de la compra';
    }""")
    page.evaluate("""() => {
      const date = day();
      s.mealPlan[date].meals.lunch = 2;
      s.tasks.push({id: 'fixed-meeting', date, name: 'Cita de prueba', cat: 'Organización',
        kind: 'fixed', at: 765, mins: 30, done: false, priority: false});
      s.plans[date].items.push(planItem(s.tasks.at(-1)));
    }""")
    page.locator('nav [data-tab="Hoy"]').click()
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const meal = items.find(i => i.name.includes(' · Lubina con patatas y tomate') &&
        !i.name.startsWith('Preparar'));
      const prep = items.find(i => i.name === 'Preparar · Lubina con patatas y tomate');
      const fixed = items.find(i => i.taskId === 'fixed-meeting');
      const snack = items.find(i => i.name.startsWith('Merienda · '));
      return meal && prep && !meal.unscheduled && !prep.unscheduled && prep.duration === 30 &&
        prep.end === meal.start && (prep.start >= fixed.end || meal.end <= fixed.start) &&
        fixed.start === 765 && snack && !snack.unscheduled;
    }""")
    expect(page.get_by_label('Producto', exact=True)).to_have_count(0)
    page.locator('nav [data-tab="Comidas"]').click()
    page.locator('.subnav [data-tab="Compra"]').click()
    expect(product).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.evaluate("""() => {
      s.tasks.push({id: 'future-fixed', date: datePlus(day(), 1), name: 'Cita futura', cat: 'Organización',
        kind: 'fixed', at: 765, mins: 30, done: false, priority: false});
    }""")
    page.locator('nav [data-tab="Agenda"]').click()
    preparation = page.locator('.slot').get_by_text('Preparar · Lubina con patatas y tomate', exact=True)
    expect(preparation).to_be_visible()
    ingredients = preparation.locator('..').locator('.meal-ingredients')
    expect(ingredients.get_by_text('Lubina · 1 unidad', exact=True)).to_be_hidden()
    ingredients.get_by_text('Ingredientes', exact=True).click()
    expect(ingredients.get_by_text('Lubina · 1 unidad', exact=True)).to_be_visible()
    expect(ingredients.get_by_text('Preparación', exact=True)).to_be_visible()
    expect(ingredients.get_by_text('Patatas · 300 g', exact=True)).to_be_visible()
    meal = page.locator('.slot').get_by_text('Comer y desconectar del trabajo · Lubina con patatas y tomate', exact=True)
    expect(meal).to_be_visible()
    meal_details = meal.locator('..').locator('.meal-ingredients')
    meal_details.get_by_text('Ingredientes', exact=True).click()
    expect(meal_details.get_by_text('Preparación', exact=True)).to_be_visible()
    expect(ingredients.get_by_text('Haz la lubina a la plancha', exact=False)).to_be_visible()
    page.locator('#agenda-date').fill('2026-12-10')
    assert page.evaluate("""() => {
      const plan = s.plans['2026-12-10'];
      return plan.items.some(i => i.name.startsWith('Desayuno · ')) &&
        plan.items.some(i => i.taskId === 'future-fixed' && i.start === 765);
    }""")
    # Reposición automática, marcas persistidas y lista separada por vivienda.
    page.evaluate("""() => {
      s.dayPreferences[day()].context = 'Valladolid';
      registerAvailableFoods('Valladolid',['Sal']);
      updateInventoryProduct('Valladolid','sal','basic','low');
      render();
    }""")
    page.locator('nav [data-tab="Comidas"]').click()
    page.locator('.subnav [data-tab="Compra"]').click()
    salt = page.locator('.shopping-tile').filter(has=page.get_by_role('checkbox', name='Sal', exact=True))
    expect(salt).to_contain_text('Reponer básico')
    salt.get_by_role('checkbox', name='Sal', exact=True).click()
    assert page.evaluate("shoppingProductsAt(day()).some(item=>item.name==='Sal'&&item.checked)")
    page.evaluate("""() => {
      updateInventoryProduct('Valladolid','sal','basic','available');
      render();
    }""")
    page.get_by_text('Comprados', exact=True).click()
    expect(salt.get_by_role('checkbox', name='Sal', exact=True)).to_be_checked()
    salt.get_by_role('checkbox', name='Sal', exact=True).click()
    assert page.evaluate("!shoppingProductsAt(day()).some(item=>item.name==='Sal')")
    expect(salt).to_have_count(0)
    page.evaluate("""() => {
      s.dayPreferences[day()].context = 'Mataró';
      render();
    }""")
    expect(page.locator('.shopping-tile').filter(has_text='Producto de prueba')).to_have_count(0)
    page.evaluate("""() => {
      s.shoppingList.push({id:'legacy-test',name:'Producto antiguo',checked:false});
      render();
    }""")
    page.get_by_text('Productos anteriores sin vivienda (1)', exact=True).click()
    page.get_by_role('button', name='Asignar a Mataró').click()
    expect(page.get_by_role('checkbox', name='Producto antiguo', exact=True)).to_be_visible()
    assert page.evaluate("shoppingProductsAt(day()).some(item=>item.home==='Mataró'&&item.name==='Producto antiguo')")
    assert not errors, errors
    print('Móvil: navegación Comidas, menú y lista separados, ingredientes compartidos y compra planificada')
