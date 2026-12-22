---
proyecto: giovanni-finance
version: 2.0.0
documento: Requerimientos
estado: validado
actualizado: 2026-12-22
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
| RN-01 | El sueldo llega el **día 30** de cada mes. En **febrero**, el **último día del mes** (28 o 29). Si ese día cae **sábado, domingo o feriado**, llega el **día hábil anterior**. Los feriados de Chile salen de una lista en el código (P-17). | Validado |
| RN-02 | El **período financiero** va de un día de pago al día anterior al siguiente pago (ej.: 30 nov → 29 dic). Todos los reportes "por mes" usan el período, no el mes calendario. | Validado |
| RN-03 | Desde el **día 24** ya conozco el monto de casi todos los servicios y del arriendo. | Validado |
| RN-04 | **Tarjeta de crédito: un monto por mes.** Cada mes tiene **un solo registro** con el monto a pagar, sin desglose, identificado por el mes del corte (ej.: *Noviembre: $130.000*). El corte es el **día 19** y el pago vence el **día 5 del mes siguiente**. El monto **se resta del sueldo que llega ese mismo mes** (es decir, del período que empieza ese día de pago). Cada registro queda como un **hito mensual** para ver el historial. La app no calcula ciclos ni compras pendientes, y las compras con tarjeta **no** se ingresan una por una como gastos (se contarían dos veces). | Validado 2026-12-02 |
| RN-05 | **Disponible proyectado** = sueldo − gastos del período − pago de tarjeta − ahorro del período (inversión + APV). | Validado |
| RN-06 | Un gasto es **fijo** si su monto se repite igual todos los períodos (conectividad, suscripciones) y **variable** si cambia (vivienda, servicios de consumo, comida, salidas). **Vivienda** es variable porque se reajusta cada 3 meses según la UF: se ingresa a mano cada período (ver P-06). Un fijo también se puede editar si un período sube el precio. | Actualizado 2026-12-15 |
| RN-07 | Montos en **pesos chilenos, enteros** (sin decimales). Fechas en **hora de Chile** (America/Santiago). | Validado |
| RN-08 | Cada registro pertenece a un usuario; nadie ve ni edita registros ajenos (RLS en la base de datos). | Validado |
| RN-09 | El **ahorro es abierto**: cada período decido cuánto ahorro. Ese monto se reparte en **dos destinos**: **Inversión** (broker, hoy Racional) y **APV** (fondo para la vejez, hoy Fintual). Cada destino puede ser $0. Es **un monto por destino por período**: si lo vuelvo a guardar, se reemplaza (no se suma ni se duplica). | Actualizado 2026-12-15 |
| RN-10 | La alerta por alza (HU-07) aplica a los **servicios de consumo** (luz, agua fría, agua caliente) cuando suben **más de un 20 %** vs el período anterior. | Actualizado 2026-12-15 (sin gas) |
| RN-11 | **Capacidad de ahorro** = sueldo − gastos del período − pago de tarjeta. Es lo máximo que podría ahorrar este mes, antes de decidir cuánto ahorro. | Validado 2026-12-03 |
| RN-12 | **Período cerrado.** Un período se cierra cuando se abre el siguiente (llega el siguiente sueldo). Cerrado = solo lectura: no se agregan, editan ni borran sueldo, gastos, tarjeta ni ahorro de ese período. Para corregir un error se usa **"Reabrir período"** (con confirmación), se corrige y se vuelve a cerrar. El bloqueo se valida en el servidor y en la base de datos, no solo en la pantalla. | Validado 2026-12-07 |

