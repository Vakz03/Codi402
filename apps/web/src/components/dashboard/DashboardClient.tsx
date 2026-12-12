"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  AuthResponse,
  CreateResourceInput,
  CreatorProfile,
  Resource,
  UpdateResourceInput,
} from "@codi402/shared";
import { apiClient } from "@/lib/api-client";
import { formatMxnCents } from "@/lib/format";
import {
  clearStoredCreatorToken,
  getStoredCreatorToken,
  normalizeUiError,
  setStoredCreatorToken,
} from "@/lib/security";
import { CreatorAuthPanel } from "./CreatorAuthPanel";
import { ByokSdkGuide } from "./ByokSdkGuide";
import { ResourceFormModal } from "./ResourceFormModal";
import { ResourceList } from "./ResourceList";

type SessionState =
  | { status: "checking" }
  | { status: "unauthenticated" }
  | { status: "api_error"; message: string }
  | { status: "authenticated"; token: string; creator: CreatorProfile };

export function DashboardClient() {
  const [session, setSession] = useState<SessionState>({ status: "checking" });
  const [resources, setResources] = useState<Resource[]>([]);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [modalState, setModalState] = useState<
    | { open: false }
    | { open: true; mode: "create" }
    | { open: true; mode: "edit"; resource: Resource }
  >({ open: false });

  const loadAuthenticatedData = useCallback(async (token: string) => {
    try {
      const [meRes, listRes] = await Promise.all([
        apiClient.auth.me(token),
        apiClient.resources.list(token),
      ]);

      if (!meRes.ok) {
        if (meRes.error.code === "UNAUTHORIZED") {
          clearStoredCreatorToken();
          setSession({ status: "unauthenticated" });
          return;
        }
        setSession({
          status: "api_error",
          message: normalizeUiError(meRes.error.message),
        });
        return;
      }

      setSession({ status: "authenticated", token, creator: meRes.data });
      if (listRes.ok) {
        setResources(listRes.data);
        setDashboardError(null);
      } else {
        setDashboardError(normalizeUiError(listRes.error.message));
      }
    } catch {
      setSession({
        status: "api_error",
        message:
          "No hay conexión con la API de Codi402. Verifica que el backend esté activo e intenta de nuevo.",
      });
    }
  }, []);

  useEffect(() => {
    const token = getStoredCreatorToken();
    if (!token) {
      setSession({ status: "unauthenticated" });
      return;
    }
    void loadAuthenticatedData(token);
  }, [loadAuthenticatedData]);

  async function handleAuthenticated(auth: AuthResponse) {
    setStoredCreatorToken(auth.accessToken);
    setSession({
      status: "authenticated",
      token: auth.accessToken,
      creator: auth.creator,
    });
    try {
      const listRes = await apiClient.resources.list(auth.accessToken);
      if (listRes.ok) {
        setResources(listRes.data);
        setDashboardError(null);
      } else {
        setDashboardError(normalizeUiError(listRes.error.message));
      }
    } catch {
      setDashboardError("Sesión iniciada, pero no se pudieron cargar los recursos.");
    }
  }

  function handleLogout() {
    clearStoredCreatorToken();
    setResources([]);
    setDashboardError(null);
    setSession({ status: "unauthenticated" });
  }

  async function handleCreateResource(
    input: CreateResourceInput,
  ): Promise<string | null> {
    if (session.status !== "authenticated") return "Sesión expirada.";
    try {
      const res = await apiClient.resources.create(session.token, input);
      if (!res.ok) {
        return normalizeUiError(res.error.message, "No se pudo crear el recurso.");
      }
      setResources((prev) => [res.data, ...prev]);
      setLiveAnnouncement(`Recurso ${res.data.title} creado.`);
      return null;
    } catch {
      return "Error de red al crear el recurso.";
    }
  }

  async function handleUpdateResource(
    id: string,
    input: UpdateResourceInput,
  ): Promise<string | null> {
    if (session.status !== "authenticated") return "Sesión expirada.";
    try {
      const res = await apiClient.resources.update(session.token, id, input);
      if (!res.ok) {
        return normalizeUiError(
          res.error.message,
          "No se pudo actualizar el recurso.",
        );
      }
      setResources((prev) => prev.map((r) => (r.id === id ? res.data : r)));
      setLiveAnnouncement(`Recurso ${res.data.title} actualizado.`);
      return null;
    } catch {
      return "Error de red al actualizar el recurso.";
    }
  }

  async function handleToggleActive(resource: Resource) {
    const err = await handleUpdateResource(resource.id, {
      active: !resource.active,
    });
    if (err) setDashboardError(err);
  }

  async function handleDeleteResource(id: string) {
    if (session.status !== "authenticated") return;
    try {
      const res = await apiClient.resources.remove(session.token, id);
      if (!res.ok) {
        setDashboardError(normalizeUiError(res.error.message));
        return;
      }
      setResources((prev) => prev.filter((r) => r.id !== id));
      setLiveAnnouncement("Recurso eliminado.");
    } catch {
      setDashboardError("Error de red al eliminar el recurso.");
    }
  }

  const metrics = useMemo(() => {
    let totalRevenueCents = 0;
    let totalUnlocks = 0;
    let activeCount = 0;
    let limitedCount = 0;
    for (const r of resources) {
      totalRevenueCents += r.totalRevenueCents;
      totalUnlocks += r.unlockCount;
      if (r.active) activeCount++;
      if (r.maxUnlocks !== null) limitedCount++;
    }
    return { totalRevenueCents, totalUnlocks, activeCount, limitedCount };
  }, [resources]);

  if (session.status === "checking") {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-lg border border-border bg-surface p-5">
          <p className="text-sm text-muted">Verificando sesión de creador...</p>
        </div>
      </div>
    );
  }

  if (session.status === "unauthenticated") {
    return <CreatorAuthPanel onAuthenticated={handleAuthenticated} />;
  }

  if (session.status === "api_error") {
    return (
      <section
        role="alert"
        className="mx-auto max-w-lg rounded-lg border border-border bg-surface p-6"
      >
        <h1 className="text-xl font-semibold text-text">
          Conexión pendiente con la API
        </h1>
        <p className="mt-2 text-sm text-muted">{session.message}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              const token = getStoredCreatorToken();
              if (token) {
                setSession({ status: "checking" });
                void loadAuthenticatedData(token);
              } else {
                setSession({ status: "unauthenticated" });
              }
            }}
            className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-text hover:bg-accent-hover"
          >
            Reintentar conexión
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[44px] items-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-surface-subtle"
          >
            Cerrar sesión local
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Cabecera de cuenta */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-5">
        <div>
          <p className="font-mono text-xs text-muted">PANEL DE CREADOR</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text">
            {session.creator.creatorName}
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            {session.creator.email}
            {session.creator.clabe
              ? ` · CLABE ${session.creator.clabe}`
              : " · Sin CLABE configurada"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModalState({ open: true, mode: "create" })}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-text hover:bg-accent-hover"
          >
            + Nuevo recurso
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-surface-subtle"
          >
            Cerrar sesión
          </button>
        </div>
      </section>

      {dashboardError && (
        <div
          role="alert"
          className="rounded-md border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
        >
          {dashboardError}
        </div>
      )}

      {/* KPIs en tira contable continua */}
      <section aria-labelledby="kpis-heading">
        <h2 id="kpis-heading" className="sr-only">
          Métricas generales
        </h2>
        <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-4 lg:divide-y-0">
          <div className="p-4">
            <dt className="text-xs text-muted">Ingresos totales</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-accent">
              {formatMxnCents(metrics.totalRevenueCents)}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs text-muted">Desbloqueos</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-text">
              {metrics.totalUnlocks}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs text-muted">Recursos activos</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-text">
              {metrics.activeCount} / {resources.length}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs text-muted">Con cupo limitado</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-text">
              {metrics.limitedCount}
            </dd>
          </div>
        </dl>
      </section>

      {/* Lista de recursos */}
      <section aria-labelledby="resources-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="resources-heading" className="text-lg font-semibold text-text">
            Recursos protegidos
          </h2>
          <span className="font-mono text-xs text-muted">
            {resources.length} registrados
          </span>
        </div>

        <ResourceList
          resources={resources}
          onEdit={(resource) =>
            setModalState({ open: true, mode: "edit", resource })
          }
          onToggleActive={handleToggleActive}
          onDelete={handleDeleteResource}
        />
      </section>

      <ByokSdkGuide />

      {modalState.open && (
        <ResourceFormModal
          mode={modalState.mode}
          initialResource={
            modalState.mode === "edit" ? modalState.resource : undefined
          }
          onClose={() => setModalState({ open: false })}
          onSaveCreate={handleCreateResource}
          onSaveEdit={handleUpdateResource}
        />
      )}
    </div>
  );
}
