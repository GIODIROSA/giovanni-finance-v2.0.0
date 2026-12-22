---
documento: Componentes
estado: borrador
actualizado: 2026-12-09
---

# Componentes

Cada componente usa solo tokens de `tokens.md`. Completa la columna de estados al diseñarlo.

Vista previa de todos: `design/kit-ui.html`. La estructura se inspira en el kit de terceros de `referencias/kit-ui/` (solo como referencia: de ahí **no** se toman colores, degradados, efecto vidrio ni tipografía).

| Componente | Dónde aparece | Estados | Tokens |
|---|---|---|---|
| Monto | Todas las pantallas | normal · positivo · negativo (+ "Faltan $X") · por confirmar (+ etiqueta) | `--fuente-numeros`, `--peso-fuerte`, `--color-positivo`, `--color-negativo`, `--color-por-confirmar` |
| Tarjeta de resumen | Pantalla principal (HU-03): sueldo, gastado, tarjeta, capacidad, ahorro, disponible | normal · negativo | ver *Tarjeta de resumen* |
| Formulario | Sueldo (HU-01), gasto (HU-02), tarjeta (HU-10), ahorro (HU-09), vivienda (HU-11) | normal · error · enviando (`isPending`) | ver *Reglas de formularios* |
| Campo de monto | Formularios | normal · foco · error | ver *Campos* |
| Selector segmentado | Tipo de gasto fijo / variable (HU-02) | elegido · no elegido · foco | `--color-superficie-2`, `--color-superficie`, `--sombra-1`, `--radio-sm` |
| Botón | Formularios, acciones | primario · secundario · fantasma · peligro; normal · hover · foco · deshabilitado · enviando | ver *Botones* |
| Switch de tema | Barra superior | oscuro · claro · foco | ver *Switch de tema* |
| Etiqueta (chip) | Fila de gasto, estado del período | por confirmar · período abierto · período cerrado | `--radio-pill`, `--texto-xs`, `--color-superficie-2`, color de estado |
| Fila de gasto | Lista de gastos | confirmado · por confirmar (HU-04): borde izquierdo + etiqueta + ícono | `--color-por-confirmar`, `--color-borde` |
| Aviso | Tarjeta pendiente (HU-10), alza (HU-07), éxito, error, período cerrado (RN-12) | pendiente · alerta · éxito · error · info | ver *Avisos* |
| Modal de confirmación | "Reabrir período" (RN-12), eliminar | abierto · cerrado (Esc) | ver *Modal* |
| Gráfico | Reportes (HU-05 a HU-08, HU-10) | con datos · sin dato (punteado + texto) · categoría desplegable (Vivienda) | `--grafico-*` |
| Formulario de Vivienda | Vivienda (HU-11) | vacío · con montos del período · error · enviando | ver *Formulario de Vivienda* |
| Navegación | Barra superior (> 960 px) · botón de menú + panel lateral (≤ 960 px) | cerrado · abierto · ítem actual (`aria-current`) · hover · foco | ver *Navegación* |
| Ícono | Toda la app | decorativo (`aria-hidden`) · con significado (`aria-label` en el botón) | `currentColor` |

## Reglas de formularios
- Label visible siempre; los obligatorios llevan `required` y `*`.
- Ayuda y error unidos al campo con `aria-describedby`; `aria-invalid` sincronizado con el estado.
- Montos con `inputmode="numeric"`.
- Validar al salir del campo y al enviar, no en cada tecla. La validación final es Zod en el servidor.
- Tarjeta del formulario: igual que *Tarjeta*. Separación entre campos `--espacio-4`. Acciones alineadas a la derecha: secundario y luego primario.

## Formulario de Vivienda (HU-11)
- Base: *Formulario*. Cuatro campos de monto en grilla de 2 columnas (1 en celular): Arriendo, GC arriendo, Bodega, GC bodega. Ninguno obligatorio; 0 o vacío = ese ítem no se registra.
- Ayuda bajo el título: "No se precarga: se reajusta cada 3 meses (P-06)".
- Fila de total al final (borde superior `--color-borde`, monto `--texto-xl`). El total lo calcula `totalVivienda` en `lib/finanzas/`, no el componente.
- Un solo botón primario: "Guardar vivienda".
- En el formulario de gastos (HU-02) **no** aparece la categoría Vivienda.

## Desglose de una categoría en el gráfico
- La fila de la categoría es un `<details>` cuyo `<summary>` es la misma fila del gráfico, con un chevron que gira al abrirse.
- Al abrirse muestra la lista de ítems (nombre a la izquierda, monto a la derecha, `--texto-sm`). Un ítem sin registro no aparece.
- Se abre con clic, toque o teclado (Enter o espacio) y tiene foco visible (`--foco-anillo`).
- Hoy se usa en Vivienda (HU-05); sirve igual para Servicios por grupo y Comida/Lucy.