## 4. Categorías
| Categoría | Grupo | Ítems | Tipo habitual |
|---|---|---|---|
| Vivienda | — | Arriendo, GC arriendo, bodega, GC bodega (GC = gastos comunes) | Variable: se ingresa a mano cada período con su formulario propio (HU-11); se reajusta cada 3 meses según la UF (P-06) |
| Servicios | Consumo | Luz, agua fría, agua caliente | Variable |
| Servicios | Conectividad | Internet (Entel), celular (WOM) | Fijo |
| Suscripciones | — | Netflix, HBO Max, YouTube Premium, Google One, Uber One | Fijo |
| Comida | Personal | Supermercado, delivery, almuerzos | Variable |
| Comida | Lucy | Comida de Lucy, veterinario, peluquería (solo los meses que toca) | Variable: muchos meses vale $0 (sin registro). La comida se compra aprox. cada 2 meses |
| Tarjeta de crédito | — | Monto a pagar del estado de cuenta (ver RN-04) | Variable: un registro manual por mes, en su propia tabla (no es un gasto) |
| Ahorro | — | Inversión, APV (ver RN-09) | Abierto por período |

## 5. Historias de usuario y criterios de aceptación

### HU-01 · Registrar mi sueldo del período
Como usuario, quiero ingresar mi sueldo del período para que la app calcule todo a partir de él.
- **Dado** que el período es 30 nov → 29 dic, **cuando** ingreso $1.200.000, **entonces** queda como ingreso de ese período.
- Si edito el sueldo, todos los cálculos del período se actualizan.
- La app calcula sola las fechas del período según RN-01 (incluido febrero y fines de semana).
- Un período nuevo nace con el sueldo **vacío**: la pantalla muestra "Sueldo pendiente de ingresar" y, mientras tanto, el disponible y la capacidad de ahorro aparecen como **pendientes** en vez de un número negativo (P-22).

### HU-02 · Ingresar gastos por formulario
Como usuario, quiero ingresar cada gasto (monto, categoría, ítem, fecha, fijo/variable) para descontarlo del sueldo.
- El monto debe ser entero mayor que 0; si no, se muestra un error y no se guarda.
- Puedo editar y eliminar un gasto; el disponible se recalcula al instante.
- El gasto se asigna al período según su fecha (RN-02).
- Vivienda no se ingresa aquí: tiene su formulario propio (HU-11).

### HU-03 · Ver la proyección antes del sueldo
Como usuario, quiero ver antes del día de pago cuánto me quedará, para llegar sin sorpresas.
- La pantalla principal muestra: **sueldo**, **total gastado**, **pago de tarjeta**, **capacidad de ahorro** (RN-11), **ahorro (inversión + APV)** y **disponible proyectado** (RN-05).
- **Total gastado = gastos del período + pago de tarjeta.** La tarjeta es un gasto mensual más; también se muestra en su propia línea para ver el detalle.
- **Ejemplo de capacidad:** sueldo $1.200.000; gastos $700.000; tarjeta $150.000 → podría ahorrar hasta **$350.000**.
- **Ejemplo:** sueldo $1.200.000; gastos $700.000; pago de tarjeta $150.000; inversión $100.000; APV $50.000 → disponible **$200.000**.
- Si el disponible es negativo, se muestra en rojo con el monto faltante.

### HU-04 · Cargar los fijos rápido desde el día 24
Como usuario, quiero que mis gastos fijos del período anterior aparezcan precargados para solo actualizar los montos.
- Al abrir un período nuevo, se crean los fijos del anterior con estado "por confirmar" y su monto anterior como sugerencia.
- Un fijo "por confirmar" cuenta en la proyección con su monto sugerido y se marca distinto.
- Puedo editar el monto de un fijo precargado (por ejemplo, si subió el servicio); al guardarlo queda "confirmado" con el monto nuevo.

### HU-05 · Gasto por categoría en el período
Como usuario, quiero ver cuánto gasté en cada categoría para saber dónde se va la plata.
- Gráfico por categoría con monto y %, con la **Tarjeta de crédito como una categoría más**; la suma de las partes (incluida la tarjeta) es igual al total gastado.
- Dentro de Servicios puedo ver el detalle por grupo (consumo, conectividad).
- Dentro de Comida puedo ver aparte el grupo **Lucy** (comida de Lucy, veterinario, peluquería).
- Dentro de Vivienda puedo ver el detalle por ítem: arriendo, GC arriendo, bodega y GC bodega.

