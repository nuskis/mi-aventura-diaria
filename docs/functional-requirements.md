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

Estado: implementación en 0.17.89, pendiente de validación de entrega. Reutilizar el sistema de salidas, las ventanas de las rutinas y las dependencias existentes.


## Alimentación, despensa y compra · decisiones consolidadas (10–11 de diciembre de 2026)

- Objetivo: definición y entrenamiento de fuerza, con el plan nutricional de Alberto como referencia de cantidades y composición; ampliar el recetario con equivalencias nutricionales verificadas, no asumir que una alternativa orientativa es equivalente. Mantener almuerzo y merienda automáticos. Repartir el plátano entre preentreno y desayuno posterior y ajustar la cantidad al cambiar el preentreno.
- Horizonte móvil: hoy y los dos días siguientes. Conservar recetas planificadas salvo cambio de entrenamiento o modificación expresa; adaptar solo comidas pendientes, proteger las realizadas, en curso y ya preparadas. Permitir cambios manuales. Si se come fuera, sustituir únicamente esa comida, sin compensaciones ni cambios en el resto del menú.
- Recetario: cantidades y preparación por ración, selección entre recetas nutricionalmente compatibles, priorizar favoritas incluso si se repiten; estados normal, favorita y descartada, reversibles y sin valoraciones obligatorias. Priorizar ingredientes disponibles. Ajustar complejidad al tiempo, energía y carga de trabajo; distinguir preparación activa de cocción y permitir otras actividades solo cuando sea seguro.
- Despensa independiente por ubicación (Valladolid y Mataró). Registrar cantidades de ingredientes principales, disponibilidad de básicos y caducidad opcional de perecederos. Incorporar compras tras confirmar cantidades adquiridas, descontar al completar una preparación o receta una sola vez, permitir correcciones manuales; evitar dobles descuentos al consumir una ración preparada.
- Agrupar preparaciones de días próximos cuando coincidan ingredientes y sea práctico. Registrar raciones sobrantes, su ubicación y conservación; asignarlas a una próxima comida compatible, evitando programar otra cocina. Antes de viajar, priorizar perecederos y proponer congelar sobrantes aptos; no modificar automáticamente comidas ya preparadas ni asumir conservación segura.
- Compra: primero buscar alternativas compatibles con las existencias, después proponer únicamente ingredientes necesarios; agrupar necesidades de próximos días, respetar vivienda, viajes y horarios, programar la compra en un hueco adecuado. Reutilizar lista y planificación existentes, confirmar cantidades reales compradas. Evitar duplicados y no confundir disponibilidad con cantidad suficiente.

### Entregas y aceptación

1. Estabilidad: mantener selecciones automáticas por fecha y momento al avanzar el horizonte o reajustar agenda; conservar elecciones manuales compatibles y comidas/preparaciones registradas; cambiar solo las pendientes incompatibles por entrenamiento o las modificadas expresamente. No cambiar el catálogo nutricional en esta entrega.
2. Modelo nutricional y recetario: comprobar equivalencias con la referencia de Alberto, cantidades, reparto de plátano y preferencias. No incorporar equivalencias sin base suficiente.
3. Despensa por vivienda: unidades, cantidades, disponibilidad, caducidad opcional, confirmación de compras y consumo idempotente.
4. Sobras, preparaciones conjuntas y perecederos: proteger conservación, ubicación y avances.
5. Selección inteligente: combinar compatibilidad, existencias, preferencias, energía y tiempos reales.
6. Compra automática: necesidades netas, agrupación y hueco compatible, sin duplicados.

La preferencia habitual es de tres días; el selector existente de duración puede mantenerse como ajuste manual. Los bloques posteriores requieren su propia implementación y validación. No se declaran entregados por estar documentados.

### Cambio de entrenamiento después del desayuno · 11 de diciembre de 2026

- Si ya se ha tomado el desayuno completo y se decide entrenar posteriormente, conservarlo con su receta e identidad. No reclasificarlo como preentreno ni añadir otro desayuno; continuar con las demás tomas habituales. Conservar también el desayuno completo preparado o iniciado. Si se cancela el entrenamiento tras preparar o iniciar el desayuno posterior, mantener esa toma sin duplicarla. Las demás comidas pendientes siguen las reglas nutricionales vigentes, sin compensaciones automáticas.


### Modelo nutricional y recetario · decisiones del 11 de diciembre de 2026

- Un único perfil de definición, referencia 1.1; no añadir selector de fases. Calcular equivalencias por energía y macronutrientes, con atención especial a proteínas, según toma, entrenamiento y conjunto del día. Los valores son estimaciones, no una prescripción actual ni una garantía clínica. Mantener explícitas las incertidumbres y no declarar compatible una receta si faltan datos suficientes.
- Ajustar automáticamente cantidades de ingredientes principales respetando el sentido culinario; si no resulta compatible, no incorporarla al menú automático. Sustituir ingredientes automáticamente cuando sean compatibles culinaria y nutricionalmente, actualizando cantidades y preparación a la vez. Priorizar ingredientes habituales y permitir nuevos si se aprovechan en varias recetas.
- Recetario inicial amplio, ampliación progresiva a partir de recetas reales de webs de cocina, con enlace a la fuente y adaptación propia. Conservar las recetas originales de referencia y el historial de elecciones. No promover alternativas sin verificar.
- Ficha con ingredientes, cantidades y preparación visibles; información nutricional desplegable. Una ración por defecto, comensales editables y recálculo de ingredientes sin alterar la referencia individual. No confundir comensales con raciones sobrantes o preparación conjunta.
- Modelar cantidades, unidades y estados (crudo, seco, cocinado, congelado, escurrido, etc.). Conversiones aproximadas cuando haya factores adecuados; distinguir estimación, rango y cantidad no determinada. No sumar estados diferentes ni deducir peso por unidad sin datos suficientes. Mantener las cantidades y aclaraciones originales.
- Equipamiento de cocina por vivienda: registrar disponibilidad y adaptar método de cocción y receta, o buscar alternativa si no resulta viable.
- Almuerzo y merienda automáticos mediante redistribución de alimentos de las otras tomas, manteniendo un aporte diario similar; no sumar indiscriminadamente tentempiés al plan. Proteger lo consumido, en curso y preparado y no aplicar compensaciones por comidas fuera. No reducir automáticamente la alimentación por falta de datos o por un cambio de entrenamiento.
- Días complicados: incluir recetas rápidas, alimentos listos para consumir, conservas, congelados y platos preparados compatibles; usar información de etiquetas cuando exista. Tener en cuenta energía, carga y tiempo de cocina.

