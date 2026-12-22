# Auditoría funcional de actividades — 22/12/2026

Estado: decisiones aprobadas en conversación; implementación pendiente de contraste detallado. No modificar código en esta fase. Complementa functional-requirements.md; las decisiones nuevas prevalecen donde exista contradicción explícita, sin eliminar automáticamente actividades previas.

## Decisiones
1. Combinar propuestas concretas de descubrimiento y continuación de actividades iniciadas.
2. Priorizar aficiones menos practicadas recientemente, entre las compatibles.
3. Descubrir también aficiones completamente diferentes.
4. Admitir actividades individuales dentro y fuera de casa, gratuitas o de pago.
5. Solo propuestas individuales; planes sociales gestionados por la usuaria.
6. Alternar actividades largas y cortas.
7. Recordar progreso sin imponer frecuencias.
8. Materiales por ubicación; aprovechar existencias y sugerir compras para descubrir aficiones.
9. Diferenciar rechazo puntual y definitivo (última respuesta C).
10. Añadir, sin duplicar: dibujo/pintura/ilustración; fotografía/edición; manualidades/bricolaje; escritura creativa; belleza/experimentación estética; meditación/relajación; lógica/estrategia; ciencia/divulgación; descubrimiento gastronómico; exploración urbana; mercadillos/segunda mano; música instrumental/canto. No añadir por esta selección costura/patronaje ni organización de colecciones; no borrar aficiones previas.
11. Catálogo + IA + búsquedas en internet, reutilizando propuestas para limitar consumo.
12. Proponer a la usuaria buscar eventos para los próximos siete días; ella busca y planifica, sin automatizar reservas.
13. Descanso como actividad más, sin prioridad especial.
14. Proponer temas para investigación libre; no imponer cursos ni itinerarios.
15. Alternar actividades pendientes y nuevas.
16. Incluir sin duplicar: limpiar/organizar nevera; despensa/caducidades; electrodomésticos; filtros/desagües; cajones/armarios; ropa para donar/vender; calzado; medicamentos/botiquín; plantas/trasplantes; ventanas/persianas; reponer productos domésticos; bolsos/mochilas; dispositivos electrónicos; revisar/limpiar coche.
17. Adaptar granularidad doméstica al tiempo disponible.
18. Mejoras del hogar como pequeños proyectos por vivienda, con progreso y siguientes pasos.
19. Corrección explícita: incluir revisión de plantas, calefacción/radiadores, presión/estado de neumáticos, suscripciones/gastos del hogar. No incorporar por este bloque bombillas/luces, juntas de silicona, grifos/fugas, ITV/mantenimiento del coche, copias de seguridad, colchones/almohadas, material deportivo ni pilas/baterías. No eliminar actividades existentes ni confundir exclusión de mantenimiento preventivo con limpieza del coche aprobada en 16.
20. Frecuencias fijas, adaptativas y bajo demanda, modificables individualmente.
21. Autocuidado: rutina facial; exfoliación e hidratación corporal; mascarilla capilar; mantenimiento tinte fantasía; manicura; pedicura; depilación; cejas; limpieza brochas; experimentar maquillaje y peinados; combinaciones de ropa; masajes/automasajes; movilidad/estiramientos. No añadir cuidado tatuajes/piercings, preparar conjuntos futuros ni higiene material pole por esta selección.
22. Autocuidado y mantenimiento recurrentes; experimentación estética como ocio.
23. Agrupar autocuidado cuando resulte práctico respetando frecuencias e incompatibilidades (pole dance).
24. Bienestar opcional: diario personal, escuchar música sin otras tareas, paseo sin objetivo, desconexión móvil, respiración consciente, ambiente agradable en casa, café tranquilo fuera.
25. Gestión personal: citas médicas/dentales, documentación/caducidades, limpiar fotos del móvil, regalos/cumpleaños, revisar viajes/reservas.
26. Compras personales independientes; conservar sugerencias puntuales de materiales de aficiones de 8.
27. Favorecer estacionalidad y meteorología real de la ciudad actual.
28. Adaptación meteorológica completa por franjas horarias: ocio, casa, ropa, exteriores.
29. Viajes: transporte, duración, conexión, materiales disponibles y preparación de contenido sin conexión. No proponer interacción con móvil al conducir.
30. Al llegar a un hueco libre, ofrecer tres propuestas distintas para elegir, sin imponer una.

