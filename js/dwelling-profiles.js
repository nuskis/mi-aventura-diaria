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
