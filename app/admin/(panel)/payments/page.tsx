import Link from "next/link";
import { prisma } from "@/lib/db";

const fmt = (n: number) => n.toLocaleString("ru-RU") + " ₽";
const STATUS: Record<string, string> = {
  paid: "оплачено",
  pending: "ожидает",
  failed: "ошибка",
  canceled: "отменён",
};

const TABS = [
  { key: "all", label: "Все" },
  { key: "paid", label: "Оплачено" },
  { key: "pending", label: "Ожидает" },
  { key: "failed", label: "Ошибка" },
];

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const active = status && TABS.some((t) => t.key === status) ? status : "all";

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: true },
  });

  const filtered = active === "all" ? payments : payments.filter((p) => p.status === active);
  const sumFiltered = filtered.reduce((acc, p) => acc + p.amount, 0);

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>Платежи</h1>
          <p className="admin__sub">
            Показано: {filtered.length} · на сумму <b style={{ color: "var(--ink)" }}>{fmt(sumFiltered)}</b>
          </p>
        </div>
      </div>

      <div className="afilter">
        <div className="afilter__tabs">
          {TABS.map((t) => {
            const count = t.key === "all" ? payments.length : payments.filter((p) => p.status === t.key).length;
            return (
              <Link
                key={t.key}
                href={t.key === "all" ? "/admin/payments" : `/admin/payments?status=${t.key}`}
                className={"atab" + (active === t.key ? " on" : "")}
              >
                {t.label} <span className="atab__n">{count}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="atable-wrap">
        <table className="atable">
          <thead>
            <tr><th>Ученик</th><th>Пакет</th><th>Сумма</th><th>Статус</th><th>Создан</th><th>Оплачен</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={6} className="muted">Платежей нет</td></tr>}
            {filtered.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/students/${p.userId}`} style={{ textDecoration: "none" }}>
                    <b>{p.user.name}</b>
                  </Link>
                  <br />
                  <span className="muted">{p.user.email}</span>
                </td>
                <td>{p.packageName} · {p.period}</td>
                <td className="mono-num"><b>{fmt(p.amount)}</b></td>
                <td>
                  <span className={"badge " + (p.status === "paid" ? "badge--ok" : p.status === "failed" ? "badge--warn" : "")}>
                    {STATUS[p.status] ?? p.status}
                  </span>
                </td>
                <td className="muted mono-num">{new Date(p.createdAt).toLocaleDateString("ru-RU")}</td>
                <td className="muted mono-num">{p.paidAt ? new Date(p.paidAt).toLocaleDateString("ru-RU") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
