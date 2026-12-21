export interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * XSS-safe JSON-LD structured data emitter for Google, Bing & LLM search.
 * Escapes `<` as `\u003c` so untrusted text can never break out of the script tag.
 */
export function JsonLd({ data }: JsonLdProps) {
  const safeJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
