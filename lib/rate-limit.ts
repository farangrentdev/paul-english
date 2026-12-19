import { headers } from "next/headers";

type Bucket = { hits: number[] };

const store = new Map<string, Bucket>();
let lastCleanup = Date.now();

function cleanup(now: number, maxWindowMs: number) {
  if (now - lastCleanup < 60_000) return;
  lastCleanup = now;
  for (const [key, bucket] of store) {
    const fresh = bucket.hits.filter((t) => now - t < maxWindowMs);
    if (fresh.length === 0) store.delete(key);
    else bucket.hits = fresh;
  }
}

/** Извлекает IP клиента за reverse-proxy (Caddy). */
export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const xff = h.get("x-forwarded-for");
    if (xff) {
      const first = xff.split(",")[0]?.trim();
      if (first) return first;
    }
    return h.get("x-real-ip")?.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Простой in-memory rate-limiter (скользящее окно) для однопроцессного Node/Docker.
 * Возвращает { allowed: true } или { allowed: false, retryAfterSec }.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  cleanup(now, Math.max(windowMs, 15 * 60_000));

  const existing = store.get(key);
  const hits = (existing?.hits ?? []).filter((t) => now - t < windowMs);

  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    store.set(key, { hits });
    return { allowed: false, retryAfterSec };
  }

  hits.push(now);
  store.set(key, { hits });
  return { allowed: true };
}
