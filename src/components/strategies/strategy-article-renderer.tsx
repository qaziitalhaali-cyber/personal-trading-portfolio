import * as React from "react";
import Link from "next/link";

interface StrategyArticleRendererProps {
  title?: string;
  content: string;
  mediaUrlMap?: Record<string, string>;
  className?: string;
}

const IMAGE_LINE_REGEX = /^!\[([^\]]*)\]\(([^)]+)\)$/;

/**
 * Renders inline bold (**text**), italic (*text* or _text_), and navigation links ([label](url))
 * safely as React elements without raw HTML injection.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Navigation link: [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      const isSafe =
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("/") ||
        href.startsWith("#");

      if (!isSafe) return <span key={idx}>{label}</span>;

      if (href.startsWith("http://") || href.startsWith("https://")) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-700 dark:text-emerald-400 underline-offset-2 hover:underline"
          >
            {label}
          </a>
        );
      }

      return (
        <Link
          key={idx}
          href={href}
          className="font-medium text-emerald-700 dark:text-emerald-400 underline-offset-2 hover:underline"
        >
          {label}
        </Link>
      );
    }

    // Bold: **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic: *text* or _text_
    if (
      ((part.startsWith("*") && part.endsWith("*")) ||
        (part.startsWith("_") && part.endsWith("_"))) &&
      part.length > 2
    ) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function resolveImageSrc(rawUrl: string, mediaUrlMap?: Record<string, string>): string | null {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("media://")) {
    const id = trimmed.slice("media://".length);
    return mediaUrlMap?.[id] ?? null;
  }
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  return null;
}

export function StrategyArticleRenderer({
  title,
  content,
  mediaUrlMap,
  className = "",
}: StrategyArticleRendererProps) {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Heading 2 (## Heading)
    if (line.startsWith("## ")) {
      blocks.push(
        <h3
          key={blockKey++}
          className="pt-4 text-lg sm:text-xl font-bold uppercase tracking-wide text-foreground"
        >
          {renderInlineTokens(line.slice(3).trim())}
        </h3>
      );
      i++;
      continue;
    }

    // Heading 3 (### Subheading)
    if (line.startsWith("### ")) {
      blocks.push(
        <h4
          key={blockKey++}
          className="pt-2 text-base font-semibold tracking-tight text-foreground"
        >
          {renderInlineTokens(line.slice(4).trim())}
        </h4>
      );
      i++;
      continue;
    }

    // Standalone Reference Image (![caption](media://id or https://...))
    const imgMatch = line.match(IMAGE_LINE_REGEX);
    if (imgMatch) {
      const caption = imgMatch[1]?.trim();
      const src = resolveImageSrc(imgMatch[2], mediaUrlMap);
      blocks.push(
        <figure key={blockKey++} className="my-5 space-y-1.5">
          {src ? (
            <div className="overflow-hidden rounded border bg-background">
              <a href={src} target="_blank" rel="noreferrer">
                <img
                  src={src}
                  alt={caption || "Strategy reference chart"}
                  className="w-full max-h-[520px] object-contain bg-card"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          ) : (
            <div className="rounded border border-dashed bg-muted/30 px-4 py-8 text-center text-xs text-muted-foreground">
              Reference image unavailable ({caption || "chart"})
            </div>
          )}
          {caption && (
            <figcaption className="text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Bullet List (- item or * item)
    if (line.startsWith("- ") || line.startsWith("* ")) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        if (current.startsWith("- ") || current.startsWith("* ")) {
          items.push(current.slice(2).trim());
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ul key={blockKey++} className="list-disc pl-5 space-y-1.5 text-[15px] leading-7 text-foreground/90">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineTokens(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Standard Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        current.startsWith("## ") ||
        current.startsWith("### ") ||
        current.startsWith("- ") ||
        current.startsWith("* ") ||
        IMAGE_LINE_REGEX.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i++;
    }

    blocks.push(
      <p key={blockKey++} className="text-[15px] leading-7 text-foreground/90">
        {renderInlineTokens(paraLines.join(" "))}
      </p>
    );
  }

  return (
    <article className={`space-y-3.5 ${className}`}>
      {title && (
        <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-foreground leading-tight">
          {title}
        </h2>
      )}
      {blocks.length > 0 ? (
        blocks
      ) : (
        <p className="text-sm text-muted-foreground italic">
          No strategy write-up added yet.
        </p>
      )}
    </article>
  );
}
