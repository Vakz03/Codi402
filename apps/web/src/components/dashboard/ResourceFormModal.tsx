"use client";

import { useEffect, useRef, useState } from "react";
import {
  ALLOWED_PREVIEW_IMAGE_MIMES,
  CreateResourceSchema,
  MAX_FILE_BYTES,
  MAX_PREVIEW_IMAGE_BYTES,
  UpdateResourceSchema,
  type AccessMode,
  type CreateResourceInput,
  type Resource,
  type ResourceType,
  type UpdateResourceInput,
} from "@codi402/shared";
import { getPublicCoverUrl } from "@/lib/api-client";
import { RESOURCE_TYPE_LABELS, formatBytes } from "@/lib/format";
import { readFileAsBase64, safeExternalUrl } from "@/lib/security";

interface ResourceFormModalProps {
  mode: "create" | "edit";
  initialResource?: Resource;
  onClose: () => void;
  onSaveCreate: (input: CreateResourceInput) => Promise<string | null>;
  onSaveEdit: (id: string, input: UpdateResourceInput) => Promise<string | null>;
}

const RESOURCE_TYPES: ResourceType[] = [
  "ARTICLE",
  "LINK",
  "FILE",
  "API_ENDPOINT",
];

export function ResourceFormModal({
  mode,
  initialResource,
  onClose,
  onSaveCreate,
  onSaveEdit,
}: ResourceFormModalProps) {
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [slug, setSlug] = useState(initialResource?.slug ?? "");
  const [title, setTitle] = useState(initialResource?.title ?? "");
  const [description, setDescription] = useState(
    initialResource?.description ?? "",
  );
  const [previewText, setPreviewText] = useState(
    initialResource?.previewText ?? "",
  );
  const [previewImageUrl, setPreviewImageUrl] = useState(
    initialResource?.previewImageUrl ?? "",
  );
  const [previewImageBase64, setPreviewImageBase64] = useState<string | null>(null);
  const [previewImageMimeType, setPreviewImageMimeType] = useState<
    (typeof ALLOWED_PREVIEW_IMAGE_MIMES)[number] | null
  >(null);
  const [previewImageName, setPreviewImageName] = useState<string>("");
  const [removeUploadedCover, setRemoveUploadedCover] = useState(false);
  const [type, setType] = useState<ResourceType>(
    initialResource?.type ?? "ARTICLE",
  );
  const [accessMode, setAccessMode] = useState<AccessMode>(
    initialResource?.accessMode ?? "ONE_TIME",
  );
  const [passDurationHours, setPassDurationHours] = useState(
    String(initialResource?.passDurationHours ?? 24),
  );
  const [priceMxn, setPriceMxn] = useState(
    initialResource ? String(initialResource.priceCents / 100) : "10",
  );
  const [maxUnlocks, setMaxUnlocks] = useState(
    initialResource?.maxUnlocks != null
      ? String(initialResource.maxUnlocks)
      : "",
  );
  const [active, setActive] = useState(initialResource?.active ?? true);

  const [contentMarkdown, setContentMarkdown] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [fileName, setFileName] = useState(initialResource?.fileName ?? "");
  const [fileMimeType, setFileMimeType] = useState(
    initialResource?.fileMimeType ?? "",
  );
  const [fileBase64, setFileBase64] = useState<string | undefined>(undefined);
  const [selectedFileSize, setSelectedFileSize] = useState<number | null>(
    initialResource?.fileSizeBytes ?? null,
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    titleInputRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.fileBase64;
      return next;
    });
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        fileBase64: "El archivo excede el máximo permitido de 5 MB.",
      }));
      e.target.value = "";
      return;
    }

    try {
      const b64 = await readFileAsBase64(file);
      setFileName(file.name);
      setFileMimeType(file.type || "application/octet-stream");
      setFileBase64(b64);
      setSelectedFileSize(file.size);
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        fileBase64:
          err instanceof Error ? err.message : "No se pudo leer el archivo.",
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsedPrice = Number(priceMxn);
    const priceCents = Number.isFinite(parsedPrice)
      ? Math.round(parsedPrice * 100)
      : -1;
    const parsedMax =
      maxUnlocks.trim() === "" ? null : Number(maxUnlocks.trim());
    const parsedHours = Number(passDurationHours);

    if (type === "LINK" && targetUrl.trim()) {
      if (!safeExternalUrl(targetUrl.trim())) {
        setFieldErrors({
          targetUrl: "La URL destino debe iniciar con http:// o https://",
        });
        return;
      }
    }

    if (mode === "create") {
      const candidate: Record<string, unknown> = {
        slug: slug.trim(),
        title: title.trim(),
        description: description.trim() || undefined,
        previewText: previewText.trim() || undefined,
        previewImageUrl: previewImageUrl.trim() || null,
        ...(previewImageBase64 && previewImageMimeType
          ? { previewImageBase64, previewImageMimeType }
          : {}),
        type,
        accessMode,
        passDurationHours: Number.isFinite(parsedHours) ? parsedHours : 24,
        priceCents,
        maxUnlocks: parsedMax,
        active,
        ...(type === "ARTICLE" && contentMarkdown.trim()
          ? { contentMarkdown }
          : {}),
        ...(type === "LINK" && targetUrl.trim()
          ? { targetUrl: targetUrl.trim() }
          : {}),
        ...(type === "FILE" && fileBase64
          ? {
              fileName,
              fileMimeType,
              fileBase64,
            }
          : {}),
      };

      const parsed = CreateResourceSchema.safeParse(candidate);
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          if (!errs[key]) errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }

      if (type === "ARTICLE" && !contentMarkdown.trim()) {
        setFieldErrors({
          contentMarkdown: "Ingresa el contenido Markdown del artículo.",
        });
        return;
      }
      if (type === "LINK" && !targetUrl.trim()) {
        setFieldErrors({ targetUrl: "Ingresa la URL privada de destino." });
        return;
      }
      if (type === "FILE" && !fileBase64) {
        setFieldErrors({
          fileBase64: "Selecciona un archivo (máximo 5 MB).",
        });
        return;
      }

      setIsSaving(true);
      const err = await onSaveCreate(parsed.data);
      setIsSaving(false);
      if (err) {
        setSubmitError(err);
      } else {
        onClose();
      }
      return;
    }

    if (!initialResource) return;
    const updateCandidate: Record<string, unknown> = {
      title: title.trim(),
      description: description.trim() || undefined,
      previewText: previewText.trim() || undefined,
      previewImageUrl: previewImageUrl.trim() || null,
      ...(removeUploadedCover
        ? { previewImageBase64: null, previewImageMimeType: null }
        : previewImageBase64 && previewImageMimeType
          ? { previewImageBase64, previewImageMimeType }
          : {}),
      type,
      accessMode,
      passDurationHours: Number.isFinite(parsedHours) ? parsedHours : 24,
      priceCents,
      maxUnlocks: parsedMax,
      active,
      ...(type === "ARTICLE" && contentMarkdown.trim()
        ? { contentMarkdown }
        : {}),
      ...(type === "LINK" && targetUrl.trim()
        ? { targetUrl: targetUrl.trim() }
        : {}),
      ...(type === "FILE" && fileBase64
        ? { fileName, fileMimeType, fileBase64 }
        : {}),
    };

    const parsedUpdate = UpdateResourceSchema.safeParse(updateCandidate);
    if (!parsedUpdate.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsedUpdate.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setIsSaving(true);
    const err = await onSaveEdit(initialResource.id, parsedUpdate.data);
    setIsSaving(false);
    if (err) {
      setSubmitError(err);
    } else {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2
              id="resource-modal-title"
              className="text-lg font-semibold text-text"
            >
              {mode === "create" ? "Crear recurso protegido" : "Editar recurso"}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Validado contra esquemas de @codi402/shared.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-border px-2.5 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-text"
          >
            Cerrar
          </button>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-danger-border bg-danger-bg p-3 text-sm text-danger-text"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="res-title" className="block text-sm font-medium text-text">
                Título
              </label>
              <input
                ref={titleInputRef}
                id="res-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={Boolean(fieldErrors.title)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
              {fieldErrors.title && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="res-slug" className="block text-sm font-medium text-text">
                Slug público (<code className="font-mono text-xs">/p/slug</code>)
              </label>
              <input
                id="res-slug"
                type="text"
                disabled={mode === "edit"}
                value={slug}
                onChange={(e) =>
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "-"),
                  )
                }
                placeholder="guia-sat-2026"
                aria-invalid={Boolean(fieldErrors.slug)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-text disabled:bg-surface-subtle disabled:text-muted"
              />
              {fieldErrors.slug && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.slug}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="res-type" className="block text-sm font-medium text-text">
                Tipo
              </label>
              <select
                id="res-type"
                value={type}
                onChange={(e) => setType(e.target.value as ResourceType)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {RESOURCE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="res-price" className="block text-sm font-medium text-text">
                Precio (MXN)
              </label>
              <input
                id="res-price"
                type="number"
                min={1}
                max={8000}
                step="0.5"
                value={priceMxn}
                onChange={(e) => setPriceMxn(e.target.value)}
                aria-invalid={Boolean(fieldErrors.priceCents)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text"
              />
              {fieldErrors.priceCents && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.priceCents}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-max-unlocks"
                className="block text-sm font-medium text-text"
              >
                Cupo máx. (opcional)
              </label>
              <input
                id="res-max-unlocks"
                type="number"
                min={1}
                max={1000000}
                value={maxUnlocks}
                onChange={(e) => setMaxUnlocks(e.target.value)}
                placeholder="Ilimitado"
                aria-invalid={Boolean(fieldErrors.maxUnlocks)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text"
              />
              {fieldErrors.maxUnlocks && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.maxUnlocks}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="res-mode" className="block text-sm font-medium text-text">
                Modo de acceso
              </label>
              <select
                id="res-mode"
                value={accessMode}
                onChange={(e) => setAccessMode(e.target.value as AccessMode)}
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              >
                <option value="ONE_TIME">Un solo uso (ONE_TIME)</option>
                <option value="TIME_PASS">Pase temporal (TIME_PASS)</option>
              </select>
            </div>

            {accessMode === "TIME_PASS" && (
              <div>
                <label
                  htmlFor="res-pass-hours"
                  className="block text-sm font-medium text-text"
                >
                  Duración del pase (horas)
                </label>
                <input
                  id="res-pass-hours"
                  type="number"
                  min={1}
                  max={720}
                  value={passDurationHours}
                  onChange={(e) => setPassDurationHours(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="res-desc" className="block text-sm font-medium text-text">
              Descripción pública (opcional)
            </label>
            <input
              id="res-desc"
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
          </div>

          <div>
            <label htmlFor="res-preview" className="block text-sm font-medium text-text">
              Vista previa gratuita antes del pago (opcional)
            </label>
            <textarea
              id="res-preview"
              rows={2}
              maxLength={1000}
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              className="mt-1 w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
          </div>

          <div className="space-y-2 rounded-md border border-border bg-surface-subtle p-3">
            <label
              htmlFor="res-preview-file"
              className="block text-xs font-medium text-text"
            >
              Imagen de portada en vista previa (opcional — sube PNG/JPG/WebP hasta 2 MB o pega URL)
            </label>
            <input
              id="res-preview-file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (
                  !(ALLOWED_PREVIEW_IMAGE_MIMES as readonly string[]).includes(
                    file.type,
                  )
                ) {
                  setSubmitError("Formato no soportado. Usa PNG, JPG, WebP o GIF.");
                  e.target.value = "";
                  return;
                }
                if (file.size > MAX_PREVIEW_IMAGE_BYTES) {
                  setSubmitError("La imagen de portada supera el límite de 2 MB.");
                  e.target.value = "";
                  return;
                }
                try {
                  const b64 = await readFileAsBase64(file);
                  setSubmitError(null);
                  setPreviewImageBase64(b64);
                  setPreviewImageMimeType(
                    file.type as (typeof ALLOWED_PREVIEW_IMAGE_MIMES)[number],
                  );
                  setPreviewImageName(file.name);
                  setRemoveUploadedCover(false);
                } catch {
                  setSubmitError("No se pudo leer la imagen seleccionada.");
                }
              }}
              className="block w-full text-xs text-muted file:mr-3 file:rounded-md file:border file:border-border-strong file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-text hover:file:bg-bg"
            />
            {previewImageName && (
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span className="truncate font-mono">{previewImageName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewImageBase64(null);
                    setPreviewImageMimeType(null);
                    setPreviewImageName("");
                  }}
                  className="font-medium text-danger-text hover:underline"
                >
                  Quitar
                </button>
              </div>
            )}
            <input
              id="res-preview-img"
              type="url"
              maxLength={1000}
              placeholder="O pega una URL externa https://.../portada.jpg"
              value={previewImageUrl}
              onChange={(e) => setPreviewImageUrl(e.target.value)}
              className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-xs text-text"
            />
            {previewImageBase64 && previewImageMimeType ? (
              <img
                src={`data:${previewImageMimeType};base64,${previewImageBase64}`}
                alt="Vista previa de portada subida"
                className="h-28 w-full rounded-md border border-border object-cover"
              />
            ) : !removeUploadedCover && initialResource?.hasPreviewImage ? (
              <div className="space-y-1.5">
                <img
                  src={getPublicCoverUrl(initialResource.slug)}
                  alt="Portada actual"
                  className="h-28 w-full rounded-md border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => setRemoveUploadedCover(true)}
                  className="text-[11px] font-medium text-danger-text hover:underline"
                >
                  Eliminar portada subida
                </button>
              </div>
            ) : safeExternalUrl(previewImageUrl) ? (
              <img
                src={safeExternalUrl(previewImageUrl) ?? undefined}
                alt="Vista previa de portada"
                className="h-28 w-full rounded-md border border-border object-cover"
              />
            ) : null}
          </div>

          {type === "ARTICLE" && (
            <div>
              <label
                htmlFor="res-markdown"
                className="block text-sm font-medium text-text"
              >
                Contenido Markdown {mode === "edit" ? "(dejar vacío para conservar actual)" : ""}
              </label>
              <textarea
                id="res-markdown"
                rows={5}
                value={contentMarkdown}
                onChange={(e) => setContentMarkdown(e.target.value)}
                placeholder="# Título del artículo&#10;Contenido exclusivo..."
                className="mt-1 w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-xs text-text"
              />
              {fieldErrors.contentMarkdown && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.contentMarkdown}
                </p>
              )}
            </div>
          )}

          {type === "LINK" && (
            <div>
              <label htmlFor="res-url" className="block text-sm font-medium text-text">
                URL privada de destino {mode === "edit" ? "(opcional para reemplazar)" : ""}
              </label>
              <input
                id="res-url"
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 min-h-[42px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-text"
              />
              {fieldErrors.targetUrl && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.targetUrl}
                </p>
              )}
            </div>
          )}

          {type === "FILE" && (
            <div>
              <label htmlFor="res-file" className="block text-sm font-medium text-text">
                Archivo descargable (máx. 5 MB)
              </label>
              <input
                id="res-file"
                type="file"
                onChange={handleFileChange}
                className="mt-1.5 block w-full text-sm text-muted file:mr-3 file:min-h-[38px] file:rounded-md file:border file:border-border-strong file:bg-surface-subtle file:px-3 file:text-xs file:font-semibold file:text-text"
              />
              {fileName && (
                <p className="mt-1 font-mono text-xs text-muted">
                  Archivo: {fileName} ({formatBytes(selectedFileSize)})
                </p>
              )}
              {fieldErrors.fileBase64 && (
                <p role="alert" className="mt-1 text-xs text-danger-text">
                  {fieldErrors.fileBase64}
                </p>
              )}
            </div>
          )}

          {type === "API_ENDPOINT" && (
            <p className="rounded-md border border-border bg-surface-subtle p-3 text-xs text-muted">
              Los recursos de tipo Endpoint API responden JSON estructurado al presentar
              el token <code className="font-mono">X-Payment-Proof</code>.
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <input
              id="res-active"
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            <label htmlFor="res-active" className="text-sm font-medium text-text">
              Recurso activo y visible en <code className="font-mono text-xs">/p/[slug]</code>
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-surface-subtle"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-5 py-2 text-sm font-semibold text-accent-text hover:bg-accent-hover disabled:opacity-60"
            >
              {isSaving
                ? "Guardando..."
                : mode === "create"
                  ? "Crear recurso"
                  : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
