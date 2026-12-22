---
proyecto: giovanni-finance
version: 2.0.0
documento: Línea gráfica
estado: borrador
actualizado: 2026-12-09
---

# Giovanni Finance v2 · Línea gráfica

Fuente única de la apariencia de la app. Antes de construir o cambiar una pantalla, lee este README, `tokens.md` y `componentes.md` (skill `linea-grafica`).

## Principios
1. **El número manda.** Lo primero que se ve en cada pantalla es el monto clave (disponible proyectado, HU-03). Todo lo demás lo acompaña.
2. **Estados claros sin depender del color.** Negativo, por confirmar y pendiente llevan color **y** texto o ícono (accesibilidad).
3. **Solo tokens.** Ningún color, tamaño, espaciado o radio suelto en el código. Si falta un valor, se agrega primero a `tokens.md`.
4. **Contraste AA mínimo.** Texto normal 4.5:1; texto grande y componentes de interfaz 3:1.
5. **Dos temas.** Oscuro y claro desde el MVP 1, con switch en la barra superior. Cada color se define para ambos temas en `tokens.md`.
6. **Montos legibles.** Pesos chilenos enteros con separador de miles (`$1.200.000`), cifras tabulares para que las columnas se alineen.

## Ver el kit UI
- Archivo: [`design/kit-ui.html`](kit-ui.html). No necesita servidor ni `npm`.
- Desde la raíz del repo: `start design/kit-ui.html` (Windows) · `open design/kit-ui.html` (macOS) · `xdg-open design/kit-ui.html` (Linux).
- O arrastra el archivo al navegador. El botón de la barra superior cambia entre tema oscuro y claro.

## Índice
| Archivo | Qué contiene |
|---|---|
| `tokens.md` | Colores (hex + uso), tipografía, espaciado, radios, sombras |
| `componentes.md` | Componentes de la app y qué tokens usa cada uno |
| `kit-ui.html` | Vista previa del kit UI con temas oscuro y claro. Ábrelo en el navegador. Solo tokens y montos de ejemplo |
| `mockups/` | Bocetos propios. Solo montos de ejemplo |
| `referencias/` | Capturas de terceros (inspiración), incluido el kit de referencia `kit-ui/`. **No va a git**: derechos de autor |

## Reglas del material
- Nada de montos reales en mockups ni capturas (regla 7 de `CLAUDE.md`).
- Fuentes: se guarda el **nombre**, no los archivos. Se cargan con `next/font`. Fuentes comerciales no entran al repo.
- Estilos con **CSS Modules** (`Componente.module.css`) sobre los tokens de `app/globals.css`, sin Tailwind (P-23).
- Cuando exista el scaffold, los tokens pasan a variables CSS en `app/globals.css`. Este archivo y `globals.css` deben coincidir: si cambias uno, cambia el otro en el mismo PR.