## Campos
- Input y select: alto `--alto-control`, radio `--radio-sm`, fondo `--color-superficie-2`, borde 1px `--color-borde-control`, padding horizontal `--espacio-3`, `--texto-base`.
- Foco: borde `--color-foco` + `--foco-anillo`. Error: borde `--color-negativo`, mensaje `--texto-xs` en `--color-negativo` con ícono.
- Campo de monto: prefijo `$` en `--color-texto-suave`, cifras tabulares.
- Label `--texto-sm` `--peso-medio`; ayuda `--texto-xs` `--color-texto-suave`; `*` de obligatorio en `--color-negativo`.

## Botones
Radio `--radio-sm`, alto `--alto-control` (pequeño: `--alto-control-sm`), padding horizontal `--espacio-4`, `--texto-sm` o `--texto-base`, `--peso-medio`.

| Variante | Fondo | Texto | Borde | Hover | Uso |
|---|---|---|---|---|---|
| Primario | `--color-primario` | `--color-primario-texto` | — | `--color-primario-hover` | Guardar, acción principal (una por pantalla) |
| Secundario | transparente | `--color-texto` | `--color-borde-control` | fondo `--color-superficie-2` | Cancelar, "Reabrir período" |
| Fantasma | transparente | `--color-texto-suave` | — | texto `--color-texto` | Acciones menores |
| Peligro | transparente | `--color-negativo` | `--color-negativo` | fondo `--color-superficie-2` | Eliminar |

Tamaño:
- El texto del botón **nunca se parte en dos líneas** (`white-space: nowrap`). El ancho es el de su texto (`width: max-content`) y nunca supera el contenedor (`max-width: 100%`, `flex: none`). Referencia de lo que no puede pasar: `referencias/btn-reabrir-desbordado.jpg`.
- Si al lado del contenido no hay espacio, el botón **baja a la línea siguiente** (el contenedor usa `flex-wrap: wrap`). No se encoge ni se desborda. Esto vale para avisos, acciones de formulario y modales.
- El texto que acompaña al botón (título y descripción del aviso) se adapta: `flex: 1 1 200px; min-width: 0` y `overflow-wrap: break-word`.

Estados comunes:
- **Foco:** `box-shadow: var(--foco-anillo)` solo con teclado (`:focus-visible`).
- **Deshabilitado:** opacidad 0.5, `cursor: not-allowed`, `aria-disabled`.
- **Enviando (`isPending`):** spinner + texto "Guardando…", deshabilitado, mismo ancho que en reposo.

## Switch de tema
- Botón en la barra superior con ícono de sol / luna y texto oculto accesible: `aria-label="Cambiar a tema claro"` (o "oscuro"), cambia con el estado.
- Forma: `--radio-pill`, fondo `--color-superficie-2`, borde `--color-borde-control`, foco con `--foco-anillo`.
- Al cambiar: actualiza `data-theme` en `<html>` y guarda la cookie `tema` (1 año). Sin cookie, usa `prefers-color-scheme`.
- El servidor lee la cookie y pone `data-theme` en el HTML inicial: así no hay parpadeo del tema equivocado al cargar.
- La transición de colores usa `--transicion` y se desactiva con `prefers-reduced-motion`.

## Tarjeta
Fondo `--color-superficie`, borde 1px `--color-borde`, radio `--radio-md`, sombra `--sombra-1`, padding `--espacio-5`.

## Tarjeta de resumen
- Base: *Tarjeta*. Cabecera con ícono en un cuadro de `--alto-control-sm` (fondo `--color-superficie-2`, ícono `--color-primario`) y nombre en `--texto-sm` `--peso-medio` `--color-texto-suave`.
- Monto en `--texto-xl`; detalle en `--texto-xs` `--color-texto-suave` (ej.: "Gastos $700.000 + tarjeta $150.000").
- **Disponible proyectado** va arriba, a todo el ancho y en `--texto-monto`, con la etiqueta del estado del período. Si es negativo: `--color-negativo` + ícono de alerta + texto "Faltan $X".
- Grilla de 3 columnas en escritorio, 1 en móvil.

## Avisos
- Ícono en un cuadro `--alto-control-sm` + título `--texto-sm` `--peso-medio` + texto `--texto-sm` `--color-texto-suave`. Acción opcional a la derecha (botón secundario pequeño).
- Fondo con tinte (ver *Avisos con tinte* en `tokens.md`); borde con el color del estado al 45 %; radio `--radio-md`.
- Pendiente `--color-pendiente` · alerta `--color-alerta` · éxito `--color-positivo` · info `--color-info`.
- Error: fondo `--color-negativo-fondo`, texto `--color-negativo-fondo-texto`, `role="alert"`. Los demás llevan `role="status"`.

## Modal
- `<dialog>` nativo con `showModal()`: se cierra con Esc y mantiene el foco dentro.
- Ancho máximo `--ancho-modal`, radio `--radio-lg`, sombra `--sombra-2`, padding `--espacio-5`, fondo detrás `--color-overlay`.
- Ícono arriba, título `--texto-lg`, texto `--texto-sm` `--color-texto-suave`. Acciones: Cancelar (secundario, con foco inicial) y la acción (primario, o peligro si se elimina).

