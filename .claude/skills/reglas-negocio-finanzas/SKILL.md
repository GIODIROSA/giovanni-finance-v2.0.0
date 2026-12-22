---
name: reglas-negocio-finanzas
description: Reglas de negocio de Giovanni Finance (día de pago, períodos, pago de tarjeta manual, disponible, ahorro, alertas de servicios). Úsala siempre que escribas o cambies lógica en lib/finanzas/ o cálculos de montos y fechas.
---

# Reglas de negocio · Giovanni Finance

Fuente oficial: `docs/01-requerimientos.md`. Si algo aquí contradice ese documento, manda el documento y avisa.

## Principios
- Todo en `lib/finanzas/`, funciones **puras** (sin BD, sin fecha "de hoy" escondida: la fecha entra como parámetro).
- Montos: `number` entero en CLP. Rechaza decimales y negativos con error de validación.
- Fechas: siempre interpretadas en **America/Santiago**. Nunca uses el día UTC para decidir mes o período.

## RN-01 · Día de pago · `fechaDePago(anio, mes, feriados)`
- Día 30; en febrero, el último día (28/29).
- Si cae sábado, domingo o feriado → día hábil anterior (repetir hasta caer en día hábil).
- Los feriados entran como parámetro (lista de fechas). No los hardcodees dentro de `fechaDePago`.
- En la app, la lista sale de `lib/finanzas/feriados-cl.ts` (2026 a 2028, sin API externa; se revisa cada año, P-17). Las pruebas de RN-01 usan un feriado de prueba.
- Casos: U-01 a U-07 (ej.: ene 2027 → vie 29-01-2027; feb 2027 → vie 26-02-2027; feb 2028 → mar 29-02-2028).

## RN-02 · Período · `periodoDe(fecha)`
- Desde un día de pago hasta el día anterior al siguiente día de pago.
- Ej.: 30-12-2026 → 28-01-2027 (el siguiente pago es el vie 29-01-2027).
- Casos: U-10 a U-13.

## RN-04 · Tarjeta por mes · `tarjetaDelMes(anio, mes)`, `periodoQueDescuentaTarjeta(anio, mes)`
- Tabla `pagos_tarjeta`: **un registro por mes**, monto total sin desglose, ingresado a mano (ej.: noviembre 2026 = 130.000).
- Corte: día 19 del mes. Vencimiento: día 5 del mes siguiente (solo informativos, no se calculan ciclos).
- El monto se resta del **sueldo de ese mismo mes**: período que empieza en `fechaDePago(anio, mes)`.
  - Nov 2026 → período que empieza 30-11-2026. Ene 2027 → período que empieza vie 29-01-2027.
- Entero ≥ 0. Mes sin registro: vale 0 y `pendienteDeIngresar = true`.
- Si el mes ya tiene registro, se edita (upsert por `user_id, mes`).
- Las compras con tarjeta **no** se registran como gastos individuales (se contarían dos veces).
- La tarjeta **sí** suma en el total gastado del mes y aparece como categoría en el gráfico (HU-03, HU-05): `totalGastado = suma(gastos) + pagoTarjeta`. Nunca se crea como fila en `gastos`.
- Casos: U-20 a U-24, U-26 a U-29.

## Asignación de un gasto al período (RN-02)
- Un gasto va al período de su fecha, en hora Chile.
- ⚠️ Caso trampa U-25: gasto el 29-12-2026 23:30 hora Chile (ya es 30-12 en UTC) → período 30-11 → 29-12.

## RN-05 · Disponible · `disponibleProyectado(sueldo, gastos[], pagoTarjeta, ahorro)`
- `sueldo − suma(gastos del período, incluidos los "por confirmar") − pagoTarjeta − ahorro.total`
- Si el resultado es < 0 → `enRojo: true` y `faltante: |resultado|`.
- Si `sueldo` es `null` (pendiente, P-22) → devuelve `pendiente` en vez de un número; lo mismo `capacidadDeAhorro`. Nunca tratarlo como 0.
- Casos: U-30 a U-35, U-37.

