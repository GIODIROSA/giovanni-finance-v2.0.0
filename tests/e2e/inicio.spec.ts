import { expect, test } from "@playwright/test";

// Prueba de humo del scaffold: la página carga y no tiene scroll horizontal
// en móvil, tablet y escritorio (componentes.md › Responsive).
const anchos = [320, 768, 1280];

for (const ancho of anchos) {
  test(`inicio carga sin scroll horizontal a ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Giovanni Finance");
    const desborde = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desborde).toBe(0);
  });
}
