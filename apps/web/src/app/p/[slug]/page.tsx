import type { Metadata } from "next";
import Link from "next/link";
import type { PublicResourcePreview } from "@codi402/shared";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { PaywallClient } from "@/components/paywall/PaywallClient";
import { apiClient, getPublicCoverUrl } from "@/lib/api-client";
import { formatMxnCents } from "@/lib/format";
import { normalizeUiError, safeExternalUrl } from "@/lib/security";

export const dynamic = "force-dynamic";

interface PublicPaywallPageProps {
  params: Promise<{ slug: string }>;
}

async function fetchPublicPreviewSafe(slug: string): Promise<{
  preview: PublicResourcePreview | null;
  error: string | null;
}> {
  try {
    const res = await apiClient.resources.getPublicPreview(slug);
    if (res.ok) {
      return { preview: res.data, error: null };
    }
    return {
      preview: null,
      error: normalizeUiError(
        res.error.message,
        "El recurso no existe o no está activo.",
      ),
    };
  } catch {
    return {
      preview: null,
      error:
        "No fue posible conectar con el servidor API. Verifica que esté encendido e intenta de nuevo.",
    };
  }
}

export async function generateMetadata({
  params,
}: PublicPaywallPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await fetchPublicPreviewSafe(slug);

  if (!preview) {
    return {
      title: `Recurso ${slug}`,
      description: "Paywall HTTP 402 con micropagos CoDi en MXN.",
    };
  }

  const title = `${preview.title} (${formatMxnCents(preview.priceCents)})`;
  const description =
    preview.description ??
    `Desbloquea ${preview.title} por ${formatMxnCents(preview.priceCents)} vía CoDi con 0% de comisión.`;
  const safeImage = preview.hasPreviewImage
    ? getPublicCoverUrl(preview.slug)
    : safeExternalUrl(preview.previewImageUrl);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(safeImage ? { images: [{ url: safeImage }] } : {}),
    },
  };
}

export default async function PublicPaywallPage({
  params,
}: PublicPaywallPageProps) {
  const { slug } = await params;
  const { preview, error } = await fetchPublicPreviewSafe(slug);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <SiteHeader current="paywall" />

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-border pb-3">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center text-xs font-medium text-muted no-underline hover:text-text"
          >
            ← Volver al inicio
          </Link>
          <span className="font-mono text-[11px] text-muted">/p/{slug}</span>
        </div>

        <PaywallClient
          slug={slug}
          initialPreview={preview}
          initialFetchError={error}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
