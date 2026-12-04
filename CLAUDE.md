# Giovanni Finance v2

App para proyectar, **antes del día de pago**, cuánto queda disponible, cuánto se ahorra (inversión + APV) y en qué se gasta. Un usuario hoy, diseñada para varios.

## Documentos fuente (leer antes de cambiar lógica)
- `docs/01-requerimientos.md`: reglas de negocio RN-01 a RN-10 e historias HU-01 a HU-09
- `docs/02-plan-de-pruebas.md`: casos de prueba con IDs (U-xx, I-xx, E-xx, L-xx)
- `docs/03-logs-y-errores.md`: formato de logs y manejo de errores

Si el código y estos documentos no coinciden, **para y pregunta**. No inventes reglas.

## Stack
Next.js (App Router, TypeScript) · Supabase (Postgres + Auth con Google + RLS) · Vercel · Vitest · Playwright · Zod · Sentry

## Comandos
```
npm run dev         # desarrollo local
npm run lint        # lint
npx tsc --noEmit    # tipos
npm test            # unitarias + integración (Vitest)
npm run test:e2e    # Playwright
npm run build       # build de producción
```

## Estructura
```
app/                 # pantallas y server actions (sin lógica de negocio)
lib/finanzas/        # lógica pura: fechas, períodos, tarjeta, disponible, ahorro, alertas
lib/log.ts           # único punto de logging
supabase/migrations/ # cambios de BD versionados
tests/               # unit/, integration/, e2e/
docs/                # requerimientos, plan de pruebas, logs
```

## Reglas que no se rompen
1. **Nunca** push directo a `main`. Todo entra por PR con CI en verde.
2. Toda la lógica de cálculo va en `lib/finanzas/` como **funciones puras** con tests. Nada de cálculos dentro de componentes.
3. Toda tabla nueva nace con **RLS activado** en la misma migración (skill `modelo-datos-y-rls`).
4. Montos en **pesos enteros**. Fechas en **America/Santiago**.
5. **Primero los tests, después el código.** Los casos vienen de `docs/02-plan-de-pruebas.md`. No modifiques ni debilites un test para que pase: si un test parece equivocado, avisa.
6. **Nunca** montos, correos ni tokens en logs (skill `logging-y-errores`).
7. **Nunca** datos reales (sueldo, gastos) en código, tests, docs ni commits. Solo montos de ejemplo.
8. La `service_role key` solo en el servidor, en variables de entorno. Jamás en el cliente.

## Cómo trabajar una tarea
1. Lee la HU y las RN involucradas.
2. Propón un **plan** antes de escribir código.
3. Escribe o completa los tests con los IDs del plan de pruebas.
4. Implementa hasta que pasen.
5. Agrega los logs del flujo.
6. Resume el diff: qué archivos tocaste y qué pruebas cubren el cambio.

## Skills del proyecto
- `reglas-negocio-finanzas`: fórmulas y casos de RN-01 a RN-10
- `modelo-datos-y-rls`: tablas, migraciones y políticas
- `testing`: cómo escribir y organizar pruebas
- `logging-y-errores`: logs, errores y respuestas HTTP
