---
proyecto: giovanni-finance
version: 2.0.0
documento: Requerimientos
estado: validado
actualizado: 2026-12-03
---

# Giovanni Finance v2 · Requerimientos

## 1. El problema en una frase
Quiero saber **antes de que llegue mi sueldo** cuánto me va a quedar en el bolsillo, cuánto voy a ahorrar y en qué se me fue la plata, para no tener sorpresas el día de pago.

## 2. Usuario
- **Hoy:** yo (un solo usuario).
- **Diseño:** preparado para varios usuarios. Cada uno ve solo sus datos (ver RN-08).

> **Privacidad:** los montos reales (sueldo, gastos) se ingresan en la app y viven en la base de datos. En este documento, las skills y los tests solo se usan **montos de ejemplo**.

## 3. Reglas de negocio

| Código | Regla | Estado |
|---|---|---|
| RN-01 | El sueldo llega el **día 30** de cada mes. En **febrero**, el **último día del mes** (28 o 29). Si ese día cae **sábado, domingo o feriado**, llega el **día hábil anterior**. | Validado |
| RN-02 | El **período financiero** va de un día de pago al día anterior al siguiente pago (ej.: 30 nov → 29 dic). Todos los reportes "por mes" usan el período, no el mes calendario. | Validado |
| RN-03 | Desde el **día 24** ya conozco el monto de casi todos los servicios y del arriendo. | Validado |
| RN-04 | **Tarjeta de crédito: un monto por mes.** Cada mes tiene **un solo registro** con el monto a pagar, sin desglose, identificado por el mes del corte (ej.: *Noviembre: $124.777*). El corte es el **día 19** y el pago vence el **día 5 del mes siguiente**. El monto **se resta del sueldo que llega ese mismo mes** (es decir, del período que empieza ese día de pago). Cada registro queda como un **hito mensual** para ver el historial. La app no calcula ciclos ni compras pendientes, y las compras con tarjeta **no** se ingresan una por una como gastos (se contarían dos veces). | Validado 2026-12-02 |
| RN-05 | **Disponible proyectado** = sueldo − gastos del período − pago de tarjeta − ahorro del período (inversión + APV). | Validado |
| RN-06 | Un gasto es **fijo** si se repite todos los períodos (arriendo, servicios, streaming) y **variable** si no (comida, salidas). | Validado |
| RN-07 | Montos en **pesos chilenos, enteros** (sin decimales). Fechas en **hora de Chile** (America/Santiago). | Validado |
| RN-08 | Cada registro pertenece a un usuario; nadie ve ni edita registros ajenos (RLS en la base de datos). | Validado |
| RN-09 | El **ahorro es abierto**: cada período decido cuánto ahorro. Ese monto se reparte en **dos destinos**: **Inversión** (broker, hoy Racional) y **APV** (fondo para la vejez, hoy Fintual). Cada destino puede ser $0. | Validado |
| RN-10 | La alerta por alza (HU-07) aplica a los **servicios de consumo** (luz, agua fría, agua caliente, gas) cuando suben **más de un 20 %** vs el período anterior. | Validado (20 % por defecto) |
| RN-11 | **Capacidad de ahorro** = sueldo − gastos del período − pago de tarjeta. Es lo máximo que podría ahorrar este mes, antes de decidir cuánto ahorro. | Validado 2026-12-03 |

## 4. Categorías
| Categoría | Grupo | Ítems | Tipo habitual |
|---|---|---|---|
| Vivienda | — | Arriendo, gastos comunes | Fijo |
| Servicios | Consumo | Luz, agua fría, agua caliente, gas | Fijo, monto variable |
| Servicios | Conectividad | Internet, celular | Fijo |
| Streaming | — | Netflix, HBO, YouTube Premium, Google One, Uber One | Fijo |
| Comida | Personal | Supermercado, delivery, almuerzos | Variable |
| Comida | Lucy | Comida de Lucy, veterinario, peluquería (solo los meses que toca) | Variable |
| Tarjeta de crédito | — | Monto a pagar del estado de cuenta (ver RN-04) | Un registro manual por mes |
| Ahorro | — | Inversión, APV (ver RN-09) | Abierto por período |

## 5. Historias de usuario y criterios de aceptación

