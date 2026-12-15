import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell, type LegalSection } from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Aviso de Privacidad y Uso de Datos",
  description:
    "Aviso de privacidad integral de AnyVent Technologies conforme a la LFPDPPP (México) y principios internacionales de protección de datos.",
};

const SECTIONS: LegalSection[] = [
  { id: "responsable", title: "1. Identidad del Responsable" },
  { id: "datos", title: "2. Datos Personales que Recabamos" },
  { id: "finalidades", title: "3. Finalidades del Tratamiento" },
  { id: "remisiones", title: "4. Remisiones y Proveedores Externos" },
  { id: "seguridad", title: "5. Conservación y Medidas de Seguridad" },
  { id: "arco", title: "6. Derechos ARCO y Derechos Internacionales" },
  { id: "cookies", title: "7. Cookies y Almacenamiento Local" },
  { id: "menores", title: "8. Menores de Edad" },
  { id: "cambios", title: "9. Cambios al Aviso de Privacidad" },
];

export default function PrivacidadPage() {
  return (
    <LegalShell
      active="privacidad"
      title="Aviso de Privacidad y Uso de Datos"
      subtitle="Información transparente sobre cómo AnyVent Technologies recaba, utiliza, resguarda y protege los datos personales tratados a través de sus sitios web, subdominios, aplicaciones y APIs, conforme a la legislación mexicana (LFPDPPP) y estándares internacionales aplicables."
      updatedAt="15 de diciembre de 2026"
      sections={SECTIONS}
    >
      <section id="responsable" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          1. Identidad del Responsable
        </h2>
        <p className="text-muted">
          En cumplimiento de la Ley Federal de Protección de Datos Personales en
          Posesión de los Particulares (LFPDPPP), su Reglamento y los Lineamientos del
          Aviso de Privacidad vigentes en los Estados Unidos Mexicanos,{" "}
          <strong className="text-text">AnyVent / AnyVent Technologies</strong>{" "}
          (“AnyVent”), operador de los portales y plataformas bajo{" "}
          <span className="font-mono text-xs text-text">anyvent.com.mx</span>, es
          responsable del tratamiento legítimo, controlado e informado de sus datos
          personales.
        </p>
        <p className="text-muted">
          Canal oficial de privacidad y atención de solicitudes:{" "}
          <a
            href="mailto:contacto@anyvent.com.mx"
            className="font-mono text-xs text-accent underline underline-offset-2"
          >
            contacto@anyvent.com.mx
          </a>
          .
        </p>
      </section>

      <section id="datos" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          2. Datos Personales que Recabamos
        </h2>
        <p className="text-muted">
          Aplicamos el principio de minimización de datos: solo solicitamos los datos
          estrictamente necesarios según la interacción que el titular decida realizar
          en nuestras Plataformas:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong className="text-text">Identificación y contacto:</strong> nombre o
            alias de creador, correo electrónico y mensajes enviados en formularios.
          </li>
          <li>
            <strong className="text-text">Credenciales de acceso:</strong> contraseña
            almacenada exclusivamente mediante hash criptográfico unidireccional
            (nunca en texto plano).
          </li>
          <li>
            <strong className="text-text">Datos operativos opcionales:</strong>{" "}
            identificadores de recepción (como CLABE interbancaria opcional si el
            usuario decide registrarla en su perfil) y contenidos o metadatos de los
            recursos que el usuario cree.
          </li>
          <li>
            <strong className="text-text">Datos técnicos y de seguridad:</strong>{" "}
            dirección IP, registros de solicitudes y comprobantes técnicos de
            operación (como referencias o claves de rastreo devueltas por proveedores
            externos) necesarios para prevenir abusos y validar accesos.
          </li>
        </ul>
        <p className="text-muted">
          <strong className="text-text">No recabamos datos sensibles</strong> ni
          almacenamos números de tarjetas bancarias, códigos CVV ni contraseñas de
          banca electrónica.
        </p>
      </section>

      <section id="finalidades" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          3. Finalidades del Tratamiento
        </h2>
        <p className="text-muted">
          Sus datos personales se tratan exclusivamente para las siguientes{" "}
          <strong className="text-text">finalidades primarias</strong> indispensables
          para la operación del servicio:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>Crear, autenticar y administrar cuentas de usuario y sus recursos.</li>
          <li>
            Validar confirmaciones técnicas de pago o acceso y emitir comprobantes
            criptográficos de desbloqueo.
          </li>
          <li>
            Proteger la seguridad de la infraestructura, prevenir fraude, spam y abuso
            automatizado (rate limiting).
          </li>
          <li>Atender solicitudes de soporte técnico o cumplimiento legal.</li>
        </ul>
        <p className="text-muted">
          AnyVent <strong className="text-text">no vende, alquila ni comercializa</strong>{" "}
          datos personales y no los utiliza para perfilado publicitario de terceros.
        </p>
      </section>

      <section id="remisiones" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          4. Remisiones y Proveedores Externos
        </h2>
        <p className="text-muted">
          Para operar las Plataformas de manera segura y continua, AnyVent podrá
          remitir datos técnicos estrictamente necesarios a proveedores de
          infraestructura en la nube (hospedaje web, servidores de aplicación, bases
          de datos gestionadas y DNS) así como a proveedores externos de pagos o APIs
          cuando una transacción lo requiera. Dichos terceros actúan como encargados o
          proveedores independientes sujetos a sus propias obligaciones de
          confidencialidad y seguridad, pudiendo alojar infraestructura en Estados
          Unidos u otras jurisdicciones con salvaguardas contractuales adecuadas.
        </p>
      </section>

      <section id="seguridad" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          5. Conservación y Medidas de Seguridad
        </h2>
        <p className="text-muted">
          Conservamos los datos personales únicamente durante el tiempo necesario para
          cumplir las finalidades descritas o las obligaciones legales aplicables.
          Implementamos medidas administrativas, técnicas y físicas razonables,
          incluyendo cifrado en tránsito (HTTPS/TLS), almacenamiento de contraseñas
          con hash, verificación criptográfica de webhooks y aislamiento de
          credenciales.
        </p>
      </section>

      <section id="arco" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          6. Derechos ARCO y Derechos Internacionales
        </h2>
        <p className="text-muted">
          Conforme a la LFPDPPP, usted tiene derecho a{" "}
          <strong className="text-text">
            Acceder, Rectificar, Cancelar u Oponerse (Derechos ARCO)
          </strong>{" "}
          al tratamiento de sus datos personales, así como a revocar su consentimiento
          o limitar el uso y divulgación de su información. Cuando resulte aplicable a
          usuarios ubicados fuera de México (por ejemplo, bajo el RGPD/GDPR en el EEE o
          leyes estatales como CCPA/CPRA), también reconocemos los derechos de
          supresión, rectificación y portabilidad de datos.
        </p>
        <p className="text-muted">
          Para ejercer cualquiera de estos derechos, envíe una solicitud a{" "}
          <a
            href="mailto:contacto@anyvent.com.mx"
            className="font-mono text-xs text-accent underline underline-offset-2"
          >
            contacto@anyvent.com.mx
          </a>{" "}
          indicando su nombre, correo registrado, la descripción clara de su solicitud
          y documentación que acredite su identidad. Responderemos en un plazo máximo
          de 20 días hábiles y, de resultar procedente, haremos efectiva la
          determinación dentro de los 15 días hábiles siguientes.
        </p>
      </section>

      <section id="cookies" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          7. Cookies y Almacenamiento Local
        </h2>
        <p className="text-muted">
          Nuestras Plataformas operan bajo un esquema de cero rastreo publicitario y
          utilizan únicamente almacenamiento local técnico indispensable para sesiones
          y comprobantes de acceso. Consulte el detalle completo en nuestra{" "}
          <Link
            href="/cookies"
            className="text-accent underline underline-offset-2"
          >
            Política de Cookies y Almacenamiento Local
          </Link>
          .
        </p>
      </section>

      <section id="menores" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          8. Menores de Edad
        </h2>
        <p className="text-muted">
          Nuestras Plataformas no están dirigidas a menores de 18 años ni recaban
          intencionalmente sus datos personales. Si detecta que un menor ha
          proporcionado información sin autorización, notifíquelo a{" "}
          <a
            href="mailto:contacto@anyvent.com.mx"
            className="font-mono text-xs text-accent underline underline-offset-2"
          >
            contacto@anyvent.com.mx
          </a>{" "}
          para proceder a su eliminación inmediata.
        </p>
      </section>

      <section id="cambios" className="scroll-mt-24 space-y-2.5">
        <h2 className="font-mono text-base font-bold text-[#262626]">
          9. Cambios al Aviso de Privacidad
        </h2>
        <p className="text-muted">
          AnyVent podrá actualizar este Aviso de Privacidad para reflejar cambios
          normativos, técnicos u operativos. La versión vigente estará siempre
          disponible en esta misma dirección con su fecha de última actualización.
        </p>
      </section>
    </LegalShell>
  );
}
