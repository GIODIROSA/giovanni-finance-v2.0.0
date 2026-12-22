---
documento: Tokens de diseño
estado: propuesta (vista previa en design/kit-ui.html)
actualizado: 2026-12-09
---

# Tokens

Valores únicos de la interfaz. En CSS se usan como `var(--nombre)`. Un valor "por definir" no se usa en código hasta que se complete.

Vista previa: `design/kit-ui.html` (ábrelo en el navegador). Su bloque de tokens es copia de este archivo: si cambias un valor, cámbialo en ambos.

## Temas
- Dos temas desde el MVP 1: **oscuro** y **claro**. Cada token de color tiene un valor por tema.
- Se aplican con `data-theme` en `<html>`: `:root[data-theme="oscuro"] { … }` y `:root[data-theme="claro"] { … }`.
- Tema inicial: el del sistema (`prefers-color-scheme`). Si la persona elige otro con el switch, se guarda en la cookie `tema` para que el servidor (Next.js) renderice el tema correcto sin parpadeo.
- Base visual: estructura y modo oscuro inspirados en `referencias/`; colores de la paleta propia (`mockups/colors-web-finance-giodirosa-v2.0.0.jpg`). El acento es el **naranja** de la paleta.

## Paleta base (mockups/colors-web-finance-giodirosa-v2.0.0.jpg)
| Nombre | Hex | Nota |
|---|---|---|
| Naranja | `#F96C30` | Acento principal |
| Granate | `#6D0101` | ⚠️ En la imagen está rotulado `#FFD5FB` (error); el color medido es `#6D0101` |
| Celeste | `#C1D6FF` | |
| Rosa | `#FFD5FB` | |
| Durazno | `#FFE1D4` | |
| Mostaza | `#C18D17` | |

## Colores
Contraste: razón contra `--color-superficie` del mismo tema (tarjetas). Mínimo AA: 4.5:1 texto, 3:1 texto grande e interfaz.

| Token | Oscuro | Contraste | Claro | Contraste | Uso |
|---|---|---|---|---|---|
| `--color-fondo` | `#0A0E1A` | — | `#F7F8FB` | — | Fondo de la app |
| `--color-superficie` | `#0E1424` | — | `#FFFFFF` | — | Tarjetas, formularios |
| `--color-superficie-2` | `#151C30` | — | `#EEF1F7` | — | Inputs, hover, chips |
| `--color-borde` | `#2A3350` | decorativo | `#E2E6EF` | decorativo | Divisores y bordes de tarjeta |
| `--color-borde-control` | `#5B6685` | 3.2:1 | `#7C859C` | 3.7:1 | Borde de inputs y botón secundario |
| `--color-texto` | `#E8ECF5` | 15.5:1 | `#0A0E1A` | 19.3:1 | Texto principal |
| `--color-texto-suave` | `#9AA3B8` | 7.3:1 | `#4B5570` | 7.4:1 | Etiquetas, ayudas |
| `--color-primario` | `#F96C30` | 6.3:1 | `#F96C30` | 2.9:1 (relleno) | Relleno del botón principal |
| `--color-primario-hover` | `#FF8550` | — | `#E85A1F` | — | Hover del botón principal |
| `--color-primario-texto` | `#0A0E1A` | 6.6:1 sobre naranja | `#0A0E1A` | 6.6:1 sobre naranja | Texto sobre el botón principal (el blanco da 2.9:1 ❌) |
| `--color-enlace` | `#F96C30` | 6.3:1 | `#B8460F` | 5.4:1 | Enlaces y texto de acento |
| `--color-foco` | `#C1D6FF` | 12.5:1 | `#2F5BB7` | 6.4:1 | Anillo de foco de teclado |
| `--color-positivo` | `#5BD69A` | 10.1:1 | `#1E7F4F` | 5.0:1 | Disponible ≥ 0, ahorro (fuera de la paleta: falta verde) |
| `--color-negativo` | `#FF7A7A` | 7.3:1 | `#6D0101` | 12.7:1 | Disponible negativo, faltante, errores |
| `--color-negativo-fondo` | `#6D0101` | — | `#FFD5FB` | — | Fondo de aviso negativo; texto `--color-negativo-fondo-texto` |
| `--color-negativo-fondo-texto` | `#FFD5FB` | 9.8:1 sobre granate | `#6D0101` | 9.8:1 sobre rosa | Texto del aviso negativo |
| `--color-por-confirmar` | `#C1D6FF` | 12.5:1 | `#2F5BB7` | 6.4:1 | Fijos "por confirmar" (HU-04) + etiqueta |
| `--color-pendiente` | `#FFE1D4` | 14.8:1 | `#9A4A1C` | 6.2:1 | "Tarjeta de <mes>: pendiente de ingresar" (HU-10) + ícono |
| `--color-alerta` | `#C18D17` | 6.2:1 | `#8A6410` | 5.4:1 | Alza > 20 % en servicios (RN-10, HU-07) + ícono |
| `--color-info` | `#C1D6FF` | 12.5:1 | `#2F5BB7` | 6.4:1 | Avisos informativos (ej.: período cerrado, RN-12) + ícono |
| `--color-overlay` | `rgb(0 0 0 / 0.6)` | — | `rgb(10 14 26 / 0.4)` | — | Fondo detrás de un modal (`::backdrop`) |

### Avisos con tinte
Fondo del aviso = `color-mix(in srgb, <color de estado> var(--tinte-aviso), var(--color-superficie))`, con `--tinte-aviso: 14%`. Contraste medido sobre ese fondo (texto / texto suave):

