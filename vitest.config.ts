import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Fechas siempre en hora de Chile (RN-07): las pruebas no dependen de la zona del equipo ni del CI.
process.env.TZ = "America/Santiago";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["lib/finanzas/**/*.ts"],
      // Meta del plan de pruebas: 75 % en la lógica de cálculo.
      thresholds: { lines: 75, functions: 75, branches: 75, statements: 75 },
    },
  },
});
