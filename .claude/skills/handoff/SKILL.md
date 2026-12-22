---
name: handoff
description: Escribe o retoma el handoff de la sesión (brains/maquina-finance-v2.0.0/finance-handoff.md) con objetivo, dónde me quedé, archivos en uso, qué cambió, qué falló y por qué, y siguiente paso. Úsala cuando el usuario escriba /handoff, diga que deja la sesión ("me voy", "cierro", "seguimos mañana") o al iniciar una sesión en la que el hook entregó un handoff previo.
---

# Handoff de sesión

Archivo: `brains/maquina-finance-v2.0.0/finance-handoff.md` (gitignored, se sincroniza con Drive). Siempre **uno solo**: se sobrescribe con el estado más reciente.

## Modo 1 · Escribir (al `/handoff` o al dejar la sesión)
1. Reúne los hechos, no los inventes:
   - `git branch --show-current`, `git status --short`, `git log --oneline -5`, `git diff --stat`.
   - Lo que se hizo y se decidió en esta conversación.
   - Comandos que fallaron (tests, lint, build) con su error real.
2. Escribe el archivo con **exactamente** esta plantilla (fecha en America/Santiago):

```markdown
---
tipo: handoff
proyecto: giovanni-finance-v2
actualizado: AAAA-MM-DD HH:MM
rama: <rama>
---
# Handoff · Finance v2

## Objetivo
<qué se buscaba lograr en la sesión, 1-3 líneas; HU/RN involucradas>

## Dónde me quedé
<punto exacto: tarea a medio hacer, último paso completado>

## Archivos en uso
- `ruta/archivo` — para qué

## Qué cambió
- <cambio concreto> (commit `abc123` o "sin commitear")

## Qué falló y por qué
- <qué> → <causa> (o "Nada falló.")

## Siguiente paso
1. <acción concreta y verificable>
```

3. Si esta sesión tuvo cambios, aplica también la regla de `CLAUDE.local.md`: nota en `diario/finance-AAAA-MM-DD.md` y enlace en `maquina-finance.md`.
4. Confirma al usuario en 2-3 líneas con la ruta del archivo.

## Modo 2 · Retomar (al abrir la sesión)
El hook `SessionStart` inyecta el handoff (y el estado automático de git del último cierre) en el contexto.
1. Muestra al usuario un resumen corto: objetivo, dónde quedó y siguiente paso.
2. Si `git status` actual no coincide con lo que dice el handoff, avísalo.
3. Pregunta si sigue con el siguiente paso o cambia de tarea. No empieces a trabajar sin su respuesta.

## Reglas
- Sin montos reales, correos, tokens ni datos sensibles (regla 7 de `CLAUDE.md`).
- Rutas relativas al repo. Hechos verificables, sin relleno.
- "Qué falló" incluye pruebas o comandos que fallaron aunque después se hayan arreglado, si la causa es útil para la próxima sesión.