| Aviso | Oscuro | Claro |
|---|---|---|
| Pendiente | 10.9 / 5.1 | 15.7 / 6.0 |
| Alerta | 12.9 / 6.0 | 15.9 / 6.1 |
| Éxito (`--color-positivo`) | 11.8 / 5.5 | 15.9 / 6.1 |
| Info | 11.3 / 5.3 | 15.7 / 6.0 |

El aviso de **error** no usa tinte: fondo `--color-negativo-fondo` y texto `--color-negativo-fondo-texto` (9.8:1).

> Botón principal en tema claro: el relleno naranja contra el fondo blanco es 2.9:1. Se acepta porque el botón se identifica por su texto (6.6:1); el foco usa el anillo azul.

### Colores de gráficos
Por categoría (HU-05) y destino de ahorro (HU-09). Contraste contra la superficie (3:1 mínimo para barras y líneas). Rosa y durazno se parecen: **la leyenda con etiqueta es obligatoria**.

| Token | Oscuro | Claro | Serie sugerida |
|---|---|---|---|
| `--grafico-1` | `#F96C30` (6.3) | `#D9541B` (4.0) | Vivienda |
| `--grafico-2` | `#C1D6FF` (12.5) | `#4A78D6` (4.2) | Servicios |
| `--grafico-3` | `#C18D17` (6.2) | `#A87A12` (3.9) | Comida |
| `--grafico-4` | `#FFD5FB` (14.1) | `#B8459F` (4.8) | Suscripciones |
| `--grafico-5` | `#FFE1D4` (14.8) | `#C9785A` (3.3) | Tarjeta de crédito |

## Tipografía
Fuente: **Plus Jakarta Sans** (Google Fonts, cargada con `next/font`). Tiene cifras tabulares (`tnum`), verificado en el archivo de la fuente.

| Token | Valor | Uso |
|---|---|---|
| `--fuente-base` | `'Plus Jakarta Sans', system-ui, sans-serif` | Toda la app |
| `--fuente-numeros` | igual que `--fuente-base` + `font-variant-numeric: tabular-nums` | Montos |
| `--texto-xs` | 12px | Ayudas, metadatos |
| `--texto-sm` | 14px | Etiquetas, botones pequeños |
| `--texto-base` | 16px | Texto general, inputs |
| `--texto-lg` | 18px | Títulos de tarjeta |
| `--texto-xl` | 20px | Montos de tarjeta |
| `--texto-2xl` | 24px | Subtítulos de página |
| `--texto-3xl` | 32px | Título de página |
| `--texto-monto` | 40px | Disponible proyectado (HU-03) |
| `--peso-normal` | 400 | Texto |
| `--peso-medio` | 600 | Botones, etiquetas |
| `--peso-fuerte` | 700 | Títulos y montos |

## Espaciado
Base 4 px.

| Token | Valor |
|---|---|
| `--espacio-1` | 4px |
| `--espacio-2` | 8px |
| `--espacio-3` | 12px |
| `--espacio-4` | 16px |
| `--espacio-5` | 24px |
| `--espacio-6` | 32px |
| `--espacio-7` | 48px |
| `--espacio-8` | 64px |

## Radios
| Token | Valor | Uso |
|---|---|---|
| `--radio-sm` | 8px | Botones, inputs |
| `--radio-md` | 12px | Tarjetas |
| `--radio-lg` | 16px | Modales |
| `--radio-pill` | 999px | Chips, switch de tema |

## Sombras
En la interfaz la profundidad se logra sobre todo con escalones de superficie y bordes; las sombras son sutiles.

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `--sombra-1` | `0 1px 2px rgb(0 0 0 / 0.4)` | `0 1px 2px rgb(10 14 26 / 0.08)` | Tarjetas |
| `--sombra-2` | `0 8px 24px rgb(0 0 0 / 0.5)` | `0 8px 24px rgb(10 14 26 / 0.12)` | Modales, menús |

## Controles
| Token | Valor | Uso |
|---|---|---|
| `--alto-control` | 40px | Botones e inputs normales |
| `--alto-control-sm` | 32px | Botones pequeños |
| `--foco-anillo` | `0 0 0 2px var(--color-fondo), 0 0 0 4px var(--color-foco)` | Foco de teclado (con separación) |
| `--tinte-aviso` | `14%` | Mezcla del color de estado en el fondo de un aviso |
| `--ancho-contenido` | `1120px` | Ancho máximo del contenido |
| `--ancho-modal` | `420px` | Ancho máximo de un modal |
| `--ancho-panel` | `320px` | Ancho del panel lateral de navegación (máximo 85 % de la pantalla) |
| `--animacion-panel` | `200ms ease` | Entrada del panel lateral (se anula con `prefers-reduced-motion`) |
| `--desplazamiento-hover` | `-2px` | Cuánto sube una tarjeta o muestra al pasar el mouse (`translateY`) |
| `--transicion` | `150ms ease` | Hover y cambio de tema (se anula con `prefers-reduced-motion`) |

## Puntos de quiebre
No son variables CSS (`@media` no las acepta): se escriben tal cual. Detalle de qué cambia en cada rango: `componentes.md` › *Responsive*.

| Nombre | Media query |
|---|---|
| Móvil | `(max-width: 640px)` |
| Tablet | `(max-width: 960px)` |
| Escritorio chico | `(max-width: 1180px)` |
