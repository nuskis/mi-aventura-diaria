# Conservación y recuperación de datos

## Copias
Exportar el estado desde la aplicación si existe esa opción y guardar el archivo fuera del navegador, en almacenamiento privado cifrado. No subir exportaciones a GitHub. Mantener una copia antes de cada migración y una semanal. Comprobar la disponibilidad y retención de copias gestionadas en el panel de Supabase; no asumir que el plan incluye restauración puntual.

## Recuperación
Ante un conflicto, no borrar el almacenamiento local ni sobrescribir el servidor. Conservar ambas revisiones, comprobar fecha y contenido en un entorno aislado y elegir explícitamente la versión correcta. Antes de importar, exportar el estado actual. Validar agenda, actividades, cuentas y movimientos tras recuperar. No restaurar una base completa de producción como primera medida.

## Cifrado financiero
El PIN actual no cifra datos. La propuesta es cifrado autenticado AES-GCM con clave derivada de una contraseña independiente y sal aleatoria, formato versionado, nonce único por escritura y mecanismo de recuperación. Un PIN corto no es una clave segura. No almacenar la clave junto al texto cifrado. Diseñar la compatibilidad con dispositivos, copias, conflictos y migración reversible antes de activar. Probar con datos ficticios y verificar descifrado antes de eliminar cualquier copia antigua. No se ha aplicado cifrado ni migrado información financiera.

## Validación de aislamiento
El 5 de diciembre de 2026 se ejecutó una transacción de solo lectura con rol authenticated e identidad UUID ficticia: cero filas visibles en adventure_state. Se revirtió la transacción. Esto complementa la inspección de RLS, pero no sustituye pruebas de dos cuentas reales de prueba mediante navegador.

## Pendientes
Verificar restauración de una copia ficticia, disponibilidad de copias gestionadas, protección de contraseñas filtradas desde Auth y diseño de recuperación de claves. No contratar servicios ni crear entornos de pago sin autorización.

## Historial local y conflictos desde la versión 0.16.82

**Más → Ajustes → Datos y copias de seguridad → Historial y recuperación**
muestra la última revisión confirmada de hasta siete días y hasta cuatro
copias adicionales de operaciones de recuperación. El historial se guarda en
este navegador bajo la cuenta autenticada. Incluye datos privados sin cifrar
y ocupa espacio de almacenamiento local. Si el navegador bloquea el
almacenamiento o se agota su cuota, la aplicación avisa y preserva las
versiones ya escritas.

Cada versión se puede descargar con cifrado o restaurar. Antes de restaurar o
importar se guarda el estado actual. La escritura posterior en Supabase usa la
revisión conocida. Si otro dispositivo guarda primero, se abre un conflicto.

**Resolver conflicto** permite exportar los cambios locales cifrados. Al
continuar con la nube se guardan las dos versiones en el historial antes de
desbloquear la edición. Volver a una versión del historial exige confirmación.
Los archivos cifrados se abren y se exportan con campos de contraseña
enmascarados.

El historial local se pierde si se borra el perfil del navegador. La descarga
cifrada guardada en almacenamiento privado sigue siendo la alternativa
independiente. El historial compartido entre dispositivos y las copias
automáticas fuera del navegador siguen pendientes.

### Condiciones para activar el cifrado financiero

La activación deberá ser voluntaria y separar el desbloqueo financiero del
resto de la aplicación. La primera migración debe crear un sobre versionado
y verificar que se abre en un segundo dispositivo con la misma contraseña,
antes de retirar la copia anterior. Un dispositivo que sincronice sin
desbloquear Dinero deberá conservar el sobre tal cual. Las restauraciones y
los conflictos deberán comparar las revisiones antes de aplicar cambios a
cualquiera de las dos formas del estado. Se verificará la recuperación desde
una exportación independiente antes de aplicar la migración en producción.

### Ensayo reversible del cifrado financiero

El prototipo aislado de `js/finance-vault.js` usa AES-GCM
de 256 bits y PBKDF2-SHA-256 con 600.000 iteraciones. El sobre autentica
la cuenta propietaria, se protege con una frase independiente del PIN
y se conserva opaco mientras se cambia la agenda. Una copia independiente
antigua no reemplaza el sobre financiero más reciente.

En Supabase local se ensayó la ida y vuelta con dos contextos de Chromium
aislados y dos sesiones de la misma cuenta ficticia. El segundo navegador
abrió la copia independiente y restauró el contenido exacto conservando
los cambios posteriores de agenda. La API rechazó una escritura con una
revisión antigua. Las pruebas unitarias cubren además PIN corto, contraseña
incorrecta, manipulación del sobre y otra cuenta.

### Activación voluntaria desde Dinero

