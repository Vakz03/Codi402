import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "48px 20px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid var(--border)",
          paddingBottom: 16,
          marginBottom: 40,
        }}
      >
        <strong>Codi402</strong>
        <nav style={{ display: "flex", gap: 16, fontSize: 14 }}>
          <Link href="/p/guia-sat-freelancers-2026">Demo Paywall</Link>
          <Link href="/dashboard">Panel Creador</Link>
        </nav>
      </header>

      <section style={{ marginBottom: 32 }}>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>
          PROTOCOLO HTTP 402 EN MXN SOBRE CODI / PEY
        </p>
        <h1 style={{ fontSize: 32, lineHeight: 1.2, marginBottom: 14 }}>
          Micropagos web y APIs en pesos mexicanos, con 0% de comision y sin
          suscripciones.
        </h1>
        <p style={{ color: "var(--muted)", maxWidth: 660, marginBottom: 24 }}>
          Cualquier sitio web, creador o API puede responder HTTP 402 Payment
          Required con un QR CoDi dinamico. El usuario paga desde su app bancaria
          en 2 segundos directo a la cuenta del comercio y recibe un token
          criptografico anti-compartir.
        </p>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link
            href="/p/guia-sat-freelancers-2026"
            style={{
              background: "var(--accent)",
              color: "var(--accent-text)",
              padding: "10px 16px",
              borderRadius: 4,
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Probar demo paywall ($5 MXN)
          </Link>
          <Link
            href="/dashboard"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              padding: "10px 16px",
              borderRadius: 4,
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Abrir panel de creadores
          </Link>
        </div>
      </section>
    </main>
  );
}
