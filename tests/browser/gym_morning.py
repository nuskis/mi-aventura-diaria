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
    page.clock.set_fixed_time(datetime(2026, 12, 6, 6, tzinfo=timezone.utc))
    page.goto(origin)
    page.evaluate("""() => {
      window.prepareMorning = (withMeeting) => {
        s = fresh();
        const d = day();
        s.dayPreferences = {[d]:{training:'Sí', gymFrom:'07:00', gymTo:'09:00', workToday:false}};
        if (withMeeting) s.tasks.push({
          id:'meeting', name:'Reunión de proyecto', cat:'Trabajo', mins:60,
          date:d, kind:'fixed', at:480, workMeeting:true, priority:false, done:false,
        });
        document.querySelector('main').hidden = false;
        document.querySelector('#authbox').hidden = true;
        buildDay(d, 360, 1320, dayPreferences(d));
        tab = 'Hoy';
        render();
      };
      prepareMorning(false);
    }""")
    assert page.evaluate("""() => {
      const d = day(), items = s.plans[d].items;
      const find = (key) => items.find(i => s.tasks.some(t => t.id === i.taskId &&
        t.routineKey === 'routine:' + d + ':' + key));
      const [morning, light, gym, shower, meal, teeth] =
        ['morning','prebreakfast','gym','shower','postbreakfast','teeth'].map(find);
      const steps = executionSteps(gym, d).map(x => x.name);
      const coffee = executionSteps(morning, d).find(x => x.name === 'Tomar café tranquilamente');
      return [morning, light, gym, shower, meal, teeth].every(i => !i.unscheduled) &&
        coffee?.mins >= 15 && morning.end <= light.start && light.end <= gym.start &&
        gym.start >= gym.from && gym.end <= gym.to && gym.end <= shower.start &&
        shower.end <= meal.start && meal.end + 30 <= teeth.start &&
        steps.join('|') === 'Vestirme y preparar bolsa|Desplazamiento al gimnasio|Entrenamiento|Regreso a casa';
    }""")
    page.evaluate("prepareMorning(true)")
    warning = page.locator('.notice').filter(has_text='Gimnasio pendiente')
    expect(warning).to_be_visible()
    expect(warning).to_contain_text('Reunión de proyecto (08:00–09:00)')
    assert page.evaluate("""() => {
      const d = day(), items = s.plans[d].items;
      const find = (key) => items.find(i => s.tasks.some(t => t.id === i.taskId &&
        t.routineKey === 'routine:' + d + ':' + key));
      const [light, gym, shower, meal, teeth] =
        ['prebreakfast','gym','shower','postbreakfast','teeth'].map(find);
      return gym.unscheduled && light.gymMealDeferred && !shower.unscheduled &&
        meal.name.startsWith('Desayuno') && !meal.unscheduled && !teeth.unscheduled &&
        meal.end + 30 <= teeth.start && items.find(i => i.taskId === 'meeting').start === 480;
    }""")
    expect(warning.get_by_role('button', name='Aceptar nueva franja')).to_be_visible()
    warning.get_by_role('button', name='Aceptar nueva franja').click()
    expect(warning).to_have_count(0)
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const gym = items.find(i => i.name === 'Ir al gimnasio');
      const meeting = items.find(i => i.taskId === 'meeting');
      return !gym.unscheduled && gym.start >= meeting.end && meeting.start === 480;
    }""")
    assert not errors, errors
    print('Móvil: secuencia de gimnasio, reunión protegida, desayuno alternativo y nueva franja con confirmación')
