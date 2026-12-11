import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codi402 — Micropagos HTTP 402 sobre CoDi",
  description:
    "Desbloquea articulos, archivos, enlaces y APIs con micropagos CoDi en MXN sin comisiones ni suscripciones.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
