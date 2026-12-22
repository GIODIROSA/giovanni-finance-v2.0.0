---
name: commits-atomicos
description: Cómo dividir el trabajo de Giovanni Finance en commits chicos y atómicos, con formato de mensaje, ramas y PR. Úsala siempre antes de hacer un commit, preparar un PR o cuando el usuario pida "commitear", "guardar en git", "subir" o "preparar el PR".
---

# Commits chicos y atómicos

Un commit **atómico** hace **una sola cosa** y deja el repo funcionando. Si hay que revertirlo, se revierte entero sin romper nada más. Si hay que explicarlo con "y además…", son dos commits.

## Reglas
1. **Un propósito por commit.** Una regla de negocio, una prueba con su código, un componente, una corrección. Nunca "varios cambios".
2. **Chico.** Guía: ≤ ~150 líneas cambiadas sin contar binarios ni archivos generados (`package-lock.json`). Si pasa de eso, busca cómo dividirlo; si no se puede dividir sin romper, se acepta y se explica en el cuerpo del mensaje.
3. **Cada commit queda verde.** Cuando haya código: `npm run lint`, `npm run typecheck` y `npm test` pasan en **cada** commit, no solo en el último. Por eso la prueba y el código que la hace pasar van **juntos** en el mismo commit (los tests se escriben primero, pero se commitean con su implementación).
4. **Lo que cambia junto, va junto.** Una RN nueva va con sus casos de prueba en el plan y con su línea en la skill que la cita. El diagrama de flujo va en el mismo PR (regla de `CLAUDE.md`), puede ser otro commit.
5. **Nunca mezclar** formato o renombres masivos con cambios de lógica. Primero un commit `[refactor]` o `[chore]` solo de formato; después el cambio real.
6. **Elegir líneas, no archivos.** Si un archivo tiene cambios de dos temas, se separan con `git add -p` (o se arma el staging por partes). Nunca `git add .` a ciegas.
7. **Sin commits "WIP"** en ramas compartidas (`develop`, `main`).

## Mensaje
Formato del repo: `[tipo]: descripción en minúscula, en español, en presente` (≤ 72 caracteres en la primera línea).

| Tipo | Para qué |
|---|---|
| `[feat]` | Funcionalidad nueva para el usuario |
| `[fix]` | Corrección de un error (con su prueba de regresión) |
| `[test]` | Solo pruebas (ej.: agregar casos que faltaban a código existente) |
| `[docs]` | Requerimientos, plan de pruebas, diagramas, README |
| `[design]` | Línea gráfica: tokens, componentes, kit UI |
| `[db]` | Migraciones de Supabase (siempre con RLS en la misma migración) |
| `[refactor]` | Cambia la forma del código sin cambiar lo que hace |
| `[ci]` | Pipeline, GitHub Actions, configuración de pruebas |
| `[chore]` | Mantenimiento: dependencias, `.gitignore`, skills, configuración |

- Cuerpo (opcional, tras una línea en blanco): **por qué** se hizo, no qué (el qué ya está en el diff). Cita IDs: `RN-12`, `HU-11`, `I-23`.
- Si Claude escribió el commit, termina con la línea `Co-Authored-By` que indique el sistema.
- Ejemplos:
  - `[docs]: fk compuestas y for share en el modelo de datos (RN-12, I-23..I-25)`
  - `[feat]: calcular total de vivienda por ítem (HU-11, U-80..U-82)`
  - `[db]: tabla gastos con rls y fk compuesta a periodos`

## Antes de cada commit
- [ ] `git diff --staged` revisado: solo entra lo de este propósito.
- [ ] Sin montos reales, correos, tokens ni llaves (reglas 6, 7 y 8 de `CLAUDE.md`). Busca en lo que entra: `git diff --staged | grep -nE '[0-9]{1,3}(\.[0-9]{3})+'` y confirma que cada monto es de ejemplo.
- [ ] Nada de `brains/`, `scripts/`, `CLAUDE.local.md`, `.claude/settings.local.json`, `.env*` ni `design/referencias/`.
- [ ] Con código: lint, tipos y pruebas en verde.

## Ramas y PR
- `main` solo recibe **PR** (nunca push directo). `develop` es la rama de integración.
- Trabajo nuevo: rama corta desde `develop` con nombre `tipo/tema` (ej.: `feat/vivienda-hu-11`), PR hacia `develop`. Para llevar `develop` a `main`, un PR de `develop` → `main`.
- Un PR = un tema que se pueda revisar de una sentada. Si el PR junta varios temas, cada tema va en sus propios commits, en orden lógico:
  1. `[db]` migración → 2. `[feat]` lógica pura + pruebas → 3. `[feat]` server action → 4. `[feat]` pantalla → 5. `[docs]`.
- Descripción del PR: qué cambia y por qué, lista de commits, **IDs de prueba** que lo cubren, qué revisar a mano, y pendientes.
- Push y apertura del PR **solo con confirmación** del usuario (es publicar).

## Cómo dividir un cambio grande ya hecho
1. `git status` y `git diff --stat`: lista de archivos.
2. Agrupa por **propósito**, no por carpeta (una RN puede tocar `docs/01`, `docs/02` y una skill).
3. Ordena los grupos para que cada commit tenga sentido solo (primero lo que otros usan).
4. Para cada grupo: staging de esas líneas, `git diff --staged`, checklist, commit.
5. Al final, `git status` limpio (salvo lo que no va al repo) y `git log --oneline` legible como historia.