## RN-11 · Capacidad de ahorro · `capacidadDeAhorro(sueldo, gastos[], pagoTarjeta)`
- `sueldo − suma(gastos) − pagoTarjeta`. Ej.: 1.200.000 − 700.000 − 150.000 = 350.000. Caso U-36.

## RN-06 · Fijo vs variable
- Fijo: monto igual cada período (conectividad y suscripciones), pero **editable** si un período sube el precio (HU-04, U-68). Variable: el monto cambia (vivienda, servicios de consumo, comida, salidas).
- Vivienda (arriendo, GC arriendo, bodega, GC bodega) es **variable**: se reajusta cada 3 meses según la UF y se ingresa a mano cada período (P-06). No se precarga en HU-04.

## HU-11 · Vivienda · `totalVivienda(gastos[])` y `desgloseVivienda(gastos[])`
- Ítems: arriendo, GC arriendo, bodega, GC bodega. Variable, sin precarga (P-06). Se ingresa solo por su formulario, no por el de gastos (HU-02).
- Total = suma de los ítems registrados. Ítem sin registro = no aparece en el desglose (no es error).
- Ej.: 300.000 + 50.000 + 20.000 + 10.000 = 380.000. Casos: U-80 a U-82.

## RN-09 · Ahorro · `ahorroDelPeriodo(inversion, apv)`
- Monto abierto por período, dos destinos: `inversion` y `apv`. Cada uno ≥ 0. Total = suma.
- **Un monto por destino por período:** guardar de nuevo reemplaza, no suma (P-13).
- Casos: U-40 a U-43; en BD, I-28 e I-29.

## RN-10 · Alerta por alza de servicios · `alertaAlza(anterior, actual, grupo)`
- Solo grupo **consumo** (luz, agua fría, agua caliente). Sin gas (P-03).
- Alerta si el alza es **mayor** a 20 % (20 % exacto no alerta).
- Si el anterior es 0 → "sin dato", sin alerta.
- Conectividad y Suscripciones nunca disparan esta alerta.
- Casos: U-50 a U-55.

## RN-12 · Período cerrado · `puedeEditar(periodo)`
- Un período se cierra al abrirse el siguiente (en la misma transacción que abre el nuevo).
- Cerrado = solo lectura para sueldo, gastos, tarjeta (la que descuenta en ese período) y ahorro.
- Mover un gasto **hacia** o **desde** un período cerrado (cambiando su fecha) también se rechaza.
- "Reabrir período" pide confirmación; después se puede editar y se vuelve a cerrar.
- La pantalla oculta los botones, pero eso es comodidad: la regla la imponen el server action y la BD (ver `modelo-datos-y-rls`).
- Casos: U-14 a U-19 (unitarias); I-13 a I-22, T-04 a T-06, E-06 a E-09, L-05, L-06 (resto).

## Categorías (RN-06)
Catálogo fijo en `lib/finanzas/categorias.ts` (P-20); no hay tabla de categorías. Un gasto con categoría o ítem fuera del catálogo es un error de validación (U-09).

| Categoría | Grupo | Ítems |
|---|---|---|
| Vivienda | — | Arriendo, GC arriendo, bodega, GC bodega |
| Servicios | consumo | Luz, agua fría, agua caliente |
| Servicios | conectividad | Internet (Entel), celular (WOM) |
| Suscripciones | — | Netflix, HBO Max, YouTube Premium, Google One, Uber One |
| Comida | personal | Supermercado, delivery, almuerzos |
| Comida | lucy | Comida de Lucy, veterinario, peluquería (variables; muchos meses $0 = sin registro) |
| Tarjeta de crédito | — | Monto a pagar del mes (variable; registro manual mensual en `pagos_tarjeta`, RN-04; nunca en `gastos`) |
| Ahorro | — | Inversión, APV |

## Si falta una regla
No la inventes. Escribe la duda y pregunta. Una regla nueva se agrega primero en `docs/01-requerimientos.md`, después aquí y después en el plan de pruebas.
