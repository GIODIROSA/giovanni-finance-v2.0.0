---
proyecto: giovanni-finance
version: 2.0.0
documento: Plan de pruebas
actualizado: 2026-12-22
relacionado: 01-requerimientos.md, 03-logs-y-errores.md
---

# Giovanni Finance v2 · Plan de pruebas

## 1. Objetivo
Comprobar **cada regla de negocio (RN)** y **cada historia (HU)** del requerimiento con pruebas automáticas que corren en CI en cada PR. Si una prueba falla, el PR no se puede unir a `main`.

**Regla del proyecto:** los casos de prueba se escriben **antes** del código y los escribe una persona, no la IA (ver ficha *03 · Verificar código generado por IA*).

## 2. Estrategia: la pirámide

| Nivel | Qué prueba | Herramienta | Cuántas | Corre en |
|---|---|---|---|---|
| **Unitarias** | Funciones puras de cálculo (fechas, períodos, pago de tarjeta, disponible, ahorro, alertas) | Vitest | Muchas (~70 %) | Cada PR |
| **Integración** | Base de datos real: guardar, leer, RLS entre dos usuarios | Vitest + Supabase local | Varias (~20 %) | Cada PR |
| **End-to-end (E2E)** | El flujo completo en el navegador | Playwright | Pocas (~10 %) | Cada PR, contra el stack local del CI |

**Cobertura mínima:** 75 % en `lib/finanzas/` (la lógica de cálculo). El CI falla si baja.

### Ambientes (P-25)
| Ambiente | Qué es | Datos | Para qué |
|---|---|---|---|
| **Stack local del CI** | Supabase (`supabase start`) + la app (`next build && next start`) dentro de GitHub Actions; se crea y se destruye en cada corrida | Solo de prueba | Integración y E2E de cada PR. Aplica todas las migraciones desde cero |
| **Local** | `npm run db:start` + `npm run dev` en el equipo | Solo de prueba | Revisar en el navegador un PR que trae una migración |
| **Producción** | El único proyecto Supabase + Vercel (producción y preview del PR) | Reales | Uso diario y revisión en el preview de los PR sin migración. Después del merge corre la prueba rápida |

No hay staging (P-25). El preview de Vercel usa la base de producción, por eso:
- Un PR **con migración** no se revisa en el preview (la migración aún no está aplicada y lo rompería): se revisa en local.
- En el preview no se crean datos de prueba: lo que se guarda ahí queda en la base real.
- Las previews de Vercel quedan protegidas (solo la cuenta del dueño las abre).

### Login en las pruebas E2E
Google no se puede automatizar en CI (pide la cuenta real, captcha y verificación en dos pasos). Por eso:
- **En el stack local** se habilita además el login con **email y contraseña** (solo en `supabase/config.jsonc` local). Producción sigue **solo con Google**.
- `tests/e2e/global-setup.ts` crea `usuario_e2e` con la API de administración del stack local, inicia sesión y guarda la sesión en `tests/e2e/.auth/usuario.json` (en `.gitignore`). Las pruebas parten ya logueadas (`storageState`).
- Las llaves del stack local son las públicas por defecto de Supabase local, no secretos. La `service_role` de producción **nunca** se usa en las pruebas.
- Lo que sí se prueba de Google: que el botón lleva a la URL de autorización con `provider=google` (E-10), y que en producción el login con contraseña está desactivado (E-11).

## 3. Datos de prueba
- **Solo montos de ejemplo.** Nunca el sueldo ni gastos reales.
- **Fechas reales verificadas** (sacadas del calendario 2026–2028).
- **Feriados:** lista configurable; en los tests se usa un feriado de mentira para no depender del calendario oficial.
- **Dos usuarios de prueba:** `usuario_a` y `usuario_b`, para RLS.

## 4. Pruebas unitarias por regla

### RN-01 · Día de pago · `fechaDePago(año, mes, feriados)`
| ID | Entrada | Esperado | Por qué |
|---|---|---|---|
| U-01 | dic 2026 | mié 30-12-2026 | Caso normal |
| U-02 | ene 2027 | **vie 29-01-2027** | El 30 cae sábado |
| U-03 | feb 2027 | **vie 26-02-2027** | Febrero: último día (28) cae domingo |
| U-04 | feb 2028 | mar 29-02-2028 | Año bisiesto |
| U-05 | ago 2026 | **vie 28-08-2026** | El 30 cae domingo |
| U-06 | mes cuyo día 30 está en la lista de feriados (feriado de prueba) | día hábil anterior | Feriado |
| U-07 | feriado de prueba en viernes + 30 en sábado | jueves | Feriado + fin de semana juntos |
| U-08 | `feriados-cl.ts` para el año en curso y el siguiente | ambos años tienen feriados cargados | Aviso para actualizar la lista cada año (P-17) |

