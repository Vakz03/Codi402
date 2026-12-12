"use client";

import { useState } from "react";
import {
  LoginSchema,
  RegisterSchema,
  type AuthResponse,
} from "@codi402/shared";
import { apiClient } from "@/lib/api-client";
import { normalizeUiError } from "@/lib/security";

interface CreatorAuthPanelProps {
  onAuthenticated: (auth: AuthResponse) => void;
}

type AuthTab = "login" | "register";

export function CreatorAuthPanel({ onAuthenticated }: CreatorAuthPanelProps) {
  const [tab, setTab] = useState<AuthTab>("login");
  const [creatorName, setCreatorName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clabe, setClabe] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function switchTab(next: AuthTab) {
    setTab(next);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    if (tab === "login") {
      const parsed = LoginSchema.safeParse({
        email: email.trim(),
        password,
      });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          if (!errs[key]) errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await apiClient.auth.login(parsed.data);
        if (!res.ok) {
          setFormError(
            normalizeUiError(res.error.message, "Credenciales incorrectas."),
          );
          return;
        }
        onAuthenticated(res.data);
      } catch {
        setFormError(
          "No se pudo conectar con la API de autenticación. Verifica que el backend esté activo.",
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const cleanedClabe = clabe.replace(/\s+/g, "");
    const parsed = RegisterSchema.safeParse({
      creatorName: creatorName.trim(),
      email: email.trim(),
      password,
      ...(cleanedClabe ? { clabe: cleanedClabe } : {}),
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiClient.auth.register(parsed.data);
      if (!res.ok) {
        setFormError(
          normalizeUiError(res.error.message, "No fue posible crear la cuenta."),
        );
        return;
      }
      onAuthenticated(res.data);
    } catch {
      setFormError(
        "No se pudo conectar con la API de registro. Verifica que el backend esté activo.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="auth-heading"
      className="mx-auto max-w-md rounded-lg border border-border bg-surface p-6"
    >
      <p className="font-mono text-xs text-muted">ACCESO CREADORES</p>
      <h1 id="auth-heading" className="mt-1 text-2xl font-semibold text-text">
        {tab === "login" ? "Iniciar sesión" : "Crear cuenta de creador"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        Administra recursos protegidos con HTTP 402, cupos y métricas en MXN.
      </p>

      <div
        role="tablist"
        aria-label="Modo de autenticación"
        className="mt-5 grid grid-cols-2 rounded-md border border-border bg-surface-subtle p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "login"}
          onClick={() => switchTab("login")}
          className={`min-h-[40px] rounded text-sm font-medium transition-colors ${
            tab === "login"
              ? "bg-surface text-text shadow-xs"
              : "text-muted hover:text-text"
          }`}
        >
          Entrar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "register"}
          onClick={() => switchTab("register")}
          className={`min-h-[40px] rounded text-sm font-medium transition-colors ${
            tab === "register"
              ? "bg-surface text-text shadow-xs"
              : "text-muted hover:text-text"
          }`}
        >
          Registrarme
        </button>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-danger-border bg-danger-bg p-3 text-sm text-danger-text"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {tab === "register" && (
          <div>
            <label
              htmlFor="auth-creator-name"
              className="block text-sm font-medium text-text"
            >
              Nombre de creador o negocio
            </label>
            <input
              id="auth-creator-name"
              type="text"
              autoComplete="name"
              required
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.creatorName)}
              aria-describedby={
                fieldErrors.creatorName ? "auth-creator-name-error" : undefined
              }
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
            {fieldErrors.creatorName && (
              <p
                id="auth-creator-name-error"
                role="alert"
                className="mt-1 text-xs text-danger-text"
              >
                {fieldErrors.creatorName}
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium text-text">
            Correo electrónico
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
            className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
          {fieldErrors.email && (
            <p
              id="auth-email-error"
              role="alert"
              className="mt-1 text-xs text-danger-text"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-sm font-medium text-text"
          >
            Contraseña
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby="auth-password-help auth-password-error"
            className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
          <p id="auth-password-help" className="mt-1 text-xs text-muted">
            Mínimo 8 caracteres.
          </p>
          {fieldErrors.password && (
            <p
              id="auth-password-error"
              role="alert"
              className="mt-1 text-xs text-danger-text"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        {tab === "register" && (
          <div>
            <label htmlFor="auth-clabe" className="block text-sm font-medium text-text">
              CLABE interbancaria CoDi (opcional)
            </label>
            <input
              id="auth-clabe"
              type="text"
              inputMode="numeric"
              maxLength={18}
              value={clabe}
              onChange={(e) => setClabe(e.target.value.replace(/[^\d]/g, ""))}
              aria-invalid={Boolean(fieldErrors.clabe)}
              aria-describedby="auth-clabe-help auth-clabe-error"
              placeholder="012180001234567890"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-text"
            />
            <p id="auth-clabe-help" className="mt-1 text-xs text-muted">
              18 dígitos numéricos para recibir liquidaciones CoDi.
            </p>
            {fieldErrors.clabe && (
              <p
                id="auth-clabe-error"
                role="alert"
                className="mt-1 text-xs text-danger-text"
              >
                {fieldErrors.clabe}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-text transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? "Procesando..."
            : tab === "login"
              ? "Iniciar sesión"
              : "Crear cuenta"}
        </button>
      </form>
    </section>
  );
}
