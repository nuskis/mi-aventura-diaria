# Arquitectura y mantenimiento

La aplicación utiliza scripts clásicos con un ámbito compartido. El orden de index.html es parte del contrato de ejecución. Los nombres de código son ingleses; los comentarios y documentación, castellanos.

## Seguridad

El PIN de Dinero es un bloqueo local de interfaz, no cifrado de datos ni autorización de servidor. Revisar las políticas de acceso de Supabase antes de considerar la aplicación segura. No introducir datos personales en el repositorio público.

## Validación

`node --test tests/*.test.mjs` comprueba estructura y reglas aisladas. No sustituye las pruebas de navegador ni de sincronización. El entorno histórico pruebas/index.html no representa producción.

## Deuda técnica

La capa finance-legacy.js ya se ha retirado en desarrollo; verificar migración, PIN y movimientos antes de publicar. Reducir ámbito global mediante cambios incrementales. Revisar estilos y datos persistidos sin cambiar su esquema accidentalmente.

## Refactorización nocturna — bloque 1

Se retira finance-legacy.js y se mantienen los auxiliares monetarios y las dos capas de renderizado en finance-access.js. El PIN actual conserva el formato de hash y la migración local; al restablecerlo se elimina el registro local antiguo para impedir que reaparezca. No se modifican datos remotos ni políticas de acceso. Pendiente: unificar renderizado y validar en navegador. Se han detectado importes personales preconfigurados en el código distribuido: deben revisarse antes de publicar, incluyendo el historial Git; no se reproducen aquí.

## Renderizado de pantallas (0.16.73)

`interface.js` es el punto único de renderizado de la navegación y de Dinero. El contenido financiero se selecciona según `moneyUnlocked`; el temporizador de bloqueo se reactiva únicamente al mostrar Dinero desbloqueado. Se conserva el orden de scripts y la persistencia existente. La validación de navegación real y del PIN en navegador sigue pendiente.

## Privacidad de valores iniciales (0.16.74)

Los nuevos estados financieros parten de importes cero y listas vacías de ingresos y recibos. Los estados existentes conservan sus campos explícitos mediante la combinación de valores guardados con los predeterminados. Los campos ausentes ya no recuperan importes personales del código. Antes de publicar, comprobar que el estado remoto contiene todos los valores esperados; no se ha consultado ni modificado ese estado. La retirada del código actual no borra el historial Git ni copias anteriores. Revisar también nombres de categorías, archivos históricos y políticas RLS; no reescribir historial ni cambiar políticas sin autorización.

## Separación de estilos (0.16.75)

La cascada se conserva exactamente: finance.css, app.css (base), lunar-theme.css (tema y diseño compacto), lunar-components.css (componentes RPG), lunar-art.css (ilustraciones y ajustes posteriores), overrides.css. Se ha comprobado que concatenar los cinco primeros archivos reproduce byte por byte el CSS anterior. No se han eliminado reglas ni cambiado selectores. Las imágenes siguen embebidas; queda pendiente extraerlas y comprobar visualmente la interfaz en navegador. No cambiar el orden sin revisar especificidad y media queries.

## Configuración y entorno histórico (0.16.76)

La pantalla de ajustes delega el bloque financiero en financeSettings(), sin sobrescribir settings ni guardar referencias a versiones anteriores. El antiguo pruebas/index.html se sustituye por una página informativa sin scripts: no era un entorno aislado verificable y duplicaba una versión antigua. No se elimina el historial Git. Las pruebas actuales utilizan datos sintéticos; queda pendiente un entorno de navegador aislado, sin credenciales ni datos reales. Antes de publicar revisar los nombres personales de categorías y los valores que dependían de configuración implícita.

## Movimientos financieros (0.16.77)

Los gastos, gastos compartidos y recibos disminuyen el saldo de origen; ingresos, devoluciones y reintegros lo aumentan. Los traspasos y el ahorro protegido mueven el mismo importe entre cuentas. La reversión aplica el signo contrario. Los ajustes de saldo operan en céntimos. Estas reglas se prueban con datos ficticios; no equivalen a una prueba de persistencia o de la interfaz.

## Conservación de copias locales (0.16.78)

