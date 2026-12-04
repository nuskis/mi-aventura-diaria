# Arquitectura y mantenimiento

La aplicación utiliza scripts clásicos con un ámbito compartido. El orden de index.html es parte del contrato de ejecución. Los nombres de código son ingleses; los comentarios y documentación, castellanos.

## Seguridad

El PIN de Dinero es un bloqueo local de interfaz, no cifrado de datos ni autorización de servidor. Revisar las políticas de acceso de Supabase antes de considerar la aplicación segura. No introducir datos personales en el repositorio público.

## Validación

`node --test tests/*.test.mjs` comprueba estructura y reglas aisladas. No sustituye las pruebas de navegador ni de sincronización. El entorno histórico pruebas/index.html no representa producción.

## Deuda técnica

Conservar finance-legacy.js hasta sustituir su cadena de renderizado y verificar migración, PIN y movimientos. Reducir ámbito global mediante cambios incrementales. Revisar estilos y datos persistidos sin cambiar su esquema accidentalmente.