### Catálogo de categorías · `lib/finanzas/categorias.ts` (P-20)
| ID | Caso | Esperado |
|---|---|---|
| U-09 | Gasto con categoría "Viajes" o ítem "Gas" (fuera del catálogo) | error de validación; no se guarda |

### RN-02 · Período · `periodoDe(fecha)`
| ID | Entrada | Esperado |
|---|---|---|
| U-10 | 30-12-2026 | 30-12-2026 → 28-01-2027 (el siguiente pago es el vie 29-01) |
| U-11 | 29-12-2026 | 30-11-2026 → 29-12-2026 |
| U-12 | 29-01-2027 | 29-01-2027 → 25-02-2027 |
| U-13 | 31-12-2026 23:59 hora Chile | período que empezó el 30-12-2026 (no cambia por UTC) |

### RN-04 · Tarjeta por mes · `tarjetaDelMes(anio, mes)` y `periodoQueDescuentaTarjeta(anio, mes)`
| ID | Caso | Esperado |
|---|---|---|
| U-20 | Noviembre 2026: 130.000 | se resta del período que empieza el **30-11-2026**; corte 19-11-2026; vence 05-12-2026 |
| U-21 | Enero 2027: 90.000 | se resta del período que empieza el **vie 29-01-2027** (el 30 cae sábado) |
| U-22 | Mes sin registro | vale 0 y `pendienteDeIngresar = true` |
| U-23 | Ingreso −5.000 | error de validación |
| U-24 | Ingreso 130.000,5 | error: solo enteros (RN-07) |
| U-26 | Ingreso 0 | se acepta (mes sin deuda) |
| U-27 | Ya existe noviembre e ingreso otro monto para noviembre | se **edita** el registro; nunca hay dos para el mismo mes |
| U-28 | Historial con octubre, noviembre y diciembre | lista ordenada del más reciente al más antiguo, un hito por mes |
| U-29 | Registro tarjeta de noviembre 130.000 | **no** se crea en la lista de gastos (no se cuenta dos veces), pero **sí** suma en el total gastado del mes y aparece como categoría en el gráfico (P-10, HU-03, HU-05) |

### RN-02 · Asignación de un gasto al período · `periodoDeGasto(fechaHora)`
| ID | Caso | Esperado |
|---|---|---|
| U-25 | Gasto el **29-12-2026 23:30 hora Chile** (en UTC ya es 30-12) | período 30-11-2026 → 29-12-2026 ⚠️ prueba de zona horaria |

### RN-12 · Período cerrado · `puedeEditar(periodo)`
| ID | Caso | Esperado |
|---|---|---|
| U-14 | `puedeEditar` con un período cerrado | `false` |
| U-15 | Cambiar la fecha de un gasto de un período abierto a uno cerrado | se rechaza |
| U-16 | `reabrir(periodo)` sobre un período cerrado | queda abierto y `puedeEditar` = `true` |
| U-17 | `cerrar(periodo)` sobre un período reabierto | queda cerrado y `puedeEditar` = `false` |
| U-18 | Cambiar la fecha de un gasto de un período **cerrado** a uno abierto | se rechaza (no se puede sacar un gasto de un mes cerrado) |
| U-19 | Crear un gasto nuevo con fecha dentro de un período cerrado | se rechaza |

### RN-05 · Disponible · `disponibleProyectado(sueldo, gastos, pagoTarjeta, ahorro)`
| ID | Sueldo | Gastos | Tarjeta | Ahorro | Esperado |
|---|---|---|---|---|---|
| U-30 | 1.200.000 | 700.000 | 150.000 | 150.000 | 200.000 |
| U-31 | 1.200.000 | 1.000.000 | 150.000 | 150.000 | −100.000 (y `enRojo = true`) |
| U-32 | 1.200.000 | 0 | 0 | 0 | 1.200.000 |
| U-33 | 1.200.000 | gasto de −5.000 | 0 | 0 | error de validación |
| U-34 | 1.200.000 | gasto de 10.500,5 | 0 | 0 | error: solo enteros (RN-07) |
| U-35 | 1.200.000 | 700.000 | no ingresado | 150.000 | 350.000 y aviso "pago de tarjeta pendiente de ingresar" |
| U-36 | 1.200.000 | 700.000 | 150.000 | — | capacidad de ahorro **350.000** (RN-11) |
| U-37 | pendiente (`null`) | 700.000 | 150.000 | 150.000 | disponible y capacidad = **pendiente**, sin `enRojo` (P-22) |

