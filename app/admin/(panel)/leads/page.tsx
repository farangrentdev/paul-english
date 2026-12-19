import Link from "next/link";
import { prisma } from "@/lib/db";
import { parseList } from "@/lib/json";
import { LeadStatus } from "@/components/admin/LeadStatus";

const STATUSES = [
  { key: "all", label: "Все" },
  { key: "new", label: "Новые" },
  { key: "contacted", label: "Связались" },
  { key: "booked", label: "Записан" },
  { key: "done", label: "Завершено" },
];

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const activeStatus = status && STATUSES.some((s) => s.key === status) ? status : "all";
  const query = (q ?? "").trim().toLowerCase();

  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" } });

  const counts = new Map<string, number>();
  for (const l of leads) counts.set(l.status, (counts.get(l.status) ?? 0) + 1);

  const filtered = leads.filter((l) => {
    if (activeStatus !== "all" && l.status !== activeStatus) return false;
    if (!query) return true;
    return (
      l.name.toLowerCase().includes(query) ||
      l.contactValue.toLowerCase().includes(query) ||
      (l.level ?? "").toLowerCase().includes(query)
    );
  });

  const href = (st: string) =>
    `/admin/leads${st === "all" && !q ? "" : `?${new URLSearchParams({ ...(st !== "all" ? { status: st } : {}), ...(q ? { q } : {}) }).toString()}`}`;

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>Заявки</h1>
          <p className="admin__sub">С формы «Бесплатное пробное». Всего: {leads.length}</p>
        </div>
      </div>

      <div className="afilter">
        <div className="afilter__tabs">
          {STATUSES.map((s) => (
            <Link key={s.key} href={href(s.key)} className={"atab" + (activeStatus === s.key ? " on" : "")}>
              {s.label}
              <span className="atab__n">{s.key === "all" ? leads.length : counts.get(s.key) ?? 0}</span>
            </Link>
          ))}
        </div>

        <form className="afilter__search" method="GET" action="/admin/leads">
          {activeStatus !== "all" && <input type="hidden" name="status" value={activeStatus} />}
          <input
            className="input"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Поиск по имени или контакту…"
            style={{ padding: "8px 12px", fontSize: 14 }}
          />
          <button className="btn btn--soft btn--sm">Найти</button>
        </form>
      </div>

      <div className="atable-wrap">
        <table className="atable">
          <thead>
            <tr>
              <th>Имя</th>
              <th>Контакт</th>
              <th>Уровень</th>
              <th>Цели / время</th>
              <th>Дата</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={6} className="muted">Заявок не найдено</td></tr>}
            {filtered.map((l) => {
              const goals = parseList(l.goals);
              const days = parseList(l.days);
              return (
                <tr key={l.id}>
                  <td><b>{l.name}</b></td>
                  <td>{l.contactType}<br /><span className="muted">{l.contactValue}</span></td>
                  <td className="muted">{l.level ?? "—"}</td>
                  <td className="muted">
                    {goals.join(", ") || "—"}
                    {(days.length > 0 || l.time) && <><br />{days.join(", ")} {l.time ? `· ${l.time}` : ""}</>}
                  </td>
                  <td className="muted mono-num">
                    {new Date(l.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}
                  </td>
                  <td><LeadStatus id={l.id} status={l.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