Con el PIN actual abierto y la sesión sincronizada, pulsa **Cifrar Dinero**.
Elige una frase de al menos 16 caracteres, descarga la copia y vuelve a
seleccionar el archivo descargado. La aplicación comprueba que la frase
abre el archivo y que reproduce la versión financiera que se va a migrar.
Solo entonces se habilita **Activar cifrado**. Supabase debe confirmar la
revisión antes de que la app sustituya el estado de trabajo. Una revisión
que cambie durante el proceso obliga a empezar de nuevo.

Después de activar, Dinero usa la frase y mantiene los datos abiertos solo
en memoria. **Copia cifrada** descarga el sobre de la revisión actual.
Las copias anteriores conservan su formato. Guarda el archivo en un lugar
independiente y conserva la frase por separado.

### Recuperar solo Dinero desde una copia independiente

En **Más → Dinero → Recuperar copia de Dinero**, selecciona el archivo
descargado desde Dinero e introduce su frase. La aplicación verifica la
cuenta y permite confirmar cuando la revisión actual está sincronizada y
Dinero está vacío. El archivo debe pertenecer a la misma identidad de
Supabase. Si la identidad original se ha eliminado, una cuenta nueva con
el mismo correo tiene otro identificador y no puede usar esta vía.

La operación escribe el sobre cifrado y conserva las misiones, los hábitos
y los demás datos actuales. Si otra sesión cambia la revisión entre la
comprobación y la confirmación, Supabase rechaza la escritura. El flujo
se probó en una instancia local con una cuenta ficticia sin datos de
Dinero, una copia de otra cuenta y una frase incorrecta.

La [protección de base de datos](../supabase/migrations/20261205080939_protect_adventure_finance_vault.sql)
rechaza una actualización que retire el sobre o vuelva a introducir datos
financieros en claro en la misma fila. En Supabase local, se verificó con
una escritura de cliente antiguo basada en la revisión actual y con una
actualización cifrada válida. Para reproducir la comprobación, aplica esa
migración a la instancia de pruebas y ejecuta la prueba de recuperación con
`ADVENTURE_TEST_FINANCE_GUARD=1`.

### Prueba de recuperación en navegador

`python tests/browser/recovery.py` ejecuta la interfaz con dos cuentas
ficticias y un cliente Supabase simulado. Bloquea la red externa y comprueba
que la recuperación conserva las dos versiones, que los campos de contraseña
están enmascarados y que las cuentas no comparten historial. La prueba de RLS
con dos sesiones reales de Supabase requiere un entorno de datos aislado.

### Supabase local con Auth y RLS reales

La prueba `tests/supabase/recovery.py` solo se conecta a `127.0.0.1:54321`.
Crea dos cuentas ficticias, comprueba los permisos de lectura y escritura,
provoca un conflicto de revisiones y restaura la copia desde el navegador.
El cliente web de prueba redirige el arranque a esa instancia antes de ejecutar
la aplicación y bloquea las demás peticiones.

En un directorio temporal con Docker, inicializa un Supabase local con la CLI.
Crea una migración mediante `supabase migration new adventure_test_fixture` y copia
en ella [el esquema de prueba](../tests/supabase/fixture.sql). Inicia la instancia
con `supabase start`. Usa su clave publicable local en
`ADVENTURE_TEST_SUPABASE_KEY` y la ruta a una copia del cliente UMD de
supabase-js 2 en `ADVENTURE_TEST_SUPABASE_JS`. Desde el repositorio ejecuta
`python tests/supabase/recovery.py` con Playwright y Chromium. Esta instancia
usa filas sintéticas y se puede retirar al terminar.

Validada con PostgreSQL 17, Supabase Auth y PostgREST en contenedores
locales. Con las políticas del esquema de prueba, cada cuenta solo leyó
sus datos, una actualización cruzada no modificó ninguna fila y la
restauración posterior al conflicto solo se aplicó a su propietaria.
La prueba no ejecutó operaciones en el proyecto alojado.

## Ensayo de IndexedDB y protección de la copia pendiente (0.17.85)

Se evita reescribir todo el historial si la revisión diaria confirmada es idéntica o anterior a la ya conservada. Un fallo de la copia pendiente permanece visible incluso si la nube confirma el guardado; no debe confundirse una confirmación remota con una copia local válida.

El ensayo aislado de IndexedDB usa transacciones por cuenta, importa copias ficticias desde localStorage, comprueba su lectura y simula una transacción abortada. No retira las copias originales ni activa IndexedDB en producción. La migración real requiere verificar convivencia con pestañas antiguas, cuota, fallos de apertura y restauraciones antes de cambiar el almacenamiento. No se modifica la retención de siete diarias y cuatro de seguridad.

## Réplica verificada en IndexedDB (0.17.86)

Primera fase de migración: al iniciar sesión y actualizar el historial, se copia el archivo original por cuenta a IndexedDB. Se valida el formato, se conserva su contenido serializado exacto y se comprueba la lectura después de confirmar la transacción. La interfaz de recuperación muestra el estado de la comprobación. Las operaciones simultáneas de la nueva versión leen el original dentro de una transacción de escritura; se agrupan solicitudes en una misma pestaña. Una copia incompatible o ausente no destruye una réplica previa. El historial original sigue siendo la fuente de restauración y no se elimina ninguna copia. La copia pendiente de sincronización continúa en localStorage.

