# Mi aventura diaria

## Guía de lectura del código

La aplicación usa scripts clásicos que comparten estado global. El orden de carga está definido en `index.html`. No cambiarlo sin comprobar las dependencias.

## Archivos activos

- [`assets/app.css`](../assets/app.css)
- [`assets/overrides.css`](../assets/overrides.css)
- [`js/rutinas-y-estado.js`](../js/rutinas-y-estado.js)
- [`js/planificacion.js`](../js/planificacion.js)
- [`js/ejecucion.js`](../js/ejecucion.js)
- [`js/catalogo-hogar.js`](../js/catalogo-hogar.js)
- [`js/clima.js`](../js/clima.js)
- [`js/actividades.js`](../js/actividades.js)
- [`js/aventura.js`](../js/aventura.js)
- [`js/misiones.js`](../js/misiones.js)
- [`js/habitos-historial.js`](../js/habitos-historial.js)
- [`js/alarmas.js`](../js/alarmas.js)
- [`js/nucleo.js`](../js/nucleo.js)
- [`js/calendario-google.js`](../js/calendario-google.js)
- [`js/sincronizacion.js`](../js/sincronizacion.js)
- [`js/finanzas-historico.js`](../js/finanzas-historico.js)
- [`js/acceso-dinero.js`](../js/acceso-dinero.js)
- [`js/finanzas.js`](../js/finanzas.js)

## Reglas de mantenimiento

- Conservar el esquema de datos y las claves de almacenamiento salvo migración explícita.
- Separar cambios funcionales de refactorizaciones.
- Verificar inicio de sesión, planificación, ejecución, sincronización y finanzas antes de publicar.
- El PIN local de Dinero no sustituye los permisos del servidor.

## Pendiente

Formatear funciones, reducir estado global, eliminar duplicidades y automatizar pruebas de regresión.

## Convención de idioma

- Identificadores, funciones, variables, constantes y nombres de archivos: inglés.
- Comentarios y documentación: castellano.
- Textos visibles de la interfaz: castellano.
- No traducir claves persistidas sin una migración explícita.