Secuencia de entrega: modelo de cantidades; coherencia del plátano entre tomas; cálculo y equivalencias; raciones y fichas; redistribución diaria; ampliación de recetas; integración y regresiones. No incorporar datos privados ni documentos nutricionales originales al repositorio público.


## Segunda vivienda · requisitos consolidados (14 de diciembre de 2026)

- Mataró es una segunda vivienda con colaboración doméstica reducida; no se trata como viaje permanente. Mantener el ritual actual, aplicar preferencias según ubicación de la fecha, conservar las decisiones manuales y el histórico. Valladolid mantiene sus reglas actuales. Viaje y otros contextos no heredan recursos de una vivienda sin confirmación.
- Rutinas básicas en Mataró: ventilar únicamente estancias libres durante la mañana y cerrar las ventanas abiertas; no crear pendientes por estancias no ventiladas. Recoger pertenencias y dejar limpia la cocina después de usarla. Hacer la cama sale de la rutina matinal y pasa a colaboración ocasional.
- Colaboración ocasional: hacer la cama, limpieza de cocina y platos, colada, basura, baño, barrer/aspirar/fregar, polvo, cambio de sábanas y toallas, compra y recogida. Aprovechar huecos sin periodicidad estricta ni acumulación durante ausencias. Usar Omitir existente si no procede; no añadir estados de realización por terceros. No imponer tareas fuera de esta lista. Proteger descanso, necesidades y ocio.
- Lavandería: lavadora y tendedero interior, sin secadora, tendedero exterior ni planchado automático. Proponer lavado ocasional cuando haya hueco, sin revisión independiente del cesto ni frecuencia obligatoria. Tras iniciarlo, reutilizar ciclo hasta guardar; aplazar si sigue húmeda. Conservar ubicación, progreso y dependencias.
- Ocio: mantener todas las aficiones habituales salvo puzles, miniaturas y decoración en propuestas automáticas de Mataró. Incluir videojuegos y cuidado de plantas como afición, sin imponer responsabilidades de plantas de Valladolid. Historial común. Mantener aficiones individuales y más tiempo sin planificar. Ante un plan improvisado, reajustar necesidades y compromisos y liberar propuestas opcionales intactas que ya no quepan, sin crear deuda mañana ni descartar progreso o decisiones manuales.
- Autocuidado disponible: ducha e hidratación, pelo, depilación, uñas, higiene dental y maquillaje. No proponer automáticamente rutina facial ni cuidado específico de tatuajes/piercings. Mantener restricciones de productos por pole dance.
- Cocina: placa, horno, microondas, freidora de aire, tostadora, cafetera, báscula, ollas/sartenes, nevera, congelador y lavavajillas; no batidora ni robot. Adaptar métodos o buscar recetas compatibles. Cargar/descargar lavavajillas dentro de recogida de cocina cuando proceda, sin ciclo independiente. Valladolid mantiene lavado a mano.
- Alimentación: ración individual por defecto; comensales modificables desde receta, sin preguntar en ritual. Recalcular ingredientes, compra y preparación cuando corresponda; conservar referencia nutricional individual. Despensa por vivienda: cantidades para alimentos personales, disponibilidad para compartidos, sin afirmar suficiencia exacta. Mantener decisiones de alimentación anteriores.
- Powerlifting en Mataró: decisión diaria en ritual, días variables, 120 minutos de entrenamiento, 20 de ida y 20 de vuelta; conservar preparación y ducha habituales. Priorizar mañana, buscar tarde si no cabe, permitir cambio manual. No cambiar las preferencias de Valladolid. No duplicar entrenamientos, conservar comidas registradas y compatibilidad con pole dance.
- Trabajo y caminadora: mismas reglas, objetivos y recursos en las dos viviendas, con historial común. No sumar sesiones de una vivienda a otra ni cambiar de ubicación una sesión activa.

### Entregas y aceptación
1. Base común de perfiles por vivienda y recursos, sin migración ni cambios de planificación en esta entrega.
2. Rutinas y colaboración doméstica, ventilación, cocina y ciclo de lavandería.
3. Autocuidado y aficiones disponibles.
4. Powerlifting por vivienda, caminadora y compatibilidad con pole dance.
5. Protección de tiempo libre, liberación de propuestas opcionales y reajustes.
6. Alimentación, equipamiento, despensa y compra; integrar con los bloques nutricionales pendientes.
7. Regresiones de ambas viviendas, cambio de fecha/ubicación, progreso y decisiones manuales, navegador y publicación.

Los perfiles iniciales son reglas de configuración, no inventarios de existencias reales ni datos de actividad. No se declaran entregadas las reglas por estar documentadas.
