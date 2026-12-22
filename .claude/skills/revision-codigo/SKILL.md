---
name: revision-codigo
description: Revisa el código de Giovanni Finance en busca de redundancia, llamadas dobles y malas prácticas según CLAUDE.md y las skills del proyecto, y entrega un informe priorizado sin modificar nada. Úsala cuando el usuario pida revisar, auditar o limpiar código, o antes de abrir un PR.
---

# Revisión de código (v0.1)

Solo revisa e informa. **No modifica archivos.** Las correcciones se hacen después, una por una, con autorización.
Referencias: `CLAUDE.md` (reglas que no se rompen) y las skills `reglas-negocio-finanzas`, `modelo-datos-y-rls`, `logging-y-errores`, `testing`, `commits-atomicos`.

## Alcance
- Si el usuario nombra archivos, carpetas o una rama: revisar solo eso.
- Si no: los cambios sin commit + `git diff develop...HEAD`. Repo completo solo si se pide.

## Paso 1 — Herramientas (pistas, no veredictos)
- `npm run lint` · `npm run typecheck`
- `npx jscpd --min-lines 6 --reporters console app lib` (duplicación)
- `npx knip` (código, exports y dependencias sin uso)
No agregar herramientas al package.json sin autorización. Si una falla, anotarlo y seguir.

## Paso 2 — Checklist

### A. Redundancia
- Cálculos de montos, fechas o períodos fuera de `lib/finanzas/` o repetidos (regla 2 de CLAUDE.md).
- Tipos o esquemas Zod duplicados en vez de derivarse de una fuente (`z.infer`, tipos generados de Supabase).
- La misma consulta a Supabase escrita en varios lugares: proponer una función de acceso única.
- Constantes o números mágicos repetidos (día de pago, porcentajes, límites).
- Componentes casi iguales que podrían ser uno con props (respetando `design/componentes.md`).

### B. Llamadas dobles
- La misma consulta en `layout` y `page`, o en dos componentes del mismo render: compartir con `cache()` o pasar por props.
- `useEffect` que vuelve a pedir datos que el servidor ya entregó; efectos que disparan dos veces.
- `await` en serie que pueden ir en `Promise.all`.
- N+1: consulta dentro de un bucle en vez de una sola consulta con `in (...)` o join.
- Server action que además llama a una ruta que hace lo mismo.
- `revalidatePath` / `router.refresh()` repetidos o más amplios de lo necesario.
- Escrituras que pueden duplicarse (doble clic, dos pestañas) sin el `rpc`/upsert o la `idempotency_key` que exige `modelo-datos-y-rls`.

### C. Reglas del proyecto y buenas prácticas
- Cálculos dentro de `app/` o componentes (deben estar en `lib/finanzas/` como funciones puras con test).
- Montos que no son pesos enteros (`float`, `toFixed`, divisiones sin redondeo definido); fechas sin America/Santiago.
- `user_id` aceptado desde el formulario o el cliente (lo pone la BD con `default auth.uid()`).
- `service_role key` fuera del servidor.
- Zod faltante en server actions o rutas.
- Logs fuera de `lib/log.ts`, `console.log` suelto, o logs con montos, correos o tokens.
- `'use client'` sin interactividad real.
- Funciones de más de ~50 líneas o con más de 3 niveles de anidación; código muerto; `any` sin justificar.
- Lógica sin tests con IDs de `docs/02-plan-de-pruebas.md`.

## Paso 3 — Informe
| # | Gravedad | Tipo | Archivo:línea | Qué pasa | Regla o evidencia | Propuesta |
|---|---|---|---|---|---|---|
- Gravedad: **Alta** (dato incorrecto, regla de CLAUDE.md rota, escritura duplicable, filtración de datos), **Media** (duplicación que puede divergir, llamada doble), **Baja** (prolijidad).
- Cada hallazgo con evidencia concreta (las dos ubicaciones o las dos llamadas). Sin evidencia no se reporta.
- Máximo 15; los de gravedad Baja que sobren se agrupan en una línea.
- Si el código y `docs/` no coinciden: reportarlo como pregunta, no decidir cuál versión gana.
- Cerrar con una línea: conteo por gravedad y qué corregir primero.
- Sin montos reales, correos ni datos personales en el informe.

## Paso 4 — Correcciones (solo con autorización)
- Preguntar qué hallazgos corregir. Un hallazgo = un commit según `commits-atomicos` (`[refactor]`, `[fix]`, `[test]`), con lint, tsc y test en verde.
- `[refactor]` no cambia comportamiento: los tests existentes pasan sin tocarlos.
- `[fix]`: primero el test de regresión, después el código, ambos en el mismo commit.
- Nunca modificar ni debilitar un test para que pase. Si un test parece equivocado, avisar.

## Reglas
- No reportar estilo que ya cubre el linter.
- No abstraer código que aparece una sola vez. Dos veces se tolera; desde la tercera, se unifica.
- Preferir la solución más simple que elimine el problema.
