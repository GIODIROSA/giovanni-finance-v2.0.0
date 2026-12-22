---
name: logging-y-errores
description: Cómo registrar eventos y manejar errores en Giovanni Finance sin exponer datos personales, según docs/03-logs-y-errores.md. Úsala al escribir server actions, rutas de API, middleware o pantallas que pueden fallar.
---

# Logs y errores

Fuente: `docs/03-logs-y-errores.md`.

## Cómo registrar
- Usa **solo** `log(nivel, evento, datos)` de `lib/log.ts`. Nunca `console.log` suelto en código de producción.
- `evento` con formato `cosa.accion` y de la lista oficial: `gasto.creado`, `gasto.editado`, `gasto.eliminado`, `gasto.error_guardar`, `periodo.abierto`, `periodo.fijos_precargados`, `ahorro.registrado`, `tarjeta.pago_registrado`, `validacion.fallida`, `servicio.alza_detectada`, `acceso.recurso_ajeno`, `sesion.iniciada`, `sesion.cerrada`, `sesion.acceso_denegado`, `periodo.cerrado`, `periodo.reabierto`, `periodo.edicion_bloqueada`.
- Si necesitas un evento nuevo, agrégalo primero a `docs/03-logs-y-errores.md`.
- Todo log lleva `requestId` (lo pone el middleware).

## Nunca en un log
Montos, correo, nombre, tokens, keys, cookies ni el body completo de un formulario. Para validaciones: el **campo** y la **regla** que falló, nunca el valor.

## Manejo de errores
| Situación | Respuesta al usuario | HTTP | Log |
|---|---|---|---|
| Dato inválido (Zod) | Mensaje claro del campo | 400 | `warn validacion.fallida` |
| Sin sesión | Redirige al login | 401 | `warn sesion.acceso_denegado` |
| Recurso ajeno o inexistente | "No encontrado" | 404 | `warn acceso.recurso_ajeno` |
| Error inesperado | "No pudimos guardar, intenta de nuevo" | 500 | `error` + Sentry |

- Cada server action con `try/catch`. Nunca devuelvas al cliente el stack ni el error de SQL.
- Cada sección principal con su `error.tsx`.

## Pruebas
L-01 a L-04 del plan de pruebas. L-04 revisa que ningún log contenga montos ni correos.
