# Auditoría real del backend (5 de diciembre de 2026)

## Alcance y límites

Proyecto Supabase: `mi-aventura-diaria` (`vosnnuanbyimgvblngqb`), región `eu-west-1`. Auditoría efectuada mediante consultas SQL de solo lectura y comprobaciones automáticas de Supabase. No se consultaron documentos JSON de usuarios, ni se alteraron datos, permisos, políticas o configuración de Auth.

La aplicación usa Supabase Auth y una tabla `public.adventure_state`. El estado se guarda en `data jsonb`, con `updated_at` como revisión de sincronización. El PIN financiero únicamente bloquea la interfaz: no cifra `data` ni aporta autorización del servidor.

## Hallazgos confirmados

1. **RLS habilitada** en `public.adventure_state`. Única tabla del esquema `public` encontrada por el listado del proyecto.
2. **Clave primaria `user_id`** (UUID), con clave foránea a `auth.users.id`. Se impide que existan dos filas con el mismo propietario.
3. **Políticas existentes**: `Create own adventure` (INSERT con `WITH CHECK auth.uid() = user_id`), `Read own adventure` (SELECT con `USING auth.uid() = user_id`) y `Update own adventure` (UPDATE con `USING` y `WITH CHECK` iguales). Todas se aplican al rol `authenticated`.
4. **Permisos excesivos** para `authenticated`: además de SELECT/INSERT/UPDATE, dispone de TRUNCATE, TRIGGER y REFERENCES sobre `adventure_state`. TRUNCATE no está protegido por RLS; aunque la API REST corriente no exponga esa orden como operación de tabla, el privilegio es innecesario. Verificar los privilegios efectivos tras cualquier corrección.
5. **Función privilegiada expuesta**: `public.rls_auto_enable()` es `SECURITY DEFINER` y puede ejecutarse por `anon` y `authenticated`. Es una función de evento usada por el disparador `ensure_rls`, no por la aplicación web. Supabase marca ambas exposiciones como avisos de seguridad. No se ha intentado explotarla.
6. **Protección contra contraseñas filtradas desactivada**, según el asesor de seguridad de Supabase.
7. **Rendimiento RLS**: tres avisos `auth_rls_initplan`; sustituir `auth.uid()` por `(select auth.uid())` en las políticas puede mejorar su evaluación en consultas grandes.
8. No hay migraciones registradas ni Edge Functions desplegadas según las herramientas consultadas.

## Remediación propuesta, NO ejecutada

Antes de modificar permisos de producción, obtener autorización específica y verificar una copia de seguridad restaurable. Preparar una ventana de reversión y comprobar inicio de sesión y sincronización tras el cambio. La siguiente SQL es **una propuesta**, no evidencia de cambios aplicados:

```sql
-- Retirar privilegios que la aplicación no necesita. VALIDAR antes de ejecutar.
REVOKE TRUNCATE, TRIGGER, REFERENCES
  ON TABLE public.adventure_state FROM authenticated;

-- Reducir la superficie de una función privilegiada. VALIDAR el event trigger.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
  FROM PUBLIC, anon, authenticated;
```

La función de evento `ensure_rls` se debe probar en un entorno separado antes de retirar permisos, para asegurarse de que la protección de nuevas tablas sigue operativa. La optimización RLS implica modificar políticas existentes y queda igualmente pendiente de autorización. La protección de contraseñas filtradas debe configurarse desde Auth tras verificar disponibilidad y posible coste.

## Consultas de verificación, solo lectura

```sql
SELECT policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'adventure_state';

SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name = 'adventure_state';

SELECT has_table_privilege('anon', 'public.adventure_state', 'SELECT') AS anon_select,
       has_table_privilege('authenticated', 'public.adventure_state', 'TRUNCATE') AS authenticated_truncate,
       has_table_privilege('authenticated', 'public.adventure_state', 'TRIGGER') AS authenticated_trigger;

SELECT n.nspname, p.proname, p.prosecdef,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable';
```

## Validación de sincronización

Las pruebas de `tests/sync-isolation.test.mjs` utilizan el código real de `js/sync.js` con cliente Supabase y almacenamiento ficticios. Cubren carga, conflictos, recuperación de cambios, copias financieras, fallo de lectura y reintento de escritura. No usan credenciales ni datos personales. Aún hay que confirmar su ejecución en CI y ejecutar validación funcional en navegador con un entorno aislado.

## Riesgos restantes

- Las copias locales se guardan sin cifrar. El PIN no las protege.
- La clave publicable del cliente no sustituye a RLS; nunca distribuir una clave `service_role`.
- El historial Git puede mantener valores personales ya retirados.
- No se ha intentado leer ni escribir datos de otros usuarios ni comprobar efectivamente la separación de cuentas desde dos sesiones ficticias.
- No ejecutar pruebas de escritura ni cambios de acceso directamente en producción.

Referencias: https://supabase.com/docs/guides/database/postgres/row-level-security y https://supabase.com/docs/guides/database/database-linter.

## Actualización: correcciones aplicadas el 5 de diciembre de 2026

Con autorización de la propietaria se aplicaron las migraciones `20261205062929_restrict_unused_adventure_privileges` y `20261205063240_optimize_adventure_owner_policies`. Se verificó la retirada de TRUNCATE, TRIGGER, REFERENCES y EXECUTE innecesarios, la conservación de SELECT/INSERT/UPDATE y del disparador habilitado, y las tres políticas de propietario optimizadas mediante `(select auth.uid())`. La propietaria confirmó la sincronización tras la primera migración. Los asesores actuales no muestran avisos de rendimiento ni salud; queda el aviso de contraseñas filtradas, cuya configuración no está disponible mediante la integración. No se modificaron filas personales. Pendiente validación de navegador tras la segunda migración y pruebas de aislamiento entre cuentas.
