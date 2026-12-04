---
name: modelo-datos-y-rls
description: Modelo de datos de Giovanni Finance en Supabase y reglas de seguridad por fila (RLS). Úsala al crear o cambiar tablas, migraciones, consultas o políticas de acceso.
---

# Modelo de datos y RLS

## Tablas
```
periodos       (id uuid pk, user_id uuid, inicio date, fin date, sueldo int)
pagos_tarjeta  (id uuid pk, user_id uuid, mes date, monto int,
                unique (user_id, mes))  -- mes = primer día del mes del corte; sin registro = 0
gastos     (id uuid pk, user_id uuid, periodo_id uuid fk, fecha timestamptz, monto int,
            categoria text, grupo text, item text,
            tipo text check in ('fijo','variable'),
            estado text check in ('confirmado','por_confirmar'),
            idempotency_key uuid not null, created_at timestamptz default now(),
            unique (user_id, idempotency_key))
ahorros    (id uuid pk, user_id uuid, periodo_id uuid fk, destino text check in ('inversion','apv'), monto int)
categorias (id uuid pk, user_id uuid, nombre text, grupo text)
```
- `monto` y `sueldo`: enteros con `check (>= 0)`; en `gastos`, `check (monto > 0)`.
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
| Transacción (función SQL + `rpc`) | operaciones de varias escrituras a medias |

## Ids, fechas e idempotencia
- `id` y `created_at` los genera **la base de datos**. Nunca `Date.now()` del navegador para ordenar o identificar.
- La `idempotency_key` se genera **una vez al abrir el formulario** (`crypto.randomUUID()` en un campo oculto), no al enviar. Si llega repetida, el `unique` la rechaza y la app responde como éxito sin crear otra fila.
- En `update`/`delete`, revisa las filas afectadas: si RLS bloquea, **no hay error, hay 0 filas**. Trátalo como "no encontrado".

## Transacciones
- Solo cuando una acción hace **varias escrituras**: abrir período + precargar fijos (HU-04), registrar ahorro inversión + APV (HU-09).
- Se implementan como **función SQL** en una migración y se llaman con `supabase.rpc('nombre_funcion', {...})`. Dentro de la función, si algo falla, Postgres deshace todo.
- Una escritura de una sola fila no necesita transacción.

## Pruebas obligatorias
I-01 a I-12 y T-01 a T-03 del plan de pruebas, en especial **I-07**: un test recorre todas las tablas y falla si alguna no tiene RLS.
