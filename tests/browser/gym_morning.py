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
      window.prepareMorning = (withMeeting, locked=false) => {
        s = fresh();
        const d = day();
        s.dayPreferences = {[d]:{training:'Sí', gymFrom:'07:00', gymTo:'09:00', workToday:false}};
        if (withMeeting) s.tasks.push({
          id:'meeting', name:'Reunión de proyecto', cat:'Trabajo', mins:60,
          date:d, kind:'fixed', at:480, workMeeting:true, priority:false, done:false,
        });
        if (locked) {
          ensureRoutine(d,dayPreferences(d),{enabled:false});
          s.tasks.find(t=>t.routineKey==='routine:'+d+':gym').keepDate=true;
        }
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
    expect(warning).to_have_count(0)
    assert page.evaluate("""() => {
      const items=s.plans[day()].items;
      const gym=items.find(i=>i.name==='Ir al gimnasio');
      const meeting=items.find(i=>i.taskId==='meeting');
      return meeting.start===480 && meeting.end===540 && !gym.unscheduled &&
        gym.start>=meeting.end && gym.end-gym.start===140;
    }""")
    # La franja protegida requiere confirmación para mover el entrenamiento.
    page.evaluate("prepareMorning(true,true)")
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
        recipesByMoment.breakfast.some(r => r[0] === meal.mealRecipe && r[1] !== 'training') &&
        !mealPlanTraining(d) &&
        meal.end + 30 <= teeth.start && items.find(i => i.taskId === 'meeting').start === 480;
    }""")
    expect(warning.get_by_role('button', name='Aceptar nueva franja')).to_be_visible()
    warning.get_by_role('button', name='Aceptar nueva franja').click()
    expect(warning).to_have_count(0)
    assert page.evaluate("""() => {
      const items = s.plans[day()].items;
      const gym = items.find(i => i.name === 'Ir al gimnasio');
      const meeting = items.find(i => i.taskId === 'meeting');
      const meal = items.find(i => s.tasks.some(t => t.id === i.taskId && t.routineKey === 'routine:' + day() + ':postbreakfast'));
      return !gym.unscheduled && gym.start >= meeting.end && meeting.start === 480 &&
        mealPlanTraining(day()) && recipesByMoment.after.some(r => r[0] === meal.mealRecipe);
    }""")
    page.evaluate("""() => {
      queueSync = () => {};
      tab = 'Agenda';
      agendaDate = datePlus(day(), 1);
      render();
    }""")
    page.get_by_text('Preparar jornada · Sin decidir', exact=True).click()
    form = page.locator('[data-form="prepare-day"]')
    submit = form.get_by_role('button', name='Guardar y planificar jornada')
    form.locator('[name="workToday"]').check()
    form.locator('[name="workStart"]').fill('09:00')
    form.locator('[name="workEnd"]').fill('08:00')
    submit.click()
    expect(form.get_by_role('alert')).to_contain_text('Fin laboral debe ser posterior')
    expect(form.locator('[name="workEnd"]')).to_be_focused()
    form.locator('[name="workEnd"]').fill('17:00')
    expect(form.locator('[name="gymOut"]')).to_have_value('00:20')
    form.locator('[name="gymFrom"]').fill('07:00')
    assert page.evaluate("gymTrainingWindowIssue('07:00','08:00',90)===''")
    form.locator('[name="gymTo"]').fill('06:00')
    form.locator('[name="gymMins"]').select_option('90')
    form.locator('[name="training"]').select_option('Sí')
    submit.click()
    expect(form.get_by_role('alert')).to_contain_text('Gimnasio hasta debe ser posterior a Gimnasio desde')
    expect(form.locator('[name="gymTo"]')).to_be_focused()
    form.locator('[name="training"]').select_option('Si encuentro tiempo')
    submit.click()
    notice = page.locator('#prepared-day-notice')
    expect(notice).to_contain_text('Gimnasio sin programar')
    expect(notice).to_contain_text('Gimnasio hasta debe ser posterior a Gimnasio desde')
    assert page.evaluate("""() => {
      const d = planDate();
      return s.dayPreferences[d].training === 'Si encuentro tiempo' &&
        s.dayPreferences[d].gymOut === 20 && s.plans[d].items.length > 0 &&
        !s.tasks.some(t => t.routineKey === 'routine:' + d + ':gym');
    }""")
    assert not errors, errors
    print('Móvil: secuencia de gimnasio, reunión protegida, desayuno alternativo y nueva franja con confirmación')

    # Desayunar primero y decidir entrenar después no reescribe el historial.
    page.evaluate("""() => {
      s=fresh(); const d=day();
      s.dayPreferences={[d]:{training:'No',workToday:false}};
      buildDay(d,360,1320,dayPreferences(d));
      const task=s.tasks.find(t=>t.routineKey==='routine:'+d+':breakfast');
      const item=s.plans[d].items.find(i=>i.taskId===task.id);
      task.done=true;item.status='done';item.start=380;item.end=390;
      window.originalBreakfast=JSON.stringify(item);
      window.breakfastId=task.id;
      Object.assign(s.dayPreferences[d],{training:'Sí',gymFrom:'08:00',gymTo:'11:00'});
      buildDay(d,360,1320,dayPreferences(d));
    }""")
    assert page.evaluate("""() => {
      const d=day(),items=s.plans[d].items;
      const breakfast=s.tasks.find(t=>t.id===window.breakfastId);
      const gym=items.find(i=>s.tasks.some(t=>t.id===i.taskId&&t.routineKey==='routine:'+d+':gym'));
      return breakfast.routineKey==='routine:'+d+':breakfast' &&
        JSON.stringify(items.find(i=>i.taskId===breakfast.id))===window.originalBreakfast &&
        !s.tasks.some(t=>['prebreakfast','postbreakfast'].some(k=>t.routineKey==='routine:'+d+':'+k)) &&
        gym&&!gym.unscheduled&&gym.start>=390 &&
        proposedMealPlan()[0].meals.filter(m=>['before','after','breakfast'].includes(m.moment)).length===1;
    }"""), page.evaluate("s.plans[day()].items")
    assert not errors, errors
    print('Desayuno completo protegido al añadir entrenamiento: mismo historial y ninguna toma duplicada')

    # Mataró: si la mañana está ocupada, probar tarde sin desplazar el desayuno.
    page.evaluate("""() => {
      s=fresh(); const d=day();
      s.context='Mataró';
      s.dayPreferences={[d]:{context:'Mataró',training:'Sí',workToday:false}};
      s.tasks.push({id:'busyMorning',name:'Compromiso de mañana',cat:'Organización',mins:300,
        kind:'fixed',date:d,at:540,done:false,priority:false});
      buildDay(d,360,1320,dayPreferences(d));
    }""")
    assert page.evaluate("""() => {
      const d=day(), p=s.plans[d], find=key=>p.items.find(i=>s.tasks.some(t=>t.id===i.taskId&&
        t.routineKey==='routine:'+d+':'+key));
      const gym=find('gym'), breakfast=find('postbreakfast'), shower=find('shower');
      const before=find('prebreakfast');
      return p.gymAfternoon===true && gym && !gym.unscheduled && gym.start>=840 && gym.duration===170 &&
        breakfast && !breakfast.unscheduled && breakfast.end<=780 &&
        (!before || before.gymMealDeferred) && shower && !shower.unscheduled && shower.start>=gym.end &&
        p.items.find(i=>i.taskId==='busyMorning').start===540 &&
        proposedMealPlan()[0].meals.filter(m=>['before','after','breakfast'].includes(m.moment)).length===1;
    }"""), page.evaluate("s.plans[day()]")
    page.evaluate("reschedule(s.plans[day()],360,day(),false)")
    assert page.evaluate("""() => {
      const d=day(), p=s.plans[d], gym=p.items.find(i=>s.tasks.some(t=>t.id===i.taskId&&t.routineKey==='routine:'+d+':gym'));
      return p.gymAfternoon===true && gym && !gym.unscheduled && gym.start>=840 &&
        dayPreferences(d).gymFrom==='07:00' && dayPreferences(d).gymTo==='12:00';
    }""")
    assert not errors, errors
    print('Mataró: alternativa de tarde, desayuno en su ventana, horario habitual intacto')