### RN-09 · Ahorro · `ahorroDelPeriodo(inversion, apv)`
| ID | Inversión | APV | Esperado |
|---|---|---|---|
| U-40 | 100.000 | 50.000 | total 150.000 |
| U-41 | 0 | 50.000 | total 50.000 |
| U-42 | 0 | 0 | total 0 |
| U-43 | −10.000 | 0 | error |

### Servicios · categorías y alertas (RN-06, RN-10, HU-05, HU-07, HU-08)
| ID | Caso | Esperado |
|---|---|---|
| U-50 | Luz 20.000 → 24.000 (+20 % exacto) | **sin** alerta (debe ser *más* de 20 %) |
| U-51 | Luz 20.000 → 24.001 | alerta |
| U-52 | Agua caliente 15.000 → 12.000 (baja) | sin alerta; variación −20 % |
| U-53 | Agua fría: período anterior 0 | "sin dato", sin alerta |
| U-54 | Netflix sube de precio | sin alerta de alza (Suscripciones, no consumo) |
| U-55 | Internet sube 30 % | sin alerta (conectividad, no consumo) |
| U-56 | Total de Servicios = consumo + conectividad | suma exacta |
| U-57 | Suma de categorías del período, **incluida la tarjeta** = total gastado | suma exacta (HU-05) |
| U-58 | Total fijo y % sobre sueldo: fijos 600.000, sueldo 1.200.000 | 50 % (HU-08) |
| U-59 | Total de Suscripciones del período (incluye Google One y Uber One) | aparece por separado (HU-08) |
| U-63 | Comida de Lucy 40.000 + veterinario 25.000 + peluquería sin registro | grupo Lucy = 65.000 y suma dentro del total de Comida |
| U-64 | Un mes con peluquería 18.000 | grupo Lucy la incluye; el mes sin peluquería no muestra error |
| U-65 | Mes sin comida de Lucy ni veterinario | grupo Lucy = 0, sin error ni aviso (P-10) |
| U-66 | Total fijo con internet 20.000 + Netflix 10.000 + arriendo 330.000, sueldo 1.200.000 | total fijo **30.000 (2,5 %)**; el arriendo **no** suma porque Vivienda es variable (P-06, HU-08) |

### HU-11 · Vivienda · `totalVivienda(gastos)` y `desgloseVivienda(gastos)`
| ID | Caso | Esperado |
|---|---|---|
| U-80 | Arriendo 300.000 + GC arriendo 50.000 + bodega 20.000 + GC bodega 10.000 | Vivienda = **380.000**; desglose con los 4 ítems |
| U-81 | Bodega y GC bodega sin registro | Vivienda = 350.000; el desglose muestra 2 ítems, sin error |
| U-82 | Arriendo −1 o 300.000,5 | error de validación; no se guarda ningún ítem |

### HU-04 · Fijos precargados · `precargarFijos(periodoAnterior)`
| ID | Caso | Esperado |
|---|---|---|
| U-60 | Período anterior con arriendo, luz, Netflix y Entel | se crean **2** gastos "por confirmar" (Netflix y Entel) con el monto anterior; arriendo y luz **no** se precargan (P-06, P-07) |
| U-61 | Un gasto variable (supermercado) | no se precarga |
| U-62 | Fijo "por confirmar" | cuenta en el disponible con su monto sugerido |
| U-67 | Período anterior con Uber One 4.000 | se precarga "por confirmar" en Suscripciones (P-07, P-08) |
| U-68 | Fijo precargado con 10.000; el usuario lo edita a 12.000 | cuenta 12.000 en el disponible y queda "confirmado" (HU-04) |

### HU-06 · Comparativos · `variacion(anterior, actual)`
| ID | Caso | Esperado |
|---|---|---|
| U-70 | 20.000 → 25.000 | +25 % |
| U-71 | 25.000 → 20.000 | −20 % |
| U-72 | 0 → 25.000 | "sin dato" |
| U-73 | 6 períodos | identifica el de mayor y el de menor gasto |