## Contraste inicial (lectura de código, no pruebas)
- js/activity-library.js: biblioteca, registro, edición de duración/frecuencia/franja y desactivación ya disponibles.
- js/household-catalog.js: catálogo por estancias, armarios/cajones, ventanas/persianas, desagües, nevera/despensa, donaciones, calzado, manicura/pedicura, peinados, paseo, revisión dental, trasplantes y suscripciones ya tienen entradas o equivalentes. Revisar semántica y ubicación antes de añadir.
- js/activities.js: variedad diaria por grupos, aprendizaje de duración doméstica, selección según hueco/contexto/energía, filtros meteorológicos y restricciones pole, selección de ocio en viajes. No asumir que cubren todos los requisitos nuevos.
- js/weather.js: Open-Meteo con previsión horaria de temperatura, precipitación, viento y código meteorológico; diaria con máximas/mínimas y puesta de sol. Reutilizar infraestructura.
- docs/functional-requirements.md: existe restricción anterior de rutina facial automática en Mataró y colaboración doméstica limitada. No ampliar responsabilidades en Mataró por defecto; aclarar alcance de rutina facial si afecta esa restricción.
- Pendiente inventario completo de equivalencias y revisión de proyectos, preferencias, progreso, materiales, tres alternativas y búsqueda/IA.

## Orden de trabajo propuesto (no aprobado como implementación)
1. Ampliar catálogo sin duplicidades y reclasificar mantenimiento frente a ocio; preservar restricciones por vivienda.
2. Selección de tres alternativas, variedad histórica, rechazos y continuidad.
3. Granularidad, frecuencias y proyectos domésticos.
4. Meteorología y viajes sobre infraestructura existente.
5. Materiales, descubrimiento y generación/búsqueda reutilizable. Validar viabilidad y costes antes de introducir servicios externos.

No se ha cambiado código ni ejecutado pruebas en esta fase.


## Implementación autorizada posteriormente
- Catálogo: 31 entradas nuevas, sin repetir claves existentes; bienestar y experimentación pasan a ocio opcional. Duraciones y frecuencias iniciales son propuestas técnicas editables.
- Selector manual: tres alternativas con diversidad de categorías/grupos; aún no se activa automáticamente en cada hueco libre.
- Meteorología: fotografía y exploración urbana pasan por el filtro exterior existente.
- Viajes: ampliación del catálogo portátil; todavía no distingue materiales ni disponibilidad de conexión.
- Pruebas: primera ejecución detectó regresión de duración de ocio al cierre laboral (35 frente a 30 minutos); se ha aplicado una corrección pendiente de verificar.
- Pendientes: proyectos domésticos por vivienda, progreso/materiales, descubrimiento con IA y búsqueda, adaptación completa del viaje y oferta automática de tres opciones. No incorporar servicios externos ni gastos sin validar su viabilidad.

## Estado actualizado y cambio de prioridad (22 de diciembre)
- Publicado: catálogo ampliado, tres alternativas en huecos libres, rechazo permanente recuperable desde biblioteca, filtros meteorológicos exteriores, sugerencias de contenido sin conexión y búsqueda voluntaria de eventos/aficiones. No se repiten ideas descartadas en el mismo hueco al agotar alternativas.
- Continuidad: PR #137, visibilidad de continuaciones disponibles; conserva restricciones y planificación existente.
- Proyectos domésticos: PR #138, agrupación por vivienda, progreso y un paso pendiente por proyecto, definido manualmente. Pruebas unitarias añadidas; validación de navegador pendiente.
- Materiales por vivienda: PR #135 aparcado por decisión de la usuaria; no integrar. La detección de conectividad y generación mediante IA no son prioritarias ahora.
- Priorizar utilidad cotidiana, continuidad y planificación antes de pedir más datos. No exigir aprobaciones intermedias para correcciones técnicas.

## Ajuste posterior: pausas laborales
- No sustituir automáticamente una pausa sin propuestas por más trabajo. Buscar una actividad compatible y ampliar la pausa cuando sea necesario para que quepa, respetando compromisos y recalculando el objetivo laboral. Evitar bloques vacíos como propuesta por defecto; conservar la posibilidad de descansar voluntariamente. Priorizar tareas breves, movilidad y alternativas de descanso activo cuando no haya tareas domésticas adecuadas. Pendiente de implementación y pruebas; no se ha acordado un nuevo máximo de duración.

- Decisión aprobada: mantener 40 horas como referencia semanal (con ajustes ya existentes por días no laborables y decisiones manuales). Si las pausas con actividad u otras obligaciones hacen inviable el objetivo, mostrar una propuesta cuantificada de reducción y permitir aceptar o rechazar. No reducir automáticamente ni imponer un mínimo nuevo. Si se rechaza, mantener el objetivo y mostrar horas pendientes; no eliminar descansos ni desplazar compromisos para ocultar el déficit. Reutilizar el ajuste semanal manual existente. Pendiente de implementación.