### HU-06 · Comparar entre períodos
Como usuario, quiero comparar mis gastos período a período para saber cuándo gasté más y cuándo ahorré más.
- Gráfico de los últimos 6 períodos: total gastado (incluida la tarjeta) y ahorro. La tarjeta también aparece en la variación por ítem.
- Indica el período con **mayor** y **menor** gasto.
- Por ítem, muestra la variación vs el período anterior: "Luz: +25 % ($20.000 → $25.000)". Si el anterior es 0: "sin dato".

### HU-07 · Control de servicios de consumo
Como usuario, quiero seguir luz, agua fría y agua caliente por separado para detectar alzas.
- Gráfico de línea por servicio en los últimos 6 períodos.
- Alerta si un servicio de consumo sube más de un 20 % vs el período anterior (RN-10).

### HU-08 · Costos fijos del período
Como usuario, quiero ver el total de mis costos fijos para saber mi piso de gasto.
- Muestra el total fijo del período y su % sobre el sueldo.
- Muestra aparte el total de **Suscripciones**, para detectar las que podría cortar.

### HU-09 · Registrar mi ahorro por destino
Como usuario, quiero indicar cuánto ahorro este período y cuánto va a inversión y cuánto a APV.
- **Dado** un ahorro de $150.000, **cuando** asigno $100.000 a inversión y $50.000 a APV, **entonces** el ahorro del período es $150.000 y el disponible baja en ese monto.
- Cada destino acepta $0; no se aceptan montos negativos.
- Un solo monto por destino en el período: si corrijo el APV, el nuevo monto reemplaza al anterior.
- En HU-06 puedo ver cuánto he enviado a cada destino en los últimos 6 períodos.

### HU-10 · Registrar la tarjeta del mes
Como usuario, quiero ingresar a mano el monto a pagar de mi tarjeta de cada mes (el banco lo informa después del corte del 19), para que se reste de mi sueldo y quede como hito del mes.
- **Dado** el mes de noviembre 2026, **cuando** ingreso $130.000, **entonces** se resta del sueldo del 30-11-2026 (período 30-11 → 29-12) y queda registrado como *Noviembre 2026: $130.000*.
- La pantalla muestra el corte (19 de ese mes) y el vencimiento (5 del mes siguiente).
- Un solo registro por mes; si ya existe, se edita en vez de crear otro.
- El monto es un entero ≥ 0. Si el mes no tiene registro, vale $0 y la pantalla muestra "Tarjeta de <mes>: pendiente de ingresar".
- Puedo ver el historial de los últimos 12 meses como lista y gráfico de barras.

### HU-11 · Registrar la vivienda del período
Como usuario, quiero anotar en un solo formulario cuánto pago de arriendo, GC arriendo, bodega y GC bodega, para ver cuánto se va en vivienda y en qué.
- El formulario tiene **4 campos de monto**: Arriendo, GC arriendo, Bodega y GC bodega, y una fecha (por defecto hoy; debe caer dentro del período, RN-02).
- Los campos aparecen **vacíos** cada período: Vivienda no se precarga porque se reajusta cada 3 meses (P-06). Si ya registré la vivienda del período, el formulario muestra esos montos para editarlos.
- Cada monto es un entero ≥ 0. Un campo en 0 o vacío significa que ese ítem no se registra (si ya existía, se elimina).
- Al guardar se crean o **reemplazan** los ítems en una sola transacción: se guardan todos o ninguno. Nunca queda un ítem duplicado.
- **Ejemplo:** arriendo $300.000; GC arriendo $50.000; bodega $20.000; GC bodega $10.000 → Vivienda **$380.000**, que suma en el total gastado (HU-03).
- En un período cerrado no se puede guardar (RN-12).

