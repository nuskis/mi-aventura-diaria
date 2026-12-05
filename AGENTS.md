# Mi aventura diaria

Aplicación web personal de planificación RPG. Mantén el código comprensible para una
consultora funcional de Odoo y jefa de proyecto que revisa el producto y el código.

## Trabajo y entrega

- Recupera el estado real de `main` y revisa los flujos y pruebas relacionados antes de cambiar nada.
- Implementa cambios coherentes en los puntos de entrada reales. Ejecuta las pruebas,
  corrige los fallos y actualiza la documentación y la versión de la aplicación cuando corresponda.
- Integra los cambios validados en `main`, publica en GitHub Pages y verifica que se sirve la versión
  esperada. Las publicaciones ordinarias están autorizadas. Una rama o una PR abierta no es una publicación.
- Decide de forma autónoma los detalles técnicos reversibles. Consulta decisiones funcionales importantes
  sin definir, costes, permisos que impidan avanzar y acciones irreversibles o con riesgo significativo de pérdida.
- Como responsable técnico, detecta incoherencias y riesgos, propón mejoras con impacto concreto
  y actualiza el backlog con lo comprobado. Al cerrar, indica implementación, pruebas, publicación,
  límites y pendientes. Si hace falta una comprobación manual, agrúpala preferiblemente en una por publicación.

## Convenciones

- HTML, CSS y JavaScript sin frameworks innecesarios. Nombres técnicos en inglés.
  Comentarios, documentación e interfaz en castellano. Usa nombres descriptivos y ⚠️ para avisos.
- Mantén responsabilidades separadas, reglas configurables centralizadas y dependencias globales mínimas.
  Conserva datos existentes y comportamientos correctos. Refactoriza con un propósito verificable.
- Diseña primero para móvil, conserva la identidad azul y RPG y prioriza una acción principal.
- El repositorio es público. Usa datos ficticios en las pruebas. No publiques credenciales,
  contraseñas, exportaciones, datos personales, saldos ni movimientos reales.
- Supabase se mantiene en el plan gratuito. No contrates servicios de pago, desactives RLS, amplíes
  permisos para corregir frontend ni uses claves privilegiadas en navegador. Verifica recuperación y
  compatibilidad antes de activar migraciones irreversibles o retirar copias antiguas.
- Ejecuta `node --test tests/*.test.mjs` y comprueba la sintaxis de los scripts.
  Usa las pruebas de navegador aisladas para cambios de interfaz o sincronización.

## Fuentes del proyecto

- [Requisitos y preferencias](docs/functional-requirements.md)
- [Reglas de negocio](docs/business-rules.md)
- [Deuda técnica y estado publicado](docs/technical-backlog.md)
- [Arquitectura](docs/architecture.md), [guía del código](docs/guia-codigo.md),
  [auditoría de Supabase](docs/backend-audit.md) y [recuperación](docs/data-recovery.md)