## 5. Pruebas de integración (base de datos real)
| ID | Caso | Esperado |
|---|---|---|
| I-01 | `usuario_a` crea un gasto y lo lee | lo ve |
| I-02 | `usuario_b` lista gastos | **0** gastos de A (RLS) |
| I-03 | `usuario_b` pide un gasto de A por su ID | vacío → la API responde **404** |
| I-04 | `usuario_b` intenta crear un gasto con `user_id` de A | rechazado (`with check`) |
| I-05 | `usuario_b` intenta editar o borrar un gasto de A | 0 filas afectadas |
| I-06 | Lo mismo de I-02 a I-05 en `periodos`, `pagos_tarjeta` y `ahorros` | igual: RLS en **todas** las tablas |
| I-07 | Toda tabla del esquema tiene RLS activado | la prueba recorre las tablas y falla si una no lo tiene |
| I-08 | Editar un gasto no borra ni cambia los demás | los otros gastos quedan iguales (el bug del simulacro P2) |
| I-09 | Borrar un período | pide confirmación; no borra períodos de otros |
| I-10 | Mismo formulario enviado 2 veces con la **misma** clave de idempotencia | se guarda **1** gasto |
| I-11 | Dos formularios distintos (claves distintas) con el mismo monto | se guardan **2** gastos (no son duplicados) |
| I-12 | `usuario_b` edita un gasto de A | 0 filas afectadas → la app responde "no encontrado", no "guardado" |
| I-13 | Editar un gasto de un período cerrado desde la app | error "Período cerrado"; nada cambia; log `periodo.edicion_bloqueada` (RN-12) |
| I-14 | Escribir **directo en la API de Supabase** (sin server action) un gasto en un período cerrado | el trigger lo rechaza (capa 3 de RN-12) |
| I-15 | Corregir un mes cerrado: reabrir septiembre, cambiar la luz y volver a cerrar | la corrección queda guardada, se recalculan los totales de septiembre y el período vuelve a cerrado |
| I-16 | `usuario_b` intenta reabrir un período de A | rechazado (RLS) |
| I-17 | Borrar un gasto de un período cerrado | error "Período cerrado"; el gasto sigue ahí |
| I-18 | Editar el sueldo de un período cerrado | error "Período cerrado"; el sueldo no cambia |
| I-19 | Registrar o editar la tarjeta de un mes que descuenta en un período cerrado (período según U-20) | error "Período cerrado"; el registro no cambia |
| I-20 | Registrar ahorro (inversión + APV) en un período cerrado | error "Período cerrado"; no se guarda ninguna de las dos filas |
| I-21 | Lo mismo de I-17 a I-20, pero **directo en la API de Supabase** (sin server action) | el trigger rechaza todos los casos (capa 3 de RN-12) |
| I-22 | Período de prueba: reabrir, editar un gasto y volver a cerrar; después intentar editar otra vez | la edición hecha estando abierto queda guardada; el segundo intento falla con "Período cerrado" |
| I-23 | `usuario_b` crea un gasto (con su propio `user_id`) usando el `periodo_id` de A | rechazado por la FK compuesta; la app responde **404** y registra `acceso.recurso_ajeno` (IDOR) |
| I-24 | Lo mismo de I-23 en `ahorros` | rechazado por la FK compuesta |
| I-25 | Toda FK hacia una tabla con `user_id` incluye `user_id` | la prueba recorre las FK del esquema y falla si alguna es simple (como I-07 con RLS) |
| I-26 | Dos `abrir_periodo` **simultáneos** para el mismo inicio (dos pestañas) | queda **1** período y ambas llamadas devuelven el mismo `id` |
| I-27 | Insertar directo en la API un segundo período con el mismo `inicio` | rechazado por `unique (user_id, inicio)` |
| I-28 | Registrar ahorro inversión 50.000 + APV 50.000 **dos veces** en el mismo período | quedan **2** filas (una por destino) y el ahorro total es 100.000, no 200.000 |
| I-29 | Registrar ahorro inversión 50.000 + APV 50.000 y luego corregir APV a 30.000 | se **reemplaza**: siguen 2 filas y el total es 80.000 (P-13) |
| I-30 | `registrar_vivienda` con los 4 montos de U-80 | 4 gastos de categoría Vivienda en el período, tipo variable, estado confirmado |
| I-31 | Guardar Vivienda otra vez con arriendo 310.000 | se **reemplaza**: siguen 4 filas y el arriendo es 310.000 |
| I-32 | Guardar Vivienda con bodega en 0 cuando antes tenía 20.000 | la fila de bodega se elimina; quedan 3 |
| I-33 | `registrar_vivienda` en un período cerrado | error "Período cerrado"; ningún ítem cambia (RN-12) |
| I-34 | Insertar directo en la API un segundo "Arriendo" de Vivienda en el mismo período | rechazado por el índice único parcial |
| I-35 | Último período: hace 3 meses; se abre la app | se crea **solo** el período actual; los anteriores quedan cerrados (P-18) |
| I-36 | Hay un período anterior **reabierto** y se abre el período nuevo | el reabierto también queda cerrado |
| I-37 | Crear un gasto con fecha en un período pasado que no existe | se crea ese período **cerrado** y el gasto se rechaza con "Período cerrado" (RN-12) |
| I-38 | Dos sesiones editan el mismo gasto: la 1 guarda 20.000 y después la 2 guarda 25.000 | queda 25.000, sin error (gana la última escritura, P-19) |
| I-39 | `usuario_b` registra su tarjeta usando el `periodo_id` de A | rechazado por la FK compuesta (P-21) |
| I-40 | Registrar la tarjeta de noviembre 2026 | `periodo_id` = período que empieza el 30-11-2026 (U-20) |

