---
name: testing
description: Cómo escribir y organizar las pruebas de Giovanni Finance (Vitest, Supabase local, Playwright) siguiendo docs/02-plan-de-pruebas.md. Úsala antes de implementar cualquier funcionalidad o al corregir un bug.
---

# Testing

Fuente: `docs/02-plan-de-pruebas.md`. Cada prueba lleva el **ID del plan** en su nombre.

## Orden de trabajo
1. Busca en el plan los casos de la HU o RN que vas a tocar.
2. Escribe esas pruebas **primero**. Deben fallar.
3. Implementa hasta que pasen.
4. Si encuentras un caso que no está en el plan, agrégalo al plan con un ID nuevo en el mismo PR.

## Prohibido
- Cambiar el valor esperado de una prueba para que pase. Si crees que el esperado está mal, **avisa**.
- Usar `.skip`, `.only` o borrar pruebas sin explicarlo en el PR.
- Montos o datos reales del usuario en los tests.

## Dónde va cada prueba
| Tipo | Carpeta | Herramienta | Nombre |
|---|---|---|---|
| Unitaria | `tests/unit/` | Vitest | `U-25 gasto 29-12 23:30 hora Chile va al período que termina el 29-12` |
| Integración | `tests/integration/` | Vitest + Supabase local | `I-02 usuario_b no ve gastos de usuario_a` |
| E2E | `tests/e2e/` | Playwright | `E-01 flujo completo muestra disponible correcto` |
| Logs | `tests/unit/log.test.ts` | Vitest | `L-04 ningún log contiene montos` |

## Fechas en pruebas
- Construye fechas **con zona horaria explícita** (America/Santiago). Nunca `new Date()` sin parámetros.
- La fecha "de hoy" entra como parámetro a las funciones; en los tests se fija.
- Feriados: pásalos como parámetro; usa un feriado de prueba.

## Cobertura
- `lib/finanzas/` ≥ 75 %. El CI falla si baja.
- Cada bug corregido trae su **prueba de regresión** con un ID nuevo en el plan.

## Antes de dar algo por terminado
- [ ] `npm run lint`, `npx tsc --noEmit`, `npm test` y `npm run build` en verde
- [ ] Lista de IDs de prueba que cubren el cambio, en la descripción del PR
