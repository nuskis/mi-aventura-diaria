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
      s=fresh();
      s.context='Mataró';
      s.mealPlanLength=1;
      s.mealPlan={[day()]:{mode:'training',meals:{lunch:0}}};
      document.querySelector('main').hidden=false;
      document.querySelector('#authbox').hidden=true;
      render=()=>{document.querySelector('#app').innerHTML=shoppingMealPlan()+shoppingRecipes()};
      render();
    }""")
    page.locator('.recipe-book > summary').click()
    name='Ensalada de pasta con pavo y queso fresco'
    page.locator('.recipe-book').get_by_text(name,exact=True).click()
    book=page.locator('.recipe-book')
    book.get_by_role('button',name='☆ Favorita').click()
    book.locator('[data-recipe-filter="preference"]').select_option('favorite')
    expect(book.locator('.recipe-card:not([hidden])')).to_have_count(1)
    expect(book.locator('.recipe-card:not([hidden])')).to_contain_text(name)
    page.locator('.meal-plan > summary').click()
    page.locator('.meal-plan').get_by_text('Alternativas del plan (3)',exact=True).first.click()
    page.locator('[data-action="choose-alternative"][data-moment="lunch"]').first.click()
    assert page.evaluate('s.mealPlan[day()].meals.lunch!==0 && valid(s)')
    assert not errors, errors
    print('Favorita, filtro y cambio puntual de receta en móvil')
    book.locator('[data-recipe-filter="preference"]').select_option('')
    original=page.evaluate("recipesByMoment.lunch[s.mealPlan[day()].meals.lunch][0]")
    card=book.locator('.recipe-card').filter(has=page.get_by_text(original,exact=True))
    if not card.locator('button[data-value="discarded"]').is_visible():
        card.locator('summary').click()
    card.get_by_role('button',name='No volver a sugerir').click()
    assert page.evaluate("title=>proposedMealPlan()[0].meals.find(m=>m.moment==='lunch').selected.recipe[0]!==title",original)
    book.locator('[data-recipe-filter="preference"]').select_option('discarded')
    expect(book.locator('.recipe-card:not([hidden])')).to_have_count(1)
    card.get_by_role('button',name='Volver a sugerir').click()
    expect(book.locator('.recipe-card:not([hidden])')).to_have_count(0)
    assert not errors, errors
    print('Exclusión reversible con sustitución de receta pendiente')
    book.locator('[data-recipe-filter="preference"]').select_option('')
    dish=book.locator('.recipe-card').filter(has=page.get_by_text('Huevos al plato con lentejas y espinacas',exact=True))
    if not dish.locator('.nutrition').is_visible():
        dish.locator('summary').first.click()
    dish.locator('.nutrition summary').click()
    expect(dish.locator('.nutrition')).to_contain_text('718 kcal')
    expect(dish.locator('.nutrition')).to_contain_text('Revuelto de champiñones con jamón')
    assert not errors, errors
    print('Ficha nutricional por ración y comparación en móvil')