## 6. Alcance
**MVP 1 (lo que construyo primero):** HU-01, HU-02, HU-03, HU-05, HU-09, HU-10, HU-11 y login con Google + RLS.
**MVP 1.1:** HU-04 (fijos precargados) y HU-08.
**MVP 2:** HU-06, HU-07 (comparativos y alertas de servicios) y el conteo de viajes de Uber del período y sus tarifas (ej.: 5 viajes y su total). La suscripción Uber One ya está en el MVP 1 como fijo (P-08).
**Fuera de alcance por ahora:** cuotas de tarjeta, varias monedas, conexión con el banco o con el broker/APV, app móvil.

## 7. Modelo de datos (borrador)
```
periodos       (id, user_id, inicio, fin, sueldo [null = pendiente], cerrado [bool, default false])
               -- único por (user_id, inicio): no hay dos períodos iguales aunque abra la app en dos pestañas
               -- único por (id, user_id): lo usan las FK compuestas
pagos_tarjeta  (id, user_id, periodo_id, mes, monto)   -- mes = primer día del mes del corte; único por (user_id, mes)
               -- periodo_id = período que descuenta ese mes (RN-04), lo calcula el servidor; FK (periodo_id, user_id) → periodos (id, user_id)
gastos     (id, user_id, periodo_id, fecha, monto, categoria, grupo, item, tipo [fijo|variable], estado [confirmado|por_confirmar], idempotency_key, created_at)
               -- FK (periodo_id, user_id) → periodos (id, user_id)
               -- único por (user_id, periodo_id, item) solo cuando categoria = 'Vivienda' (índice parcial, HU-11)
ahorros    (id, user_id, periodo_id, destino [inversion|apv], monto)
               -- único por (user_id, periodo_id, destino); FK (periodo_id, user_id) → periodos (id, user_id)
```
Las categorías, grupos e ítems de §4 son un **catálogo fijo en el código** (`lib/finanzas/categorias.ts`), no una tabla (P-20).
Todas las tablas con `user_id`, RLS activado y política `user_id = auth.uid()`. Índice en `user_id`.

- **FK compuestas:** Postgres revisa las claves foráneas **sin pasar por RLS**. Con una FK simple, alguien podría colgar su gasto del `periodo_id` de otra persona. Por eso toda FK hacia una tabla con dueño incluye `user_id`.
- **Bloqueo al cerrar:** el trigger que protege los períodos cerrados (RN-12) lee el período con `for share`. Así, si se cierra un período mientras entra un gasto, uno espera al otro y el gasto no se cuela después del cierre.
- **Abrir período** es la función SQL `abrir_periodo` (vía `rpc`): si el período ya existe, devuelve el existente en vez de crear otro. Crea **solo el período actual**, aunque hayan pasado meses sin abrir la app, y cierra **todos** los anteriores abiertos, incluido uno reabierto (P-18).
- Un gasto con fecha en un período que no existe crea ese período; si ya pasó, nace **cerrado** y para cargar el gasto hay que reabrirlo (RN-12).
- **Registrar vivienda** es la función SQL `registrar_vivienda` (vía `rpc`): crea, reemplaza o elimina los 4 ítems de Vivienda del período en una transacción (HU-11).
- **Registrar ahorro** es la función SQL `registrar_ahorro` (vía `rpc`): guarda o reemplaza las dos filas (inversión y APV) en una transacción.