Un estado con datos financieros también se considera significativo aunque no contenga tareas, hábitos ni planes. Así participa en la decisión de importar una copia anterior al crear el estado remoto. Se conserva la confirmación explícita de importación y no se cambia el esquema ni las políticas del servidor. La prueba utiliza únicamente objetos ficticios. Queda pendiente comprobar el flujo completo de autenticación y sincronización con un servidor simulado.

### Aplazar u omitir una actividad

Desde la tarjeta de Hoy, **Aplazar** mantiene la actividad pendiente y reajusta el plan.
Las actividades ordinarias se intentan colocar al menos una hora más tarde. Los bloques
de trabajo automático se redistribuyen a partir de una pausa de 20 minutos desde Hoy
o de la duración elegida en la Agenda.

**Omitir hoy** conserva el registro como omitido en la Agenda, libera su hueco y
reajusta los pendientes. No suma experiencia, monedas ni minutos trabajados.
Si se omite un bloque de trabajo automático, su duración se descuenta del trabajo
que el motor intenta programar ese día sin modificar el objetivo laboral habitual.
Desde la Agenda se puede recuperar una omisión del día. Los compromisos fijos se
gestionan desde el horario y la alimentación de los animales admite aplazamiento.

### Preparación y trayectos de compromisos

En **Agenda**, el botón **Preparación y trayecto** está disponible en compromisos
manuales fijos y eventos ocupados de Google Calendar con hora. Las coincidencias
claras, como cenas con amigos o bodas, sugieren preparación completa. La
clasificación se puede corregir. Los eventos laborales, informativos y de día
completo quedan fuera de esta automatización.

La preparación completa reserva 10 minutos para vestirse, 25 para el peinado,
10 para el maquillaje y 15 para retoques. La básica reserva 10 minutos para
vestirse y reutiliza la preparación del gimnasio si ya existe en la rutina.
Los minutos de ducha e ida y vuelta se indican por compromiso. Se aprovecha
una ducha de rutina reciente si ya está hecha o en curso y terminará a tiempo.
Cada paso tiene su propio temporizador y su finalización se conserva al reajustar
la jornada. Solo los minutos reservados entran en la planificación. El cálculo
de trabajo usa los eventos originales del calendario.

Si un paso queda fuera de la jornada o coincide con otro bloque reservado, la
Agenda muestra un aviso y permite cambiar la configuración. Los trayectos que
cruzan medianoche se reparten entre las fechas afectadas. Cada tramo
reserva su intervalo, puede controlarse por separado y permite editar
el compromiso original desde la Agenda. La reserva nocturna no abre
huecos adicionales para tareas ordinarias. La
actualización del calendario usa la importación manual existente. Los duplicados que comparten identidad de ocurrencia se consolidan. Al reimportar, los ajustes de disponibilidad y clasificación laboral se conservan cuando cambia la hora o la fecha de la misma ocurrencia. Al
reimportar se trasladan también la preparación, la ducha y los trayectos.
Las citas manuales conservan estos ajustes al cambiar la fecha desde
**Editar compromiso**. En ambos casos se retiran los bloques pendientes
que ya no corresponden, y se conservan los pasos completados o en curso.

#### Prueba de Agenda en navegador

Con Playwright para Python y Chromium instalados, ejecuta
`python tests/browser/social_preparation.py` desde el repositorio. La prueba
usa una pantalla de 390 píxeles, sirve los archivos locales por interceptación
y bloquea todas las peticiones externas. Usa exclusivamente una cena ficticia.
Si Chromium procede del sistema, indica su ruta en
`PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

En **Editar misión**, la duración se introduce en formato horas:minutos
(`04:00` para cuatro horas). La duración persistida se mantiene en minutos.


### Alimentación y despensa
- food.js compone Alimentación; food-catalog.js utiliza el catálogo de Compra y nombres de ingredientes existentes, sin cambiar los índices de recetas. food-inventory.js gestiona registros físicos por vivienda; food-inventory-ui.js contiene su presentación y editores. foodInventory es un campo opcional del estado sincronizado, sin nuevas tablas ni migración. Cada producto mantiene seguimiento, disponibilidad y registros de cantidades independientes por conservación/estado/caducidad. Las necesidades y compras no son existencias; se integrarán en entregas posteriores.
