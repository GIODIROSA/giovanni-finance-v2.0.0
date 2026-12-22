import { describe, expect, it } from "vitest";

// RN-07: las fechas se interpretan en America/Santiago, también en las pruebas.
describe("entorno de pruebas", () => {
  it("usa la zona horaria de Chile", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("America/Santiago");
  });
});