## 8. Requisitos no funcionales
- Stack: Next.js + Supabase + Vercel + Recharts (gráficos).
- Toda la lógica de cálculo (RN-01, RN-02, RN-05, RN-09, RN-10) en **funciones puras con tests**, separadas de la pantalla.
- Pipeline: PR obligatorio, CI con lint + tipos + tests + build (ver nota *04 · Pipeline de ensayo*).
- Ambientes: stack local en el CI y **un solo proyecto Supabase** (producción), que también usa el preview de Vercel (P-25). El login con contraseña existe solo en el stack local, para las pruebas; producción usa solo Google.
- Cobertura de tests ≥ 75 % en la lógica de cálculo (meta del roadmap). Detalle en `02-plan-de-pruebas.md`.
- **Cada capa protege algo distinto** (ver tabla):

  | Protección | Qué evita |
  |---|---|
  | `isPending` en el botón | Doble clic del usuario |
  | Zod dentro del server action | Datos con forma incorrecta |
  | Sesión + RLS | Leer o tocar datos ajenos |
  | Clave de idempotencia + `unique` en la BD | Doble envío del mismo formulario (red, reintento, dos pestañas) |
  | `unique` natural (período por inicio, ahorro por destino, tarjeta por mes) | Duplicados al abrir la app en dos pestañas o al repetir un envío |
  | FK compuesta `(periodo_id, user_id)` | Colgar un registro propio de un período ajeno (IDOR) |
  | Bloqueo de la fila del período (`for share`) en el trigger | Que un gasto se cuele mientras se cierra el período |
  | Transacción (función SQL vía `rpc`) | Operaciones de varias escrituras que quedan a medias |
  | Validación en el server action + trigger en la BD | Cambios en un período cerrado (RN-12), incluso llamando a la API de Supabase directo |

- **Transacciones solo donde hay varias escrituras:** abrir período + precargar fijos (HU-04) registrar ahorro en inversión + APV (HU-09) y registrar los 4 ítems de Vivienda (HU-11); los dos últimos reemplazan el monto si ya existe. Una escritura de una sola fila (crear un gasto) ya es atómica en Postgres y no necesita transacción.
- **Edición simultánea** del mismo registro en dos pestañas: en el MVP 1 **gana la última escritura**, sin aviso (P-19). Si llega a molestar, se agrega `updated_at` con control optimista.
- **Idempotencia:** cada formulario genera una clave única **al abrirse** (no al enviar) y la envía en un campo oculto. La tabla tiene `unique (user_id, idempotency_key)`: si llega dos veces, se guarda una sola.
- Logs estructurados y seguimiento de errores, sin montos ni datos personales en los logs. Detalle en `03-logs-y-errores.md`.

