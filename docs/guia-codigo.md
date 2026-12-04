# Mi aventura diaria

## Guía de lectura del código

La aplicación usa scripts clásicos que comparten estado global. El orden de carga está definido en `index.html`. No cambiarlo sin comprobar las dependencias.

## Archivos activos

- [`assets/app-v0.16.56.css`](assets/app-v0.16.56.css)
- [`assets/overrides-v0.16.56.css`](assets/overrides-v0.16.56.css)
- [`js/rutinas-y-estado-v0.16.60.js`](js/rutinas-y-estado-v0.16.60.js)
- [`js/planificacion-v0.16.60.js`](js/planificacion-v0.16.60.js)
- [`js/ejecucion-v0.16.61.js`](js/ejecucion-v0.16.61.js)
- [`js/catalogo-hogar-v0.16.62.js`](js/catalogo-hogar-v0.16.62.js)
- [`js/clima-v0.16.62.js`](js/clima-v0.16.62.js)
- [`js/actividades-v0.16.62.js`](js/actividades-v0.16.62.js)
- [`js/aventura-v0.16.63.js`](js/aventura-v0.16.63.js)
- [`js/misiones-v0.16.64.js`](js/misiones-v0.16.64.js)
- [`js/habitos-historial-v0.16.64.js`](js/habitos-historial-v0.16.64.js)
- [`js/alarmas-v0.16.64.js`](js/alarmas-v0.16.64.js)
- [`js/nucleo-v0.16.64.js`](js/nucleo-v0.16.64.js)
- [`js/calendario-google-v0.16.63.js`](js/calendario-google-v0.16.63.js)
- [`js/sincronizacion-v0.16.59.js`](js/sincronizacion-v0.16.59.js)
- [`js/finanzas-historico-v0.16.58.js`](js/finanzas-historico-v0.16.58.js)
- [`js/acceso-dinero-v0.16.58.js`](js/acceso-dinero-v0.16.58.js)
- [`js/finanzas-v0.16.60.js`](js/finanzas-v0.16.60.js)

## Reglas de mantenimiento

- Conservar el esquema de datos y las claves de almacenamiento salvo migración explícita.
- Separar cambios funcionales de refactorizaciones.
- Verificar inicio de sesión, planificación, ejecución, sincronización y finanzas antes de publicar.
- El PIN local de Dinero no sustituye los permisos del servidor.

## Pendiente

Formatear funciones, reducir estado global, eliminar duplicidades y automatizar pruebas de regresión.
