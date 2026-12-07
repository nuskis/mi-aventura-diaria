# Requisitos funcionales y preferencias

## Propósito y experiencia

Mi aventura diaria organiza la jornada de forma proactiva. Combina compromisos, necesidades,
ubicación, energía, hábitos, responsabilidades, aficiones y objetivos. Las misiones, la experiencia,
los niveles y las recompensas mantienen la identidad RPG azul. El móvil es el formato principal.
Mostrar primero la actividad actual, permitir consultar alternativas y relegar históricos y ajustes.
Evitar formularios repetidos, navegación innecesaria y saturar la pantalla de decisiones.

## Jornada y actividades

- Construir un plan con lo que cabe, actualizarlo al cambiar el contexto y mantener las actividades
  que ya están en curso o se han completado. Ofrecer empezar, completar, aplazar, omitir, replanificar,
  consultar alternativas y guardar avance parcial con una condición opcional para continuar.
- En Hoy, buscar y elegir una misión pendiente o una sugerencia y añadirla individualmente al plan.
- Admitir hora fija, franja o flexibilidad, duración, prioridad, dependencias, ubicación, condiciones,
  estado, tiempo real y subactividades. Aplicar las [reglas de negocio](business-rules.md).
- Considerar Valladolid, Mataró, viaje y otros lugares. Mantener hábitos personales fuera de casa
  y conservar tiempo individual. La vivienda de Valladolid no genera tareas cuando se está fuera.
- Dar espacio a lectura cerca de la hora de acostarse (referencia de las 22:00), entrenamiento,
  autocuidado, aficiones, descanso, vida social y tiempo personal. La noche es flexible.
- Sonido únicamente al finalizar el temporizador iniciado expresamente. No generar alarmas de
  inicio, reuniones, calendario o recordatorios generales.

## Trabajo, entrenamiento y hogar

- Teletrabajo con arranque flexible. Ver trabajo efectivo, reuniones, bloques de concentración,
  descansos y tiempo pendiente, sin desplazar compromisos fijos o necesidades básicas.
- Priorizar powerlifting por la mañana si encaja y dejar decidir si entrenar. Representar la
  secuencia real de preparación, comida, trayectos y aseo. Reservar tiempo para preparar y beber café.
- Coordinar mantenimiento y limpieza profunda en salón, cocina, dormitorio, baño, entrada,
  vestidor, despacho y estancia de los areneros. Preferir sacar la basura por la tarde o noche,
  completar el ciclo de lavandería y prever el cierre después de ventilar.
- Proteger el cuidado personal de los animales. El proyecto no incluye gestión de asociaciones.

## Compromisos y Google Calendar

Tratar eventos ocupados, disponibles, laborales, personales, sociales, externos y de día completo.
Reajustar al actualizar el calendario. Compatibilizar preparación y trayectos con citas manuales e
importadas, mostrar conflictos y permitir corregir la clasificación. La preparación debe ser visible
y ejecutable por pasos. Usar la hora de salida, la ducha cuando proceda y el tiempo real de trayecto.
La [arquitectura](architecture.md) documenta el flujo disponible y el [backlog](technical-backlog.md)
recoge sus límites.

## Dinero

Panel móvil separado del plan diario, accesible desde **Más → Dinero**. El PIN se pide al entrar y se bloquea al salir de Dinero.
Debe permitir registro guiado, conciliación, cierre por mes natural, escenarios prudente, realista y
máximo y consulta de saldos e históricos. Contemplar cuentas como ING, Revolut y Monzo mediante
registro manual. Separar ahorro protegido, objetivos, colchón y deuda. El PIN protege la vista.
El cifrado de datos activos requiere el procedimiento de [recuperación](data-recovery.md).

## Datos y continuidad

Conservar la revisión más reciente, los cambios pendientes y el historial de cada cuenta.
Permitir recuperación, exportación independiente e importación con validación. Evitar la pérdida
silenciosa en desconexiones, cierres de sesión, restauraciones y conflictos entre dispositivos.

## Consolidación del motor doméstico · 7 de diciembre de 2026
- Una única colada activa por vivienda: iniciar la siguiente solo al terminar de guardar la anterior. Se permiten otras actividades durante las esperas y aplazar fases. No se requieren ciclos simultáneos.
- Proponer lavadora según estimación y textiles pendientes, sin revisión del cesto independiente.
- Distribuir progresivamente el mantenimiento vencido al volver de Mataró.
- Limpieza profunda solo con energía y tiempo suficientes, cualquier día de la semana.
- Energía baja: imprescindible y alguna tarea pequeña.
- Dependencias en un bloque o separadas según huecos; conservar orden físico y ubicación.
- Escalonar primeras propuestas de actividades sin historial, sin inventar fechas de realización.

## Segunda revisión funcional
- Elegir tipo de ropa al poner la lavadora, sin revisar ni registrar el cesto previamente. Si la ropa no está seca, usar el aplazamiento general existente, sin controles adicionales.
- Sábanas, toallas, mantas, alfombrillas y textiles de animales: sustituir por recambios al retirar los usados, lavar y guardar; sin reposición posterior. Cortinas sin recambio: misión de reposición independiente. Mantener claves históricas.
- Limpieza: misiones independientes agrupadas por estancia en horario. Si no hace falta limpiar, registrar revisión y reiniciar frecuencia sin aprender una duración de limpieza ficticia.
- Regreso de Mataró: distribución automática sin revisión general obligatoria. Energía baja: imprescindibles y adicionales según huecos y ganas. Proteger ocio salvo necesidad imprescindible.
- Aprender duración tras varias realizaciones. Registrar actividad espontánea, reiniciar frecuencia y reajustar día.
- Hecho en parte: retomar según prioridad incluso otro día, experiencia RPG íntegra al finalizar.

- Principio de diseño: reutilizar los mecanismos generales de aplazamiento, progreso y ejecución; no crear excepciones ni controles específicos cuando el comportamiento existente sea suficiente.
