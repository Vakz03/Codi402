import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell, type LegalSection } from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
  description:
    "Condiciones generales de uso aplicables a los sitios web, subdominios, aplicaciones, APIs y entornos de demostración operados por AnyVent Technologies.",
};

const SECTIONS: LegalSection[] = [
  { id: "identidad", title: "1. Identidad y Alcance" },
  { id: "aceptacion", title: "2. Aceptación y Capacidad Legal" },
  { id: "naturaleza", title: "3. Naturaleza Tecnológica y No Intermediación Financiera" },
  { id: "cuentas-contenidos", title: "4. Cuentas y Contenidos de Usuarios" },
  { id: "uso-aceptable", title: "5. Conductas Prohibidas" },
  { id: "propiedad-intelectual", title: "6. Propiedad Intelectual" },
  { id: "terceros", title: "7. Servicios y Enlaces de Terceros" },
  { id: "garantias", title: "8. Disponibilidad y Limitación de Responsabilidad" },
  { id: "indemnizacion", title: "9. Indemnización" },
  { id: "modificaciones", title: "10. Modificaciones y Terminación" },
  { id: "jurisdiccion", title: "11. Legislación Aplicable y Jurisdicción" },
];

export default function TerminosPage() {
  return (
    <LegalShell
      active="terminos"
      title="Términos y Condiciones de Uso"
      subtitle="Condiciones legales generales que regulan el acceso, navegación y uso de los sitios web, subdominios, plataformas digitales, APIs, librerías y entornos de demostración operados por AnyVent Technologies."
      updatedAt="15 de diciembre de 2026"
      sections={SECTIONS}
    >
      <section id="identidad" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          1. Identidad y Alcance
        </h2>
        <p className="text-muted">
          Los presentes Términos y Condiciones Generales (los “Términos”) regulan el
          acceso y uso de los portales web, subdominios bajo{" "}
          <span className="font-mono text-xs text-text">anyvent.com.mx</span>,
          aplicaciones web, interfaces de programación (APIs), herramientas de
          software y entornos de prueba o demostración (conjuntamente, las
          “Plataformas”) operados bajo el nombre comercial{" "}
          <strong className="text-text">AnyVent / AnyVent Technologies</strong>{" "}
          (“AnyVent”).
        </p>
        <p className="text-muted">
          Para cualquier duda legal o notificación relacionada con estos Términos,
          puede escribir a{" "}
          <a
            href="mailto:contacto@anyvent.com.mx"
            className="font-mono text-xs text-accent underline underline-offset-2"
          >
            contacto@anyvent.com.mx
          </a>
          .
        </p>
      </section>

      <section id="aceptacion" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          2. Aceptación y Capacidad Legal
        </h2>
        <p className="text-muted">
          Al acceder, navegar, registrarse o utilizar cualquier funcionalidad de las
          Plataformas, usted declara contar con mayoría de edad (18 años cumplidos en
          México o la mayoría de edad legal en su jurisdicción) y capacidad jurídica
          plena para obligarse conforme a estos Términos. Si actúa en representación
          de una persona moral, declara contar con facultades suficientes para
          vincularla. Si no está de acuerdo con estos Términos, debe abstenerse de
          utilizar las Plataformas.
        </p>
      </section>

      <section id="naturaleza" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          3. Naturaleza Tecnológica y No Intermediación Financiera
        </h2>
        <p className="text-muted">
          AnyVent desarrolla y opera infraestructura tecnológica de software. Cuando
          alguna Plataforma habilite flujos de cobro, pagos digitales, micropagos o
          integraciones con proveedores externos o rieles bancarios (incluyendo
          modelos en los que el usuario conecta sus propias llaves de API o cuentas
          externas):
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="text-text">Sin custodia ni intermediación:</strong>{" "}
            AnyVent no es una institución de crédito, banco, institución de tecnología
            financiera (ITF), agregador ni transmisor de dinero, ni recibe, custodia,
            administra o liquida fondos de terceros.
          </li>
          <li>
            <strong className="text-text">Liquidación directa mediante terceros:</strong>{" "}
            Las transferencias, validaciones bancarias y liquidaciones se ejecutan
            exclusivamente a través de los proveedores de pago y entidades financieras
            autorizadas correspondientes, bajo sus propios términos y políticas.
          </li>
          <li>
            <strong className="text-text">Obligaciones fiscales y de consumo:</strong>{" "}
            Cada creador, comercio o usuario que ofrezca bienes, archivos, accesos o
            servicios digitales es el único responsable de emitir comprobantes
            fiscales (CFDI en México cuando corresponda), cumplir sus obligaciones
            tributarias y atender aclaraciones, devoluciones o soporte frente a sus
            propios compradores.
          </li>
        </ul>
      </section>

      <section id="cuentas-contenidos" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          4. Cuentas y Contenidos de Usuarios
        </h2>
        <p className="text-muted">
          Si crea una cuenta en alguna Plataforma, usted es responsable de mantener la
          confidencialidad de sus credenciales y de toda actividad realizada desde su
          sesión. Asimismo, usted conserva la titularidad de los contenidos, archivos,
          enlaces o configuraciones que publique, y garantiza contar con todos los
          derechos, licencias y autorizaciones necesarias para distribuirlos sin
          infringir derechos de terceros ni disposiciones legales vigentes.
        </p>
      </section>

      <section id="uso-aceptable" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          5. Conductas Prohibidas
        </h2>
        <p className="text-muted">
          Queda estrictamente prohibido utilizar las Plataformas para:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            Publicar, vender o distribuir contenido ilícito, fraudulento, engañoso,
            difamatorio, malware, phishing o material que infrinja derechos de autor o
            propiedad industrial.
          </li>
          <li>
            Intentar eludir controles de acceso, validación criptográfica, límites de
            tasa (rate limiting), autenticación o medidas de seguridad.
          </li>
          <li>
            Realizar ingeniería inversa abusiva, pruebas de carga no autorizadas,
            scraping masivo o cualquier acción que afecte la disponibilidad del
            servicio.
          </li>
          <li>
            Ejecutar operaciones vinculadas con lavado de dinero, financiamiento de
            actividades ilícitas o evasión de controles bancarios o fiscales.
          </li>
        </ul>
        <p className="text-muted">
          AnyVent se reserva el derecho de suspender o cancelar cuentas y retirar
          contenidos que incumplan estas reglas sin previo aviso.
        </p>
      </section>

      <section id="propiedad-intelectual" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          6. Propiedad Intelectual
        </h2>
        <p className="text-muted">
          Las marcas, diseños, interfaces, logotipos, código propietario y materiales
          de AnyVent están protegidos por la Ley Federal del Derecho de Autor (LFDA),
          la Ley Federal de Protección a la Propiedad Industrial (LFPPI) y tratados
          internacionales aplicables. Los componentes publicados bajo licencias de
          código abierto (como MIT) se rigen por los términos específicos de su
          licencia correspondiente.
        </p>
      </section>

      <section id="terceros" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          7. Servicios y Enlaces de Terceros
        </h2>
        <p className="text-muted">
          Las Plataformas pueden incluir integraciones o enlaces hacia sitios, APIs,
          bancos o proveedores operados por terceros ajenos a AnyVent. AnyVent no
          controla ni asume responsabilidad por la disponibilidad, exactitud,
          seguridad, tiempos de liquidación o políticas de dichos terceros.
        </p>
      </section>

      <section id="garantias" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          8. Disponibilidad y Limitación de Responsabilidad
        </h2>
        <p className="text-muted">
          Las Plataformas, incluidos los entornos de prueba o demostración pública, se
          proporcionan “tal cual” y “según disponibilidad”, sin garantías expresas o
          implícitas de operación ininterrumpida o ausencia total de errores. En la
          máxima medida permitida por la ley aplicable, AnyVent no será responsable
          por daños indirectos, incidentales, lucro cesante, pérdida de datos o fallos
          atribuibles a redes bancarias, proveedores externos o conectividad del
          usuario.
        </p>
      </section>

      <section id="indemnizacion" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          9. Indemnización
        </h2>
        <p className="text-muted">
          Usted se obliga a sacar en paz y a salvo e indemnizar a AnyVent, sus
          fundadores, colaboradores y afiliados frente a cualquier reclamación,
          sanción, daño o gasto derivado de: (i) el uso indebido de las Plataformas,
          (ii) los contenidos, bienes o servicios que usted publique o comercialice, o
          (iii) el incumplimiento de estos Términos o de la legislación aplicable.
        </p>
      </section>

      <section id="modificaciones" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          10. Modificaciones y Terminación
        </h2>
        <p className="text-muted">
          AnyVent podrá actualizar estos Términos en cualquier momento publicando la
          versión vigente con su fecha de actualización. El uso continuado de las
          Plataformas después de la publicación constituye la aceptación de los
          cambios. Para detalles sobre el tratamiento de datos y almacenamiento local,
          consulte nuestro{" "}
          <Link
            href="/privacidad"
            className="text-accent underline underline-offset-2"
          >
            Aviso de Privacidad
          </Link>{" "}
          y nuestra{" "}
          <Link
            href="/cookies"
            className="text-accent underline underline-offset-2"
          >
            Política de Cookies
          </Link>
          .
        </p>
      </section>

      <section id="jurisdiccion" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          11. Legislación Aplicable y Jurisdicción
        </h2>
        <p className="text-muted">
          Estos Términos se rigen e interpretan conforme a las leyes federales de los
          Estados Unidos Mexicanos. Para la resolución de cualquier controversia
          derivada de su interpretación o cumplimiento, las partes se someten a la
          jurisdicción de los tribunales competentes en los Estados Unidos Mexicanos,
          renunciando a cualquier otro fuero que pudiera corresponderles por razón de
          domicilio presente o futuro, sin perjuicio de las normas imperativas de
          protección al consumidor aplicables en su jurisdicción.
        </p>
      </section>
    </LegalShell>
  );
}
