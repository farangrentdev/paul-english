"use client";

import { useEffect, useState } from "react";
import { useSearchParams, usePathname } from "next/navigation";

export function AdminToast() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const saved = searchParams.get("saved");
  const deleted = searchParams.get("deleted");
  const token = saved ? `saved:${pathname}` : deleted ? `deleted:${pathname}` : null;

  const [dismissedToken, setDismissedToken] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    url.searchParams.delete("deleted");
    window.history.replaceState(null, "", url.pathname + url.search);

    const t = setTimeout(() => setDismissedToken(token), 3200);
    return () => clearTimeout(t);
  }, [token]);

  if (!token || dismissedToken === token) return null;
  const msg = saved ? "Изменения сохранены" : "Запись удалена";

  return (
    <div className="atoast" role="status" aria-live="polite">
      <span className="atoast__dot" aria-hidden />
      <span>{msg}</span>
    </div>
  );
}
