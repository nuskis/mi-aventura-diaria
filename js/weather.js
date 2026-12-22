'use strict';
// Meteorología y restricciones de actividades al aire libre.
const weatherCities = { Valladolid: [41.65, -4.73], Mataró: [41.54, 2.44] },
  weatherCache = {},
  weatherBusy = new Set(),
  weatherErrors = {};
function weatherCity(d) {
  let c = dayPreferences(d).context;
  return Object.hasOwn(weatherCities, c) ? c : null;
}
function weatherFresh(c) {
  let x = weatherCache[c];
  return x && Date.now() - x.fetched < 3600000 ? x.data : null;
}
function weatherDay(d) {
  let c = weatherCity(d),
    v = c && weatherFresh(c),
    i = v?.daily?.time?.indexOf(d) ?? -1;
  if (i < 0) return null;
  return {
    city: c,
    min: v.daily.temperature_2m_min[i],
    max: v.daily.temperature_2m_max[i],
    rain: v.daily.precipitation_probability_max[i],
    code: v.daily.weather_code[i],
    sunset: v.daily.sunset[i],
  };
}
function weatherHour(d, n) {
  let c = weatherCity(d),
    v = c && weatherFresh(c),
    h = v?.hourly;
  if (!h) return null;
  let time = d + 'T' + String(Math.floor(n / 60)).padStart(2, '0') + ':00',
    i = h.time.indexOf(time);
  if (i < 0) return null;
  return {
    temp: h.temperature_2m[i],
    rain: h.precipitation_probability[i],
    wind: h.wind_speed_10m[i],
    code: h.weather_code[i],
  };
}
function outdoorActivity(x) {
  return /paseo|caminar|aire-libre|naturaleza|descubrir-lugares-nuevos|fotografia-urbana|exploracion-urbana|limpiar-coche|revisar-neumaticos/.test(x[0]);
}
function weatherAllows(x, d, n) {
  if (!outdoorActivity(x)) return true;
  let daily = weatherDay(d);
  if (!daily) return true;
  let end = Math.min(1439, n + x[3] - 1);
  for (let t = Math.floor(n / 60) * 60; t <= end; t += 60) {
    let h = weatherHour(d, t);
    if (
      h &&
      (h.rain >= 60 ||
        h.wind >= 45 ||
        h.code >= 95 || h.code === 85 || h.code === 86 ||
        (h.code >= 71 && h.code <= 77) ||
        h.temp <= 0 ||
        h.temp >= 35)
    )
      return false;
  }
  if (
    daily.sunset &&
    d + 'T' + String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') >=
      daily.sunset &&
    /naturaleza/.test(x[0])
  )
    return false;
  return true;
}
function weatherLabel(code) {
  return code === 0
    ? 'Despejado'
    : code <= 3
      ? 'Nubes'
      : code <= 48
        ? 'Niebla'
        : code >= 95
          ? 'Tormenta'
          : (code >= 71 && code <= 77) || code === 85 || code === 86
            ? 'Nieve'
            : 'Precipitación';
}
function clothingAdvice(w, h) {
  let t = h?.temp ?? w.max;
  if (!Number.isFinite(t)) return '';
  let cold =
    t <= 5
      ? 'Abrigo grueso, jersey y calzado cerrado'
      : t <= 12
        ? 'Abrigo, jersey o capas y calzado cerrado'
        : t <= 18
          ? 'Chaqueta y capas ligeras'
          : t <= 25
            ? 'Ropa ligera y una capa fina'
            : 'Ropa fresca y transpirable';
  if (Number.isFinite(w.min) && w.min <= 5 && t > 12)
    cold += '; lleva una capa de abrigo para primera y última hora';
  if (w.rain >= 60) cold += '; paraguas o impermeable';
  if (h?.wind >= 30) cold += '; capa cortavientos';
  return cold + '.';
}
function weatherMarkup(d) {
  let c = weatherCity(d);
  if (!c) return '<small>Clima sin ubicación definida para esta jornada.</small>';
  let w = weatherDay(d),
    h = d === day() ? weatherHour(d, nowMinutes()) : null;
  if (!w)
    return (
      '<small>' +
      esc(
        d < day() || d > datePlus(day(), 6)
          ? 'Previsión disponible para los próximos siete días.'
          : weatherErrors[c]
            ? 'Previsión no disponible temporalmente.'
            : 'Consultando previsión de ' + c + '…'
      ) +
      '</small> <button data-action="weather-refresh">Actualizar</button>'
    );
  const num = (value) => (Number.isFinite(value) ? Math.round(value) + '°' : '—');
  const rain = Number.isFinite(w.rain) ? w.rain + '%' : '—';
  const advice = clothingAdvice(w, h);
  return `
    <div class="weather-overview">
      <div>
        <strong>${esc(c)}</strong>
        <div>${weatherLabel(h?.code ?? w.code)}</div>
      </div>
      ${Number.isFinite(h?.temp) ? `<strong class="weather-temperature">${num(h.temp)}</strong>` : ''}
    </div>
    <dl class="weather-metrics">
      <div><dt>Mínima</dt><dd>${num(w.min)}</dd></div>
      <div><dt>Máxima</dt><dd>${num(w.max)}</dd></div>
      <div><dt>Lluvia máx.</dt><dd>${rain}</dd></div>
    </dl>
    ${advice ? `<div class="clothing-tip"><strong>Qué ponerte</strong><p>${esc(advice)}</p></div>` : ''}
    <small class="weather-source">Probabilidad máxima diaria de precipitación ·
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
    </small>`;
}
function weatherPanel(d) {
  return '<div class="weather-strip" data-weather-day="' + d + '">' + weatherMarkup(d) + '</div>';
}
async function loadWeather(d, force = false) {
  let c = weatherCity(d);
  if (
    !c ||
    d < day() ||
    d > datePlus(day(), 6) ||
    weatherBusy.has(c) ||
    (!force && weatherFresh(c)) ||
    (!force && weatherErrors[c] && Date.now() - weatherErrors[c] < 300000)
  )
    return;
  weatherBusy.add(c);
  let [lat, lon] = weatherCities[c];
  try {
    let q = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      hourly: 'temperature_2m,precipitation_probability,wind_speed_10m,weather_code',
      daily:
        'temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code,sunset',
      timezone: 'Europe/Madrid',
      forecast_days: '7',
    });
    let response = await fetch('https://api.open-meteo.com/v1/forecast?' + q);
    if (!response.ok) throw Error('Weather HTTP');
    let data = await response.json();
    if (!Array.isArray(data.daily?.time) || !Array.isArray(data.hourly?.time))
      throw Error('Weather format');
    weatherCache[c] = { data, fetched: Date.now() };
    delete weatherErrors[c];
  } catch (e) {
    weatherErrors[c] = Date.now();
  } finally {
    weatherBusy.delete(c);
    for (let el of document.querySelectorAll('[data-weather-day]'))
      if (weatherCity(el.dataset.weatherDay) === c)
        el.innerHTML = weatherMarkup(el.dataset.weatherDay);
    if (
      ready &&
      (tab === 'Hoy' || tab === 'Agenda') &&
      weatherCity(planDate()) === c &&
      !document.activeElement?.matches('input,textarea,select') &&
      !document.querySelector('details.creation[open]')
    )
      render();
  }
}