### Transacciones
| ID | Caso | Esperado |
|---|---|---|
| T-01 | Abrir período + precargar fijos, y la precarga falla a la mitad | **no** queda ni el período ni ningún fijo (todo o nada) |
| T-02 | Registrar ahorro inversión 100.000 + APV −50.000 | Zod lo rechaza antes de la BD; no se guarda nada |
| T-03 | Abrir período + precargar fijos sin errores | período y fijos guardados juntos |
| T-04 | Abrir el período nuevo cierra el anterior en la misma transacción, y falla a la mitad | ninguno de los dos cambia (todo o nada) |
| T-07 | `registrar_vivienda` falla al guardar el tercer ítem | ningún ítem cambia (todo o nada) |

### Concurrencia (dos conexiones a la BD con transacciones explícitas, sin `sleep`)
| ID | Caso | Esperado |
|---|---|---|
| T-05 | Conexión 1 inserta un gasto y deja la transacción abierta; conexión 2 cierra el mismo período | el cierre **espera** a la conexión 1; al terminar, el gasto quedó guardado **antes** del cierre y el período queda cerrado |
| T-06 | Conexión 2 cierra el período y deja la transacción abierta; conexión 1 intenta insertar un gasto en ese período | el insert **espera**; cuando la conexión 2 confirma, el insert falla con "Período cerrado" |

## 6. Pruebas end-to-end (navegador)
| ID | Flujo | Esperado |
|---|---|---|
| E-01 | Login → ingresar sueldo 1.200.000 → 3 gastos → pago de tarjeta 150.000 → inversión 100.000 + APV 50.000 | la pantalla muestra el disponible correcto |
| E-02 | Ingresar un monto inválido | mensaje de error, no se guarda |
| E-03 | Gastos que dejan el disponible negativo | se ve en rojo con el faltante |
| E-04 | Gráfico por categoría | las partes suman el total |
| E-05 | Sin login, entrar a `/gastos` | redirige al login |
| E-06 | Entrar a un mes cerrado en el navegador | no aparecen editar ni borrar; sí aparece "Reabrir período" |
| E-07 | Período de prueba cerrado → "Reabrir período" → confirmar → editar un gasto → "Cerrar período" | el cambio se ve en los totales y el mes vuelve a solo lectura (sin editar ni borrar) |
| E-08 | "Reabrir período" → **cancelar** la confirmación | el mes sigue cerrado; nada cambia |
| E-09 | Abrir directo la URL de edición de un gasto de un mes cerrado y guardar | mensaje "Período cerrado"; el gasto no cambia |
| E-10 | Sin sesión, clic en "Entrar con Google" | el navegador va a la URL de autorización de Supabase con `provider=google` (no se completa el login) |
| E-11 | Después del merge, en producción: intentar login con email y contraseña de un usuario inventado | rechazado porque el proveedor está desactivado (no por "usuario no existe") |
| E-12 | Pantalla de 375 px: abrir el menú, ir a Gastos; volver a abrirlo y cerrarlo con Esc | el panel se abre con foco dentro, navega y se cierra; tras Esc el foco vuelve al botón de menú y `aria-expanded` es `false` |
| E-13 | Formulario de Vivienda con los montos de U-80 → ir a Inicio y a Reportes | Vivienda $380.000 en el total gastado; en el gráfico, Vivienda se abre y muestra los 4 ítems |

