import React from "react";
import { safeExternalUrl } from "@/lib/security";

interface SafeMarkdownProps {
  markdown: string;
}

type InlineToken =
  | { kind: "text"; value: string }
  | { kind: "strong"; value: string }
  | { kind: "em"; value: string }
  | { kind: "code"; value: string }
  | { kind: "link"; label: string; href: string };

function tokenizeInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: "text", value: line.slice(lastIndex, match.index) });
    }

    const raw = match[0] ?? "";
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ kind: "strong", value: raw.slice(2, -2) });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push({ kind: "em", value: raw.slice(1, -1) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ kind: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
      if (linkMatch) {
        const label = linkMatch[1] ?? raw;
        const safeHref = safeExternalUrl(linkMatch[2]);
        if (safeHref) {
          tokens.push({ kind: "link", label, href: safeHref });
        } else {
          tokens.push({ kind: "text", value: label });
        }
      } else {
        tokens.push({ kind: "text", value: raw });
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: "text", value: line.slice(lastIndex) });
  }
  return tokens;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  return tokenizeInline(line).map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    switch (tok.kind) {
      case "strong":
        return (
          <strong key={key} className="font-semibold text-text">
            {tok.value}
          </strong>
        );
      case "em":
        return (
          <em key={key} className="italic">
            {tok.value}
          </em>
        );
      case "code":
        return (
          <code
            key={key}
            className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[0.875em] text-text"
          >
            {tok.value}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={tok.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            {tok.label}
          </a>
        );
      default:
        return <React.Fragment key={key}>{tok.value}</React.Fragment>;
    }
  });
}

/** Renderizador Markdown estricto a nodos React sin dangerouslySetInnerHTML ni HTML crudo. */
export function SafeMarkdown({ markdown }: SafeMarkdownProps) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trimStart().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (current.trimStart().startsWith("```")) break;
        codeLines.push(current);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4 font-mono text-xs leading-relaxed text-text"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h4 key={`h4-${i}`} className="mt-5 text-base font-semibold text-text">
          {renderInline(line.slice(4), `h4-${i}`)}
        </h4>,
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h3 key={`h3-${i}`} className="mt-6 text-lg font-semibold text-text">
          {renderInline(line.slice(3), `h3-${i}`)}
        </h3>,
      );
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      blocks.push(
        <h2 key={`h2-${i}`} className="mt-6 text-xl font-semibold tracking-tight text-text">
          {renderInline(line.slice(2), `h2-${i}`)}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className="border-l-2 border-accent pl-4 text-sm text-muted"
        >
          {renderInline(line.slice(2), `q-${i}`)}
        </blockquote>,
      );
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (!/^\s*[-*]\s+/.test(current)) break;
        items.push(current.replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-text">
          {items.map((item, idx) => (
            <li key={`li-${i}-${idx}`}>{renderInline(item, `ul-${i}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (!/^\s*\d+\.\s+/.test(current)) break;
        items.push(current.replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-text">
          {items.map((item, idx) => (
            <li key={`oli-${i}-${idx}`}>{renderInline(item, `ol-${i}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (
        !current.trim() ||
        current.startsWith("#") ||
        current.startsWith("> ") ||
        current.trimStart().startsWith("```") ||
        /^\s*[-*]\s+/.test(current) ||
        /^\s*\d+\.\s+/.test(current)
      ) {
        break;
      }
      paraLines.push(current.trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="text-sm leading-relaxed text-text sm:text-base sm:leading-7">
        {renderInline(paraLines.join(" "), `p-${i}`)}
      </p>,
    );
  }

  return <div className="space-y-4">{blocks}</div>;
}