## 9. Decisiones tomadas (2026-12-02)
| # | Pregunta | Decisión |
|---|---|---|
| P-01 | ¿Cómo se define el "mes"? | De pago a pago; fin de semana o feriado → día hábil anterior; febrero → último día |
| P-02 | ¿Cómo se maneja la tarjeta? | Un monto manual por mes (corte el 19, vence el 5 del mes siguiente). Se resta del sueldo de ese mismo mes y queda como hito mensual. Sin desglose ni cálculo de ciclos |
| P-03 | ¿Qué entra en Servicios? | Consumo (luz, agua fría, agua caliente; **sin gas**, 2026-12-15) y conectividad (internet, celular). **Suscripciones** es categoría propia (antes "Streaming"; renombrada el 2026-12-15 porque incluye Google One y Uber One). **Lucy** (comida, veterinario, peluquería) es un grupo dentro de Comida |
| P-04 | ¿Umbral de alerta por alza? | 20 %, solo servicios de consumo |
| P-05 | ¿Cómo se define el ahorro? | Abierto por período, repartido en Inversión y APV |
| P-06 | ¿Vivienda es fija o variable? | **Variable.** Arriendo, GC arriendo, bodega y GC bodega se reajustan cada 3 meses según la UF; se ingresan a mano cada período y no se precargan (2026-12-07) |
| P-07 | ¿Fijo o variable por ítem? | Fijos: WOM, Entel, Netflix, HBO Max, Google One, YouTube Premium, Uber One. Se precargan y se pueden editar si sube el precio. Variables: luz, agua fría, agua caliente (2026-12-07; Uber One agregado el 2026-12-15) |
| P-08 | ¿Uber One y Uber? | **Uber One** (suscripción) entra en el MVP 1 como fijo de Suscripciones. El **conteo de viajes de Uber y sus tarifas** del período queda para el MVP 2 (2026-12-15) |
| P-09 | ¿Librería de gráficos? | Recharts (2026-12-07) |
| P-10 | ¿Tarjeta y Lucy son variables? | Sí. La tarjeta es variable pero sigue en `pagos_tarjeta` (RN-04), no en `gastos`, para no contarla dos veces. Comida de Lucy y veterinario son variables y muchos meses valen $0: ese mes no se registra nada (2026-12-07) |
| P-11 | ¿Se puede editar un mes cerrado? | No. Período cerrado = solo lectura (RN-12), con opción "Reabrir período" con confirmación (2026-12-07) |
| P-12 | ¿Migrar a AWS Amplify Gen 3? | No por ahora. Lanzado el 30 nov 2026, sin región en Sudamérica y con poco cómputo gratis. Se reevalúa cuando madure. Para mantener la puerta abierta: migraciones en SQL estándar y lógica en `lib/finanzas/` sin depender de Supabase (2026-12-09) |
| P-13 | ¿El ahorro admite varios depósitos por destino en un período? | No. Un monto por destino por período (ej.: APV 50.000 e inversión 50.000); al corregirlo se reemplaza (2026-12-15) |
| P-14 | ¿Dónde se prueba antes de producción? | Pruebas automáticas en un Supabase local dentro del CI. Para ver el preview de Vercel en el navegador, un proyecto Supabase de **staging** con datos de prueba, separado de producción. Se configura junto con el scaffold (2026-12-15). **Reemplazada por P-25** |
| P-15 | ¿Cómo se ingresa Vivienda? | Formulario propio con 4 campos (arriendo, GC arriendo, bodega, GC bodega), sin precarga, que reemplaza los montos del período. HU-05 muestra el detalle por ítem (2026-12-15) |
| P-16 | ¿Cómo se llaman las entregas? | **MVP 1**, **MVP 1.1** y **MVP 2** (antes v1, v1.1 y v2). "v2" queda solo como nombre del proyecto (2026-12-22) |
| P-17 | ¿De dónde salen los feriados de Chile? | Lista en `lib/finanzas/feriados-cl.ts` con los años 2026 a 2028, sin API externa. Se revisa cada año contra el calendario oficial. `fechaDePago` la sigue recibiendo como parámetro (2026-12-22) |
| P-18 | ¿Qué pasa si pasan meses sin abrir la app? | Se crea solo el período actual (no los intermedios) y se cierran todos los anteriores abiertos. Un gasto con fecha en un período inexistente lo crea, cerrado si ya pasó (2026-12-22) |
| P-19 | ¿Qué pasa si edito el mismo registro en dos pestañas? | MVP 1: gana la última escritura, sin aviso. Si molesta: `updated_at` + control optimista (2026-12-22) |
| P-20 | ¿Catálogo de categorías en el código o en una tabla? | En el código (`lib/finanzas/categorias.ts`) para el MVP 1. Se quita la tabla `categorias` del modelo hasta que haya categorías personalizadas (2026-12-22) |
| P-21 | ¿`pagos_tarjeta` guarda el período? | Sí: `periodo_id` con FK compuesta, calculado en el servidor con `periodoQueDescuentaTarjeta`. Así el trigger de RN-12 no recalcula fechas de pago ni feriados en SQL (2026-12-22) |
| P-22 | ¿Con qué sueldo nace un período nuevo? | Vacío (`null`): la pantalla muestra "Sueldo pendiente de ingresar" y el disponible y la capacidad quedan pendientes hasta ingresarlo (2026-12-22) |
| P-23 | ¿Tailwind o CSS Modules? | CSS Modules + tokens en `app/globals.css`, igual que el kit (2026-12-22) |
| P-24 | ¿Librería de íconos? | `lucide-react` (2026-12-22) |
| P-25 | ¿Staging aparte? | No. Un solo proyecto Supabase (São Paulo) para producción, que también usa el preview de Vercel. Las pruebas automáticas siguen en el stack local del CI. Un PR con migración se revisa en local (`npm run db:start` + `npm run dev`), no en el preview, y la migración se aplica al hacer merge a `main` (2026-12-22) |
