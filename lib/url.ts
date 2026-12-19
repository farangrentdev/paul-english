/**
 * Защита от XSS через опасные схемы (`javascript:`, `data:`, `vbscript:`)
 * в пользовательских и CMS-ссылках (`meetingUrl`, `fileUrl`, `socials`).
 */
export function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Локальные относительные пути (но не protocol-relative //evil.com)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    ) {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}
