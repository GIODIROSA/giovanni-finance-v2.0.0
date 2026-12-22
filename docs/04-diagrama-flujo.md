---
proyecto: giovanni-finance
version: 2.0.0
documento: Diagrama de flujo
estado: aprobado
actualizado: 2026-12-15
fuente: docs/01-requerimientos.md
---

# Giovanni Finance v2 · Diagrama de flujo

Flujo principal de la app, desde abrir la app hasta ver la proyección actualizada.
Si cambia un requerimiento (RN o HU), actualiza este diagrama en el mismo PR.

```mermaid
flowchart TD
    A([Abrir la app]) --> B{¿Sesión activa?}
    B -- No --> L[Login con Google]
    L --> C
    B -- Sí --> C[Calcular período actual<br/>Día 30 o hábil anterior · RN-01, RN-02]
    C --> D{¿Existe el período?}
    D -- No --> E[abrir_periodo · rpc<br/>Si ya existe, devuelve el mismo · unique user_id+inicio<br/>Cierra todos los anteriores abiertos + precarga fijos en transacción · RN-12, HU-04 MVP 1.1]
    E --> P
    D -- Sí --> P[Pantalla principal<br/>Proyección del período · HU-03]

    P --> R[Reportes<br/>HU-05 a HU-08]
    P --> S1[Sueldo · HU-01<br/>Edita el período]
    P --> S2[Gasto · HU-02<br/>Clave de idempotencia única]
    P --> S3[Tarjeta del mes · HU-10<br/>1 registro por mes, si existe se edita]
    P --> S5[Vivienda · HU-11<br/>registrar_vivienda: 4 ítems en transacción<br/>reemplaza si ya existe · sin precarga]
    P --> S4[Ahorro · HU-09<br/>registrar_ahorro: inversión + APV<br/>reemplaza si ya existe · unique por destino]

    S1 --> G
    S2 --> G
    S3 --> G
    S4 --> G
    S5 --> G
    G[Guardar seguro<br/>isPending · Zod · sesión + RLS<br/>FK compuesta periodo_id+user_id<br/>trigger RN-12 con for share] --> K[Recalcular proyección<br/>Incluye fijos por confirmar · RN-05, RN-11]
    K --> N{¿Disponible negativo?}
    N -- Sí --> Z[Monto en rojo con el faltante]
    Z --> U
    N -- No --> U([Pantalla actualizada])
    U -. vuelve .-> P
```

## Cómo leerlo

| Paso | Regla | Qué hace |
|---|---|---|
| Calcular período | RN-01, RN-02 | Día de pago 30; en febrero el último día; fin de semana o feriado → día hábil anterior. El período va de pago a pago. |
| Abrir período | RN-12, HU-04 | Función SQL `abrir_periodo` vía `rpc`. Si el período ya existe (dos pestañas), devuelve el mismo gracias a `unique (user_id, inicio)`. En la misma transacción cierra el anterior y crea los fijos como "por confirmar" (editables). |
| Sueldo | HU-01 | Actualiza el sueldo del período; todos los cálculos se recalculan. |
| Gasto | HU-02 | Una fila; la `idempotency_key` + `unique` evitan el doble envío. |
| Tarjeta del mes | RN-04, HU-10 | Un registro por mes (upsert por `user_id, mes`); se resta del sueldo de ese mismo mes. |
| Vivienda | HU-11, P-06 | Función `registrar_vivienda`: arriendo, GC arriendo, bodega y GC bodega en una transacción. Reemplaza los montos del período; un ítem en 0 se elimina. No se precarga. |
| Ahorro | RN-09, HU-09 | Función `registrar_ahorro`: una fila por destino (inversión y APV) en transacción. Si ya existe, el monto se reemplaza (P-13). |
| Guardar seguro | Req. no funcionales | `isPending` (doble clic) · Zod (forma de los datos) · sesión + RLS (datos ajenos) · FK compuesta (no colgar datos de un período ajeno) · trigger RN-12 que bloquea la fila del período con `for share` (no se cuela un gasto al cerrar). |
| Recalcular | RN-05, RN-11 | Capacidad = sueldo − gastos − tarjeta. Disponible = capacidad − ahorro. Los fijos "por confirmar" cuentan con su monto sugerido. |
| Disponible negativo | HU-03 | Se muestra en rojo con el monto faltante. |

**Ejemplo (montos de ejemplo):** sueldo $1.200.000 − gastos $700.000 − tarjeta $150.000 = capacidad $350.000. Ahorro $150.000 (inversión $100.000 + APV $50.000) → disponible $200.000.
