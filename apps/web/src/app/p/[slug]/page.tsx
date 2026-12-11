export default async function PublicPaywallPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px" }}>
      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
        HTTP 402 PAYMENT REQUIRED
      </p>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Recurso: {slug}</h1>
      <p style={{ color: "var(--muted)", fontSize: 14 }}>
        Area de trabajo de ByOswaldo65: cargar vista previa con{" "}
        <code>apiClient.resources.getPublicPreview</code>, solicitar{" "}
        <code>apiClient.gate.access</code>, mostrar QR CoDi, hacer polling a{" "}
        <code>apiClient.payments.getById</code> y desbloquear contenido con
        comprobante <code>claveRastreo</code>.
      </p>
    </main>
  );
}
