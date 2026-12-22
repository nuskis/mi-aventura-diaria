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
- Avisos visuales al finalizar el temporizador iniciado expresamente. Sonido desactivado por defecto,
  con activación voluntaria en Ajustes y preferencia sincronizada por cuenta. No generar alarmas de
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

## Alimentación y Compra · auditoría funcional de 27 decisiones (14 de diciembre de 2026)

Esta sección constituye la especificación vigente para el siguiente bloque. Complementa las decisiones nutricionales del 10–11 de diciembre y los perfiles por vivienda. En caso de contradicción prevalece esta auditoría. Los apartados históricos y reglas de versiones ya publicadas describen su implementación anterior, no implican que las nuevas decisiones estén entregadas.

### Navegación, experiencia y catálogo (1–5, 16–17, 27)

1. Separar Alimentación (menú, recetario, despensa, conservación y raciones preparadas) y Compra (lista, productos de alimentación y no alimentarios, comercios y planificación de salidas). Mantener un acceso común a ambos desde la barra principal, sin añadir un séptimo acceso.
2. Despensa inicial mediante selección rápida del catálogo, con cantidad cuando se conozca; completarla progresivamente mediante compras. No exigir inventario inicial completo. Permitir correcciones y registrar productos manualmente cuando sea necesario.
3. Clasificar automáticamente el seguimiento del producto (cantidad para ingredientes principales; disponibilidad y reposición para básicos; disponibilidad para compartidos). La persona puede cambiar la clasificación por vivienda. Distinguir suficiente, insuficiente y desconocido; disponibilidad no prueba cantidad suficiente.
4. Recordar los formatos de compra habituales, editables. Convertir envases a cantidades compatibles (g, ml, unidades, etc.), sin inferir conversiones de peso por pieza ni de estado de preparación sin factores conocidos. Distinguir necesidad neta, cantidad a adquirir y cantidad realmente adquirida.
5. Catálogo de ingredientes genéricos, sin marcas ni variantes comerciales. Diferenciar productos con propiedades nutricionales realmente distintas. Normalizar denominaciones de recetas, despensa, compra y tickets con un mismo identificador; evitar fusionar ingredientes nutricionalmente diferentes.
6. Preferencias exclusivamente a nivel de receta: favorita, normal, descartada. Reversibles, sin preguntas de valoración obligatorias ni perfiles de preferencias por ingrediente o marca.
7. Utilizar estimaciones de energía y macronutrientes internamente para comprobar equivalencias por toma y día. Mostrarlas únicamente en fichas de recetas, nunca como contadores o resumen diario. Identificar las estimaciones y datos desconocidos.

### Compra, existencias y conservación (6–10)

8. Finalizar compra es una confirmación única de los productos marcados. Proponer formatos y cantidades previstos; solicitar corrección únicamente de diferencias o datos desconocidos. Incorporar la cantidad real a la vivienda de destino. Mantener sin comprar los pendientes y evitar dobles entradas si se repite una confirmación. Permitir correcciones posteriores sin duplicar movimientos.
9. Lista dinámica según las necesidades del menú, existencias y reposición de básicos. Conservar añadidos manuales y productos marcados en una compra en curso aunque cambie el menú. Unificar necesidades compatibles del mismo producto y mantener los orígenes, sin duplicar cantidades. Los productos no alimentarios también se pueden añadir manualmente; no incorporarlos a despensa alimentaria.
10. Cuando la existencia o suficiencia es desconocida, agruparla en una revisión breve antes de comprar, reutilizando la revisión ya existente. Permitir confirmar suficiente o necesidad de comprar; actualizar el conocimiento de existencias sin inventar cantidades. No interpretar desconocido como agotado ni como suficiente. Si no se conoce lo adquirido, dejarlo pendiente de confirmar antes de aumentar cantidades.
11. Separar existencias y necesidades por vivienda y por fecha de consumo; no transferir existencias por cambiar de contexto. Sugerir automáticamente nevera, congelador o despensa, con corrección manual y fecha de caducidad opcional. Conservar lotes/raciones cuando tengan distinto estado o fecha; no inventar caducidad. Un movimiento entre lugares de conservación no es una nueva compra. La fecha opcional no garantiza seguridad ni sustituye las instrucciones de conservación.
12. Programar automáticamente descongelación si la receta lo requiere, integrada en rutina existente cuando sea viable. Comprobar alimento, cantidad y tiempo seguro; usar la nevera como método ordinario. Retirar solo la propuesta pendiente e intacta al cambiar receta. Si se descongeló, conservar el estado real y priorizar su uso seguro. No afirmar que está listo por el mero transcurso de un tiempo estimado.

### Comercios, desplazamientos y precios (11–15)

