---
proyecto: giovanni-finance
version: 2.0.0
documento: Logs y manejo de errores
actualizado: 2026-12-02
relacionado: 01-requerimientos.md, 02-plan-de-pruebas.md
---

# Giovanni Finance v2 · Logs y manejo de errores

## 1. Para qué
Cuando algo falle, quiero responder en minutos tres preguntas: **¿qué pasó?, ¿a quién le pasó? y ¿en qué paso?**, sin exponer datos personales.

Es la parte **"detectar"** del simulacro P2: *prevenir* (tests y PR) → **detectar (logs y alertas)** → *recuperar* (rollback y backup).

## 2. Las tres herramientas
| Herramienta | Qué hace | Con peras y manzanas |
|---|---|---|
| **Logs estructurados** | Cada evento importante queda escrito en formato JSON | El diario de vida de la app |
| **Seguimiento de errores** (Sentry, plan gratis) | Junta los errores, los agrupa y avisa por correo | La alarma de la casa |
| **Logs de Vercel** | Guardan lo que imprime el servidor en cada request | La cámara de seguridad |

## 3. Formato de un log
Un log es **un objeto JSON en una línea**, siempre con los mismos campos:
```json
{
  "nivel": "info",
  "evento": "gasto.creado",
  "requestId": "req_8f2c1a",
  "usuario": "u_3fa9",
  "periodoId": "p_2026_12",
  "duracionMs": 42,
  "fecha": "2026-12-05T14:32:10-03:00"
}
```
- `requestId`: une todos los logs de una misma acción. Si algo falla, busco ese ID y veo el recorrido completo (la "bandera" que propusiste en el simulacro P4).
- `usuario`: un identificador corto, **nunca** el correo ni el nombre.
- `evento`: nombre fijo con formato `cosa.accion`, para poder buscar y contar.

## 4. Niveles
| Nivel | Cuándo | Ejemplo |
|---|---|---|
| `debug` | Solo en desarrollo, para depurar | "calculando período para 2026-12-19T23:30" |
| `info` | Algo normal e importante | `gasto.creado`, `periodo.abierto`, `ahorro.registrado` |
| `warn` | Algo raro, pero la app sigue | `validacion.fallida` (monto negativo), `servicio.alza_detectada` |
| `error` | Algo falló y el usuario se dio cuenta | `gasto.error_guardar`, `bd.timeout` |

## 5. Qué se registra
| Flujo | Eventos |
|---|---|
| Sesión | `sesion.iniciada`, `sesion.cerrada`, `sesion.acceso_denegado` |
| Período | `periodo.abierto`, `periodo.fijos_precargados` (con cantidad, sin montos), `periodo.cerrado`, `periodo.reabierto`, `periodo.edicion_bloqueada` (RN-12) |
| Gastos | `gasto.creado`, `gasto.editado`, `gasto.eliminado`, `gasto.error_guardar` |
| Ahorro | `ahorro.registrado` (con destino, sin monto) |
| Tarjeta | `tarjeta.pago_registrado` (sin monto) |
| Validación | `validacion.fallida` (campo y regla, sin el valor) |
| Servicios | `servicio.alza_detectada` (servicio y % de alza) |
| Seguridad | `acceso.recurso_ajeno` (alguien pidió un ID que no es suyo → respuesta 404) |

## 6. Qué NUNCA se registra
- ❌ Montos (sueldo, gastos, ahorro)
- ❌ Correo, nombre o foto de perfil
- ❌ Tokens, keys o cookies
- ❌ El body completo de un formulario

**Por qué:** los logs los leen más personas y herramientas que la base de datos y no tienen RLS. Un log con montos es una filtración. La prueba L-04 del plan de pruebas lo verifica.

## 7. Manejo de errores
| Capa | Qué hago |
|---|---|
| **Validación** (antes de guardar) | Reviso con un esquema (Zod). Si falla, mensaje claro al usuario + log `warn`. No llega a la base de datos |
| **Server actions / API** | `try/catch` en cada acción. Error esperado → mensaje claro. Error inesperado → log `error` + Sentry + mensaje genérico ("No pudimos guardar, intenta de nuevo") |
| **Pantalla** | `error.tsx` de Next.js en cada sección, para que un error no deje la pantalla en blanco |
| **Respuestas HTTP** | 400 dato inválido · 401 sin sesión · 404 no existe o no es tuyo · 500 error nuestro |

**Regla:** el usuario nunca ve un error técnico (stack, SQL). Eso va al log; al usuario le llega un mensaje entendible.

## 8. Alertas
| Situación | Alerta | Canal |
|---|---|---|
| Error nuevo que nunca había pasado | Sentry avisa al instante | Correo |
| Más de 5 errores en 10 minutos | Sentry avisa | Correo |
| 3 o más `acceso.recurso_ajeno` del mismo usuario en 1 hora | Posible prueba de IDs | Correo |
| El deploy falla | Vercel avisa | Correo |

## 9. Cómo investigar un error (el método del simulacro P4)
1. **Busco** el error en Sentry → copio su `requestId`.
2. **Filtro** los logs por ese `requestId` → veo el recorrido completo.
3. **Divido** el problema: ¿el dato se guardó (escritura) o se lee mal (lectura)?
4. **Formulo hipótesis** con nombre: zona horaria, categoría mal escrita, RLS, caché.
5. **Reproduzco**, arreglo y agrego un **test de regresión** al plan de pruebas.

## 10. Checklist de implementación
- [ ] Función `log(nivel, evento, datos)` única en `lib/log.ts`, que agrega `requestId` y fecha
- [ ] `requestId` generado en el middleware de Next.js
- [ ] Sentry conectado (plan gratis) con la DSN en variables de entorno de Vercel
- [ ] `error.tsx` en las secciones principales
- [ ] Pruebas L-01 a L-04 en verde
