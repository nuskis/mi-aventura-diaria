'use strict';
// Avisos de finalización de actividades iniciadas.
let alarmAudio = null,
  alarmEnabled = false,
  alarmUnlockPending = null,
  alarmSeen = new Set(),
  alarmDate = '',
  alarmMessage = '',
  alarmLastCheck = null,
  alarmRinging = false,
  alarmRepeatAt = 0,
  alarmRepeatType = 'start',
  alarmNodes = new Set();
function alarmSettings() {
  return { finish: true, start: false, calendar: false };
}
function alarmEvents(p, d, n, previous) {
  let out = [];
  for (const i of p?.items || []) {
    if (i.status !== 'pending' || i.unscheduled || !i.run || i.run.pausedAt != null) continue;
    let r = i.run,
      step = r.steps[r.index],
      at = runDeadline(r);
    if (n >= at)
      out.push({
        key: 'finish:' + i.id + ':' + r.started + ':' + r.index,
        at,
        text: 'Tiempo previsto terminado: ' + step.name,
        type: 'finish',
      });
  }
  // Solo avisa de sesiones que la usuaria ha iniciado realmente.
  const session = typeof treadmillOpen === 'function' ? treadmillOpen() : null;
  if (session?.treadmillPhase === 'walking' && (session.treadmillIntegrated || session.date === d) &&
      (session.treadmillIntegrated ? !session.treadmillContinue && treadmillDailyTarget(d)>0 && treadmillMinutes(d)>=treadmillDailyTarget(d) : Date.now() >= session.treadmillStarted + session.treadmillTarget * 60000)) {
    out.push({key:'finish:treadmill:'+session.id+':'+session.treadmillStarted, at:n,
      text:'Objetivo de caminata alcanzado. Retira la caminadora cuando puedas.', type:'finish'});
  }
  return out;
}
function alarmTone(type = 'finish') {
  if (!alarmAudio || alarmAudio.state !== 'running') return false;
  let now = alarmAudio.currentTime,
    notes = [660, 880, 660];
  for (let j = 0; j < notes.length; j++) {
    let o = alarmAudio.createOscillator(),
      g = alarmAudio.createGain(),
      t = now + j * 0.19;
    o.type = 'sine';
    o.frequency.value = notes[j];
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    o.connect(g);
    g.connect(alarmAudio.destination);
    alarmNodes.add(o);
    o.onended = () => alarmNodes.delete(o);
    o.start(t);
    o.stop(t + 0.18);
  }
  return true;
}
function alarmStatus() {
  return alarmAudio?.state === 'running'
    ? 'Sonido activo'
    : 'Sonido automático · pendiente de interacción';
}
function refreshAlarmStatus() {
  for (const el of document.querySelectorAll('[data-alarm-status]')) el.textContent = alarmStatus();
}
function enableAlarms() {
  if (alarmAudio?.state === 'running') {
    alarmEnabled = true;
    refreshAlarmStatus();
    return Promise.resolve(true);
  }
  if (alarmUnlockPending) return alarmUnlockPending;
  try {
    let C = window.AudioContext || window.webkitAudioContext;
    if (!C) return Promise.resolve(false);
    alarmAudio ??= new C();
    alarmAudio.onstatechange = () => {
      alarmEnabled = alarmAudio.state === 'running';
      refreshAlarmStatus();
    };
    let resume = alarmAudio.resume();
    let attempt = Promise.resolve(resume)
      .then(() => {
        alarmEnabled = alarmAudio.state === 'running';
        if (alarmEnabled && alarmLastCheck === null) alarmLastCheck = nowMinutes() - 1;
        refreshAlarmStatus();
        return alarmEnabled;
      })
      .catch(() => false);
    alarmUnlockPending = attempt;
    attempt.finally(() => {
      if (alarmUnlockPending === attempt) alarmUnlockPending = null;
    });
    return attempt;
  } catch (e) {
    return Promise.resolve(false);
  }
}
function autoUnlockAlarm() {
  if (alarmAudio?.state === 'running') return;
  /* A pending resume from autoplay must not block a fresh user gesture. */ alarmUnlockPending =
    null;
  enableAlarms();
}
function alarmPanel() {
  return (
    '<div class="alarm-compact"><span aria-hidden="true">🔔</span><small data-alarm-status>' +
    esc(alarmStatus()) +
    '</small><button data-action="alarm-test" class="alarm-test">Probar</button></div>'
  );
}
function alarmBanner() {
  return (
    '<div id="ringing-alarm" class="ringing-alarm" role="alert" ' +
    (alarmRinging ? '' : 'hidden') +
    '><div><strong>🔔 Alarma</strong><div id="ringing-message">' +
    esc(alarmMessage) +
    '</div></div><button class="primary" data-action="alarm-stop">Parar alarma</button></div>'
  );
}
function refreshAlarmBanner() {
  let el = document.getElementById('ringing-alarm');
  if (el) {
    el.hidden = !alarmRinging;
    el.querySelector('#ringing-message').textContent = alarmMessage;
  }
}
function stopAlarm() {
  alarmRinging = false;
  alarmRepeatAt = 0;
  alarmMessage = '';
  for (const o of alarmNodes) {
    try {
      o.stop();
    } catch (e) {}
  }
  alarmNodes.clear();
  refreshAlarmBanner();
}
function repeatAlarm(ms) {
  if (!alarmRinging || ms < alarmRepeatAt) return false;
  if (!alarmTone(alarmRepeatType)) return false;
  alarmRepeatAt = ms + 3000;
  return true;
}
function startAlarm(events) {
  events = events.filter((e) => e.type === 'finish');
  if (!events.length) return;
  alarmRinging = true;
  alarmRepeatType = 'finish';
  alarmMessage = events.map((e) => e.text).join(' · ');
  alarmRepeatAt = 0;
  refreshAlarmBanner();
  repeatAlarm(Date.now());
}
function alarmTick() {
  if (!ready || conflict) {
    if (alarmRinging) stopAlarm();
    return;
  }
  if (!alarmEnabled || alarmAudio?.state !== 'running') return;
  let d = day(),
    n = nowMinutes();
  if (alarmDate !== d) {
    alarmDate = d;
    alarmSeen.clear();
    alarmLastCheck = n - 1;
  }
  let prev = Math.max(alarmLastCheck ?? n - 1, n - 2);
  let due = alarmEvents(s.plans?.[d], d, n, prev);
  if (alarmRinging && !due.length) stopAlarm();
  let events = due.filter((e) => !alarmSeen.has(e.key));
  alarmLastCheck = n;
  if (events.length) {
    for (const e of events) alarmSeen.add(e.key);
    startAlarm(events);
  } else repeatAlarm(Date.now());
}
function alarmOptions() {
  return (
    alarmPanel() +
    '<p>Solo suena al acabar el tiempo previsto de una actividad o paso que hayas iniciado. No hay alarmas de inicio ni de calendario.</p><p class="muted">El navegador puede suspender el sonido al bloquear la pantalla o dejar la aplicación en segundo plano.</p>'
  );
}