### HU-01 · Registrar mi sueldo del período
Como usuario, quiero ingresar mi sueldo del período para que la app calcule todo a partir de él.
- **Dado** que el período es 30 nov → 29 dic, **cuando** ingreso $1.200.000, **entonces** queda como ingreso de ese período.
- Si edito el sueldo, todos los cálculos del período se actualizan.
- La app calcula sola las fechas del período según RN-01 (incluido febrero y fines de semana).

### HU-02 · Ingresar gastos por formulario
Como usuario, quiero ingresar cada gasto (monto, categoría, ítem, fecha, fijo/variable) para descontarlo del sueldo.
- El monto debe ser entero mayor que 0; si no, se muestra un error y no se guarda.
- Puedo editar y eliminar un gasto; el disponible se recalcula al instante.
- El gasto se asigna al período según su fecha (RN-02).

### HU-03 · Ver la proyección antes del sueldo
Como usuario, quiero ver antes del día de pago cuánto me quedará, para llegar sin sorpresas.
- La pantalla principal muestra: **sueldo**, **total gastado**, **pago de tarjeta**, **capacidad de ahorro** (RN-11), **ahorro (inversión + APV)** y **disponible proyectado** (RN-05).
- **Ejemplo de capacidad:** sueldo $1.200.000; gastos $700.000; tarjeta $150.000 → podría ahorrar hasta **$350.000**.
- **Ejemplo:** sueldo $1.200.000; gastos $700.000; pago de tarjeta $150.000; inversión $100.000; APV $50.000 → disponible **$200.000**.
- Si el disponible es negativo, se muestra en rojo con el monto faltante.

### HU-04 · Cargar los fijos rápido desde el día 24
Como usuario, quiero que mis gastos fijos del período anterior aparezcan precargados para solo actualizar los montos.
- Al abrir un período nuevo, se crean los fijos del anterior con estado "por confirmar" y su monto anterior como sugerencia.
- Un fijo "por confirmar" cuenta en la proyección con su monto sugerido y se marca distinto.

### HU-05 · Gasto por categoría en el período
Como usuario, quiero ver cuánto gasté en cada categoría para saber dónde se va la plata.
- Gráfico por categoría con monto y %; la suma de las partes es igual al total gastado.
- Dentro de Servicios puedo ver el detalle por grupo (consumo, conectividad).
- Dentro de Comida puedo ver aparte el grupo **Lucy** (comida de Lucy, veterinario, peluquería).

### HU-06 · Comparar entre períodos
Como usuario, quiero comparar mis gastos período a período para saber cuándo gasté más y cuándo ahorré más.
- Gráfico de los últimos 6 períodos: total gastado y ahorro.
- Indica el período con **mayor** y **menor** gasto.
- Por ítem, muestra la variación vs el período anterior: "Luz: +25 % ($20.000 → $25.000)". Si el anterior es 0: "sin dato".

### HU-07 · Control de servicios de consumo
Como usuario, quiero seguir luz, agua fría, agua caliente y gas por separado para detectar alzas.
- Gráfico de línea por servicio en los últimos 6 períodos.
- Alerta si un servicio de consumo sube más de un 20 % vs el período anterior (RN-10).

### HU-08 · Costos fijos del período
Como usuario, quiero ver el total de mis costos fijos para saber mi piso de gasto.
- Muestra el total fijo del período y su % sobre el sueldo.
- Muestra aparte el total de **Streaming**, para detectar suscripciones que podría cortar.

### HU-09 · Registrar mi ahorro por destino
Como usuario, quiero indicar cuánto ahorro este período y cuánto va a inversión y cuánto a APV.
- **Dado** un ahorro de $150.000, **cuando** asigno $100.000 a inversión y $50.000 a APV, **entonces** el ahorro del período es $150.000 y el disponible baja en ese monto.
- Cada destino acepta $0; no se aceptan montos negativos.
- En HU-06 puedo ver cuánto he enviado a cada destino en los últimos 6 períodos.

