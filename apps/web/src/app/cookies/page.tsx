import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell, type LegalSection } from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Política de Cookies y Almacenamiento Local",
  description:
    "Uso de cookies y almacenamiento local estrictamente técnico en las plataformas de AnyVent Technologies, sin rastreo publicitario.",
};

const SECTIONS: LegalSection[] = [
  { id: "que-son", title: "1. ¿Qué son las Cookies y el Almacenamiento Local?" },
  { id: "declaracion", title: "2. Declaración de Uso (Cero Rastreo Publicitario)" },
  { id: "inventario", title: "3. Categorías de Almacenamiento Técnico" },
  { id: "gestion", title: "4. Cómo Gestionar o Eliminar estos Datos" },
  { id: "actualizaciones", title: "5. Actualizaciones de esta Política" },
];

export default function CookiesPage() {
  return (
    <LegalShell
      active="cookies"
      title="Política de Cookies y Almacenamiento Local"
      subtitle="Explicación clara sobre las tecnologías de almacenamiento en el navegador utilizadas en los portales y aplicaciones de AnyVent Technologies para garantizar funcionalidad y seguridad sin rastreo publicitario."
      updatedAt="15 de diciembre de 2026"
      sections={SECTIONS}
    >
      <section id="que-son" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          1. ¿Qué son las Cookies y el Almacenamiento Local?
        </h2>
        <p className="text-muted">
          Las cookies y tecnologías equivalentes del navegador (como{" "}
          <code className="font-mono text-xs text-text">localStorage</code> y{" "}
          <code className="font-mono text-xs text-text">sessionStorage</code>) son
          pequeños registros que un sitio o aplicación web guarda en su dispositivo
          para mantener sesiones activas, conservar comprobantes técnicos de acceso o
          proteger la seguridad de la plataforma.
        </p>
      </section>

      <section id="declaracion" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          2. Declaración de Uso (Cero Rastreo Publicitario)
        </h2>
        <p className="text-muted">
          En los portales y subdominios de{" "}
          <span className="font-mono text-xs text-text">anyvent.com.mx</span>{" "}
          priorizamos la privacidad por diseño:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="text-text">No utilizamos cookies publicitarias</strong>,
            de retargeting ni redes de anuncios comportamentales.
          </li>
          <li>
            <strong className="text-text">No instalamos píxeles de terceros</strong>{" "}
            (como Meta Pixel, Google Ads o scripts de perfilado comercial).
          </li>
          <li>
            Empleamos únicamente almacenamiento estrictamente necesario para la
            operación técnica, autenticación y seguridad de las Plataformas.
          </li>
        </ul>
      </section>

      <section id="inventario" className="scroll-mt-24 space-y-3">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          3. Categorías de Almacenamiento Técnico
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle font-mono text-[11px] text-muted">
                <th className="px-4 py-3 font-semibold">Categoría</th>
                <th className="px-4 py-3 font-semibold">Mecanismo</th>
                <th className="px-4 py-3 font-semibold">Finalidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted">
              <tr>
                <td className="px-4 py-3 font-medium text-text">Sesión de usuario</td>
                <td className="px-4 py-3 font-mono">localStorage / token</td>
                <td className="px-4 py-3">
                  Mantener autenticada la sesión en paneles administrativos mientras el
                  usuario no cierre sesión.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-text">
                  Comprobantes de acceso
                </td>
                <td className="px-4 py-3 font-mono">localStorage / sessionStorage</td>
                <td className="px-4 py-3">
                  Conservar temporalmente tokens criptográficos de acceso adquirido para
                  evitar solicitar nuevamente una validación vigente en el mismo
                  navegador.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-text">
                  Seguridad e infraestructura
                </td>
                <td className="px-4 py-3 font-mono">Cabeceras / red</td>
                <td className="px-4 py-3">
                  Enrutamiento HTTPS, protección contra ataques automatizados y control
                  de tráfico (rate limiting).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="gestion" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          4. Cómo Gestionar o Eliminar estos Datos
        </h2>
        <p className="text-muted">
          Puede consultar, bloquear o eliminar las cookies y el almacenamiento local
          en cualquier momento desde la configuración de privacidad de su navegador
          (Chrome, Safari, Firefox, Edge o equivalentes). Tenga en cuenta que borrar
          el almacenamiento local cerrará su sesión activa y eliminará los
          comprobantes temporales guardados en ese dispositivo.
        </p>
      </section>

      <section id="actualizaciones" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          5. Actualizaciones de esta Política
        </h2>
        <p className="text-muted">
          AnyVent podrá actualizar esta Política cuando se incorporen nuevas
          funcionalidades técnicas o cambios regulatorios. Para más información sobre
          el tratamiento de datos personales, consulte nuestro{" "}
          <Link
            href="/privacidad"
            className="text-accent underline underline-offset-2"
          >
            Aviso de Privacidad
          </Link>{" "}
          o escríbanos a{" "}
          <a
            href="mailto:contacto@anyvent.com.mx"
            className="font-mono text-xs text-accent underline underline-offset-2"
          >
            contacto@anyvent.com.mx
          </a>
          .
        </p>
      </section>
    </LegalShell>
  );
}