## Navegación
- **Más de 960 px:** enlaces en la barra superior (`--texto-sm`, `--peso-medio`, `--color-texto-suave`; hover con fondo `--color-superficie-2`).
- **Hasta 960 px (tablet y celular):** botón de menú (`btn-icono`) a la izquierda de la marca, que abre un **panel lateral** con `<dialog>` y `showModal()`.
  - Botón: `aria-label="Abrir menú"`, `aria-haspopup="dialog"`, `aria-controls` y `aria-expanded` sincronizado.
  - Panel: ancho `min(var(--ancho-panel), 85vw)`, alto `100dvh`, fondo `--color-superficie`, borde derecho `--color-borde`, radio `--radio-lg` en el lado derecho, sombra `--sombra-2`, fondo detrás `--color-overlay`. Entra deslizándose con `--animacion-panel`; sin animación con `prefers-reduced-motion`.
  - Cabecera: marca + botón "Cerrar menú" (ícono X, `aria-label`).
  - Ítems: alto mínimo `--alto-control`, ícono + texto, radio `--radio-sm`. El actual lleva `aria-current="page"`, fondo `--color-superficie-2` y franja `--color-primario` a la izquierda.
  - Se cierra con Esc, con clic fuera, al elegir un ítem y si la ventana pasa de 960 px. Al cerrar, el foco vuelve al botón de menú.
- **Ítems de la app:** Inicio (HU-03), Gastos (HU-02), Vivienda (HU-11), Tarjeta (HU-10), Ahorro (HU-09), Reportes (HU-05). **Salir** va separado al final con un divisor.
- Prueba: E-12.

## Íconos
- Trazo lineal de 2 px, tamaño 20 px (16 px en chips y botones pequeños), color `currentColor`.
- Librería: `lucide-react` (confirmado, P-24), con `strokeWidth={2}` y `size` 20 o 16. El kit usa un sprite SVG propio con el mismo estilo.
- Decorativo: `aria-hidden="true"`. Botón de solo ícono: `aria-label` obligatorio.

## Responsive
Verificado en `kit-ui.html` en 320, 360, 375, 414, 600, 768, 834, 1024, 1280, 1440 y 1920 px: sin scroll horizontal, sin elementos fuera de su contenedor y sin botones partidos.

| Rango | Nombre | Cambios |
|---|---|---|
| ≤ 640 px | Móvil | Márgenes `--espacio-4`; tarjetas con padding `--espacio-4`; disponible en `--texto-3xl`; fila de gasto en dos líneas (etiqueta debajo del nombre) |
| 641–960 px | Tablet | Grillas a 2 columnas; la navegación de la barra se oculta (en la app irá a un menú) |
| 961–1180 px | Escritorio chico | Navegación visible; estados de botón en filas con su rótulo bajo cada botón |
| > 1180 px | Escritorio | Grilla completa (tabla de estados de botón con encabezados) |

Reglas:
- Grillas con `repeat(auto-fit, minmax(min(<mínimo>, 100%), 1fr))`: nunca exigen más ancho que el disponible.
- Todo hijo de flex o grid que tenga texto lleva `min-width: 0` y `overflow-wrap: break-word`. El texto se adapta; los botones no (ver *Botones · Tamaño*).
- Contenedores con acciones usan `flex-wrap: wrap`.
- Gráficos: la etiqueta y el monto van arriba y la barra a todo el ancho abajo, en cualquier tamaño. Las etiquetas del eje no se parten (`white-space: nowrap`): si un texto no cabe, va en la nota del gráfico.
- Los puntos de quiebre no pueden ser variables CSS (`@media` no las acepta). Usa estos valores exactos.

## Hover
Da dinamismo sin cambiar el layout. Va dentro de `@media (hover: hover)` (no se activa en pantallas táctiles) y usa `--transicion`. Con `prefers-reduced-motion` se mantienen los cambios de color pero no los desplazamientos.

| Elemento | Efecto |
|---|---|
| Tarjeta de resumen | Sube `--desplazamiento-hover`, borde `--color-borde-control`, sombra `--sombra-2`; el cuadro del ícono pasa a `--color-primario` con ícono `--color-primario-texto` |
| Fila de gasto | Fondo `--color-superficie-2`; el ícono pasa a `--color-texto` |
| Gráfico de barras | La fila bajo el mouse se mantiene; las demás bajan a opacidad 0.5 |
| Gráfico de columnas | Muestra el monto flotando sobre la columna, sin mover el layout; las demás columnas se apagan. En táctil y teclado aparece con foco (cada columna tiene `tabindex="0"` y `aria-label` con mes y monto) |
| Celda de ícono, muestra de color | Fondo `--color-borde` / sube `--desplazamiento-hover` |

Botones e inputs mantienen su hover propio (ver *Botones* y *Campos*). Hover nunca reemplaza al foco de teclado: todo lo que es interactivo tiene también `:focus-visible`.
