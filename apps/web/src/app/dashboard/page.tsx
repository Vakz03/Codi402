import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Panel de Creador",
  description:
    "Administra recursos HTTP 402, cupos maxUnlocks, métricas de ingresos en MXN y snippets embebibles.",
};

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <SiteHeader current="dashboard" />

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <DashboardClient />
      </main>

      <SiteFooter />
    </div>
  );
}
