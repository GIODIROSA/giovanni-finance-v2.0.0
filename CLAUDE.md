# Giovanni Finance v2

App para proyectar, **antes del día de pago**, cuánto queda disponible, cuánto se ahorra (inversión + APV) y en qué se gasta. Un usuario hoy, diseñada para varios.

## Documentos fuente (leer antes de cambiar lógica)
- `docs/01-requerimientos.md`: reglas de negocio RN-01 a RN-12 e historias HU-01 a HU-11
- `docs/02-plan-de-pruebas.md`: casos de prueba con IDs (U-xx, I-xx, E-xx, L-xx)
- `docs/03-logs-y-errores.md`: formato de logs y manejo de errores
- `docs/04-diagrama-flujo.md`: flujo principal de la app. Si cambia un requerimiento, actualiza el diagrama en el mismo PR

Si el código y estos documentos no coinciden, **para y pregunta**. No inventes reglas.

## Stack
Next.js (App Router, TypeScript) · Supabase (Postgres + Auth con Google + RLS) · Vercel · Vitest · Playwright · Zod · Sentry · Recharts (gráficos) · CSS Modules · lucide-react

## Comandos
```
npm run dev         # desarrollo local
npm run lint        # lint
npm run typecheck   # tipos (next typegen + tsc --noEmit)
npm test            # unitarias + integración (Vitest)
npm run test:coverage  # lo mismo con cobertura (umbral 75 % en lib/finanzas/)
npm run test:e2e    # Playwright (levanta next start en el puerto 3100; antes: npm run build)
npm run build       # build de producción
npm run db:start    # Supabase local (requiere Docker); db:stop, db:reset
start design/kit-ui.html   # ver el kit UI en el navegador (Windows; macOS: open, Linux: xdg-open)
```

## Estructura
```
app/                 # pantallas y server actions (sin lógica de negocio)
lib/finanzas/        # lógica pura: fechas, períodos, tarjeta, disponible, ahorro, alertas
lib/log.ts           # único punto de logging
supabase/migrations/ # cambios de BD versionados
tests/               # unit/, integration/, e2e/
docs/                # requerimientos, plan de pruebas, logs
design/              # línea gráfica: tokens, componentes, mockups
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
- `reglas-negocio-finanzas`: fórmulas y casos de RN-01 a RN-12
- `modelo-datos-y-rls`: tablas, migraciones y políticas
- `testing`: cómo escribir y organizar pruebas
- `logging-y-errores`: logs, errores y respuestas HTTP
- `linea-grafica`: tokens y componentes de `design/`; leer antes de tocar cualquier pantalla
- `commits-atomicos`: commits chicos de un solo propósito, formato de mensaje, ramas y PR; usar antes de cada commit
- `revision-codigo`: revisa redundancia, llamadas dobles y buenas prácticas; solo informa, corrige con autorización
