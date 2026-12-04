---
proyecto: giovanni-finance
version: 2.0.0
documento: Plan de pruebas
actualizado: 2026-12-02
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
| **End-to-end (E2E)** | El flujo completo en el navegador | Playwright | Pocas (~10 %) | Cada PR, contra el preview |

**Cobertura mínima:** 75 % en `lib/finanzas/` (la lógica de cálculo). El CI falla si baja.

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
| U-20 | Noviembre 2026: 124.777 | se resta del período que empieza el **30-11-2026**; corte 19-11-2026; vence 05-12-2026 |
| U-21 | Enero 2027: 90.000 | se resta del período que empieza el **vie 29-01-2027** (el 30 cae sábado) |
| U-22 | Mes sin registro | vale 0 y `pendienteDeIngresar = true` |
| U-23 | Ingreso −5.000 | error de validación |
| U-24 | Ingreso 124.777,5 | error: solo enteros (RN-07) |
| U-26 | Ingreso 0 | se acepta (mes sin deuda) |
| U-27 | Ya existe noviembre e ingreso otro monto para noviembre | se **edita** el registro; nunca hay dos para el mismo mes |
| U-28 | Historial con octubre, noviembre y diciembre | lista ordenada del más reciente al más antiguo, un hito por mes |

### RN-02 · Asignación de un gasto al período · `periodoDeGasto(fechaHora)`
| ID | Caso | Esperado |
|---|---|---|
| U-25 | Gasto el **29-12-2026 23:30 hora Chile** (en UTC ya es 30-12) | período 30-11-2026 → 29-12-2026 ⚠️ prueba de zona horaria |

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
| U-53 | Gas: período anterior 0 | "sin dato", sin alerta |
| U-54 | Netflix sube de precio | sin alerta de alza (Streaming, no consumo) |
| U-55 | Internet sube 30 % | sin alerta (conectividad, no consumo) |
| U-56 | Total de Servicios = consumo + conectividad | suma exacta |
| U-57 | Suma de categorías del período = total gastado | suma exacta (HU-05) |
| U-58 | Total fijo y % sobre sueldo: fijos 600.000, sueldo 1.200.000 | 50 % (HU-08) |
| U-59 | Total de Streaming del período | aparece por separado (HU-08) |
| U-63 | Comida de Lucy 40.000 + veterinario 25.000 + peluquería 0 | grupo Lucy = 65.000 y suma dentro del total de Comida |
| U-64 | Un mes con peluquería 18.000 | grupo Lucy la incluye; el mes sin peluquería no muestra error |

### HU-04 · Fijos precargados · `precargarFijos(periodoAnterior)`
| ID | Caso | Esperado |
|---|---|---|
| U-60 | Período anterior con arriendo, luz y Netflix | se crean 3 gastos "por confirmar" con el monto anterior |
| U-61 | Un gasto variable (supermercado) | no se precarga |
| U-62 | Fijo "por confirmar" | cuenta en el disponible con su monto sugerido |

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
| I-06 | Lo mismo de I-02 a I-05 en `periodos`, `pagos_tarjeta`, `ahorros` y `categorias` | igual: RLS en **todas** las tablas |
| I-07 | Toda tabla del esquema tiene RLS activado | la prueba recorre las tablas y falla si una no lo tiene |
| I-08 | Editar un gasto no borra ni cambia los demás | los otros gastos quedan iguales (el bug del simulacro P2) |
| I-09 | Borrar un período | pide confirmación; no borra períodos de otros |
| I-10 | Mismo formulario enviado 2 veces con la **misma** clave de idempotencia | se guarda **1** gasto |
| I-11 | Dos formularios distintos (claves distintas) con el mismo monto | se guardan **2** gastos (no son duplicados) |
| I-12 | `usuario_b` edita un gasto de A | 0 filas afectadas → la app responde "no encontrado", no "guardado" |

### Transacciones
| ID | Caso | Esperado |
|---|---|---|
| T-01 | Abrir período + precargar fijos, y la precarga falla a la mitad | **no** queda ni el período ni ningún fijo (todo o nada) |
| T-02 | Registrar ahorro inversión 100.000 + APV −50.000 | Zod lo rechaza antes de la BD; no se guarda nada |
| T-03 | Abrir período + precargar fijos sin errores | período y fijos guardados juntos |

## 6. Pruebas end-to-end (navegador)
| ID | Flujo | Esperado |
|---|---|---|
| E-01 | Login → ingresar sueldo 1.200.000 → 3 gastos → pago de tarjeta 150.000 → inversión 100.000 + APV 50.000 | la pantalla muestra el disponible correcto |
| E-02 | Ingresar un monto inválido | mensaje de error, no se guarda |
| E-03 | Gastos que dejan el disponible negativo | se ve en rojo con el faltante |
| E-04 | Gráfico por categoría | las partes suman el total |
| E-05 | Sin login, entrar a `/gastos` | redirige al login |

## 7. Pruebas de los logs (ver 03-logs-y-errores.md)
| ID | Caso | Esperado |
|---|---|---|
| L-01 | Guardar un gasto válido | log `gasto.creado` con `requestId`, sin el monto |
| L-02 | Error de validación | log `warn` con el campo que falló, sin el valor |
| L-03 | Error inesperado en el servidor | log `error` + evento enviado al seguimiento de errores |
| L-04 | Ningún log contiene montos, nombres ni correos | prueba que revisa la salida de los logs |

## 8. Matriz de trazabilidad (qué prueba cubre qué)
| Requerimiento | Pruebas |
|---|---|
| RN-01, HU-01 | U-01 a U-07 |
| RN-02, HU-02 | U-10 a U-13, U-25 |
| RN-04, HU-10 | U-20 a U-24, U-26 a U-28, U-35, I-06 |
| RN-05, RN-11, HU-03 | U-30 a U-36, E-01, E-03 |
| RN-07 | U-13, U-24, U-25, U-34 |
| RN-08 | I-01 a I-07, E-05 |
| RN-09, HU-09 | U-40 a U-43, E-01 |
| RN-06, RN-10, HU-05, HU-07, HU-08 | U-50 a U-59, U-63, U-64, E-04 |
| Idempotencia y RLS en escrituras | I-10 a I-12 |
| Transacciones (HU-04, HU-09) | T-01 a T-03 |
| HU-04 | U-60 a U-62 |
| HU-06 | U-70 a U-73 |
| Logs | L-01 a L-04 |

**Regla:** si se agrega una RN o una HU, se agrega su fila aquí y sus pruebas en el mismo PR.

## 9. Cuándo corre cada cosa
| Momento | Qué corre | Si falla |
|---|---|---|
| Al guardar (local) | Unitarias del archivo tocado | lo veo al instante |
| En cada PR | Lint, tipos, unitarias, integración, cobertura, build, E2E contra el preview | el PR queda bloqueado |
| Después del merge | Prueba rápida en producción (E-05 y que la página carga) | rollback en Vercel |

## 10. Definición de "terminado" para cada funcionalidad
- [ ] Casos escritos en este plan **antes** del código
- [ ] Pruebas en verde en CI
- [ ] Cobertura de `lib/finanzas/` ≥ 75 %
- [ ] Logs del flujo según `03-logs-y-errores.md`
- [ ] Revisado en el preview