13. Sustituir frecuencias semanales fijas por compra según necesidad real, fecha y vivienda. Comercios configurables por vivienda, horarios y tiempos de desplazamiento editables; no extrapolar los de Valladolid a Mataró. No inventar establecimientos, horarios, precios o disponibilidad. Mantener un flujo manual si falta configuración.
14. Elegir automáticamente entre comercios habituales según los productos, preferencias, historial y desplazamientos. Concentrar compras en un establecimiento cuando sea práctico; las compras previas son evidencia histórica, no disponibilidad actual garantizada.
15. Integrar compras en salidas ya programadas si el desvío, medio de transporte, duración, volumen, horarios y conservación lo permiten. No invadir compromisos, descanso, comidas ni otros bloques protegidos. Usar una salida independiente si no hay combinación viable.
16. Precios opcionales aprendidos de compras confirmadas; estimar coste con incertidumbre. Presupuesto flexible de alimentación, no un límite que empeore la adecuación nutricional. Priorizar alternativas económicas compatibles, aprovechar existencias y evitar desperdicio. No afirmar precios vigentes sin verificación.
17. Escaneo opcional de ticket para extraer comercio, ingredientes genéricos, cantidades, precios y confirmar datos dudosos. Mantener confirmación humana antes de actualizar la despensa. No inferir el peso de envases a partir del precio; proteger duplicados y compras ya registradas. Sin integración con Finanzas, sin registrar gastos allí, sin almacenar imágenes o datos personales en repositorio público. La lectura automática requiere evaluar viabilidad, permisos y seguridad antes de desarrollarla; conservar siempre el flujo manual.

### Menú, recetas y preparación (18–26)

18. Cambiar una receta muestra hasta tres alternativas compatibles, priorizando existencias, favoritas, tiempo y presupuesto. Si hay menos alternativas válidas, mostrar solo las que existan. Cambiar únicamente la toma elegida tras confirmación, sin descartar permanentemente la anterior. Conservar las comidas iniciadas, realizadas o preparadas.
19. Mantener una ración individual como referencia nutricional. Comensales editables y raciones para guardar independientes. Planificar automáticamente raciones adicionales si tienen una comida futura asignada, viabilidad y conservación segura, sin cocinar de más sin destino. Permitir modificar antes de preparar. Ajustar ingredientes, cantidades, preparación y compra sin multiplicar el consumo individual.
20. Mostrar acción discreta y opcional para registrar sobras imprevistas al finalizar una comida; sin preguntas obligatorias. Incorporarlas a comida preparada con ubicación, cantidad y conservación y asignarlas a una próxima toma compatible si es seguro. No descontar ingredientes dos veces por preparar y consumir; no registrar como reales raciones que solo estaban previstas.
21. Comer fuera, pedir a domicilio u omitir son acciones distintas. Permitir registro opcional de lo consumido fuera o a domicilio. Cambiar únicamente esa toma, no compensar ni restringir el resto del menú. Si no se preparó, liberar sus necesidades de ingredientes; si se preparó, gestionar el aprovechamiento seguro de la ración real sin deshacer su consumo de ingredientes.
22. Reservar exclusivamente para cocinar toda la duración de la receta, incluida preparación, cocción y emplatado. No solapar automáticamente trabajo, ocio ni otras actividades durante la cocción. Las duraciones activa y total pueden servir para describir la receta, pero solo la total determina el hueco de agenda. Esta decisión sustituye la propuesta anterior de aprovechar automáticamente tiempos de cocción.
23. Programar recogida de cocina después de comer según su uso y perfil de vivienda. Valladolid: lavado a mano; Mataró: lavavajillas cuando proceda y colaboración compartida. Permitir omitir, reutilizar tareas equivalentes y no duplicar limpieza general ni crear ciclo de lavavajillas.
24. Selección inicial según tiempo total, energía, carga laboral, equipamiento y compromisos. Si una receta ya planificada deja de caber, buscar primero otro hueco; si no cabe, proponer alternativa rápida compatible sin sustituirla hasta confirmar. Conservar las comidas protegidas y los ingredientes comprados; señalar necesidades sin resolver. No modificar automáticamente por simple falta de tiempo.
25. Recetario amplio, recetas reales adaptadas a la referencia de Alberto 1.1 de definición, con procedencia y cantidades verificadas. Priorizar favoritas incluso si se repiten; introducir novedades cuando encajen con existencias, presupuesto y planificación, sin cuota obligatoria. Mantener las recetas originales. No declarar compatibles las que carezcan de datos suficientes.
26. Adaptar el peso de preferencias, aprovechamiento, coste, variedad y sencillez según las circunstancias. Compatibilidad nutricional, seguridad alimentaria y viabilidad (duración total, equipamiento, ubicación, conservación y compromisos) son requisitos, no puntuaciones intercambiables. Priorizar raciones ya preparadas y perecederos seguros cuando proceda. No introducir recetas incompatibles solo para ahorrar o gastar existencias.
27. Mantener el horizonte habitual de hoy y los dos días siguientes, la estabilidad de las recetas, el reparto de tomas y la protección de avance. Las decisiones manuales prevalecen frente a automatismos, dentro de los límites de viabilidad. No añadir preguntas al ritual por preferencias, marcas, comensales, valoración de recetas, sobras o registro de compras.

