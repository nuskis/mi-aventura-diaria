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
