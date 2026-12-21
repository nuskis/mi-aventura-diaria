'use strict';

// Configuración común de viviendas. No modifica preferencias diarias ni datos guardados.
// Los valores desconocidos no se interpretan como recursos disponibles.
const dwellingProfiles = Object.freeze({
  Valladolid: Object.freeze({
    householdMode: 'primary',
    kitchen: Object.freeze({ dishwasher: false }),
    laundry: Object.freeze({ policy: 'existing' }),
    gym: Object.freeze({ policy: 'existing' }),
    treadmill: true,
    pantryMode: 'personal',
    leisureMode: 'existing',
  }),
  Mataró: Object.freeze({
    householdMode: 'collaboration',
    collaborationActivities: Object.freeze([
      'hacer-la-cama-colaboracion', 'guardar-ropa-en-el-armario',
      'sacar-la-basura', 'poner-una-lavadora',
      'limpiar-el-fregadero', 'cocina-clear-counter', 'limpiar-encimeras',
      'limpiar-la-vitroceramica', 'barrer-la-cocina', 'fregar-el-suelo-de-la-cocina',
      'bano-clear-sink', 'limpiar-el-lavabo', 'limpiar-el-inodoro',
      'limpiar-la-ducha-o-banera', 'limpiar-el-espejo-del-bano', 'bano-vacuum',
      'limpiar-el-suelo-del-bano', 'bano-empty-bin', 'bano-hang-towels',
      'aspirar-el-dormitorio', 'dormitorio-mop', 'aspirar-el-salon',
      'fregar-el-suelo-del-salon', 'quitar-el-polvo-del-dormitorio',
      'quitar-el-polvo-del-salon',
      'tender-la-ropa', 'recoger-la-ropa-seca', 'doblar-la-colada', 'guardar-la-colada',
    ]),
    kitchen: Object.freeze({
      hob: true,
      oven: true,
      microwave: true,
      airFryer: true,
      toaster: true,
      coffeeMaker: true,
      scale: true,
      cookware: true,
      fridge: true,
      freezer: true,
      dishwasher: true,
      blender: false,
      foodProcessor: false,
    }),
    laundry: Object.freeze({
      policy: 'existing',
      washer: true,
      indoorRack: true,
      outdoorRack: false,
      dryer: false,
      iron: false,
    }),
    gym: Object.freeze({
      policy: 'daily',
      preferredPeriod: 'morning',
      fallbackPeriod: 'afternoon',
      trainingMinutes: 120,
      outboundMinutes: 20,
      returnMinutes: 20,
    }),
    treadmill: true,
    pantryMode: 'personal-quantity-shared-availability',
    leisureMode: 'more-unplanned-time',
    facialRoutine: false,
    excludedHobbies: Object.freeze([
      'montar-miniaturas', 'montar-puzzles', 'personalizar-mis-espacios', 'disenar-rincones-verdes',
    ]),
    personalLeisure: Object.freeze(['jugar-a-un-videojuego']),
    portablePlantHobbies: Object.freeze([
      'aprender-sobre-mis-plantas', 'propagar-plantas', 'trasplantar-plantas',
    ]),
    standaloneCare: Object.freeze([
      'lavarme-el-pelo', 'aplicar-mascarilla-capilar', 'depilarme-cuando-quiera',
      'maquillarme-ligeramente',
    ]),
  }),
});

function getDwellingProfile(context) {
  return Object.hasOwn(dwellingProfiles, context) ? dwellingProfiles[context] : null;
}

// Resuelve la vivienda de la fecha, no la ubicación global de la sesión.
function dwellingProfileForDate(date) {
  return getDwellingProfile(dayPreferences(date).context);
}

function isCollaborativeDwelling(context) {
  return getDwellingProfile(context)?.householdMode === 'collaboration';
}

function collaborationActivityAllowed(context, key) {
  return getDwellingProfile(context)?.collaborationActivities?.includes(key) === true;
}

function collaborationMinutes(context, energy) {
  if (!isCollaborativeDwelling(context)) return null;
  // Tope inicial conservador, no objetivo de limpieza.
  return ({ Agotada: 0, Baja: Infinity, Media: 20, Alta: 30 })[energy] ?? 20;
}

function dwellingLaundryResource(context, resource) {
  const available = getDwellingProfile(context)?.laundry?.[resource];
  return typeof available === 'boolean' ? available : undefined;
}

function dwellingAutomaticActivityAllowed(context, activity) {
  const profile = getDwellingProfile(context);
  const [key, , category] = activity;
  if (category === 'Hobbies' && profile?.excludedHobbies?.includes(key)) return false;
  if (category === 'Salud' && profile?.facialRoutine === false &&
    /^(limpiar-el-rostro|aplicar-serum|aplicar-crema-hidratante|rutina-facial-de-manana|rutina-facial-de-noche)$|tatuaj|piercing/.test(key)) return false;
  return true;
}

function dwellingStandaloneCare(context, key) {
  return getDwellingProfile(context)?.standaloneCare?.includes(key) === true;
}

function dwellingPersonalLeisure(context, key) {
  return getDwellingProfile(context)?.personalLeisure?.includes(key) === true;
}

function dwellingPlantHobby(context, activity) {
  return activity[2] === 'Hobbies' &&
    getDwellingProfile(context)?.portablePlantHobbies?.includes(activity[0]) === true;
}

function dwellingCareSteps(context, steps) {
  return getDwellingProfile(context)?.facialRoutine === false
    ? steps.filter(([name]) => name !== 'Cuidado facial')
    : steps;
}

function dwellingGymDefaults(context) {
  const gym = getDwellingProfile(context)?.gym;
  const daily = gym?.policy === 'daily';
  return {
    gymFrom: '07:00',
    gymTo: daily ? '12:00' : '09:00',
    gymMins: gym?.trainingMinutes ?? 90,
    gymOut: gym?.outboundMinutes ?? 20,
    gymBack: gym?.returnMinutes ?? 20,
    gymDress: 10,
    gymAfter: 15,
  };
}

function dwellingDailyGym(context) {
  return getDwellingProfile(context)?.gym?.policy === 'daily';
}

// Solo los ajustes explícitos de la vivienda correspondiente sustituyen sus valores iniciales.
function dwellingGymSettings(context, prepared, morning) {
  const defaults = dwellingGymDefaults(context);
  const fields = Object.keys(defaults);
  for (const saved of [prepared, morning]) {
    if (!saved || saved.context !== context) continue;
    if (saved === morning && saved.gymSettingsContext !== context) continue;
    for (const field of fields) if (saved[field] !== undefined) defaults[field] = saved[field];
  }
  return defaults;
}

function dwellingHasTreadmill(context) {
  return getDwellingProfile(context)?.treadmill === true;
}

 // La alternativa aceptada pertenece al día, no cambia las preferencias de la vivienda.
function afternoonGymDay(date, plan = s.plans?.[date]) {
  const preferences = dayPreferences(date);
  return (plan?.gymAfternoon === true && (dwellingDailyGym(preferences.context)||preferences.context==='Valladolid')) ||
    (dwellingDailyGym(preferences.context) && parseClock(preferences.gymFrom) >= 720);
}
