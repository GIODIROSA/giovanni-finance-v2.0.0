---
name: linea-grafica
description: Línea gráfica de Giovanni Finance (colores, tipografía, espaciado, componentes) en design/. Úsala antes de crear o cambiar cualquier pantalla, componente, estilo CSS o gráfico.
---

# Línea gráfica

Fuente: `design/README.md`, `design/tokens.md`, `design/componentes.md`. Léelos antes de escribir UI. Vista previa visual: `design/kit-ui.html` (sus tokens deben coincidir con `tokens.md`).

## Reglas duras
1. **Solo tokens.** Nada de hex, `px`, tamaños de fuente ni radios sueltos en componentes. Usa `var(--token)`. Si falta un token, agrégalo primero a `design/tokens.md` (y a `app/globals.css`) en el mismo PR.
1b. **Dos temas (oscuro y claro).** Todo color nuevo se define para ambos temas en `design/tokens.md` y en `app/globals.css` (`:root[data-theme="oscuro"]` / `"claro"`). Nunca condiciones de tema dentro de un componente: el componente solo usa `var(--token)`.
1c. **CSS Modules, sin Tailwind** (P-23). Cada componente tiene su `Componente.module.css` que solo usa `var(--token)`. Íconos con `lucide-react` (P-24).
2. **Token "por definir" = no se usa.** Si la pantalla necesita un valor que aún no existe, para y pregunta.
3. **Contraste AA.** Texto 4.5:1; texto grande e interfaz 3:1. Anota la razón en `tokens.md`.
4. **Estado sin depender del color.** Negativo, por confirmar, pendiente y alerta llevan también texto o ícono.
5. **Montos:** pesos enteros con separador de miles (`es-CL`), cifras tabulares. El formato es una función pura en `lib/`, no en el componente.
6. **Fuentes:** solo por nombre con `next/font`. No subir archivos de fuentes comerciales.
7. **Referencias de terceros** van en `design/referencias/` (ignorada por git). Nunca las copies al repo ni a `mockups/`.
8. Sin montos reales en mockups, capturas ni ejemplos.

## Antes de dar por terminada una pantalla
- [ ] Solo tokens (busca `#`, `px` y `rgb(` sueltos en el diff)
- [ ] Contraste AA verificado
- [ ] Estados del componente según `design/componentes.md`
- [ ] Navegable con teclado y foco visible
