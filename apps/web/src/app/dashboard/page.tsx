export default function DashboardPage() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Panel de Creador y Developers</h1>
      <p style={{ color: "var(--muted)", fontSize: 14 }}>
        Area de trabajo de ByOswaldo65: conectar login, CRUD de recursos protegidos,
        cupos maximos (<code>maxUnlocks</code>), metricas de desbloqueos y snippet
        embebible usando <code>apiClient</code>.
      </p>
    </main>
  );
}
