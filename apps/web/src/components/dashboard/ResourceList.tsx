"use client";

import { useState } from "react";
import Link from "next/link";
import type { Resource } from "@codi402/shared";
import {
  ACCESS_MODE_LABELS,
  RESOURCE_TYPE_LABELS,
  formatMxnCents,
} from "@/lib/format";
import { SnippetCopyBox } from "./SnippetCopyBox";

interface ResourceListProps {
  resources: Resource[];
  onEdit: (resource: Resource) => void;
  onToggleActive: (resource: Resource) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ResourceList({
  resources,
  onEdit,
  onToggleActive,
  onDelete,
}: ResourceListProps) {
  const [openSnippetId, setOpenSnippetId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (resources.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-base font-semibold text-text">
          Aún no tienes recursos protegidos
        </p>
        <p className="mt-1 text-sm text-muted">
          Crea tu primer artículo, archivo, enlace o endpoint para cobrar con CoDi sin
          comisiones.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {resources.map((res) => {
        const isSnippetOpen = openSnippetId === res.id;
        const isConfirmingDelete = confirmDeleteId === res.id;
        const isBusy = busyId === res.id;

        return (
          <li
            key={res.id}
            className="rounded-lg border border-border bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      res.active
                        ? "border border-success-border bg-success-bg text-success-text"
                        : "border border-border bg-surface-subtle text-muted"
                    }`}
                  >
                    {res.active ? "ACTIVO" : "PAUSADO"}
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {RESOURCE_TYPE_LABELS[res.type]} ·{" "}
                    {ACCESS_MODE_LABELS[res.accessMode]}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-text">{res.title}</h3>

                <p className="font-mono text-xs text-muted">
                  /p/{res.slug}
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-4 border-t border-border pt-3 text-sm sm:border-t-0 sm:pt-0 sm:text-right">
                <div>
                  <dt className="text-xs text-muted">Precio</dt>
                  <dd className="font-mono font-semibold tabular-nums text-text">
                    {formatMxnCents(res.priceCents, false)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Cupos</dt>
                  <dd className="font-mono font-semibold tabular-nums text-text">
                    {res.unlockCount}
                    {res.maxUnlocks !== null ? ` / ${res.maxUnlocks}` : " / ∞"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Ingresos</dt>
                  <dd className="font-mono font-semibold tabular-nums text-accent">
                    {formatMxnCents(res.totalRevenueCents, false)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <Link
                href={`/p/${res.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-text no-underline hover:bg-surface-subtle"
              >
                Abrir paywall
              </Link>

              <button
                type="button"
                onClick={() =>
                  setOpenSnippetId(isSnippetOpen ? null : res.id)
                }
                aria-expanded={isSnippetOpen}
                className="inline-flex min-h-[38px] items-center rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
              >
                {isSnippetOpen ? "Ocultar snippet" : "Snippet y enlace"}
              </button>

              <button
                type="button"
                onClick={() => onEdit(res)}
                className="inline-flex min-h-[38px] items-center rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
              >
                Editar
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  setBusyId(res.id);
                  await onToggleActive(res);
                  setBusyId(null);
                }}
                className="inline-flex min-h-[38px] items-center rounded-md border border-border bg-surface-subtle px-3 text-xs font-medium text-text hover:border-border-strong disabled:opacity-60"
              >
                {res.active ? "Pausar" : "Activar"}
              </button>

              {!isConfirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(res.id)}
                  className="ml-auto inline-flex min-h-[38px] items-center rounded-md border border-danger-border bg-surface px-3 text-xs font-medium text-danger-text hover:bg-danger-bg"
                >
                  Eliminar
                </button>
              ) : (
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(res.id);
                      await onDelete(res.id);
                      setBusyId(null);
                      setConfirmDeleteId(null);
                    }}
                    className="inline-flex min-h-[38px] items-center rounded-md bg-danger-text px-3 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="inline-flex min-h-[38px] items-center rounded-md border border-border px-3 text-xs font-medium text-muted hover:text-text"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            {isSnippetOpen && <SnippetCopyBox slug={res.slug} />}
          </li>
        );
      })}
    </ul>
  );
}