### HU-10 · Registrar la tarjeta del mes
Como usuario, quiero ingresar a mano el monto a pagar de mi tarjeta de cada mes (el banco lo informa después del corte del 19), para que se reste de mi sueldo y quede como hito del mes.
- **Dado** el mes de noviembre 2026, **cuando** ingreso $124.777, **entonces** se resta del sueldo del 30-11-2026 (período 30-11 → 29-12) y queda registrado como *Noviembre 2026: $124.777*.
- La pantalla muestra el corte (19 de ese mes) y el vencimiento (5 del mes siguiente).
- Un solo registro por mes; si ya existe, se edita en vez de crear otro.
- El monto es un entero ≥ 0. Si el mes no tiene registro, vale $0 y la pantalla muestra "Tarjeta de <mes>: pendiente de ingresar".
- Puedo ver el historial de los últimos 12 meses como lista y gráfico de barras.

## 6. Alcance
**v1 (lo que construyo primero):** HU-01, HU-02, HU-03, HU-05, HU-09, HU-10 y login con Google + RLS.
**v1.1:** HU-04 (fijos precargados) y HU-08.
**v2:** HU-06, HU-07 (comparativos y alertas de servicios).
**Fuera de alcance por ahora:** cuotas de tarjeta, varias monedas, conexión con el banco o con el broker/APV, app móvil.

## 7. Modelo de datos (borrador)
```
periodos       (id, user_id, inicio, fin, sueldo)
pagos_tarjeta  (id, user_id, mes, monto)   -- mes = primer día del mes del corte; único por (user_id, mes)
gastos     (id, user_id, periodo_id, fecha, monto, categoria, grupo, item, tipo [fijo|variable], estado [confirmado|por_confirmar], idempotency_key, created_at)
ahorros    (id, user_id, periodo_id, destino [inversion|apv], monto)
categorias (id, user_id, nombre, grupo)
```
Todas las tablas con `user_id`, RLS activado y política `user_id = auth.uid()`. Índice en `user_id`.

## 8. Requisitos no funcionales
- Stack: Next.js + Supabase + Vercel.
- Toda la lógica de cálculo (RN-01, RN-02, RN-05, RN-09, RN-10) en **funciones puras con tests**, separadas de la pantalla.
- Pipeline: PR obligatorio, CI con lint + tipos + tests + build (ver nota *04 · Pipeline de ensayo*).
- Cobertura de tests ≥ 75 % en la lógica de cálculo (meta del roadmap). Detalle en `02-plan-de-pruebas.md`.
- **Cada capa protege algo distinto** (ver tabla):

  | Protección | Qué evita |
  |---|---|
  | `isPending` en el botón | Doble clic del usuario |
  | Zod dentro del server action | Datos con forma incorrecta |
  | Sesión + RLS | Leer o tocar datos ajenos |
  | Clave de idempotencia + `unique` en la BD | Doble envío del mismo formulario (red, reintento, dos pestañas) |
  | Transacción (función SQL vía `rpc`) | Operaciones de varias escrituras que quedan a medias |

- **Transacciones solo donde hay varias escrituras:** abrir período + precargar fijos (HU-04) y registrar ahorro en inversión + APV (HU-09). Una escritura de una sola fila (crear un gasto) ya es atómica en Postgres y no necesita transacción.
- **Idempotencia:** cada formulario genera una clave única **al abrirse** (no al enviar) y la envía en un campo oculto. La tabla tiene `unique (user_id, idempotency_key)`: si llega dos veces, se guarda una sola.
- Logs estructurados y seguimiento de errores, sin montos ni datos personales en los logs. Detalle en `03-logs-y-errores.md`.

## 9. Decisiones tomadas (2026-12-02)
| # | Pregunta | Decisión |
|---|---|---|
| P-01 | ¿Cómo se define el "mes"? | De pago a pago; fin de semana o feriado → día hábil anterior; febrero → último día |
| P-02 | ¿Cómo se maneja la tarjeta? | Un monto manual por mes (corte el 19, vence el 5 del mes siguiente). Se resta del sueldo de ese mismo mes y queda como hito mensual. Sin desglose ni cálculo de ciclos |
| P-03 | ¿Qué entra en Servicios? | Consumo (luz, agua fría, agua caliente, gas) y conectividad (internet, celular). **Streaming** es categoría propia (2026-12-03). **Lucy** (comida, veterinario, peluquería) es un grupo dentro de Comida |
| P-04 | ¿Umbral de alerta por alza? | 20 %, solo servicios de consumo |
| P-05 | ¿Cómo se define el ahorro? | Abierto por período, repartido en Inversión y APV |