### Alcance y validación

- La versión de despensa inicial 0.17.134 es un prototipo en rama, no una entrega en producción. Revisarlo antes de integrar; la lista global, la cantidad como texto, la selección manual y el formulario de existencias individual no satisfacen por sí solos esta especificación.
- No se cambia automáticamente el perfil nutricional ni se deducen las cantidades de Alberto 1.1 a partir de 1.0; recuperar la fuente autorizada y revisar equivalencias antes de ampliar el menú. No publicar datos privados ni documentos nutricionales originales en GitHub.
- Implementar por incrementos pequeños y comprobables, sin introducir cambios de Supabase sin necesidad y sin perder datos anteriores. Mantener pruebas de ambas viviendas, cambio de fecha/ubicación, viajes, actualización de necesidades, compra repetida, existencias desconocidas, comensales, raciones, consumo, omisión y comidas protegidas, además de pruebas móviles.


## Auditoría de planificación y ejecución · 16–17 de diciembre de 2026

Decisiones 1–41 recuperadas del diálogo y consolidadas por numeración. Prevalecen sobre reglas anteriores incompatibles; su documentación no implica que estén implementadas.

### Planificador y gestión de cambios
1. Planificar adaptativamente según energía, obligaciones y ubicación.
2. Reajustar automáticamente el resto de la jornada respetando bloques protegidos.
3. Preguntar qué hacer con cada actividad que pierde su hueco por un reajuste.
4. Mostrar juntas las actividades afectadas, explicar el motivo y permitir decisiones individuales (aplazar, omitir, mover a mañana).
5. Marcar rápidamente las actividades realizadas y reajustar.
6. Reoptimizar toda la jornada al liberarse tiempo, pudiendo cambiar el orden de pendientes.
7. Priorizar elecciones manuales, pudiendo cambiar su horario cuando sea viable.
8. Planificar hoy en detalle y anticipar necesidades futuras sin fijar horarios exactos.

### Inicio, fin y experiencia diaria
9. Generar automáticamente y preguntar solo lo indeterminado.
10. Preguntar cada mañana por la energía.
11. Preguntar la hora de inicio.
12. No exigir una hora límite.
13. Mantener la jornada hasta que la persona indique su fin.
14. Determinar prioridades automáticamente y permitir destacar actividades concretas.
15. Mostrar actividad actual, próximas y avisos importantes.
16. Mostrar las tres próximas actividades.
17. Mostrar cada paso como actividad independiente.
18. Avisar únicamente de conflictos y decisiones pendientes.
19. Mostrar tiempo libre y permitir solicitar sugerencias.
20. Utilizar solo una vista diaria.
21. Iniciar siempre el temporizador al pulsar Empezar y permitir completar directamente.
22. Continuar contando automáticamente el tiempo adicional.
23. Permitir pausar y registrar un avance parcial.
24. Impedir empezar otra actividad hasta resolver la actual.
25. Aprender automáticamente las duraciones y permitir ajustes manuales.

### Trabajo
26. Establecer objetivo semanal de trabajo.
27. Objetivo de 40 horas efectivas semanales.
28. Referencia de 8 h 30 min de lunes a jueves y 6 h el viernes.
29. Redistribuir horas pendientes entre las jornadas laborales restantes.
30. Reducir el objetivo semanal por festivos y vacaciones.
31. Bloques de cualquier duración hasta 50 minutos.
32. Descansos adaptativos de 5–20 minutos.
33. Aprovechar las pausas para tareas domésticas siempre que sea posible.
34. Confirmar o corregir rápidamente la duración de las reuniones.
35. Mantener planificación laboral habitual y registrar horas adicionales.

### Deporte y tiempo libre
36. Preguntar diariamente si quiere entrenar en ambas viviendas.
37. Programar automáticamente el entrenamiento en cualquier hueco compatible, con preferencia matinal.
38. Mantener duración completa; avisar si no cabe.
39. Permitir entrenar si las horas laborales pendientes se pueden recuperar durante la semana.
40. Dejar únicamente el tiempo libre que sobre después de las obligaciones, conservando descansos laborales.
41. No adelantar tareas futuras al terminar las obligaciones del día; disfrutar del tiempo libre.

