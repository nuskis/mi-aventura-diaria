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
- Limpieza: misiones independientes agrupadas por estancia en horario. No añadir una acción específica para indicar que la limpieza no es necesaria.
- Regreso de Mataró: distribución automática sin revisión general obligatoria. Energía baja: imprescindibles y adicionales según huecos y ganas. Proteger ocio salvo necesidad imprescindible.
- Aprender duración tras varias realizaciones. Registrar actividad espontánea, reiniciar frecuencia y reajustar día.
- Hecho en parte: retomar según prioridad incluso otro día, experiencia RPG íntegra al finalizar.

- Principio de diseño: reutilizar los mecanismos generales de aplazamiento, progreso y ejecución; no crear excepciones ni controles específicos cuando el comportamiento existente sea suficiente.


## Pole dance · requisitos acordados el 8 de diciembre de 2026

- Fuente: Google Calendar. La usuaria decide cuándo asistir añadiendo un evento de pole dance con hora de inicio y fin; no se genera una recurrencia propia ni se obliga a introducir la clase dos veces. Respetar las cancelaciones y cambios de horario al actualizar el calendario.
- Actividad deportiva independiente de powerlifting. Mantener ambos entrenamientos si caben; no sustituir automáticamente el gimnasio ni alterar su lógica de comidas.
- Trayectos según el contexto de la fecha: Valladolid, 30 minutos de ida y 30 de vuelta; Mataró, 15 de ida y 15 de vuelta. Llegar cinco minutos antes del inicio. Reutilizar la preparación básica de salida (cambiarse de ropa y, si procede, coger la bolsa); no añadir un checklist especial.
- La ducha habitual debe quedar antes de la salida hacia pole dance, en cualquier hueco compatible, sin exigir que sea inmediatamente anterior. Si coincide con powerlifting, mantener una sola ducha. Si ya se ha completado, no duplicarla. Conservar los cuidados de pelo que correspondan (lavado, secado) y los tiempos necesarios.
- No programar aplicaciones de productos que queden sobre la piel antes de la clase (crema corporal, de manos, aceites, hidratantes, etc.). Separar los pasos correspondientes de la ducha y trasladarlos a la rutina de noche después de la clase. El gel de ducha no está restringido. No eliminar los cuidados ni generar duplicados.
- Si se añade una clase después de haberse duchado o aplicado productos, conservar lo completado: no generar otra ducha, avisos especiales ni pasos compensatorios. La usuaria se encarga de ese caso.
- Mantener la planificación habitual de las comidas: únicamente reajustar si coinciden con la clase, preparación o trayectos. No añadir meriendas ni restricciones nutricionales.
- Si se cancela una clase, recuperar la planificación habitual de los cuidados pendientes sin alterar el progreso registrado. No cambiar las rutinas en curso ni su historial.

Criterios de validación: clase a las 18:30 en Valladolid implica salir a las 17:55 y llegar a las 18:25; en Mataró, salir a las 18:10 y llegar a las 18:25. La vuelta comienza al finalizar la clase. La ducha pendiente queda antes de salir, incluso con lavado del pelo; los productos pendientes, después de la última clase de ese día. Probar también alta tardía, cancelación, dos entrenamientos, dos clases, conflictos de horario y días sin clase. Si no cabe una dependencia, no situarla en una franja incompatible. Para otros contextos no se han definido tiempos de trayecto y no deben inventarse.

Estado: requisitos funcionales acordados; implementación pendiente de validar. Reutilizar el sistema de salidas, las ventanas de las rutinas y las dependencias existentes.
