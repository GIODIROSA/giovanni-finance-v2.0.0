import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Giovanni Finance",
  description: "Proyección del disponible antes del día de pago",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
