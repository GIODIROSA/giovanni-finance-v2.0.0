---
name: modelo-datos-y-rls
description: Modelo de datos de Giovanni Finance en Supabase y reglas de seguridad por fila (RLS). Úsala al crear o cambiar tablas, migraciones, consultas o políticas de acceso.
---

# Modelo de datos y RLS

## Tablas
```
periodos       (id uuid pk, user_id uuid, inicio date, fin date, sueldo int null, cerrado boolean not null default false,
                unique (user_id, inicio),          -- no hay dos períodos iguales (dos pestañas)
                unique (id, user_id),              -- destino de las FK compuestas
                check (fin > inicio))
pagos_tarjeta  (id uuid pk, user_id uuid, periodo_id uuid, mes date, monto int,
                unique (user_id, mes),  -- mes = primer día del mes del corte; sin registro = 0
                foreign key (periodo_id, user_id) references periodos (id, user_id))
                -- periodo_id = periodoQueDescuentaTarjeta(mes), calculado en el servidor (P-21)
gastos     (id uuid pk, user_id uuid, periodo_id uuid, fecha timestamptz, monto int,
            categoria text, grupo text, item text,
            tipo text check in ('fijo','variable'),
            estado text check in ('confirmado','por_confirmar'),
            idempotency_key uuid not null, created_at timestamptz default now(),
            unique (user_id, idempotency_key),
            foreign key (periodo_id, user_id) references periodos (id, user_id))
            -- + create unique index on gastos (user_id, periodo_id, item) where categoria = 'Vivienda'  (HU-11)
ahorros    (id uuid pk, user_id uuid, periodo_id uuid, destino text check in ('inversion','apv'), monto int,
            unique (user_id, periodo_id, destino),  -- un monto por destino por período (P-13)
            foreign key (periodo_id, user_id) references periodos (id, user_id))
```
- Sin tabla `categorias` en el MVP 1: el catálogo vive en `lib/finanzas/categorias.ts` (P-20). Zod valida categoría, grupo e ítem contra ese catálogo.
- `monto` y `sueldo`: enteros con `check (>= 0)`; en `gastos`, `check (monto > 0)`. `sueldo` admite `null` = pendiente de ingresar (P-22).
- `user_id` con `default auth.uid()` y `not null`.
- Índice en `user_id` en todas las tablas.

## Regla de oro: toda tabla nace con RLS
En **la misma migración** que crea la tabla:
```sql
alter table <tabla> enable row level security;

create policy "<tabla>_select_propios" on <tabla> for select using (user_id = auth.uid());
create policy "<tabla>_insert_propios" on <tabla> for insert with check (user_id = auth.uid());
create policy "<tabla>_update_propios" on <tabla> for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "<tabla>_delete_propios" on <tabla> for delete using (user_id = auth.uid());

create index on <tabla> (user_id);
```

## FK compuestas: RLS no protege las claves foráneas
Postgres valida una FK **sin aplicar RLS**. Con `periodo_id uuid references periodos(id)`, un usuario podría crear **su** gasto apuntando al período de **otra persona** (IDOR): bloquearle borrar ese período, enterarse de si está cerrado por el error del trigger, o ensuciar sus datos.
- **Regla:** toda FK hacia una tabla con dueño incluye `user_id`: `foreign key (x_id, user_id) references x (id, user_id)`. La tabla destino necesita `unique (id, user_id)`.
- Como `user_id` lo pone la BD (`default auth.uid()`), la FK solo acepta períodos propios.
- Si la FK rechaza, la app responde **404** y registra `acceso.recurso_ajeno` (igual que un recurso que no existe).
- Prueba: I-23, I-24 e **I-25** (recorre las FK y falla si alguna es simple).

## Duplicados: `unique` natural antes que idempotencia
| Tabla | `unique` | Cómo se escribe |
|---|---|---|
| `periodos` | `(user_id, inicio)` | `abrir_periodo` vía `rpc` con `insert … on conflict (user_id, inicio) do nothing`; si no insertó, devuelve el existente. Crea solo el período actual y cierra **todos** los anteriores abiertos (P-18) |
| `ahorros` | `(user_id, periodo_id, destino)` | `registrar_ahorro` vía `rpc` con `insert … on conflict … do update set monto = excluded.monto` (reemplaza) |
| `pagos_tarjeta` | `(user_id, mes)` | upsert (HU-10) |
| `gastos` de Vivienda | índice único parcial `(user_id, periodo_id, item) where categoria = 'Vivienda'` | `registrar_vivienda` vía `rpc`: upsert de los ítems con monto > 0 y `delete` de los que vienen en 0, en una transacción (HU-11) |
| `gastos` | `(user_id, idempotency_key)` | un gasto puede repetirse de verdad (dos almuerzos de igual monto), por eso usa clave de idempotencia |
- Pruebas: I-26 a I-29 e I-30 a I-34, T-07.
- **Edición simultánea** del mismo registro (dos pestañas): en el MVP 1 gana la última escritura (P-19). No agregar `updated_at` ni control optimista sin decisión nueva. Prueba: I-38.