Entrega inicial: ritual de dos pasos (energía y decisiones de inicio/entrenamiento; ubicación dudosa visible, ajustes laborales opcionales). Las preferencias previas y actividades prioritarias explícitas se conservan. Tras confirmar, el límite de medianoche es exclusivamente técnico para la fecha civil; no cierra el día a una hora elegida ni obliga a introducir una. «Terminar día» cierra explícitamente la planificación, conservando pendientes y registros; no se puede cerrar con una actividad o caminadora activa, y se puede reabrir ese día. No se modifica la gestión de sesiones atravesando medianoche en este incremento. La planificación provisional anterior a confirmar el ritual y las jornadas futuras mantienen sus reglas previas hasta la fase de motor. El sueño y motivación antiguos se conservan, no se solicitan como campos obligatorios nuevos.

### Revisión del motor doméstico · 17 de diciembre de 2026
- Valladolid conserva el cambio periódico de sábanas y toallas. En Mataró son responsabilidad de la otra persona: no generar propuestas automáticas de cambio, sin retirar historial ni impedir altas manuales. La limpieza del baño sigue siendo colaboración ocasional.
- Colaboración flexible según energía, necesidades y huecos compatibles; no usarla como objetivo de ocupación ni invadir compromisos, trabajo, entrenamiento o descanso.
- Las tareas sin realizar ganan prioridad progresiva durante las estancias registradas de su vivienda; no crear deuda de colaboración durante ausencias. Mantener frecuencias, preferencias, recursos, necesidades imprescindibles y ubicaciones independientes.
- Agrupar predecesora y dependiente de una habitación en huecos consecutivos compatibles, como misiones independientes; conservar la obligación de completar primero la predecesora.
- Las propuestas domésticas automáticas intactas vuelven a competir por huecos posteriores sin duplicados ni avisos de conflicto innecesarios. Omitir hoy no significa realizar ni reinicia la frecuencia. Las actividades manuales, prioridades marcadas y avances conservan sus reglas.

### Previsión de siete días · 18 de diciembre de 2026
- Calcular las necesidades de los siete días siguientes sin generar misiones ni fijar horas, sin alterar los planes guardados y sin añadir otra vista. Recalcular a partir de los datos conocidos.
- Mostrar avisos únicamente ante riesgos fundamentados de obligaciones importantes: necesidades básicas, cuidados, compromisos, trabajo o preparativos de viaje. No avisar por retrasos ordinarios de mantenimiento doméstico. Proponer una acción concreta y dejar cualquier cambio bajo decisión de la usuaria.

### Objetivo laboral semanal y ajustes · 18 de diciembre de 2026
- Objetivo habitual de 40 horas efectivas: 8 h 30 min de lunes a jueves y 6 h el viernes. Marcar una fecha como no laborable reduce su parte; cerrar anticipadamente una jornada laboral conserva el déficit. No arrastrar deuda a otra semana.
- Permitir corregir minutos de trabajo real por día, y reducir el pendiente diario o el retraso acumulado semanal sin inventar minutos de trabajo. Poner el retraso semanal a cero solo elimina deuda de días anteriores; no cancela el trabajo habitual de los siguientes días.
- Repartir el retraso según capacidad estimada de jornadas restantes, preservando el viernes corto cuando sea posible; las reglas de protección del planificador prevalecen. El modo semanal se activa expresamente desde Hoy para no cambiar retroactivamente la configuración existente.

### Reuniones laborales · 18 de diciembre de 2026
- Contabilizar provisionalmente el horario previsto de Google Calendar. Usar Empezar y Finalizar actividad como en el resto de misiones; registrar el intervalo real menos pausas, sin solicitar confirmación adicional, y reajustar lo pendiente.
- Permitir corregir voluntariamente la duración y cancelar desde el horario. No modificar eventos externos ni duplicar el tiempo registrado al actualizar Google Calendar. Conservar el reloj y los controles habituales.

### Pausas laborales adaptativas
- Conservar pausas de 5 a 20 minutos según duración del bloque, energía y margen disponible, respetando la preferencia de desactivar micropausas.
- Durante la pausa, la usuaria puede descansar o iniciar voluntariamente una tarea que quepa; también puede elegir otra actividad desde Hoy. No imponer una tarea doméstica ni un segundo descanso después de ella. El tiempo fuera del trabajo no suma horas laborales.

### Compatibilidad de deporte y trabajo · 18 de diciembre de 2026
- Calcular el margen de recuperación laboral de los días laborables restantes según la disponibilidad conocida, sin imponer un máximo fijo de horas adicionales. Conservar necesidades básicas, cuidados, compromisos, pausas, entrenamiento y tareas prioritarias. Avisar de un riesgo semanal real y no modificar el objetivo sin decisión de la usuaria.
- Priorizar el inicio del trabajo sobre limpieza y recogida ordinarias; conservar rutinas básicas, compromisos, cuidados, gestiones críticas y entrenamiento elegido. Aprovechar huecos laborales útiles más cortos que 50 minutos; las tareas domésticas ordinarias ocupan el tiempo que sobra.