## 7. Pruebas de los logs (ver 03-logs-y-errores.md)
| ID | Caso | Esperado |
|---|---|---|
| L-01 | Guardar un gasto válido | log `gasto.creado` con `requestId`, sin el monto |
| L-02 | Error de validación | log `warn` con el campo que falló, sin el valor |
| L-03 | Error inesperado en el servidor | log `error` + evento enviado al seguimiento de errores |
| L-04 | Ningún log contiene montos, nombres ni correos | prueba que revisa la salida de los logs |
| L-05 | Reabrir y volver a cerrar un período | logs `periodo.reabierto` y `periodo.cerrado` con `requestId`, sin montos |
| L-06 | Intento de modificar un período cerrado | log `periodo.edicion_bloqueada` (`warn`) con `requestId`, sin montos |

## 8. Matriz de trazabilidad (qué prueba cubre qué)
| Requerimiento | Pruebas |
|---|---|
| RN-01, HU-01 | U-01 a U-08 |
| RN-02, HU-02 | U-10 a U-13, U-25 |
| RN-04, HU-10 | U-20 a U-24, U-26 a U-29, U-35, I-06, I-39, I-40 |
| RN-05, RN-11, HU-03 | U-30 a U-37, E-01, E-03 |
| RN-07 | U-13, U-24, U-25, U-34 |
| RN-08 | I-01 a I-07, I-23 a I-25, E-05 |
| Login con Google y ambientes (P-14) | E-05, E-10, E-11 |
| Navegación (menú móvil y tablet) | E-12 |
| RN-09, HU-09 | U-40 a U-43, I-28, I-29, E-01 |
| RN-06, RN-10, HU-05, HU-07, HU-08 | U-50 a U-59, U-63 a U-66, U-80, U-81, E-04, E-13 |
| Idempotencia y RLS en escrituras | I-10 a I-12 |
| Duplicados por concurrencia (dos pestañas, reintentos) | I-26 a I-29 |
| Abrir período después de meses sin uso (P-18) | I-35 a I-37 |
| Edición simultánea (P-19) | I-38 |
| Catálogo de categorías (P-20) | U-09 |
| Transacciones (HU-04, HU-09) | T-01 a T-03 |
| HU-04 | U-60 a U-62, U-67, U-68 |
| HU-11 · Vivienda | U-60, U-80 a U-82, I-30 a I-34, T-07, E-13 |
| HU-06 | U-70 a U-73 |
| RN-12 · bloqueo de un período cerrado | U-14, U-15, U-18, U-19, I-13, I-14, I-17 a I-21, T-05, T-06, E-06, E-09, L-06 |
| RN-12 · reabrir y volver a cerrar | U-16, U-17, I-15, I-16, I-22, T-04, E-07, E-08, L-05 |
| Logs | L-01 a L-06 |

**Regla:** si se agrega una RN o una HU, se agrega su fila aquí y sus pruebas en el mismo PR.

## 9. Cuándo corre cada cosa
| Momento | Qué corre | Si falla |
|---|---|---|
| Al guardar (local) | Unitarias del archivo tocado | lo veo al instante |
| En cada PR | Lint, tipos, unitarias, integración, cobertura, build y E2E contra el stack local del CI | el PR queda bloqueado |
| En cada PR (manual) | Revisión en el preview de Vercel (o en local si el PR trae migración, P-25) | no se hace merge |
| Después del merge | Prueba rápida en producción (E-05, E-11 y que la página carga) | rollback en Vercel |

## 10. Definición de "terminado" para cada funcionalidad
- [ ] Casos escritos en este plan **antes** del código
- [ ] Pruebas en verde en CI
- [ ] Cobertura de `lib/finanzas/` ≥ 75 %
- [ ] Logs del flujo según `03-logs-y-errores.md`
- [ ] Revisado en el preview (o en local si trae migración)
