# Auditoría del backend

## Arquitectura actual

El navegador utiliza Supabase Auth y la tabla adventure_state. La sincronización guarda un documento JSON por usuario, con updated_at como revisión optimista. El PIN financiero es una barrera de interfaz, no una autorización del servidor.

## Comprobaciones pendientes en Supabase

Ejecutar estas consultas de solo lectura en el editor SQL autorizado. No consultan filas de usuarios ni cambian políticas.

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename = 'adventure_state';

select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'adventure_state';

select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'adventure_state';

select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = to_regclass('public.adventure_state');
```

Criterios: RLS activa; acceso limitado al propietario autenticado tanto para lectura como escritura; ausencia de acceso anónimo efectivo; unicidad de user_id. Revisar también funciones privilegiadas y permisos heredados. No aplicar cambios sin autorización y copia de seguridad.

## Riesgos y pruebas

- Las copias locales contienen datos sin cifrar. Revisar retención y cierre de sesión sin borrar cambios pendientes.
- La clave publicable del cliente no sustituye RLS. No introducir claves privilegiadas en JavaScript.
- El historial Git puede conservar valores personales retirados. No reescribirlo sin autorización.
- Probar conflictos, revisiones coincidentes, errores de red, reintentos, importación de copias y aislamiento entre dos usuarios ficticios.
- Las pruebas VM no acreditan RLS real ni comportamiento de navegador.
- No ejecutar pruebas de escritura contra producción.
