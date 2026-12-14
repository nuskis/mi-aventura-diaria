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
      'quitar-el-polvo-del-salon', 'cambiar-las-sabanas', 'cambiar-las-toallas',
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
      policy: 'occasional',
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
  return ({ Agotada: 0, Baja: 0, Media: 20, Alta: 30 })[energy] ?? 20;
}

function dwellingLaundryResource(context, resource) {
  const available = getDwellingProfile(context)?.laundry?.[resource];
  return typeof available === 'boolean' ? available : undefined;
}
