import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; low?: string }>;
}) {
  const { q, low } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const onlyLow = low === "1";

  const students = await prisma.user.findMany({
    where: { role: "student" },
    orderBy: { createdAt: "desc" },
    include: {
      purchases: true,
      _count: { select: { lessons: true, payments: true } },
    },
  });

  const enriched = students.map((s) => {
    const lessonsTotal = s.purchases.reduce((sum, p) => sum + p.lessonsTotal, 0);
    const lessonsLeft = s.purchases.reduce(
      (sum, p) => sum + Math.max(0, p.lessonsTotal - p.lessonsUsed),
      0
    );
    const hasPackages = s.purchases.length > 0;
    return { ...s, lessonsLeft, lessonsTotal, hasPackages };
  });

  const lowCount = enriched.filter((s) => s.hasPackages && s.lessonsLeft <= 1).length;

  const filtered = enriched.filter((s) => {
    if (onlyLow && !(s.hasPackages && s.lessonsLeft <= 1)) return false;
    if (!query) return true;
    return (
      s.name.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      (s.phone ?? "").toLowerCase().includes(query) ||
      (s.packageName ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>Ученики</h1>
          <p className="admin__sub">Всего: {students.length}{filtered.length !== students.length ? ` · показано: ${filtered.length}` : ""}</p>
        </div>
        <Link className="btn btn--accent btn--sm" href="/admin/students/new">+ Добавить ученика</Link>
      </div>

      <div className="afilter">
        <form className="afilter__search" method="GET" action="/admin/students">
          {onlyLow && <input type="hidden" name="low" value="1" />}
          <input
            className="input"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Поиск по имени, email, телефону…"
            style={{ padding: "8px 12px", fontSize: 14 }}
          />
          <button className="btn btn--soft btn--sm">Найти</button>
          {q && (
            <Link className="btn btn--soft btn--sm" href={onlyLow ? "/admin/students?low=1" : "/admin/students"}>
              ×
            </Link>
          )}
        </form>

        <div className="afilter__tabs">
          <Link className={"atab" + (!onlyLow ? " on" : "")} href={q ? `/admin/students?q=${encodeURIComponent(q)}` : "/admin/students"}>
            Все <span className="atab__n">{students.length}</span>
          </Link>
          <Link className={"atab" + (onlyLow ? " on" : "")} href={`/admin/students?low=1${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
            Заканчивается пакет <span className="atab__n">{lowCount}</span>
          </Link>
        </div>
      </div>

      <div className="atable-wrap">
        <table className="atable">
          <thead>
            <tr>
              <th>Имя</th>
              <th>Email / телефон</th>
              <th>Пакет</th>
              <th>Осталось</th>
              <th>Занятий</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="muted">Ученики не найдены</td></tr>
            )}
            {filtered.map((s) => {
              const pct = s.lessonsTotal > 0 ? Math.min(100, Math.round((s.lessonsLeft / s.lessonsTotal) * 100)) : 0;
              return (
                <tr key={s.id}>
                  <td>
                    <Link href={`/admin/students/${s.id}`} className="row center gap12" style={{ textDecoration: "none" }}>
                      <span className="aavatar">{s.name[0]?.toUpperCase() ?? "?"}</span>
                      <b>{s.name}</b>
                    </Link>
                  </td>
                  <td>{s.email}<br /><span className="muted">{s.phone ?? "—"}</span></td>
                  <td className="muted">{s.packageName ?? "—"}</td>
                  <td>
                    {s.hasPackages ? (
                      <div>
                        <span className={"badge " + (s.lessonsLeft <= 1 ? "badge--warn" : "badge--new")}>
                          {s.lessonsLeft} из {s.lessonsTotal}
                        </span>
                        <div className="aminibar">
                          <div className={"aminibar__fill" + (s.lessonsLeft <= 1 ? " aminibar__fill--low" : "")} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="muted mono-num">{s._count.lessons}</td>
                  <td className="actions">
                    <Link className="btn btn--soft btn--sm" href={`/admin/students/${s.id}`}>Открыть →</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
