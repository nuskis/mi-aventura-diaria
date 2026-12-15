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
    # Se aísla la interfaz de compra con una necesidad determinista.
    page.evaluate("""() => {
      s=fresh();
      s.context='Mataró';
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      proposedMealPlan=()=>[{date:day(),meals:[{moment:'lunch',selected:{recipe:['Test','both',5,[['Pasta integral','180 g en seco']]]}}]}];
      tab='Compra';
      render();
    }""")
    page.get_by_text('Revisar antes de comprar (1)', exact=True).click()
    review=page.locator('[data-food-review]')
    review.locator('select').select_option('buy')
    review.get_by_role('button',name='Guardar comprobaciones').click()
    pasta=page.locator('.shopping-tile').filter(has=page.get_by_role('checkbox',name='Pasta integral',exact=True))
    expect(pasta).to_contain_text('cantidad por confirmar')
    assert page.evaluate("inventoryProduct('Mataró','pasta integral').lots.length===0")
    review.locator('select').select_option('reset')
    review.get_by_role('button',name='Guardar comprobaciones').click()
    expect(pasta).to_have_count(0)
    page.evaluate("""() => {
      updateInventoryProduct('Mataró','pasta integral','quantity','unavailable');
      render();
    }""")
    expect(pasta).to_contain_text('180 g')
    pasta.get_by_role('button',name='Formato habitual').click()
    editor=page.locator('#food-format-editor')
    editor.locator('[name="quantity"]').fill('500')
    editor.locator('[name="unit"]').select_option('g')
    editor.locator('[name="state"]').select_option('dry')
    editor.get_by_role('button',name='Guardar formato').click()
    expect(pasta).to_contain_text('1 envase de 500 g')
    pasta.get_by_role('checkbox',name='Pasta integral',exact=True).click()
    page.get_by_text('Comprados',exact=True).click()
    expect(pasta).to_contain_text('1 envase de 500 g')
    assert page.evaluate("s.shoppingList[0].packPlan.total===500 && valid(s)")
    assert not errors, errors
    print('Compra: revisión agrupada, cantidad desconocida, formato compatible y propuesta conservada')
    checkout=page.get_by_role('button',name='Finalizar compra',exact=True)
    checkout.click()
    dialog=page.locator('#checkout-editor')
    expect(dialog.locator('[name="quantity0"]')).to_have_value('500')
    dialog.get_by_role('button',name='Cancelar').click()
    assert page.evaluate("s.shoppingList.length===1 && inventoryProduct('Mataró','pasta integral').lots.length===0")
    checkout.click()
    dialog.locator('[name="quantity0"]').fill('400')
    dialog.get_by_role('button',name='Confirmar compra').click()
    expect(dialog).not_to_be_visible()
    assert page.evaluate("s.shoppingList.length===0 && inventoryProduct('Mataró','pasta integral').lots[0].quantity===400 && valid(s)")
    assert not errors, errors
    print('Compra confirmada con cantidad real y cancelación previa')
    # Aislamos el horario para probar los eventos reales sin regenerar el menú.
    page.evaluate("""() => {
      const title='Yogur con fresas', date=day();
      const task={id:'snack-test',name:'Merienda',date,mealMoment:'snack',cat:'Salud',kind:'window',mins:5,done:false};
      s.tasks.push(task);
      const item={...planItem(task),mealRecipe:title,status:'pending'};
      const plan={items:[item],start:500};
      getPlan=()=>plan;
      reschedule=()=>{};
      ensureInventoryProduct('Mataró','Fresas');
      saveInventoryLot('Mataró','fresas',{quantity:300,unit:'g',state:'',storage:'fridge'});
      render=()=>{
        document.querySelector('#app').innerHTML=scheduledMealIngredients(item)+
          '<button data-action="'+(task.done?'plan-undo':'plan-done')+'" data-id="'+item.id+'">Cambiar estado</button>';
      };
      render();
    }""")
    page.get_by_text('Raciones a preparar · 1',exact=True).click()
    page.locator('input[name="count"]').fill('2')
    page.get_by_role('button',name='Guardar raciones').click()
    change=page.get_by_role('button',name='Cambiar estado')
    change.click()
    assert page.evaluate("inventoryProduct('Mataró','fresas').lots[0].quantity===100")
    change.click()
    assert page.evaluate("inventoryProduct('Mataró','fresas').lots[0].quantity===300")
    assert not errors, errors
    print('Consumo de dos raciones y restauración en móvil')
    portions=page.get_by_text('Raciones a preparar · 2',exact=True)
    if not page.locator('input[name="count"]').is_visible():
        portions.click()
    page.get_by_role('button',name='Sobras',exact=True).click()
    change.click()
    assert page.evaluate("inventoryProduct('Mataró','fresas').lots[0].quantity===300 && s.tasks.find(t=>t.id==='snack-test').foodReceipt.count===0")
    assert not errors, errors
    print('Sobras sin segundo descuento')