## Migraciones
- Todo cambio de esquema es un archivo en `supabase/migrations/`. Nunca cambios a mano en el panel.
- Una migración que borra o renombra columnas pasa por "expandir y contraer": primero agrega lo nuevo, después migra los datos y al final borra lo viejo, en PRs separados.

## Acceso desde la app
- El cliente usa la `anon key`. Es pública por diseño; lo que protege es RLS.
- La `service_role key` (se salta RLS) solo en el servidor y solo si una tarea lo exige explícitamente. Nunca en código del cliente.
- No aceptes `user_id` desde el formulario: lo pone la base de datos (`default auth.uid()`).
- Recurso que no existe o no es del usuario → la API responde **404** y registra `acceso.recurso_ajeno`.

## Cada capa protege algo distinto
| Protección | Qué evita |
|---|---|
| `isPending` | doble clic |
| Zod en el server action | datos con forma incorrecta |
| Sesión + RLS | datos ajenos |
| `idempotency_key` + `unique` | doble envío del mismo formulario |
| `unique` natural (período, ahorro por destino, tarjeta por mes) | duplicados por dos pestañas o reintentos |
| FK compuesta `(periodo_id, user_id)` | colgar un registro propio de un período ajeno (IDOR) |
| `for share` en el trigger de RN-12 | que un gasto se cuele mientras se cierra el período |
| Transacción (función SQL + `rpc`) | operaciones de varias escrituras a medias |
| Server action + trigger `bloquear_periodo_cerrado` | cambios en un período cerrado (RN-12) |

## Ids, fechas e idempotencia
- `id` y `created_at` los genera **la base de datos**. Nunca `Date.now()` del navegador para ordenar o identificar.
- La `idempotency_key` se genera **una vez al abrir el formulario** (`crypto.randomUUID()` en un campo oculto), no al enviar. Si llega repetida, el `unique` la rechaza y la app responde como éxito sin crear otra fila.
- En `update`/`delete`, revisa las filas afectadas: si RLS bloquea, **no hay error, hay 0 filas**. Trátalo como "no encontrado".

## Transacciones
- Solo cuando una acción hace **varias escrituras**: abrir período + precargar fijos (HU-04), registrar ahorro inversión + APV (HU-09), registrar los 4 ítems de Vivienda (HU-11).
- Se implementan como **función SQL** en una migración y se llaman con `supabase.rpc('nombre_funcion', {...})`. Dentro de la función, si algo falla, Postgres deshace todo.
- Una escritura de una sola fila no necesita transacción.

## Período cerrado (RN-12): tres capas
1. **Pantalla:** oculta editar/borrar si `cerrado = true`. Solo comodidad, no seguridad.
2. **Server action:** antes de escribir, revisa el período (el de origen y el de destino si cambia la fecha). Si está cerrado, responde "Período cerrado" y registra `periodo.edicion_bloqueada`.
3. **Base de datos:** trigger `before insert or update or delete` en `gastos`, `ahorros` y `pagos_tarjeta`, y `before update of sueldo` en `periodos`, que lanza una excepción si el período está cerrado. Es la capa que importa: la `anon key` es pública y un usuario con sesión puede llamar a la API REST de Supabase directo, sin pasar por el server action.
- Se usa trigger (y no una política RLS) porque RLS bloquea en silencio (0 filas) y aquí queremos un error explícito.
- **Concurrencia:** el trigger lee el período con bloqueo: `select cerrado from periodos where id = new.periodo_id and user_id = new.user_id for share`. `cerrar_periodo` hace `update periodos set cerrado = true`, que pide un bloqueo incompatible con `for share`: si entra un gasto mientras se cierra, uno espera al otro. Sin `for share` (en `read committed`), el gasto podría leer "abierto" justo antes del cierre y guardarse después.
  - Si un `update` mueve el gasto de período, bloquea **los dos** períodos en orden de `id` para no causar un deadlock.
  - `pagos_tarjeta` tiene `periodo_id` (P-21): el trigger bloquea ese período igual que en `gastos`, sin recalcular fechas de pago en SQL.
  - La FK por sí sola toma `for key share`, que **no** choca con el `update` de `cerrado`: por eso hace falta el `for share` explícito.
  - Pruebas: T-05 y T-06 (dos conexiones, transacciones explícitas, sin `sleep`).
- Reabrir y volver a cerrar: funciones SQL `reabrir_periodo(id)` y `cerrar_periodo(id)` vía `rpc`; solo el dueño (RLS). Registran `periodo.reabierto` y `periodo.cerrado`.

## Pruebas obligatorias
I-01 a I-29 y T-01 a T-06 del plan de pruebas (I-13 a I-22, T-04 a T-06: período cerrado, RN-12; I-23 a I-25: FK compuestas; I-26 a I-29: duplicados), en especial **I-07** (toda tabla con RLS) e **I-25** (toda FK con `user_id`).
