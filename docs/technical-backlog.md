# Backlog técnico y estado

Repositorio público [nuskis/mi-aventura-diaria](https://github.com/nuskis/mi-aventura-diaria).
Producción desde `main` en [GitHub Pages](https://nuskis.github.io/mi-aventura-diaria/).
Supabase y Google Calendar se describen en la [arquitectura](architecture.md) y la
[auditoría del backend](backend-audit.md). La auditoría es histórica.

## Entregas verificadas

### 0.17.188 · Avisos de ocio durante el viaje

El ocio iniciado desde la tarjeta de tren o vuelo conserva la identificación del tramo en el temporizador. No se avisa de un conflicto con ese mismo trayecto al superar el tiempo previsto, pero se mantienen los avisos de otros compromisos y se indica cuándo termina el margen disponible. Se revalida el tramo si cambia la agenda; no cambia ninguna reserva.

### 0.17.187 · Alarmas silenciosas por defecto

El temporizador mantiene el aviso visual sin requerir AudioContext. El sonido es optativo, se puede activar o silenciar en Más → Ajustes → Avisos sonoros y su preferencia se sincroniza. Al silenciar se detienen los osciladores activos sin cerrar el aviso.

### 0.17.186 · Ocio voluntario durante viajes

Hoy identifica el tramo de tren o vuelo actual y ofrece actividades portátiles sin desbloquearlo en el plan. Las propuestas se vuelven a validar al pulsar y el inicio usa la ejecución normal; las reservas y conexiones siguen intactas. Margen de llegada: diez minutos. No se transforma automáticamente el viaje en trabajo ni en nuevas obligaciones.


| Versión | Entrega |
| --- | --- |
| 0.16.80 | Omitir y aplazar en Hoy, conservar omisiones y evitar regenerar el mismo trabajo automático. PR #5. |
| 0.16.81 | Preparación visible para compromisos fijos, corrección de tipo, ducha, ida/vuelta y avisos. PR #6. |
| 0.16.82 | Historial local por cuenta, restauración, resolución de conflictos y contraseñas enmascaradas. PR #7. |
| 0.16.83 | Contexto permanente, ajustes de Google por ocurrencia y protección frente a revisiones remotas anteriores. |
| 0.16.84 | Avance parcial con minutos pendientes, desbloqueo por otra actividad y preferencia de áreas en huecos automáticos. |
| 0.16.85 | Avance parcial también en rutinas, trabajo, preparación y actividades fijas. |
| 0.16.86 | Acceso a Dinero restaurado desde Más y prueba de recuperación para una instancia Supabase local. |
| 0.16.87 | Acciones de la actividad actual agrupadas y ensayo reversible del cifrado financiero en entorno aislado. |
| 0.16.88 | Selección explícita de tareas para Hoy, desbloqueo cifrado de Dinero y protección del sobre en sincronización. |
| 0.16.89 | Buscador de tareas para Hoy y activación voluntaria de Dinero con copia comprobada. |
| 0.16.90 | Las prioridades manuales reajustan la jornada y avisan por nombre cuando no caben. |
| 0.16.91 | Recuperación desde una copia independiente con la misma cuenta y Dinero vacío. |
| 0.16.92 | Trayectos nocturnos repartidos entre fechas y edición desde ambos tramos. |
| 0.16.93 | Los ajustes de preparación y trayecto acompañan a la cita cuando cambia de fecha. |
| 0.16.94 | Duración en horas:minutos al editar misiones y compromisos. |
| 0.16.95 | Reutilizar preparación, detallar los solapamientos y proteger la alimentación entre pasos. |
| 0.16.96 | Hora alternativa automática cuando la franja de alimentación está completamente ocupada. |
| 0.16.97 | La ducha reservada para una salida sustituye el paso de ducharse de la rutina pendiente. |
| 0.16.98 | La agenda explica los bloqueos de las actividades pendientes. Regresión móvil de una comida que se alarga con otra cita el mismo día. |
| 0.16.99 | Al volver a la app, el plan recupera el tiempo extra de la actividad en curso y avisa si afecta a un compromiso fijo. |
| 0.17.0 | La colada enlaza lavado, tendido, recogida y guardado. Se aplica el fin real de la fase anterior y se actualiza la jornada siguiente si ya está preparada. |
| 0.17.1 | Permite dejar de proponer actividades opcionales desde Hoy y Agenda, con reactivación en Ajustes. Las misiones manuales pendientes se pueden eliminar de la agenda. Las propuestas de huecos respetan primero las áreas del ritual. |
| 0.17.2 | En la preparación con ducha, la ropa se elige antes y se usa después de ducharse, con el peinado cuando corresponde. |
| 0.17.3 | Permite iniciar y completar pasos de una salida que estén sin hueco, manteniendo el aviso de solapamiento y la hora del compromiso. |
| 0.17.4 | La ventilación independiente añade un cierre de ventanas en la misma vivienda y avisa si no cabe antes de salir. |
| 0.17.5 | Respeta la franja del gimnasio, explica qué la ocupa y ofrece una alternativa sin moverlo automáticamente. Conserva desayuno y ducha si no cabe. |
| 0.17.6 | Hoy pone la actividad actual primero, agrupa acciones, permite resolver un tramo nocturno anterior y evita duplicar hacer la cama cuando se cambian las sábanas. |
| 0.17.7 | Hoy resume las tres actividades siguientes, muestra la hora de salida de la próxima cita y deja la jornada completa plegada. |
| 0.17.8 | Hoy muestra seis pendientes con hora de inicio y fin, acciones rápidas y un desplegable para las restantes. |
| 0.17.9 | Separa actividad actual y pendientes en Hoy, aclara el inicio cuando hay un temporizador y distingue elegir una tarea de crearla. |
| 0.17.10 | Mañana se aplica a tareas y rutinas movibles, conserva avances y evita duplicar la misma rutina. Los compromisos y las necesidades domésticas protegidas ofrecen cambio de hora. |
| 0.17.11 | Reconoce vuelos y trenes de Google Calendar y compromisos manuales. Permite indicar punto de partida, terminal, trayecto y margen para reservar la salida. |
| 0.17.12 | Unifica horas y duraciones como HH:MM; el temporizador indica minutos y segundos. Aclara los campos y ordena el formulario de viajes. |
| 0.17.13 | Dinero abre con el margen realista del mes y los tres escenarios visibles. Los recibos pendientes aparecen antes que los registrados. |
| 0.17.14 | Añade lista de la compra editable y planificación semanal en Hoy, con tiempos de tienda y trayecto. |
| 0.17.15 | La lista se abre en Más → Compra con tarjetas táctiles y un apartado de productos comprados. |
| 0.17.16 | Compra pasa a la barra principal entre Aventura y Más. |
| 0.17.17–0.17.23 | Catálogo de compra, recetario, menú por días y sugerencias semanales optativas. |
| 0.17.24–0.17.25 | El menú y su preparación se incorporan a Hoy y Agenda con ingredientes desplegables. |
| 0.17.26 | Reajuste directo con resumen, prioridad de las misiones con franja, pasos de cocina en el planning, Compra compacta y validación móvil en GitHub Actions. |
| 0.17.27 | Agenda muestra la última importación de Google Calendar, permite actualizar y renueva el permiso temporal conservando la selección. |
| 0.17.28 | El arranque vuelve a pedir el módulo de calendario una vez si su carga falla antes de abrir la jornada. |
| 0.17.29 | Resumen de Dinero centrado en margen realista, recibos pendientes y registro de movimientos. |
| 0.17.30 | Revisión local de extractos CSV y TSV de ING y Revolut, con comparación en modo de solo lectura. |
| 0.17.31 | Importación de extractos con categorías revisables y registro en presupuesto. Los saldos se concilian aparte. |
| 0.17.35 | Traslada la colada usando el horario del día siguiente y da acceso directo desde los pendientes sin hueco. |
| 0.17.36 | Hoy presenta la propuesta de la mañana directamente y deja el ritual disponible para ajustarla. |
| 0.17.37 | Acciones de Hoy agrupadas en la actividad actual, las próximas filas y el menú Añadir. |
| 0.17.38 | Tarjeta de tiempo y ropa más legible y controles táctiles alineados en Hoy. |
| 0.17.39 | Buscador de misiones con filtro al escribir y resultados táctiles. |
| 0.17.40 | Ficha breve con horario y acciones disponibles desde el buscador de misiones. |
| 0.17.41 | Validación de Preparar jornada por campo y guardado cuando el gimnasio es opcional. |
| 0.17.42 | Menú automático según disponibilidad real del gimnasio y reajuste de recetas pendientes. |

Las PR #3 y #4 introdujeron copias cifradas y la reserva social preliminar. La PR #4 corrigió
también la captura del estado para exportación y quedó incorporada en `dc8109a`.
La [guía del código](guia-codigo.md) orienta las revisiones por módulo.

## Planificador y calendario

- Explorar continuidad automática del temporizador para un trayecto que cruza medianoche.
  La reserva y el registro por tramos ya están disponibles en las dos jornadas.
- Revisar duplicados antiguos de Google sin identidad de ocurrencia suficiente.
  Mantener por separado cálculo laboral y reservas personales.
- Probar planificación completa ante cambios de ubicación, energía, clima y dependencias.
  Revisar que el autocuidado, los animales y el descanso estén suficientemente protegidos.
- Auditar ciclos domésticos completos, ventilación, combinaciones de gimnasio y desayuno
  y la preferencia matinal. Revisar la ausencia de referencias a la antigua asociación.
- Verificar alarmas únicamente tras inicio explícito y accesibilidad, legibilidad y rendimiento móvil.

## Sincronización, seguridad y recuperación

- Probar carreras, dos dispositivos, desconexión, cierre de sesión, restauración y fallos de
  almacenamiento. La copia local y el control de revisión existen.
- El historial local es por cuenta y navegador. Diseñar historial privado entre dispositivos,
  retención limitada y copias automáticas independientes del proyecto. La opción de copias
  diarias gestionadas no está disponible en el plan gratuito.
- La recuperación desde una copia de Dinero funciona si se conserva la identidad original y
  los datos financieros de la cuenta están vacíos. Quedan pendientes las copias automáticas
  independientes y más pruebas de conflictos entre dispositivos.
  Véanse [copias y recuperación](data-recovery.md). El cifrado de exportación existe.
- El aviso de contraseñas filtradas de Supabase se acepta mientras se use el plan gratuito.
  Mantener RLS y políticas por propietario de `public.adventure_state`. No usar datos de producción
  en pruebas ni contratar Supabase Pro.
- Ampliar pruebas de migraciones, motor completo, dependencias y recuperación. Ejecutar dos
  sesiones reales únicamente en un entorno Supabase aislado. La prueba local con Auth y PostgREST
  reales ya verifica aislamiento y restauración con dos cuentas ficticias. Ampliar a carreras,
  desconexiones y sesiones simultáneas de la misma cuenta.

## Mantenimiento y financiación

Reducir dependencias globales, revisar CSS redundante y recursos incrustados, centralizar reglas
cuando haya duplicidad real y mejorar accesibilidad. Auditar que el panel financiero preserva
históricos y cumple las [reglas de conciliación](business-rules.md#dinero). Mantener JavaScript
y las comprobaciones de GitHub Actions. Conservar el acceso gratuito y evitar nuevas dependencias
si la plataforma existente permite resolver el cambio.

- 0.17.43: evita duplicar la propuesta diaria de guardar ropa cuando hay una colada recogida pendiente, y comparte el registro de frecuencia al completar la colada.

- 0.17.44: indicadores financieros visibles y explicación del margen realista en Resumen, sin modificar los cálculos ni la persistencia.

- 0.17.45: separa esperas recuperables de conflictos de horario en Hoy, Agenda y cambios del planning, con pruebas de lavandería y prioridades.

- 0.17.46: protección uniforme de pausas laborales y huecos residuales breves; mantiene oportunidades domésticas en huecos amplios.

- 0.17.47: agrupación doméstica por habitación inferida del horario, con margen de prioridad limitado y preferencia compartida por planificación y sugerencias.


### 0.17.48 · Catálogo doméstico, primera fase
- Catálogo revisado por ocho estancias, claves antiguas conservadas cuando procede y nuevas claves con habitación explícita.
- Pendiente: activar fases dependientes, retirar propuestas antiguas ya materializadas sin borrar historial, reglas de precedencia, carga flexible y ciclos de lavandería. No se considera completada la revisión del motor.

### 0.17.49 · Suelos
- Ocho dependencias de barrido/aspirado el mismo día. Se adelanta el requisito si vence el fregado. El fregado se ofrece tras registrar el requisito, no se reserva anticipadamente.
- Pendiente: otras dependencias, propuestas antiguas, carga y lavandería.

### 0.17.50 · Preparación de superficies
- Dependencias de preparación del mismo día para trece actividades. La rutina de cocina cubre el requisito de platos.
- Pendiente: agrupaciones no obligatorias, alfombras, retirada de propuestas antiguas, lavandería y motor flexible.

### 0.17.51 · Alfombras y propuestas antiguas
- Aspirado de salón y dormitorio incluye alfombra (20 minutos por defecto, conserva preferencias explícitas y clave histórica). No genera una misión independiente.
- Retirada conservadora de propuestas automáticas antiguas al reajustar, con protección de registros realizados, avances y referencias. Las misiones manuales se conservan.
- Pendiente: otras equivalencias, colchón, lavandería, animales, plantas, carga flexible y navegación.

### 0.17.52 · Caminadora (primer bloque)
- Estado paralelo y panel Hoy, objetivo 90 min adaptable, preparación/retirada de 3 min, confirmación manual de tiempo real, registro semanal móvil. Retira paseos laborales del catálogo.
- Pendiente: reservas automáticas de preparación/retirada en agenda y avisos, integración de persistencia y exclusión de misiones (verificar), controles durante trabajo.

- Corrección de validación: campo priority, expresión de minutos y exclusión de misiones. Aviso de finalización integrado en el sistema existente. Pendiente agenda automática y prueba de sincronización real.

### 0.17.53 · Propuestas de caminadora en agenda
- Calcula propuestas derivadas en bloques laborales de 30–60 minutos con huecos reales de tres minutos, preservando descansos. Visibles en Hoy y Agenda.
- No reserva todavía huecos ni altera trabajo; las propuestas no son compromisos. Pendiente reserva efectiva y validación de sincronización.

### 0.17.54 · Reservas de caminadora
- Reserva derivada de seis minutos por sesión antes del relleno automático de huecos; representación en agenda y exclusión de propuestas inmediatas. No modifica el cómputo laboral.
- Pendiente: reserva vinculada a sesión iniciada, controles directos en agenda y prueba de sincronización real.

### 0.17.55 · Sesiones y reservas vinculadas
- Controles en agenda para colocar y terminar/retirar; reajuste tras cambios de fase. Reserva de retirada recalculada sin ocupar trabajo ni descansos.
- Pendiente: verificar pruebas, sincronización entre dispositivos y comportamiento con sesiones abiertas de días anteriores.

### 0.17.56 · Temporizador de caminadora
- Reloj en segundos actualizado desde el intervalo existente; cierre sin diálogo del navegador y registro automático del tiempo transcurrido. No mide movimiento físico real.
- Pendiente: pausa y ajuste manual de sesiones, sincronización real, sesiones de días anteriores.

### 0.17.57 · Caminadora como estado laboral
- Integra controles en trabajo efectivo, etiqueta en bloque laboral, intersección de intervalos de trabajo con colocación, conserva registros anteriores. Elimina panel independiente.
- Pendiente: convertir preparación/retirada en misiones ejecutables completas, comprobar migración de sesiones antiguas y sincronización real.

### 0.17.58 · Objetivo de caminata y retirada anticipada
- Previsión a través de varios bloques laborales, unión de intervalos y reserva de retirada sin invadir descansos. Indicador de minutos restantes y hora de retirada. Aviso al alcanzar objetivo efectivo.
- Pendiente: convertir las reservas en misiones normales completas; objetivo diario reducido explícitamente cuando hay poca disponibilidad; validación real de sincronización y migración.

### 0.17.59 · Reglas funcionales validadas
- Reuniones excluidas salvo autorización puntual; objetivo viable; continuación libre; consolidación de historial al detener.
- Pendiente: misiones ordinarias ejecutables de preparación y retirada, prueba de dispositivos y migración de sesiones antiguas.

### 0.17.60 · Misiones de caminadora
- Materializa reservas como misiones de tres minutos, con inicio y finalización ordinarios, sin duplicados. Completar colocación activa el modo laboral; completar retirada consolida el historial y lo desactiva.
- Pendiente: verificar aplazamientos y ausencia de hueco, recuperación entre fechas y dispositivos en navegador real.

### 0.17.61 · Recuperación y retirada pendiente
- Retirada sin hueco visible como misión pendiente, conservación de aplazamientos, protección contra omisión de retirada, sesión antigua no suma trabajo de otro día, ubicación persistida, cierre de caminata al iniciar retirada.
- Pendiente de comprobación real: sincronización con dos dispositivos autenticados, despliegue y navegador. No se han utilizado datos personales en pruebas.

### 0.17.62 · Cambio de sábanas y colchón
- Integra el aspirado trimestral dentro del cambio semanal, con pasos ordenados y registro al ejecutar. El catálogo añade diez minutos cuando vence el aspirado. No marca el colchón como hecho por una finalización manual sin pasos.
- Pendiente: enlazar textiles retirados con necesidades de lavandería, probar reajuste de duraciones existentes y navegador.

### 0.17.63 · Necesidades de lavandería por textiles
- Deriva necesidades de sábanas y toallas retiradas, conserva origen por ID y propone lavado por tipo sin consumir la necesidad hasta completar el inicio de lavado. Mantiene ciclo existente y ubicación.
- Pendiente: selección manual de tipo, otras actividades de textiles, secadora, cargas mixtas, estimación de ropa y validación de interfaz.

### 0.17.64 · Estimación y disponibilidad de lavado
- Estimación por días en vivienda desde lavado de ropa (no peso real), selección manual del tipo, verificación de hueco posterior para atender lavado. Mantiene ciclo único.
- Pendiente: sustituir diálogo de selección por interfaz propia, verificar disponibilidad tras reconstruir trabajo, clima/secadora, y prueba de navegador.

### 0.17.65 · Rutas de secado
- Tendido, secadora o combinación según elección confirmada; recomendación básica de clima exterior, secadora solo para tipos compatibles y confirmación de etiqueta. Nuevas fases de vaciado, filtro y doblado; compatibilidad con ciclo anterior sin modo.
- Pendiente: comprobar disponibilidad real de tendedero y secadora, humedad interior, tiempos reales, recogida anticipada y planchado; validación en navegador.

### 0.17.66 · Lavadora-secadora integrada
- Lavado y secado automático en un solo aparato, sin traslado ni filtro de secadora independiente supuesto. Ciclo combinado separa textiles y activa secado. Estimación provisional 60 min lavado y 120 min secado; no son especificaciones del modelo. Ciclo único conserva bloqueo de otra colada. Prueba móvil actualizada para doblado.

### 0.17.67 · Textiles, tendederos y secado confirmado
- Retirada de mantas, cortinas, alfombrilla y textiles de animales como origen de necesidad de lavado. Disponibilidad manual de dos tendederos, plazo orientativo 24–48 h según clima exterior, confirmación de ropa seca y planchado bajo demanda.
- Pendiente: reinstalación de textiles retirados, ajuste de disponibilidad por trayectos y ocupación real, controles fuera de misión de lavado, prueba de navegador. Sin sensor de humedad interior.

### 0.17.68 · Reposición de textiles
- Genera una misión de reposición por origen tras guardar su colada, conserva ubicación y evita repetir retirada mientras siga pendiente. No cambia datos históricos.
- Pendiente: verificar traslados reales y omisiones, mejorar interfaz y disponibilidad posterior a reajustes.

### 0.17.69 · Cuidado de animales
- Cambio de arena cada tres días con lavado y secado integrado, renovación de agua en rutina matinal, limpieza de cuencos dentro de comida húmeda, compañía y revisión semanal de existencias. Horarios de alimentación existentes conservados. Historial intacto.
- Pendiente: enlace explícito a lista de compra desde revisión de existencias, revisar equivalencias del cuidado diario y validar pruebas.

### 0.17.70 · Cuidado unificado de plantas
- Una misión cada tres días con clave histórica, incluye revisión, riego según necesidad y limpieza de hojas cuando proceda. Usa el flujo existente Hecho en parte; no cambia temporizadores. Retira propuestas automáticas duplicadas sin eliminar historial. Ajusta prueba de rutina matinal por reducción de un minuto en renovación de agua.

### 0.17.71 · Frecuencia estacional de plantas
- Invierno 10 días, primavera y otoño 7, verano 5. Respeta frecuencia personalizada existente. Una única misión; riego solo si hace falta.

### 0.17.72 · Mantenimiento general por estancia
- Rodapiés, telarañas, lámparas, puertas, ventanas y persianas con claves por estancia; detrás de un mueble por misión, aspirador, utensilios y suministros. Conserva limpieza específica de pomo/interruptores de entrada. Retira propuestas globales automáticas sin borrar historial.
- Suposiciones de ventanas y persianas revisables en biblioteca; pendiente rotación escalonada de primeras fechas y motor de regreso gradual.

### 0.17.73 · Consolidación: correcciones iniciales
- Cuidados de animales y plantas solo en vivienda habitual; protege revisión de plantas pendiente con progreso, fecha conservada o aplazamiento frente a nuevas propuestas. Corrige previsión de caminadora cuando quedan cero minutos.
- Decisiones aceptadas: nueva colada cuando aparato libre y espacio de secado; estimación más revisión de cesto; regreso gradual; limpieza profunda según energía y tiempo; energía baja solo imprescindible y alguna tarea pequeña; dependencias juntas o separadas según huecos; primeras fechas escalonadas. Pendiente implementación integral de estas reglas y ciclos de colada independientes.

### Revisión funcional de lavandería
- La usuaria sustituye la decisión de ciclos simultáneos por un único ciclo activo hasta guardar la ropa. Se conserva el motor actual de fases; se descarta la refactorización de ciclos independientes. Siguen pendientes la revisión del cesto, disponibilidad de secado y comprobaciones de aplazamiento.

### 0.17.74 · Recambios textiles y segunda revisión funcional
- Mantiene las claves históricas y orígenes de lavado, cambia etiquetas a sustitución de recambios y elimina nuevas propuestas de reposición de mantas, alfombrillas y textiles de animales. Conserva reposición independiente de cortinas. No elimina tareas antiguas ni historial. Pendiente revisar propuestas antiguas de reposición ya generadas, y aplicar las restantes decisiones funcionales.

### 0.17.75 · Disponibilidad real de secado
- No recomienda tendedero exterior si la previsión es desfavorable o desconocida y el interior no está disponible. Reserva 15 minutos de atención para una colada mixta en lugar de 10. Mantiene un único ciclo activo. Pendiente selección de tipo al revisar el cesto y aplazamiento explícito por humedad.

### 0.17.76 · Sin revisión del cesto
- Retira la actividad de revisar el cesto y sus propuestas automáticas sin progreso; conserva historial y limpieza física del cesto. Mantiene selección de tipo al poner lavadora y estimación orientativa. Sustituye la decisión anterior de revisión del cesto.

- Decisión posterior: el aplazamiento general resuelve la ropa húmeda. Se cierra este pendiente funcional sin desarrollo específico; comprobar únicamente que el mecanismo existente conserva la misión.

### 0.17.78 · Previsión de dependencias domésticas
- La agrupación existente se conserva. El relleno de huecos admite predecesoras programadas antes del hueco, sin relajar los bloqueos de ejecución. Pendiente comprobar aprendizaje de continuaciones y exclusiones de actividades con pasos variables.

### 0.17.79 · Duraciones y primeras propuestas
- Reutiliza registros de continuación para aprender una única duración por realización completa. Habilita aprendizaje de aspirado de salón y dormitorio; mantiene exclusiones de fases variables. Distribuye primeras propuestas periódicas por ciclos estables sin crear datos ficticios. Pendiente validación integral de carga doméstica.

### 0.17.80 · Carga doméstica acumulada
- Límite compartido por relleno automático y sugerencias de huecos. Regreso gradual según ubicación registrada, sin inferir ausencias desde el contexto global. Conserva misiones existentes y rutinas de lectura y tiempo personal. Los límites son valores iniciales internos, sujetos a validación funcional.

## Rendimiento de finalización (0.17.81, propuesta)

- Se agrupan las muestras de duración doméstica en una sola lectura de los últimos treinta días.
- Se indexa temporalmente el histórico de actividades durante la selección de propuestas; no se conserva entre cambios de estado.
- Se calcula una sola vez el margen doméstico por tanda de candidatos y se elimina una recomendación no utilizada en Hoy.
- Se mantienen el recálculo de dependencias, las reglas de selección y la sincronización. Pendiente medir el tiempo real de finalización en móvil y aislar renderizado, planificación y almacenamiento si continúa la latencia.

## Auditoría de crecimiento (0.17.82)

- Estado completo en una fila JSON: tareas, planes, logs, hábitos y movimientos crecen con el uso. El histórico tiene valor para XP, frecuencia, aprendizaje, dependencias y trabajo efectivo; no se elimina ni se archiva automáticamente.
- Las propuestas de hueco se regeneran en el día, pero quedan propuestas pendientes de jornadas antiguas. Antes de depurarlas debe distinguirse generación automática sin progreso de omisiones, continuaciones, dependencias, registros reales y tareas manuales.
- La lectura periódica descargaba el JSON completo cada 15 segundos aun sin cambios. Ahora comprueba solo `updated_at` y solicita el JSON si la revisión cambia; ambas lecturas mantienen las protecciones frente a escrituras locales y respuestas atrasadas.
- Las escrituras siguen siendo instantáneas completas con control de revisión. No se cambia el modelo de almacenamiento, RLS ni el sobre financiero.
- Riesgo de cuota local: una copia pendiente más hasta siete diarias y cuatro de seguridad completas. Diseñar migración reversible a IndexedDB con verificación de todas las copias antes de retirar ninguna; no reducir la retención ni borrar datos como solución rápida.
- Pendiente: simulación de 30/90/365 días con datos ficticios, medición de tamaño del estado y copias, análisis de propuestas antiguas sin uso y renderizado de historial de larga duración. No se ha inspeccionado el contenido de la cuenta real.

## Crecimiento de datos y conservación (0.17.83)

- El estado vigente conserva las misiones y sus entradas de agenda, hábitos, objetivos y registros de ejecución. La experiencia, recompensas, frecuencias, dependencias y aprendizaje utilizan ese historial: no aplicar borrados por antigüedad.
- Las propuestas automáticas omitidas siguen siendo registros explícitos en la agenda. Las pendientes antiguas y huérfanas deben clasificarse y comprobar referencias, avances, continuaciones y posibilidad de recuperación antes de definir una política de compactación. No se elimina ninguna en esta entrega.
- La recuperación de misiones históricas, el cálculo de intervalos laborales y el diario se consultan mediante índices temporales, sin cambiar el estado persistido ni el orden. Se evita reconstruir arrays de todas las jornadas cuando no hay rutinas que retirar.
- Riesgo de capacidad: cada sincronización envía el estado completo y las copias diarias locales contienen estados completos; la cuota del navegador puede agotarse antes que la del servidor. Diseñar y ensayar almacenamiento local transaccional con IndexedDB, migración reversible y exportaciones independientes antes de cambiarlo. Después evaluar separación de histórico y estado activo, sin perder datos, con pruebas de restauración y clientes antiguos.
- Pendiente: simulación integral de 30, 90 y 365 días, medición de cuota en móvil y protocolo de retención sin pérdida. No se publican datos reales ni copias de usuario en el repositorio.

## Preparación de citas importadas (0.17.84)

- Las reservas de Gmail con horario, no informativas, de duración inferior a doce horas y no continuadas desde otro día pueden configurar preparación y trayecto como los eventos ordinarios. Vuelos y trenes mantienen su tratamiento específico. Los eventos laborales, de día completo y los tipos especiales siguen sin generar salidas automáticamente.
- Se conserva el editor existente: la usuaria confirma preparación, ducha y minutos de ida/vuelta. No se presupone que una reserva importada sea presencial ni se inventa una duración de viaje.

## Conservación local (0.17.85)

- Evita reescrituras de revisiones diarias idénticas o anteriores y mantiene visible el fallo de la copia pendiente tras una confirmación remota.
- Ensayo aislado de IndexedDB con copias ficticias, aislamiento por cuenta y aborto transaccional. Sin migración, eliminación o cambio de formato de datos reales. Pendiente completar estrategia de clientes antiguos, fallback, cuota y recuperación antes de activar la migración.

## Migración local, fase de réplica (0.17.86)

- Se incorpora la réplica transaccional del historial por cuenta en IndexedDB, con comprobación posterior de lectura, aviso en Historial y recuperación y preservación de la fuente original.
- Se mantiene localStorage como fuente operativa y para cambios pendientes. Sin borrados, reducción de retención ni cambios remotos. Todavía no libera cuota. Próxima fase: restauración desde la réplica, fallos de cuota y compatibilidad con clientes anteriores antes de cambiar la fuente operativa.

## Recuperación desde IndexedDB (0.17.87)

- Lectura, exportación cifrada y restauración explícita desde la réplica con las protecciones existentes; copia previa obligatoria y selección ligada a la sesión. Si el original falta, se repone desde la réplica antes de registrar nuevas versiones, sin sobrescribir claves existentes. Si el original está corrupto o no se puede conservar el estado actual, se bloquea la restauración y se permite exportar.
- Se mantiene localStorage como fuente operativa. Pendiente: ensayar migración de escritura, recuperación con cuota agotada y convivencia con clientes antiguos antes de liberar espacio.

## Pole dance (0.17.89)

- Google Calendar identifica eventos ocupados de pole dance no laborales. Preparación básica, ida y vuelta por contexto (30 min Valladolid, 15 Mataró), cinco minutos de antelación. Reutiliza el sistema de salidas y las reservas fijas; no se añade una frecuencia propia.
- Ducha habitual con límite antes de salir; se trasladan los productos de la rutina de ducha a un cuidado nocturno independiente, conservando el progreso y el marcador de traslado tras cancelar. No se altera una ducha terminada ni una ejecución activa. La comida tras gimnasio no queda bloqueada si la ducha necesita otro hueco. Los productos pendientes se acotan tras el regreso y el lavado de pelo pendiente antes de la salida.
- No se añaden comidas, duchas compensatorias ni tiempos de trayecto para otros contextos. La versión 0.17.88 de almacenamiento permanece independiente y sin integrar.

## Historial principal (0.17.90)

- Escritura transaccional del historial en una base IndexedDB independiente de la réplica anterior; retención sin cambios, control de sesión y copia previa obligatoria para restaurar. La copia pendiente sigue en localStorage.
- Archivo original intacto hasta la liberación explícita desde Ajustes, con verificación exacta y copia consultable. No retirar originales desde clientes antiguos ni borrar el almacenamiento de la web. Pendiente comprobar la liberación en el navegador real de la usuaria y el caso de pestañas antiguas que recrean la clave.

## Auditoría del motor: aplazamientos (0.17.91)

- Reproducido con datos ficticios: aplazar la preparación de una comida no retrasaba el bloque porque solo se comprobaba el aplazamiento de la comida. La segunda búsqueda también podía perder el límite de inicio del trabajo y retrasar innecesariamente la preparación respecto a la franja de la comida.
- La asignación conserva el límite original de inicio y los aplazamientos de ambas fases, busca un hueco contiguo sin solapar reservas y deja ambas fases pendientes si no caben. La recolocación de gimnasio y alimentación conserva los aplazamientos. Sin cambios en prioridades base ni datos existentes.
- Pendiente ampliar la auditoría a las fases de recuperación de huecos, conflictos entre compromisos, dependencias de mantenimiento y comportamiento con varias jornadas simuladas.

## Auditoría del motor: recuperación de huecos (0.17.92)

- Reproducido con datos ficticios: una lavadora pendiente descartada al asignar la jornada por falta de tiempo posterior de atención podía volver a aparecer al rellenar huecos, incluso si terminaba después del fin del día. La recuperación de prioridades laborales tampoco comprobaba esa condición.
- Se reutiliza la comprobación de disponibilidad posterior de la colada en las tres fases de asignación. Se mantienen los ciclos y duraciones actuales; no se añade ninguna acción. La comprobación no constituye una reserva futura de atención, por lo que queda pendiente auditar la interacción con actividades añadidas posteriormente.
- Pruebas de fin de jornada, compromiso posterior, hueco válido y secadora. Pendiente continuar la revisión de dependencias y prioridades y simulaciones de varias jornadas.

## Auditoría del motor: protección de atención de colada (0.17.93)

- Reproducido: la asignación de una lavadora podía comprobar correctamente su atención posterior y después perder ese hueco al colocar otras misiones. Ahora se reserva provisionalmente un intervalo de atención mediante el mismo cálculo existente, sin crear otra misión ni persistir la reserva. Se protege en asignación, recuperación laboral y relleno de huecos, incluso al recuperar una lavadora pendiente dentro del relleno.
- La validación final deja sin hueco la lavadora pendiente si los compromisos o reservas posteriores hacen imposible atenderla. No modifica una lavadora ya iniciada, completada o aplazada ni los ciclos de secado. Se conserva la prioridad existente y la siguiente fase se genera a partir del final real del lavado.
- Limitación: la reserva es interna y provisional; no es una cita fija ni garantiza los tiempos físicos de la máquina. No se altera la comprobación manual al iniciar el lavado. Pendiente verificar simulaciones y comportamiento ante retrasos y cambios de disponibilidad.

## Fichas de recetas diarias (0.17.95)

- Se detallan cantidades de una ración, unidades, rangos y pasos de elaboración en todas las recetas habituales y semanales. La referencia provisional es la versión 1.0 del menú, con cantidades menores en varias recetas; no se ha calculado un déficit individual ni se presupone que los documentos indiquen la fase nutricional. Las cantidades no especificadas y las alternativas quedan identificadas como orientativas. No se incluye el documento personal en el repositorio.
- Hoy, Agenda y el plan de comidas muestran la misma ficha desplegable con ingredientes y preparación, también en las comidas sin misión independiente de cocina. Se mantienen los índices y títulos existentes; las dos opciones nuevas de referencia se añaden después de registrar las semanales. El menú automático prioriza las recetas de referencia compatibles con el tipo de día y respeta las elecciones explícitas y omisiones existentes. No se modifica la frecuencia de comidas.
- Validación: fichas completas, cantidades de referencia, conservación de índices y selecciones explícitas; ampliación de la prueba de navegador para consultar la preparación desde la comida diaria. No cambia el esquema de datos. Las cantidades se pueden consultar sin entrar en Compra.

## Auditoría del motor: prioridades y dependencias de rutina (0.17.96)

- Reproducido con datos ficticios: una rutina de mañana que era predecesora de una continuación pasaba de prioridad 100 a 92, por debajo de un desayuno y una misión manual prioritaria; podía quedar sin hueco. La elevación de una predecesora ordinaria ahora conserva como mínimo su prioridad base.
- Se mantiene la secuencia de entrenamiento, ducha, desayuno posterior y cepillado aunque se marque una fase como prioritaria o se utilice como condición de una continuación. Estas fases ya preceden al trabajo automático; no se cambia su orden funcional.
- Tres pruebas de regresión específicas. Pendiente completar revisión de solapamientos, recálculos redundantes y simulaciones.

## Auditoría del motor: solapamientos de caminadora (0.17.97)

- Reproducido con datos ficticios: una sesión en fase de colocación pendiente podía generar su misión de tres minutos en la hora actual, solapándose con una cita. Se reutiliza la búsqueda de huecos protegidos que ya empleaba la retirada de la caminadora, considerando agenda, misiones, descansos y reservas de atención de colada.
- Si no cabe, la colocación se conserva pendiente sin hueco; una misión ya iniciada no se duplica. No se modifican objetivos de caminata, citas ni reglas de prioridad. La previsión de retirada se recalcula al iniciar la sesión real.
- Cuatro pruebas específicas. Pendiente completar revisión del resto de solapamientos y recálculos redundantes; no constituye una garantía global de ausencia de conflictos.

## Auditoría del motor: duración de la rutina de mañana (0.17.98)

- Reproducido en una asignación aislada: si la rutina conservaba una duración reducida porque estaba previsto cambiar las sábanas, la restauración tardía del paso de hacer la cama podía alargar su horario hasta invadir una cita. Se recupera la duración completa antes de asignar horas y se conserva la reducción posterior cuando el cambio de sábanas cubre ese paso.
- No se modifica la rutina iniciada ni se crean tareas adicionales. Se mantiene la reserva conservadora de duración completa hasta confirmar la cobertura; no se intenta recuperar automáticamente cada minuto liberado.
- Tres pruebas de regresión específicas. Pendiente completar revisión de solapamientos y recálculos redundantes; no constituye una garantía global de ausencia de conflictos.

## Auditoría de rendimiento: consultas de prioridad (0.17.99)

- Se calcula una prioridad por misión en cada ordenación y se reutiliza el índice temporal por ID dentro de cada asignación. Se mantienen los desempates por categoría y el orden estable; los índices no se guardan ni se reutilizan entre replanificaciones.
- Tres pruebas de regresión específicas: igualdad de orden, una consulta por misión y actualización de prioridades entre ordenaciones. Comparación sintética aislada de 20 asignaciones con 1.800 misiones históricas y 80 actividades: 8.836 ms antes y 883 ms después, con entradas de horario idénticas. No representa una medición de extremo a extremo en un móvil.
- Pendiente auditar las asignaciones repetidas del ajuste de pausas laborales y la sincronización/renderizado tras completar acciones. No se eliminan recálculos que puedan cambiar dependencias o recetas.

## Auditoría de rendimiento: reutilización del menú (0.17.100)

- Se reutiliza la propuesta de menú calculada tras asignar horarios en lugar de volver a generarla inmediatamente para sincronizar las recetas o resolver la falta de hueco del gimnasio. Si la segunda asignación cambia la disponibilidad del gimnasio, se genera la nueva propuesta. No se guarda caché entre asignaciones ni se cambia el menú nutricional.
- Cinco pruebas específicas de consultas, transición de entreno a descanso, ausencia de gimnasio y propuesta ausente. Se conservan las asignaciones necesarias para dependencias. Pendiente CI completo y medición en dispositivo real.
- Queda pendiente evaluar el ajuste repetido de pausas laborales y la interacción entre renderizado, guardado y replanificación de pasos intermedios; no se omiten asignaciones sin comprobar su equivalencia.

## Auditoría de rendimiento: previsión de trabajo tras ajuste de pausas (0.17.101)

- Se reutiliza el déficit laboral calculado en la última asignación de pausas. Si ya se cumple el objetivo, no se vuelven a consultar los minutos previstos ni se intenta recuperar huecos innecesarios. Si falta tiempo, se conserva la recuperación y se verifica de nuevo después de modificar el horario. Se reutilizan las referencias de las tareas de trabajo durante el ajuste.
- Se mantienen todas las opciones originales de pausas y sus límites, incluyendo la asignación sin bloques laborales. No se eliminan replanificaciones cuya equivalencia no está demostrada. Cinco pruebas específicas de ajuste, déficit, ausencia de bloques, microdescansos y consultas. Pendiente CI completo y medición real.
- Pendiente revisar pasos intermedios de ejecución, guardado y renderizado, y simulaciones largas.

## Auditoría de rendimiento: pasos de ejecución (0.17.102)

- Al iniciar una misión se reutilizan los pasos y duraciones calculados para comprobar el conflicto horario; se evita repetir la consulta al historial de la rutina. Al completarla se reutiliza la referencia de la tarea. Las llamadas directas siguen obteniendo los pasos si no se han calculado previamente.
- Se conserva el reajuste tras cada paso intermedio: incluso si la duración prevista coincide, el tiempo transcurrido puede afectar a otras dependencias y oportunidades. Cuatro pruebas específicas de inicio, avance, finalización y cancelación de confirmación. Pendiente CI completo y medición real.
- Siguiente: guardado, renderizado y simulaciones largas.

## Auditoría de rendimiento: serialización de la revisión sincronizada (0.17.103)

- Se conserva el JSON de la revisión enviada para compararlo con el estado actual al recibir la confirmación. Se evita serializar otra vez la copia inmutable; se sigue comparando el estado completo para detectar incluso cambios que no hayan incrementado el contador de generación.
- Se protege la serialización inicial dentro del manejo de errores, de modo que un dato no serializable no deje bloqueado el guardado. Se conservan las copias pendientes, las versiones confirmadas, la validación y el control de conflictos entre dispositivos. No cambia el esquema ni la política de retención.
- Cuatro pruebas específicas de confirmación, edición simultánea, conflicto y error de serialización. Pendiente CI completo y medición real; no se ha modificado el almacenamiento de recuperación ni se han eliminado copias.

## Auditoría de rendimiento: navegación estable (0.17.104)

- Se conserva el menú principal cuando su marcado no cambia. La comparación se limita al elemento actual de navegación; un nuevo elemento se inicializa de nuevo y los cambios de sección actualizan la clase activa y aria-current. No se modifican la estructura, el aspecto, el menú secundario, los temporizadores ni los desplegables del contenido principal.
- Cuatro pruebas específicas de conservación de nodos, cambio de sección, apartados de un mismo grupo y sustitución del elemento. La prueba de navegador comprueba que el botón de Hoy conserva su identidad al volver a renderizar y al iniciar una misión. Pendiente CI completo y medición real en móvil.
- El contenido principal sigue actualizándose normalmente. No se elimina el reajuste al completar una misión ni el guardado. Pendiente simulación de uso prolongado.

## Prueba de estrés con historial acumulado (0.17.105)

- Se ejecutó el motor real de planificación (sin interfaz ni servicios remotos) con una plantilla ficticia de 42 tareas por jornada, replicada para 0, 30, 90 y 365 días. Las propuestas de colada y caminadora no completadas se marcaron como omitidas para someter la recuperación a un caso extremo; no representa la evolución normal ni el historial real. Estado válido y sin solapamientos entre las misiones programadas de la jornada en los cuatro casos.
- Versión 0.17.104: tiempo de reajuste 68 / 1.298 / 8.567 / 56.174 ms; tamaño del JSON UTF-8 20.021 / 620.981 / 1.819.201 / 7.356.744 bytes. El objetivo laboral previsto pasó de 420 a 236 / 203 / 203 minutos por la acumulación de propuestas antiguas. Mediciones aisladas, no realizadas en el móvil.
- Causa reproducida: la elegibilidad general recuperaba propuestas de colada antiguas aunque estuvieran omitidas. Se delega esa recuperación al ciclo de colada existente, que recupera una sola propuesta; se conservan registros, continuaciones explícitas y misiones de hoy. Tres pruebas específicas superadas de forma aislada.
- Pendiente repetir la prueba tras esta corrección y probar una historia normal sin duplicaciones. El tamaño anual ficticio alerta de posibles límites de la copia local pendiente en localStorage, independiente del archivo de recuperación en IndexedDB. No se modifica la persistencia ni se retiran datos sin validar migración y recuperación.


## Almacenamiento de cambios pendientes (0.17.106)

- IndexedDB pasa a ser el almacenamiento principal de la copia pendiente, con migración verificada, separación por cuenta, token de concurrencia y cola de escritura. Se conserva el original en localStorage; no se modifican esquemas remotos ni se eliminan historiales.
- Se confirma la copia local antes de enviar cambios a la nube. Las copias idénticas no se reescriben. Los conflictos entre dos copias locales requieren una resolución explícita y conservan las versiones en el historial; los conflictos durante una sesión permiten archivar sus cambios o exportarlos cifrados antes de recargar.
- Pruebas Chromium: copia superior a 6 MiB, recarga tras fallo de red, fallo simulado de cuota, concurrencia, conservación de versiones y gasto de Dinero cifrado recuperado sin duplicación. Validación general con el almacenamiento activo superada en 7ea580a. Se mantiene la comprobación del almacenamiento anterior en pruebas aisladas.
- Limitaciones: el inicio de sesión sigue necesitando acceso a la nube; no es una aplicación completamente offline. Las copias de seguridad antiguas conservan su formato y su política de retención. No borrar datos del navegador ni revertir a una versión anterior ignorando cambios pendientes. Pendiente medir el rendimiento en el dispositivo real y verificar el despliegue.


## Consultas indexadas del planificador (0.17.107)

- Se evitan búsquedas repetidas en el historial al limpiar huecos automáticos, calcular el objetivo de trabajo omitido, validar concentración, localizar coladas y proteger prioridades. Los índices son locales a cada operación, no cachés persistentes; se respeta la primera coincidencia cuando hay IDs duplicados.
- 200 pruebas aisladas y navegador superados sobre la base 0.17.106. La comparación del motor completo con las cinco funciones anteriores produjo exactamente el mismo estado serializado, con historial intacto, 420 minutos laborales y sin solapamientos, en los dos escenarios ficticios.
- Mediciones en una sola ejecución de CI: 90 días normales, generación 834 → 821 ms, reajuste 411 → 375 ms; 365 días con coladas omitidas, generación 2554 → 2481 ms, reajuste 1312 → 1309 ms. Mejora global modesta en estas muestras, especialmente no concluyente en el reajuste anual; no es una medición en móvil ni incluye interfaz o red. La limpieza aislada con 15.330 tareas bajó de 48,57 a 7,03 ms en otra ejecución. No se modifica la lógica funcional ni la persistencia.


## Recuperación doméstica tras ausencias (0.17.108)

- Decisiones funcionales confirmadas: repartir la carga acumulada en varios días, mantener los límites diarios por energía (0/15/45/90 minutos) y combinar retraso absoluto, frecuencia e importancia al priorizar. El cálculo de prioridad existente ya cumple esa combinación y conserva las dependencias, las preferencias explícitas y las necesidades básicas.
- El límite adicional de regreso se activa solo en Valladolid tras al menos tres fechas consecutivas registradas fuera (Mataró, De viaje, Viaje u Otro), sin inferir días desconocidos. Primer día hasta 30 minutos, segundo hasta 45, sin superar el límite energético. A partir del tercero se aplica el límite ordinario.
- Se conservan las exclusiones existentes de mantenimiento adicional, el historial y las misiones expresamente elegidas. Pruebas de regreso, dos días fuera, destinos mixtos, energía, registro incompleto y prevalencia del ritual de mañana superadas en bd3cc4b. Sin cambios de almacenamiento.


## Ocio flexible y variedad diaria (0.17.109)

- Decisiones funcionales confirmadas: mantener lectura y tiempo personal con bloques de 30/15 minutos, reduciéndolos hasta cinco minutos cuando no caben ambos; redes sociales prescindibles ante otras actividades; elegir directamente una actividad recreativa y favorecer que sea diferente cada día.
- Se reutiliza la rutina personal y el catálogo, con selección por tiempo, energía, contexto, historial y opciones desactivadas. Se evita repetir la actividad del día anterior si existe una alternativa compatible, aunque ayer quedara pendiente; se mantiene la elección al reajustar mientras sea válida. No se presupone disponibilidad física de materiales, no se duplica lectura y no se introducen tareas profesionales en el bloque. Si no hay ocio compatible, conserva tiempo personal genérico.
- Se protegen compromisos, trabajo reservado, pausas, lavandería, caminadora, avances, dependencias y ediciones explícitas. Se mantiene la duración objetivo y no se modifica el esquema de persistencia. Pruebas específicas de flexibilidad, redes sociales y selección automática; validación final de variedad pendiente.


## Aprendizaje flexible por temas (0.17.110)

- Se aprovechan huecos libres, con bonificación según la última práctica real de cada tema. Índice temporal de historial, sin nuevas cuotas, rutinas ni persistencia.
- Formación profesional (Odoo y gestión de proyectos) favorecida en jornadas laborales, reducida en días de descanso, con respeto a prioridades explícitas. No se computa como trabajo efectivo. Se conserva el ocio protegido.
- Pruebas iniciales de aprendizaje superadas en a27b865. Pruebas adicionales de preferencia laboral y validación final de versión pendientes.


## Simplificación del catálogo (0.17.111)

Se retiran seis propuestas redundantes: reservar aficiones, reservar descanso, revisar necesidades de limpieza, mirar redes sociales como actividad adicional, planificar comidas de la semana y establecer prioridades diarias. El planificador y el menú automático ya cubren esas funciones. Se mantienen compras, lista de compra, revisión de alimentos y preparación de comidas. Se conservan claves históricas, realizaciones, omisiones, avances, dependencias, aplazamientos y misiones elegidas o editadas; solo se retiran propuestas automáticas pendientes sin intervención. No se modifica la rutina de redes sociales ni el esquema de datos. Validación final pendiente.


## Preparación de la maleta (0.17.112)

- Una misión flexible «Preparar la maleta» el día anterior a un vuelo o tren reconocido, ocupado y no laboral del calendario importado o de los compromisos fijos manuales. Una por fecha de viaje aunque haya conexiones. Duración habitual 20 minutos (o preferencia configurada). Si la salida hacia la terminal comienza antes de medianoche, se limita al momento de salir. No se adelanta automáticamente a otro día ni se inventan desplazamientos. Prioridad inferior al trabajo y necesidades básicas, superior al ocio ordinario; si no cabe permanece pendiente sin hueco. Se conserva cualquier preparación manual, realizada, omitida, aplazada o comenzada; se retira la automática intacta al cancelar el viaje. No se programa la maleta para eventos informativos o no reconocidos, ni se reconstruye el pasado. Pruebas específicas añadidas, validación integral pendiente.

### Preparativos domésticos imprescindibles antes del viaje (0.17.112)

- Cuando la víspera de un vuelo o tren reconocido tiene contexto Valladolid, se favorecen cuatro actividades: sacar basura, recoger cocina y platos, revisar alimentos perecederos y comprobar el cuidado de los gatos durante la ausencia. Se reutilizan misiones equivalentes del día (incluida la rutina de cocina); solo se crean las que falten. Duración inicial de 10 minutos por preparativo, o la configurada. La basura conserva su franja habitual de tarde si es viable; se adelanta cuando el límite de salida lo exige. Se respetan las necesidades básicas, el trabajo, compromisos, avances y decisiones manuales; se favorecen estos preparativos respecto al ocio ordinario. No se genera limpieza profunda, no se presupone que los alimentos deban desecharse ni quién cuida de los gatos. Cancelar el viaje retira solo preparativos automáticos intactos y elimina la prioridad específica de viaje. No se crean estas misiones para una víspera fuera de Valladolid. Pruebas iniciales de maleta: navegador superado, error de sintaxis en test corregido; validación integral del bloque ampliado pendiente.

### Deshacer la maleta al llegar (0.17.112)

- Una misión de 20 minutos ajustables después del último vuelo o tren reconocido del día, incluyendo el trayecto posterior si está configurado. Se intenta el mismo día con energía Media o Alta y hueco compatible con necesidades, trabajo y ocio protegido; en Baja o Agotada, llegada tardía o falta de hueco, se propone al día siguiente. No se crea una tercera fecha automática; si tampoco cabe al día siguiente queda pendiente sin hueco. Se conserva la intervención manual y se retira la propuesta intacta si se cancela el viaje. No se infiere un tiempo desde la terminal al destino si no consta. Los preparativos de salida han superado CI en e305f58; las nuevas pruebas de llegada y la validación final están pendientes.

### Ubicación según el destino del viaje (0.17.112)

- La ubicación es diaria, no geolocalización en tiempo real. Se mantiene la del origen durante el día del viaje; para jornadas posteriores, se infiere el último destino inequívoco (Valladolid o Mataró explícito en el título, o destino final confirmado en «Preparar viaje»). Barcelona/aeropuerto por sí solo no equivale a Mataró. Se respeta la última conexión, se pide confirmación si faltan datos o hay conflicto y no se modifica una jornada con ubicación elegida o ritual guardado. La inferencia no reescribe el histórico, se limita a los 31 días anteriores y no persiste un cambio de contexto por una mera previsión. Si se desconoce el destino, el ritual y la preparación futura muestran un aviso y requieren elegir la ubicación. Los preparativos de salida y llegada superaron CI en b2a774b; validación final de ubicación pendiente.


## Entrenamiento en jornadas de viaje (0.17.113)

- Se mantiene la preferencia habitual de entrenamiento y su duración completa, con la preparación y desplazamientos configurados. En días con vuelos o trenes reconocidos, la ducha pendiente se encaja inmediatamente después del gimnasio dentro de un hueco libre, respetando los límites de ambos y las reservas de viaje conocidas. Si no cabe el conjunto, el motor utiliza el desayuno y ducha alternativos sin gimnasio; no recorta la sesión automáticamente. Se respetan las duchas ya realizadas o iniciadas y la selección manual de entrenamiento. No se presupone que los trayectos sin configurar ni los gimnasios de otra ubicación estén disponibles. El modelo de ubicación sigue siendo diario. Pruebas específicas y validación integral pendientes.

### Comidas durante el viaje (0.17.113)

- Cuando un vuelo o tren reconocido impide encajar una comida en su ventana habitual, se amplía esa ventana hasta 60 minutos por cada lado, dentro de la jornada. Se conserva la receta seleccionada y sus cantidades; las comidas vinculadas al entrenamiento mantienen sus reglas. Si sigue sin caber, se busca un hueco previo a la salida para preparar la receta para llevar, reutilizando la preparación existente (5 minutos estimados adicionales para empaquetar, o 5 minutos si no necesita cocinarse). No se invaden compromisos, trabajo protegido, descanso registrado, atención de colada ni caminadora. La comida queda pendiente, identificada para llevar, sin asignar una hora ficticia durante el transporte. Se avisa si no hay hueco para prepararla y de la necesidad de conservación segura. No se inventan alimentos, alternativas ni tiempos de transporte. La referencia nutricional existente no se cambia ni se valida como dieta de definición. Entrenamiento de viaje superó CI en b9a432b; validación final de comidas pendiente.

### Carga reducida durante los desplazamientos (0.17.113)

- Un día con desplazamiento reconocido de vuelo o tren conserva necesidades básicas, cuidados de animales, compromisos, trabajo previsto, entrenamiento compatible, cocina y preparativos de viaje. No añade automáticamente recogida general, revisión financiera ni pausa de redes sociales como obligaciones; se conservan las rutinas elegidas, modificadas, realizadas o empezadas. Los huecos se dejan libres para descanso tras recuperar misiones pendientes y proponer únicamente cuidados esenciales (animales, basura, platos y dependencias de colada activa). No se inicia automáticamente una colada nueva. La lectura y el tiempo personal se mantienen; el ocio automático favorece actividades portátiles. La biblioteca permanece accesible y no se cambia la ubicación diaria ni se elimina el histórico. El bloque de entrenamiento y comidas superó CI en 826467f; validación final de carga reducida pendiente.


## Auditoría funcional integral: primera pasada (base 0.17.113)

- CI 48395520750: 265 pruebas y navegador superados, nueve escenarios del motor real con datos ficticios. Sin solapamientos entre misiones programadas ni con eventos externos en las muestras iniciales. No constituye una garantía global.
- Hallazgo reproducido: energía Agotada generaba 54 propuestas automáticas adicionales, pues el filtro limitaba cada duración pero no la cantidad total. 0.17.114 limita Agotada a cuidados imprescindibles y dependencias activas, y Baja a esos cuidados más una propuesta adicional de hasta 15 minutos. Se mantiene la lectura, el tiempo personal, los compromisos y las tareas expresamente elegidas. No se inicia una nueva colada automática con energía agotada; se conservan las pendientes y fases activas. Se comparte el filtro con las sugerencias de huecos.
- Otros hallazgos por investigar: jornada laboral normal de la muestra prevé 390 de 420 minutos, y gimnasio + pole 372; distinguir falta real de capacidad de recuperación incompleta. Jornada con reuniones: desayuno posterior tardío y comida sin hueco a pesar de tareas opcionales; revisar asignación de comidas y preparación. Un trayecto nocturno puede estar fuera del fin ordinario de jornada (reserva de viaje deliberada). Al viajar temprano se conserva contexto de origen durante todo el día, incluso después de salir; revisar cuidados en vivienda y llegada sin inventar cobertura. Cancelación sintética retiraba un evento directamente, sin reproducir el importador; se sustituye por prueba de replaceGoogleAgenda para verificar la recuperación real de la jornada siguiente. No se afirma todavía un defecto del importador. 
- Se añaden aserciones de solapamientos, carga y cancelación al escenario integral. Validación de la corrección pendiente. Sin datos reales, cambios de Supabase ni nuevos ajustes de interfaz.


## Auditoría funcional: comidas en jornadas saturadas (0.17.115)

- La auditoría anterior confirmó una comida sin hueco en la jornada con varias reuniones. Tras intentar la franja ordinaria, se busca un bloque continuo de preparación y comida o cena con el menor desplazamiento, dentro de una hora por cada lado de la franja original y de la jornada. No se cambian recetas, cantidades, preferencias explícitas, continuaciones ni aplazamientos. Se respeta la ocupación ya reservada; si no cabe, permanece pendiente. Se explica el horario adaptado. No se amplía de nuevo el margen de viaje. Pruebas unitarias y escenario integral de reuniones añadidos; validación final pendiente.
- Quedan pendientes auditar las horas de trabajo, la secuencia de desayuno y comida y las actividades de vivienda después de salir de viaje. La cancelación mediante replaceGoogleAgenda superó la prueba de 0.17.114 y no requiere cambio.


## Auditoría funcional: recuperación después de validar concentración (0.17.116)

- La muestra laboral normal de 0.17.115 conservaba solo 390 de 420 minutos previstos, con un bloque de 20 minutos seguido de huecos disponibles. Tras la validación de concentración continua se vuelve a calcular el déficit y se permite una sola recuperación adicional en huecos libres, utilizando el generador de bloques existente. Se conservan las pausas de los bloques ya validados y la separación mínima de cinco minutos respecto a otros bloques de trabajo, incluso si se desactivan los microdescansos, por coherencia con el límite de concentración existente. No se prolongan bloques previamente validados ni se desplazan comidas, compromisos, descanso reservado o atención de colada. Se vuelve a validar la concentración. No se garantiza el objetivo si no cabe.
- Pruebas unitarias de recorte, recuperación y reservas; escenario integral normal exige 420 minutos, el de doble entrenamiento conserva comida y gimnasio sin exceder el objetivo. Validación final y medición de resultados pendientes.


## Auditoría funcional: disponibilidad de la vivienda al salir (0.17.117)

- La simulación del vuelo temprano programaba cuidados de animales y tareas domésticas después de salir debido al contexto diario del origen. Se calcula un límite de disponibilidad de Valladolid o Mataró a partir del primer desplazamiento reconocido hacia otro destino o destino desconocido, incluyendo los minutos configurados de ida y margen. Se respeta también una salida la víspera antes de medianoche. Sin viaje, viaje cancelado o destino confirmado igual al contexto, no se añade límite. No se infiere ubicación física ni regreso el mismo día.
- Se aplica al horario de tareas domésticas flexibles, a la recolocación de alimentación animal, a propuestas automáticas y atención posterior de lavadora. No se adelantan comidas de animales de franjas posteriores artificialmente: quedan pendientes con aviso para organizar sus cuidados. No se eliminan registros, no se cambia la ubicación diaria, no se alteran compromisos fijos, rutinas en curso ni se presupone cuidador. Las rutinas compuestas de mañana y noche siguen usando el contexto diario; su adaptación interna queda pendiente de revisar. Pruebas específicas y regresiones del motor de vuelo temprano y viaje largo; validación final pendiente.


## Auditoría funcional: rutinas personales durante viajes (0.17.118)

- Se conserva la rutina de mañana o noche completa cuando cabe antes del límite de disponibilidad de la vivienda. Si no cabe, se busca un hueco con los pasos personales (agua, café, aseo y agenda, o higiene y descanso nocturno), excluyendo pasos de ventanas, persianas, cama y cuidados de animales en la vivienda de origen. Se conserva el identificador de rutina y se recalcula la duración de acuerdo con los pasos. Al cancelar el viaje se vuelve a intentar la rutina completa. Si se inicia tarde, se comprueba de nuevo el límite; no se alteran ejecuciones ya empezadas ni finalizadas, continuaciones o duraciones manuales.
- Se muestra aviso para organizar los cuidados domésticos y animales omitidos; no se registran como hechos. La ubicación sigue siendo diaria, no se presupone disponibilidad física de café o alojamiento ni se infiere quién cuida de los animales. No se crean nuevas misiones ni cambios de almacenamiento. Se corrige el texto de alimentación pendiente durante la ausencia. Se amplían escenarios de vuelo temprano, muy temprano, viaje largo y cancelación, comprobando pasos y duración; validación final pendiente.


## Auditoría funcional: continuidad entre jornadas (0.17.119)

- Cinco escenarios con reloj avanzado: traslado manual, progreso parcial, aplazamiento doméstico, retorno a la vivienda y colada. CI inicial 48479968337: 283 pruebas y navegador superados. Se reprodujo una incompatibilidad: tarea de Valladolid aplazada explícitamente a Mataró quedaba programada allí. El resto de los escenarios conservaba identidad y progreso en las comprobaciones efectuadas. Los datos sintéticos de inicio de ejecución se completan para comprobar también validez previa.
- Se bloquea la programación y el inicio de tareas de categoría Casa con ubicación explícita distinta, y se muestra el motivo de espera. Las tareas domésticas opcionales aplazadas expresamente conservan la marca existente de recuperación para poder retomarse al volver. No se asigna ubicación a tareas sin contexto, no se cambian registros históricos ni el esquema de datos. Se exige en la prueba el bloqueo, la conservación de identidad y la recuperación al regresar. Validación final pendiente.


## Auditoría técnica: confirmaciones de sincronización perdidas (0.17.120)

- Se revisan las garantías existentes de escritura condicionada a revisión, copia pendiente IndexedDB con comparación atómica de token, archivo de conflictos, reintentos, cifrado financiero y aislamiento por cuenta. Las pruebas previas de navegador cubren desconexión, cuota, dos copias locales, conflicto entre pestañas y un gasto cifrado. No se conectan cuentas ni datos reales.
- Caso detectado por inspección: si la escritura llega a la nube pero se pierde su respuesta, al volver a entrar una copia pendiente de revisión anterior se trataba como conflicto aunque el contenido ya estuviera confirmado. Se compara el estado JSON completo (claves de objetos sin depender del orden, listas ordenadas, valores y campos exactos). Si coincide, se confirma primero la copia local limpia y se conserva la revisión leída; no se escribe ni se fusiona nada en la nube. Si difiere, se mantienen las reglas anteriores. Un fallo del almacenamiento deja la copia pendiente intacta y detiene el acceso hasta reintentar. No se cambia el esquema ni se resuelve automáticamente una divergencia real.
- Pruebas unitarias de igualdad estricta, recuperación y cuota; prueba Chromium que simula escritura remota seguida de pérdida de respuesta y recarga. Validación final pendiente. Siguen pendientes arranque sin conexión, copias independientes del navegador y auditoría de dispositivos reales. No se garantiza recuperación ante borrado del almacenamiento o pérdida de equipo.

## Incidencia de arranque: reserva de caminadora sin sesión (0.17.122)

- La agenda podía comparar dos identificadores ausentes como iguales y acceder a `treadmillPhase` de una sesión inexistente, impidiendo renderizar la jornada. Se comprueba la existencia de la reserva y de la sesión antes de generar controles de retirada. Se mantiene la colocación de reservas futuras y los controles de sesiones activas. No se modifican datos, sincronización ni reglas de planificación.
- Regresión sobre la función real: reserva futura sin sesión, reserva inexistente, sesión activa y distinta, retirada, sesión cerrada y restricciones de ubicación y fecha. La validación de integración corresponde al CI de la PR.

## Incidencia: ritual y sugerencia de ubicación (0.17.123)

- Mostrar el ritual pendiente antes del horario, también cuando el arranque prepara la jornada automáticamente. Sugerir Mataró en el ritual para trayectos a Barcelona sin confirmación previa; reconocer el sufijo del número de vuelo y conservar solo los viajes recientes al actualizar Google Calendar. Respetar la confirmación manual y no cambiar la ubicación por una sugerencia. Se reutiliza el reajuste del plan existente, sin migración de datos.
- Regresiones de inferencia y visibilidad del ritual; validación de integración en CI.

## Alimentación: estabilidad del menú (0.17.124)

- Requisitos consolidados en functional-requirements.md. Primera entrega: persistir propuestas automáticas por fecha, momento y título sin confundirlas con elecciones manuales por índice. Adoptar las recetas ya programadas si son compatibles. Consultas puras, conservar registros de consumo o preparación, evitar incluirlos en necesidades de compra. Regeneración expresa mantiene elecciones manuales compatibles y registros protegidos. No se modifica la composición nutricional ni se implementa todavía la despensa. Validación en CI.

- 0.17.125: proteger el desayuno completo al cambiar el entrenamiento, incluidos los desayunos alternativos ya registrados y la preparación iniciada. Pruebas de menú y navegador. Pendiente del bloque nutricional: ajustar cantidades de plátano y validar equivalencias; no estimar compensaciones por un cambio de entrenamiento.


## Alimentación: cantidades estructuradas (0.17.126)

- Se consolidan las decisiones del bloque 2 en los requisitos funcionales. Se introduce una interpretación conservadora del catálogo antiguo: límites numéricos, unidad, estado explícito, tipo de cantidad y aclaración original. Las cantidades no reconocidas permanecen indeterminadas; no se convierte un alimento a gramos ni se calcula nutrición sin información suficiente. Las fichas diarias y el cálculo de necesidades de compra leen la misma representación, pero conservan sus textos y comportamiento previos. No se alteran índices, recetas, elecciones, datos de usuario ni esquema de Supabase.
- Pruebas sobre cantidades exactas, rangos, fracciones, estados combinados, aproximaciones y aclaraciones; regresión sobre todo el catálogo. Validación en CI. Pendiente: reparto de plátano, conversiones verificadas, equivalencias, raciones, redistribución y recetario ampliado. Las alternativas anteriores siguen siendo orientativas, no se ha validado su equivalencia.


## Alimentación: reparto de plátano (0.17.127)

- Adaptar únicamente los dos desayunos de referencia a la media unidad del preentreno seleccionado o registrado, salvo omisión. Mantener el título e índice, clonar la ficha con cantidad y paso coherentes, usarla en necesidades de compra. Persistir la cantidad planificada en agenda y preparación para conservarla al comenzar o completar. La firma incluye el cambio de cantidad; no fuerza la sustitución del desayuno manual o estable. Sin migración, sin modificar recetas base ni historial; registros anteriores sin cantidad explícita conservan la ficha anterior. No ajustar otras tomas ni declarar equivalencia nutricional. Pruebas sobre cambios, cancelación, omisión, preparación y sincronización; validar CI.


## Perfiles de vivienda (0.17.128)
- Se consolida la auditoría funcional de segunda vivienda y se incorpora el módulo `js/dwelling-profiles.js`, con resolución por fecha y pruebas aisladas de separación, recursos y ausencia de mutaciones.
- No se cambia el motor de planificación ni el formato persistido. La configuración de Valladolid permanece vigente; los valores no definidos no se rellenan con supuestos.
- Detectados filtros específicos de Valladolid en actividades, lavandería y caminadora. Sustituirlos progresivamente por las políticas de perfil, sin activar todos de golpe. Pendientes: integración efectiva por bloques, validación de conservación de avances, cambios de ubicación y navegador. 
- Validación integral de esta entrega pendiente de CI; no constituye una publicación hasta integrar y comprobar GitHub Pages.


## Convivencia: primera entrega (0.17.129)
- Base 0.17.128: CI de sintaxis, regresión, navegador y sincronización aislada superada; integrada en main.
- Retirar cama de la mañana en vivienda de colaboración, limitar texto de ventilación/persianas a estancias libres y conservar cierre; propuesta ocasional de cama, bloque de recogida de cocina adaptado al lavavajillas. No migrar datos ni tocar ejecuciones activas.
- Pendientes: resto de colaboración flexible, equipamiento y ciclo de lavandería, recogida tras uso real de cocina, autocuidado, ocio, deporte y demás reglas aprobadas. Validación de esta entrega pendiente de CI.


## Colaboración doméstica y lavandería (0.17.130)
- 0.17.129: CI de JavaScript, navegador y sincronización aislada superada; integrada en main.
- Catálogo básico por perfil, tope inicial de colaboración, sin escalada por antigüedad; propuesta ocasional de lavadora con reserva de atención y restricciones de equipamiento. Pendiente comprobar duración real del secado interior, ajuste de tope con uso real y política general de ocio. Las tareas manuales y ciclos en curso conservan sus mecanismos. CI de esta entrega pendiente.


## Autocuidado y aficiones por vivienda (0.17.131)
- 0.17.130: corregida dependencia en prueba aislada; CI de sintaxis, regresión, navegador y sincronización superada e integrada en main.
- Perfiles de actividades automáticas y ocio personal, exclusión de cuidado facial específico de ducha y polecare, selección de autocuidado disponible con límites de pole dance, aficiones sin mantenimiento de otra vivienda. Pruebas de perfiles, propuestas y rutinas. CI pendiente.
- Pendientes: gimnasio y caminadora, tiempo libre general, alimentación y recogida de cocina ligada a uso; ajustar las frecuencias y duraciones a uso real sin nuevos cuestionarios.


## Deporte por vivienda (0.17.132)
- 0.17.131: CI de sintaxis, navegador y sincronización superada e integrada en main.
- Configuración inicial de gimnasio por vivienda y decisión diaria en Mataró, cambios de ubicación sin arrastrar valores predeterminados y caminadora con sesiones independientes. CI pendiente.
- Pendiente alternativa automática de tarde y validación de desayuno sin duplicados, comidas y objetivo laboral; alternativa manual actual conservada. Validar escenarios de cambio de ubicación con sesión pendiente, posibles registros históricos sin ubicación y comportamiento real de navegador.


## Alternativa de tarde (0.17.133)
- 0.17.132: estabilizada la prueba de continuación mediante reloj y jornada controlados; las tres ejecuciones de CI superadas e integración en main.
- Ensayo aislado de gimnasio de tarde, desayuno y trabajo mediante motor común. Ventana provisional desde las 14:00; protege compromisos, desayuno, ducha y comidas principales. Mantiene decisión del día; la preferencia de gimnasio no se sobrescribe. Pruebas de navegador añadidas. Pendiente CI, nutrición de preentreno vespertino y comprobación con datos reales.


## Prioridad alimentación y compra (0.17.134)
- Se prioriza alimentación sobre tiempo libre. 0.17.133 CI superada e integrada en main.
- Primera entrega de despensa manual por vivienda y cantidades en lista; descuentos conservadores en necesidades exactas de un único contexto. Pruebas unitarias; CI pendiente. Sin migrar compras antiguas ni registrar cantidades supuestas. Pendiente completar inventario, consumo, nutrición de referencia, raciones, sobras, recetas compatibles y automatización de compras.

## Replanificación del bloque Alimentación y Compra (14 de diciembre de 2026)

- 0.17.133 integrada y desplegada según GitHub Pages; 0.17.134 (PR #104, commit 220f57c) superó CI de JavaScript y sincronización aislada, se mantiene sin integrar hasta adaptar su diseño a los requisitos revisados. La consolidación de documentación no cambia el código ni la versión.
- Fuente de alcance: functional-requirements.md, auditoría de 27 decisiones, y las invariantes de business-rules.md. Las decisiones más recientes prevalecen. El tiempo libre general sigue aplazado.

| Bloque | Entrega y comprobación |
| --- | --- |
| A. Arquitectura y navegación | Separar vistas de Alimentación y Compra bajo acceso común; revisar datos persistidos, validación, sincronización, compatibilidad de navegación móvil y estrategia de migración sin pérdida. |
| B. Catálogo y despensa | Identidad genérica, unidades/estados, seguimiento automático editable, alta rápida por vivienda, conservación/lotes y caducidad opcional. Diferenciar desconocido de cero y disponibilidad de suficiencia. Mantener correcciones manuales. |
| C. Cantidades y compra dinámica | Necesidades estructuradas por fecha/vivienda, origen manual/menú/reposición, formatos habituales, reservas sin descontar existencias, revisión de desconocidos. Recalcular sin duplicados y proteger compra en curso. |
| D. Confirmación y consumo | Finalizar compra con diferencias, incorporar cantidades reales, transacciones idempotentes, movimientos y correcciones; descontar preparación/consumo una sola vez. Probar reintentos, cancelación, cambio de ubicación y sincronización. |
| E. Referencia nutricional y recetario | Obtener fuente 1.1 autorizada antes de validar cantidades; equivalencias de energía/macros, alternativas, almuerzo y merienda, preentreno tarde. Fichas de receta, favoritas/descartadas, sin resumen diario ni gestión de marcas. |
| F. Raciones y conservación | Comensales, raciones futuras, sobras reales, descongelación segura, viajes y perecederos. Consumo de raciones sin repetir descuentos; protección de comidas preparadas. |
| G. Planificador de comidas | Selección inicial compatible con contexto y duración total, hasta tres alternativas bajo confirmación, comer fuera/a domicilio/omitir, recogida tras comida; ampliar recetario solo con equivalencias verificadas. |
| H. Compras y movilidad | Comercios por vivienda, necesidades reales en vez de frecuencias, elección aprendida, rutas compatibles y precios estimados/presupuesto flexible; no inventar configuración ni disponibilidad. |
| I. Tickets opcionales | Evaluar tecnología y privacidad, extraer cantidades/precios, revisión de excepciones, deduplicación, sin conexión con Finanzas. Si no es viable conservar registro manual. |
| J. Validación integral | Regresión de ambas viviendas, viajes, compras parciales, confirmaciones repetidas, recetas/agenda, inventario, estado de comidas, dispositivos y sincronización; validar cada incremento antes de integrar y publicar. |

Dependencias: el catálogo y las unidades preceden a las necesidades y movimientos; la fuente nutricional se puede recuperar en paralelo, pero es condición para ampliar el menú automático. No declarar una fase entregada por estar documentada.


### Bloque A · navegación (0.17.135)
- Rama independiente desde main 0.17.133 con documentación funcional consolidada; no integra el prototipo 0.17.134. Nuevo acceso Comidas, subpantallas Alimentación y Compra, enlaces cruzados y mantenimiento del estado existente. Prueba móvil actualizada para ambas vistas y envío de ingredientes. Sin migración, sin cambiar lógica de menú, compra ni sincronización. CI pendiente. Bloque B revisará catálogo y despensa antes de implementar cantidades y movimientos.


### Bloque B · primera entrega de catálogo y despensa (0.17.136)
- 0.17.135 CI de JavaScript y sincronización superada, integrada en main.
- Catálogo común de ingredientes, alta múltiple en la vivienda actual, seguimiento editable, disponibilidad y cantidades por registro con conservación y caducidad opcional. Módulos separados de catálogo, datos e interfaz; validación del campo opcional en estado persistido. Pruebas unitarias de identidad, aislamiento, cantidades, fechas y edición. No se alteran recetas ni compras antiguas. CI pendiente; siguiente: necesidades estructuradas y por vivienda, reposición y revisión de desconocidos. La certeza y completitud de las cantidades se deberá distinguir antes de cualquier descuento automático.


### Bloque C · cálculo de necesidades (0.17.137)
- Dependiente de 0.17.136, en rama separada. Motor de necesidades por fecha y vivienda, asignación de cantidades virtual sin mutar existencias, tratamiento conservador de incertidumbre, caducidad y congelador. Vista desplegable en Compra, sin alterar lista previa. Confirmación opcional de completitud de cantidades en editor de alimento. Pruebas unitarias de cálculo, no duplicación y separación de viviendas. Pendiente CI e integración de lista dinámica, revisión y formatos.


### Bloque C · lista dinámica (0.17.138)
- Derivación de necesidades confirmadas en la lista de la vivienda actual, convivencia con añadidos manuales y selección persistida de automáticos. Asignación explícita de productos antiguos sin vivienda; conservan estado. Pruebas unitarias de cálculo puro, cambios de menú, duplicados, marcas y separación. La incorporación manual desde menú y recetario continúa como acción explícita; faltan revisión rápida, formatos habituales, confirmación de compra y consumo. CI pendiente.


### Bloque C · revisión y formatos (0.17.139)
- Revisión agrupada con suficiencia acotada al menú y existencias; cálculo de faltantes sin inferir cantidades y restablecimiento. Formatos editables por vivienda y producto, conversión conservadora y propuesta congelada al marcar. Validación de campos opcionales, pruebas de alcance, cambios, compatibilidad y snapshot. Sin cambios en Supabase ni en datos de menús. Pendiente CI y validación de navegador; siguiente, confirmación real de compra y consumo idempotente.


## Auditoría de planificación · ciclo de la jornada (0.17.146)

- Base comprobada: main 0.17.145. Consolidación de las 41 decisiones en requisitos funcionales. Las PR antiguas divergentes no se integran automáticamente.
- Primer incremento: ritual de dos pasos, hora de inicio, sin hora de fin obligatoria tras confirmación, revisión opcional de ubicación/trabajo, conservación del histórico y prioridades manuales. Cierre explícito reversible en la fecha civil, con guardas de ejecución, replanificación y refresco de comidas, sin marcar pendientes como hechos. No hay migración de Supabase.
- Pendiente: decisiones individuales ante actividades desplazadas, previsión sin horarios futuros, objetivo laboral semanal y confirmación de reuniones, búsqueda de gimnasio en ambas viviendas, simplificación de vista, pasos independientes y ocio. Mantener pruebas de ambas viviendas y datos ficticios.
- Validación local: sintaxis y suite de Node superadas. Prueba de navegador de ritual y cierre actualizada; validar en CI antes de publicar (Chromium local no disponible).

### Planificación · fase 2, primer incremento (0.17.147)
- Sustituir traslados automáticos por decisiones persistentes, con un aviso agrupado y acciones individuales; conservar las decisiones manuales no resueltas de días previos. Recuperación del hueco sin aviso residual. Validación de campos opcionales, pruebas de persistencia y resolución, escenarios de navegador adaptados. La previsión de necesidades sin fijar horarios futuros continúa pendiente, así como las fases laborales, gimnasio y simplificación de vista.

### Corrección de lavandería entre viviendas (0.17.148)
- Incidencia: la propuesta de Mataró dependía exclusivamente de huecos de colaboración y no acumulaba prioridad por necesidad personal. Unificar generación con Valladolid, conservar ciclo y equipamiento independiente y excluir lavado del cupo de colaboración. Pruebas del motor con datos ficticios: ausencia de historial en Mataró, ciclo activo, tendedero ocupado y desactivación; revisión de otras diferencias funcionales pendiente de aprobación individual. La previsión futura anterior queda pausada.

### Corrección de reserva de atención de lavandería (0.17.149)
- El fallo reproducido era la ocupación posterior del hueco para atender la colada por la planificación automática de caminadora. Recalcular las reservas de caminadora y excluir la atención de lavandería de sus huecos; conservar retirada de una sesión activa si no existe alternativa. Explicar el motivo de falta de hueco y corregir el formato del selector de tipo de ropa. Regresión de jornada con reunión, objetivo laboral y tendedero; prueba de navegador del selector. No hay migración ni modificaciones directas de registros personales.

### Rotación y colaboración doméstica (0.17.150)
- Decisiones aprobadas: excluir cambio de sábanas y toallas en Mataró, mantener baño ocasional, flexibilizar colaboración, aumentar prioridad por espera en la vivienda, agrupar dependencias y conservar frecuencia al omitir. Ampliación acotada de 15 minutos para secuencias o tareas indivisibles, sin modificar objetivos laborales ni reservas. Pruebas ficticias de estancia/ausencia, rotación, aislamiento, omisión, agrupación y reunión protegida. Sin cambios de esquema ni registros personales. Pendientes: continuar auditoría funcional de planificación y previsión futura.

### Previsión de necesidades (0.17.151)
- Primer cálculo de capacidad sin persistencia ni generación de jornadas: siete días futuros, compromisos existentes (incluidos trayectos configurados), necesidades básicas, cuidados, obligaciones expresas, preparativos y objetivo laboral actual. Panel solo ante riesgos detectados, sin cambios automáticos. No es un solucionador exhaustivo de dependencias ni una simulación del horario futuro; objetivo semanal y redistribución real continúan pendientes. La atención de colada futura solo se evalúa si ya está fechada y tiene límite conocido.

### Control laboral semanal (0.17.152)
- Primera entrega optativa del objetivo semanal, redistribución por margen y ajustes diarios/semanales separados del historial automático. Conserva configuración anterior hasta activación y no requiere migrar Supabase. Casos pendientes: confirmar reuniones y su duración, adaptación de descansos, optimización conjunta de gimnasio y objetivo laboral. La estimación de recuperación no garantiza huecos efectivos futuros.

### Registro efectivo de reuniones (0.17.153)
- Unificar ejecución de reuniones importadas con las manuales utilizando el temporizador, vínculo por ocurrencia y fecha y deduplicación al actualizar el calendario. Corrección y cancelación voluntarias en horario; sin confirmación adicional al terminar. Sin migración, escritura a Google Calendar ni modificación directa de datos personales. Validaciones de inicio exclusivo, final anticipado, prolongación, pausas, actualización, retorno provisional y ajuste. Pendientes: adaptar descansos y optimizar gimnasio/trabajo; sesiones que cruzan medianoche mantienen limitación anterior.

### Pausas laborales elegibles (0.17.154)
- Pausas adaptativas por duración, energía y margen. Mostrar la decisión actual en Hoy, conservar la protección del motor para obligaciones automáticas y permitir propuestas voluntarias. Reserva explícita de descanso reversible. No se modifica la base de datos ni el objetivo laboral. Pruebas de límites, selección voluntaria, finalización de tarea y navegador. Siguiente punto: gimnasio compatible con objetivo semanal.

### Corrección de registro directo (0.17.155)
- Incidencia reproducida en pausa laboral: la propuesta de hacer la cama no tenía botón Hecho. Añadir registro directo sin reloj en las propuestas actuales y alternativas, con historial, deduplicación, dependencias y replanificación. Pruebas ficticias del caso Mataró y navegador. No se toca Supabase ni el objetivo laboral.

### Aplazamiento directo de propuestas (0.17.156)
- Reutilizar el aplazamiento existente para las sugerencias de Hoy, las alternativas y los huecos; conservar vivienda, evitar duplicados, excluirlas de las propuestas de hoy. Validación con el caso de medidas corporales, una actividad doméstica y una misión equivalente ya pendiente mañana. Sin migración ni cambios en el trabajo efectivo.

### Compatibilidad semanal y prioridad de trabajo (0.17.157)
- El cálculo futuro reutiliza necesidades de la previsión sin recursión ni crear jornadas; reserva pausas y entrenamiento previsto, sin tope fijo. La jornada actual mantiene la validación del motor real. La distribución efectiva se recalcula a medida que se registra trabajo; no se escriben horas futuras ficticias.
- Alternativa de gimnasio en modo semanal si la capacidad estimada lo permite; advertencia semanal cuando el saldo no cabe. Las alternativas automáticas mantienen la franja habitual y prueban la tarde; queda pendiente ampliar la búsqueda a otras ventanas intermedias sin afectar comidas protegidas. Prioridad de trabajo frente a limpieza flexible y fragmentación limitada del primer bloque; evitar regresiones de gimnasio y pole. Sin migración.

## 0.17.194 · Sugerencias, compras y pausas

- Hoy permite desactivar sugerencias opcionales desde una pausa o un hueco. Se conserva el historial y la reactivación en la biblioteca. Se excluyen alimentación de mascotas y fases condicionales.
- La compra ordinaria, incluidas las antiguas con prioridad automática, cede ante el trabajo. En Compra se puede indicar el límite de regreso para cocinar o fijar el inicio de la revisión. El límite se indica manualmente porque la lista puede incluir productos de varios días.
- Los bloques automáticos compatibles se unen hasta 50 minutos sin contabilizar la pausa como trabajo. Se respetan las citas y los descansos elegidos. La comparación histórica aplica la misma compactación a ambos motores.
- Pendiente de seguimiento en uso real: compras imprescindibles cuando la franja de apertura resulta insuficiente.

## 0.17.195 · Viabilidad de la compra

- El editor conserva el inicio fijo y el límite de regreso al cambiar de tienda. Los desplazamientos y el horario se actualizan con los del comercio seleccionado.
- Antes de crear una misión se contrasta la hora actual con la apertura, el cierre y el plazo para cocinar. Si el regreso ya es inviable, el formulario conserva los datos y explica el motivo. La estimación mínima incluye revisión, trayectos y compra. La disponibilidad real se comprueba después en la agenda.
- Cubiertos el plazo vencido, la llegada justo al límite y el cambio de comercio con ambas horas cumplimentadas.

## 0.17.196 · Tareas pendientes en descansos laborales

- Durante la pausa se ofrece primero una tarea de Casa compatible con el tiempo restante. Dentro de la misma prioridad y situación de agenda se alternan las opciones según los bloques de trabajo completados. La tarjeta conserva la hora prevista o indica que faltaba hueco.
- «Otra idea» se recuerda durante esa pausa aunque cambie la hora final. Descansar sigue siendo voluntario. Empezar vuelve a comprobar la disponibilidad e inicia la misión original.
- Se excluyen citas, compras, rutinas y fases de colada gestionadas por el planificador. Pruebas de rotación, exclusiones, conservación de agenda e inicio desde la vista móvil.

## 0.17.197 · Trabajo y tareas de casa con fecha protegida

- Al crear una misión con franja, el formulario conserva su fecha. Antes, una limpieza ordinaria de una hora con esa marca podía dejar 27 minutos laborales sin planificar aunque hubiera sitio al final de la jornada.
- Cuando cabe tras el límite laboral, el motor asigna primero el trabajo y después busca el primer hueco compatible para la limpieza. Respeta las prioridades expresas, los compromisos y las franjas ajustadas. Si se pierde el hueco, vuelve a asignar con la protección de fecha original.
- Prueba comparativa con cita de 08:40 a 09:10 y 510 minutos laborales, con y sin limpieza, franja estrecha y prioridad explícita. Las lavadoras y sus fases conservan su tratamiento específico.

## 0.17.198 · Descansos tras el trabajo

- Se aplica la pauta de pausas domésticas a las tareas flexibles ya asignadas tras el último bloque laboral. La pausa se protege del relleno automático durante el cálculo.
- Se conserva la pauta por energía. Tras una tarea de 50 minutos o más se puede descansar aunque no se alcance el número habitual de tareas. Con energía agotada se aplica la misma pauta que con energía baja.
- Si no cabe una pausa completa tras una tanda larga, se busca un descanso de al menos cinco minutos. Si esto desplaza una obligación protegida o supera el horario, se conserva la asignación original. Las tareas individuales no se dividen.
- Pruebas con cuatro tareas de 25 minutos, tres niveles de energía, una tarea larga, cita, franja ajustada, prioridad manual y recálculo.

## 0.17.199 · Variedad del tiempo personal

- Si ayer se programó música y la última hora vuelve a favorecerla, valorar un intercambio con la lectura anterior. Solo con bloques automáticos de igual duración, compatibles en ambas franjas y sin avances. No se amplía la lectura intercambiada ni se desplazan otras reservas.
- Con música en el bloque personal de ayer y en al menos otro de los dos días anteriores, favorecer otra afición del mismo nivel de prioridad cuando sea viable. Se mantienen los límites de vivienda, energía y viaje.
- Aplicar los descartes diarios y las preferencias horarias también antes de la última hora. Pruebas en Valladolid y Mataró con descanso reservado y protección de ajustes manuales.

## 0.17.200 · Recuperación gradual de tareas domésticas

- En Valladolid, las tareas manuales de Casa recuperadas de días anteriores comparten el límite del catálogo. Se suman los minutos reservados y los completados sin contar las pausas. La prioridad explícita puede superar el cupo, pero se sigue respetando la vivienda, la energía y los compromisos.
- Tras tres días registrados fuera, se mantienen los máximos de 30 y 45 minutos los dos primeros días. Después se recupera el criterio por energía y se admite una tarea manual indivisible que supere el límite ordinario si es la única extra y cabe.
- Pruebas con ocho pendientes de 15 minutos, una tarea de otra vivienda, recálculo tras completar, catálogo, prioridad y tarea larga. La recuperación evalúa cada día al abrirlo, sin reservar fechas futuras.

## 0.17.201 · Rotación y dependencias de limpieza

- Tras siete días registrados en casa, las tareas sin historial ganan prioridad según la espera y la frecuencia en Valladolid. No se simulan realizaciones ni se cuentan ausencias como días en casa. Mataró conserva la rotación de colaboración.
- El fregado de la zona de gatos puede adelantar el aspirado y la sacudida previa de alfombrillas el mismo día. Omitir la tarea final no adelanta esos pasos por ese motivo. Se mantienen los requisitos de ejecución real.
- Simulación de 28 mañanas con propuestas de Casa, energía media, 110 minutos disponibles cada mañana y registro ficticio de cada tarea propuesta. En Valladolid se pasó de 47 a 98 actividades distintas, manteniendo el límite de 45 minutos de mantenimiento adicional. Se verificaron aparte basura y fregadero en horario de tarde tras recoger la cocina en Mataró.

## 0.17.202 · Duraciones aprendidas por vivienda

- Las tareas domésticas compatibles usan las últimas 30 jornadas anteriores de la vivienda correspondiente. Las rutinas con ubicación histórica desconocida ya no se atribuyen a la vivienda actual. Se conservan las muestras válidas, sin inventar días ni tiempos.
- En la biblioteca, cambiar frecuencia, franja o activación conserva la estimación automática. Editar la duración marca la opción de fijarla en ambas viviendas. Desmarcarla recupera el cálculo local sin perder el resto de ajustes. Los valores fijos ya guardados se respetan.
- Pruebas con 32 jornadas en Mataró tras tres en Valladolid, pausas, reajuste de la agenda, duración manual y ubicación desconocida. Prueba móvil de reactivación, edición y vuelta al cálculo automático.

## 0.17.203 · Tiempo extra con la agenda abierta

- Hoy y la Agenda del día actual revisan el retraso una vez por minuto visible. Se pospone la comprobación durante la edición o sincronización y solo se guarda si cambia el plan.
- Simulación de un bloque de 50 minutos completado en 20, 50 o 65 minutos con objetivo de 150 minutos, cita y descanso reservado. Se mantiene la recuperación al volver a la pestaña.

## 0.17.204 · Horario bajo demanda en Hoy

- Con «Horario e historial» cerrado, Hoy evita construir la línea temporal y calcular sugerencias de cada hueco. La Agenda completa sigue disponible.
- Al abrir desde el resumen o los controles de horario se construye el contenido. Se conserva al volver a abrir durante el mismo minuto y se renueva en cada renderizado con el panel abierto.
- Prueba móvil de contenido inicialmente vacío, apertura directa, actualización y reapertura manual. Pendiente optimizar el coste de abrir el horario completo y de recalcular la jornada.

## 0.17.205 · Historial compartido al calcular los huecos

- El horario consulta una vez las realizaciones y las preferencias de la fecha para valorar los huecos. Cada sugerencia conserva sus filtros de tiempo, alternativas y variedad. Las pausas laborales reutilizan el índice durante toda la selección.
- El índice temporal admite tanto la clave de la actividad como la de ocio y se descarta al terminar. No se modifica el historial guardado.
- Pruebas de una sola lectura para dos huecos, consultas anidadas en distintas viviendas y cambio de vivienda posterior. Pendiente reducir el coste de reasignar bloques de trabajo.

## 0.17.206 · Reajuste de pausas y consulta del menú

- Si las pausas ya están en el mínimo configurado, se dejan de probar recortes idénticos. Si se divide un bloque, se vuelve a evaluar el reparto. La ampliación de descansos busca las tareas por identificador.
- Cada propuesta de menú filtra una vez las tareas de comidas, preparaciones y rutinas en el orden original. La siguiente propuesta vuelve a consultar el estado actualizado.
- Pruebas de déficit, pausas desactivadas y división de bloques. Comparación en Chromium con historial ficticio, jornada ordinaria y jornada corta con cita y descanso reservado. Pendiente reducir el coste de asignar prioridades en jornadas con mucho historial.

## 0.17.207 · Arranque y guardado local

- El arranque comprueba la existencia del historial por clave, sin cargar todas las versiones para esa comprobación. Se mantienen la validación y la lectura de confirmación tras la actualización.
- Dentro de cada transacción, la mezcla conserva las referencias de las versiones retenidas. Comparar esas referencias y los originales evita serializar dos historiales completos. Nunca se comparan referencias entre transacciones.
- La sesión de cambios pendientes verifica el token y la copia antigua dentro de la transacción de escritura antes de decidir si hay que guardar. La copia pendiente sigue confirmándose antes del envío.
- Pruebas en Chromium con IndexedDB, dos sesiones, falta de cuota, pérdida de confirmación y recuperación. Mediciones locales con 45 días ficticios y siete versiones guardadas. No se midió la latencia real de Supabase.

## 0.17.208 · Acceso durante la carga

- En una prueba de recuperación en GitHub no llegó a mostrarse la segunda cuenta tras recargar. No se pudo confirmar la causa exacta. Se detectó que el formulario permitía enviar antes de instalar el controlador del acceso.
- Entrar permanece deshabilitado hasta que se instala el controlador y hay cliente de autenticación. La prueba retiene el script de sincronización, comprueba el botón y continúa el flujo de recuperación y cambio de cuenta.

## 0.17.209 · Reutilización de recursos entre versiones

- Cada script y hoja de estilos local lleva una clave según su contenido. La primera actualización desde 0.17.208 renueva todas las claves. Después se pueden reutilizar los recursos sin cambios mientras su caché sea válida.
- Los scripts clásicos se descargan sin bloquear el análisis del documento y mantienen el orden de ejecución. Se comprueba también el módulo de calendario y su reintento.
- Simulación local en Chromium con ventana móvil, 35 ms de espera por recurso, servicios externos simulados y un solo script cambiado. Las descargas de JS y CSS en la segunda visita pasan de 60 a 1. La primera visita mantiene 60 recursos. Pendiente reducir ese coste sin romper la carga de las distintas secciones.

## 0.17.210 · Primera carga con caché vacía

- Se sirven diez paquetes y diez scripts independientes. Los 54 originales siguen separados para edición. Se conservan las seis hojas de estilos y el reintento independiente del calendario.
- La prueba de estructura compara los paquetes con sus fuentes, comprueba la cobertura y detecta duplicados. Regenerar con `node scripts/refresh-assets.mjs`.
- Simulación local de pantalla móvil, espera de 35 ms por recurso y servicios externos simulados. Las solicitudes locales de scripts y estilos bajan de 60 a 26. Con caché vigente, modificar un módulo descarga su paquete completo o su archivo independiente.
- Pendiente contrastar la mejora con la conexión y el dispositivo reales. El volumen de código ejecutado apenas cambia.

## 0.17.211 · Tareas domésticas con franja dentro de un hueco

- Auditoría con 90 mañanas ficticias por vivienda, 110 minutos libres, energía media y registro de las propuestas de Casa. Aparecieron 188 actividades distintas en Valladolid y 22 en Mataró. Esta simulación de huecos no evalúa el ciclo completo de lavandería ni la recogida de cocina por la tarde.
- Si no hay una propuesta al principio del hueco, se vuelve a evaluar al abrir la siguiente franja doméstica dentro del tiempo libre. No se desplaza una actividad ya asignada.
- Caso reproducido en Valladolid con basura de 18:00 a 18:10 y hueco desde las 17:50. Pruebas en ambas viviendas, límite exacto, tiempo insuficiente, descanso reservado, desactivación, omisión y preferencia de mañana.

## 0.17.212 · Prioridad explícita y fin de franja

- En una simulación con un único hueco de 15 minutos, una limpieza de hace 20 días superaba por puntuación a una misión prioritaria de ayer. La prioridad ahora se compara antes de sumar los criterios de antigüedad y contexto. Si necesita 16 minutos, se conserva pendiente.
- Entre dos prioridades del día, una flexible podía agotar la franja de la otra por haberse creado antes. Se desempata por hora límite sin modificar el nivel de las rutinas. Prueba en ambos órdenes con una cita entre las dos tareas.
- Pendiente de seguimiento en uso real cuando coincidan varias prioridades con plazos incompatibles. El orden de asignación no garantiza que quepan todas.

## 0.17.213 · Rotación del tiempo personal

- Simulación de 90 tardes de 30 minutos a las 18:00 con energía media, registrando cada propuesta como completada. Los puzles pasaron de 0 a 13 propuestas en Valladolid y siguieron excluidos en Mataró. En Mataró las repeticiones de grupo en días consecutivos pasaron de 22 a 1.
- Se favorecen opciones sin historial con igual prioridad y nivel del ritual al elegir una nueva propuesta. No se altera una elección compatible ni se inventan realizaciones. En huecos de 5 y 15 minutos la oferta predeterminada a esa hora sigue limitada a música.

## 0.17.214 · Variedad en bloques breves

- Con 28 tardes ficticias por duración y vivienda a las 18:00 con energía media, se observaron cinco opciones en cinco minutos, siete en diez y ocho en quince. Comentar libros apareció 11 veces en 28 tardes de quince minutos por su prioridad de catálogo.
- Se comprueban frecuencias, energía, duración personalizada, descartes y exclusión de las opciones breves en bloques de 30 minutos. No se altera la duración del bloque ni se envían mensajes.

### 0.17.215
- Corregido el cupo ilimitado con energía baja y la ampliación por tareas consecutivas en Mataró. Se conserva la pausa doméstica.

### 0.17.216
- Alternancia de ocio y descanso en huecos automáticos. En jornadas libres largas aún pueden aparecer muchas propuestas cortas. Revisar la fragmentación sin reducir la cobertura del día.

### 0.17.217
- Favorecer sesiones largas de ocio en días sin trabajo. Se conserva la planificación laboral para evitar perder descansos breves. Las tareas domésticas cortas siguen siendo independientes.

### 0.17.218
- Agrupación visual por habitación con pasos independientes. Prueba móvil de finalización directa y con temporizador. El grupo se reconstruye con los pasos pendientes y el historial sigue siendo individual.

### 0.17.219
- Rotación de propuestas por jornadas, categorías y temas en días con energía media o alta. Casa conserva su rotación independiente para evitar contabilizar dos veces la espera. Se usa el historial de realizaciones, sin registrar las propuestas vistas. No se garantiza recorrer todo el catálogo en tres semanas.

### 0.17.220
- Retos semanales y proyectos personales en Personaje. Se reutilizan las cinco habilidades, el historial y las misiones flexibles sin migración. Las insignias se calculan para esta semana y la anterior. Los proyectos no importan avances de libros ni de aplicaciones externas.

### 0.17.221
- Se reactiva el avatar vectorial en Personaje. El equipamiento y los paisajes dependen del progreso existente. La selección manual utiliza lunarLandscape, opcional y con retorno automático si el fondo deja de estar disponible.

### 0.17.222
- Hoy recupera la vista de tres próximas actividades. Carga diferida de filas adicionales, acceso directo al horario y controles táctiles de mayor tamaño. Las misiones sin programar se localizan recorriendo las agendas una vez.
- La prueba de Hoy usa UTC de forma explícita para reproducir sus horas fijas en cualquier entorno. La aplicación conserva la hora local.

### 0.17.223
- Rediseño de Hoy para móvil y escritorio. Los elementos visibles se identifican en la propia selección de próximas actividades para evitar duplicados en el resumen matinal sin volver a calcular la agenda.
