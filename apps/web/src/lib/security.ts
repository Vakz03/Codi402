import { MAX_FILE_BYTES } from "@codi402/shared";

const CREATOR_TOKEN_KEY = "codi402.creator.jwt";
const PROOF_KEY_PREFIX = "codi402.proof.";

interface StoredProof {
  proofToken: string;
  expiresAt: string | null;
}

/** Valida que una URL externa use exclusivamente http: o https:. */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Valida origen seguro para data:image/* solo si viene pre-renderizado. */
export function safeImageDataUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/** Limpia nombres de archivo descargables evitando path traversal o caracteres de control. */
export function sanitizeFileName(raw: string | null | undefined): string {
  const base = (raw ?? "recurso-codi402")
    .replace(/[/\\]/g, "_")
    .replace(/\.\.+/g, ".")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
  return base.length > 0 ? base.slice(0, 160) : "recurso-codi402";
}

/** Decodifica un payload base64 en Blob y dispara una descarga limpia liberando memoria. */
export function downloadBase64File(
  base64Raw: string,
  fileName: string | null | undefined,
  mimeType: string | null | undefined,
): { ok: true } | { ok: false; error: string } {
  try {
    const cleanBase64 = base64Raw
      .replace(/^data:[^;]+;base64,/i, "")
      .replace(/\s+/g, "");
    if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      return { ok: false, error: "El archivo recibido no tiene un formato Base64 válido." };
    }

    const binary = atob(cleanBase64);
    if (binary.length > MAX_FILE_BYTES) {
      return { ok: false, error: "El archivo supera el límite permitido de 5 MB." };
    }

    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    // Evita que un navegador intente interpretar HTML o SVG activo como documento descargado
    const safeMime =
      mimeType &&
      !/html|svg|javascript|ecmascript/i.test(mimeType)
        ? mimeType
        : "application/octet-stream";

    const blob = new Blob([bytes], { type: safeMime });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = sanitizeFileName(fileName);
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 10_000);

    return { ok: true };
  } catch {
    return { ok: false, error: "No fue posible preparar la descarga del archivo." };
  }
}

/** Convierte un File del input en Base64 puro validando el limite MAX_FILE_BYTES. */
export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error("El archivo supera el máximo permitido de 5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("No se pudo leer el archivo seleccionado."));
        return;
      }
      const commaIdx = reader.result.indexOf(",");
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error("Error al leer el archivo local."));
    reader.readAsDataURL(file);
  });
}

export function getStoredCreatorToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CREATOR_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredCreatorToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CREATOR_TOKEN_KEY, token);
  } catch {
    // Storage no disponible (modo privado estricto)
  }
}

export function clearStoredCreatorToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CREATOR_TOKEN_KEY);
  } catch {
    // Ignorar error de almacenamiento
  }
}

export function getStoredProofToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${PROOF_KEY_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredProof;
    if (!parsed.proofToken) return null;
    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(`${PROOF_KEY_PREFIX}${slug}`);
      return null;
    }
    return parsed.proofToken;
  } catch {
    return null;
  }
}

export function setStoredProofToken(
  slug: string,
  proofToken: string,
  expiresAt: string | null,
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredProof = { proofToken, expiresAt };
    window.localStorage.setItem(
      `${PROOF_KEY_PREFIX}${slug}`,
      JSON.stringify(payload),
    );
  } catch {
    // Ignorar si localStorage esta restringido
  }
}

export function clearStoredProofToken(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${PROOF_KEY_PREFIX}${slug}`);
  } catch {
    // Ignorar error de almacenamiento
  }
}

/** Construye un mensaje de error seguro para UI evitando exponer trazas tecnicas. */
export function normalizeUiError(
  message: string | null | undefined,
  fallback = "Ocurrió un error al comunicarse con el servidor.",
): string {
  if (!message) return fallback;
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 260) return fallback;
  return trimmed;
}
