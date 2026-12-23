# Mi aventura diaria

## Guía de lectura del código

La aplicación usa scripts clásicos que comparten estado global. El orden de carga está definido en `index.html` y, dentro de cada paquete, en `scripts/bundles.mjs`. No cambiarlo sin comprobar las dependencias. Los scripts locales y Supabase se ejecutan con defer en el orden del documento.

Tras cambiar JavaScript o CSS, ejecutar `node scripts/refresh-assets.mjs` desde la raíz y publicar también `index.html` y los archivos regenerados en `js/bundles/`. Editar únicamente los originales de `js/` y mantener juntos solo scripts consecutivos en modo estricto. La prueba de estructura comprueba las claves de caché por contenido. Al subir de versión, actualizar los textos visibles sin sustituir las claves por el número de versión.

## Archivos activos

- [`assets/app.css`](../assets/app.css)
- [`assets/overrides.css`](../assets/overrides.css)
- [`js/routines-state.js`](../js/routines-state.js)
- [`js/planning.js`](../js/planning.js)
- [`js/execution.js`](../js/execution.js)
- [`js/household-catalog.js`](../js/household-catalog.js)
- [`js/weather.js`](../js/weather.js)
- [`js/activities.js`](../js/activities.js)
- [`js/adventure.js`](../js/adventure.js)
- [`js/missions.js`](../js/missions.js)
- [`js/habit-history.js`](../js/habit-history.js)
- [`js/alarms.js`](../js/alarms.js)
- [`js/core.js`](../js/core.js)
- [`js/google-calendar.js`](../js/google-calendar.js)
- [`js/sync.js`](../js/sync.js)
- [`js/outings.js`](../js/outings.js)
- [`js/recovery.js`](../js/recovery.js)
- [`js/backup-crypto.js`](../js/backup-crypto.js)
- [`js/finance-access.js`](../js/finance-access.js)
- [`js/finance.js`](../js/finance.js)

## Reglas de mantenimiento

- Conservar el esquema de datos y las claves de almacenamiento salvo migración explícita.
- Separar cambios funcionales de refactorizaciones.
- Verificar inicio de sesión, planificación, ejecución, sincronización y finanzas antes de publicar.
- El PIN local de Dinero no sustituye los permisos del servidor.

## Mantenimiento pendiente

Consulta el [backlog técnico](technical-backlog.md) para el estado y las prioridades.

## Convención de idioma

- Identificadores, funciones, variables, constantes y nombres de archivos: inglés.
- Comentarios y documentación: castellano.
- Textos visibles de la interfaz: castellano.
- No traducir claves persistidas sin una migración explícita.

- [Biblioteca de actividades](../js/activity-library.js)
- [Resumen diario](../js/dashboard.js)

## Interfaz y validación

- [interface.js](../js/interface.js): renderizado y configuración.
- [events.js](../js/events.js): eventos e inicialización.
- [state-validation.js](../js/state-validation.js): validación de datos.
- [Pruebas de reglas](../tests/business-rules.test.mjs): funciones de producción con datos sintéticos.