La réplica es local, no cifrada y no sustituye una exportación independiente. No reduce todavía la cuota ocupada en localStorage. La transición de la fuente operativa requiere probar recuperación desde IndexedDB, compatibilidad con clientes anteriores, caducidad de copias y comportamiento ante falta de cuota. No retirar originales antes de verificar estos flujos.

## Recuperación desde la réplica (0.17.87)

En Historial y recuperación, **Ver copia adicional** abre las versiones leídas directamente de IndexedDB. Permite exportarlas cifradas o restaurarlas con las mismas protecciones de revisión, conflicto y sobre financiero. La selección queda vinculada a la sesión y a la versión que se mostró. Antes de restaurar se conserva el estado actual mediante el historial original; si no es posible, la restauración se bloquea, aunque se puede exportar la réplica.

Al iniciar sesión, si falta el archivo de versiones en localStorage, se comprueba IndexedDB antes de registrar una nueva copia diaria. Se reponen únicamente las claves ausentes, tras validar el archivo; no se sobrescribe un original existente o incompatible. Si falta cuota o no se puede comprobar la réplica, se bloquea la escritura del historial original vacío y se conserva la réplica. Un historial corrupto no se filtra ni se reescribe silenciosamente. La copia pendiente de sincronización no se migra; no se libera cuota todavía.

## Historial principal en IndexedDB (0.17.90)

Al iniciar sesión se intenta usar una base nueva, separada de la réplica de clientes anteriores. Las copias futuras se guardan mediante transacciones por cuenta y se conservan siete diarias y cuatro de seguridad. Las escrituras leen también el archivo anterior, cuando es válido, para incorporar cambios de pestañas antiguas; el control de revisión remota y la copia pendiente no cambian. Si un historial principal ya migrado no abre, se avisa y se bloquean las operaciones de recuperación que no pueden conservar una copia previa.

La migración no elimina el archivo original automáticamente. **Liberar espacio del historial antiguo** requiere cerrar las otras pestañas, confirmar y verificar una copia exacta del archivo en IndexedDB antes de retirar solo la clave de versiones. El archivo retirado se conserva consultable desde **Ver archivo anterior**. No retirar la copia pendiente ni el archivo de recuperación anterior. Clientes antiguos abiertos pueden volver a crear la clave; no se puede garantizar coordinación con esos clientes. Si aparece un segundo archivo diferente tras liberar espacio, no se retira automáticamente. Las copias en el navegador siguen sin sustituir una exportación cifrada independiente.


## Copia independiente verificable y diseño de automatización (0.17.121)

En Más → Ajustes → Datos y copias de seguridad, **Exportar copia cifrada** descarga el estado actual. Guardar una copia semanal y otra antes de migraciones en una carpeta privada sincronizada con un servicio de almacenamiento ya contratado (o una unidad externa). Conservar varias fechas sin sobrescribir la anterior. **Comprobar copia cifrada** abre el archivo descargado, solicita su contraseña, autentica y descifra el contenido y valida la estructura del estado. No importa, modifica ni envía datos. La comprobación no demuestra que todos los datos sean correctos ni prueba el descifrado de un sobre financiero interno: conservar también la frase de Dinero y su copia independiente. No hay recuperación de una contraseña perdida.

Opciones evaluadas por arquitectura:
- Exportación manual cifrada en almacenamiento independiente: sin nuevas credenciales o permisos; compatible con el formato y recuperación actuales. Depende de guardar el archivo fuera del navegador y verificarlo.
- Automatización desde una sesión abierta hacia una carpeta privada externa: requiere elegir proveedor, autorizar permisos mínimos, decidir cómo proteger la clave de cifrado y gestionar caducidad de sesión, cuota, fallos y retención. Una sesión cerrada no puede garantizar ejecución periódica.
- Copia en una tabla o bucket del mismo proyecto Supabase: protege frente a algunas ediciones accidentales pero no es independiente ante pérdida del proyecto. No se propone como única copia.
- GitHub: no usar el repositorio para datos personales, ni siquiera cifrados. No se introducen secretos o tokens de acceso de almacenamiento en el frontend.

Primera fase: comprobación manual no destructiva, sin cambios de backend. Segunda fase pendiente de elegir destino y consentimiento para nueva autorización. Reutilizar el formato de copia existente, cifrar antes de transmitir, guardar versiones fechadas, verificar lectura y no borrar versiones anteriores hasta confirmar la nueva. Antes de habilitar una automatización se ensayará restauración aislada, cuenta correcta, caducidad y conflicto entre dispositivos. No se promete una copia automática con la aplicación cerrada ni se contrata ningún servicio. Prueba Chromium de archivo descargado, contraseña incorrecta y comprobación correcta sin escrituras, pendiente de validación.
