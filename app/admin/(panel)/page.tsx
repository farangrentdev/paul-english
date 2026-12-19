import Link from "next/link";
import { prisma } from "@/lib/db";
import { addDays, todayKey } from "@/lib/week";

const fmt = (n: number) => n.toLocaleString("ru-RU") + " ₽";

const LEAD_LABEL: Record<string, string> = {
  new: "новая",
  contacted: "связались",
  booked: "записан",
  done: "готово",
};

export default async function AdminDashboard() {
  const today = todayKey();
  const nextWeek = addDays(today, 7);

  const [
    newLeads,
    totalLeads,
    students,
    paidAgg,
    recentLeads,
    recentPayments,
    upcomingSlots,
    openSlotsWeek,
    studentsWithPackages,
  ] = await Promise.all([
    prisma.lead.count({ where: { status: "new" } }),
    prisma.lead.count(),
    prisma.user.count({ where: { role: "student" } }),
    prisma.payment.aggregate({ where: { status: "paid" }, _sum: { amount: true } }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.payment.findMany({
      where: { status: "paid" },
      orderBy: { paidAt: "desc" },
      take: 5,
      include: { user: true },
    }),
    prisma.scheduleSlot.findMany({
      where: { status: "booked", date: { gte: today } },
      orderBy: [{ date: "asc" }, { time: "asc" }],
      include: { teacher: true, bookedBy: true, member: true },
      take: 6,
    }),
    prisma.scheduleSlot.count({
      where: { status: "open", date: { gte: today, lte: nextWeek } },
    }),
    prisma.user.findMany({
      where: { role: "student", purchases: { some: {} } },
      include: { purchases: true },
    }),
  ]);

  const lowBalanceStudents = studentsWithPackages
    .map((s) => {
      const total = s.purchases.reduce((acc, p) => acc + p.lessonsTotal, 0);
      const left = s.purchases.reduce((acc, p) => acc + Math.max(0, p.lessonsTotal - p.lessonsUsed), 0);
      return { id: s.id, name: s.name, packageName: s.packageName, total, left };
    })
    .filter((s) => s.left <= 2)
    .sort((a, b) => a.left - b.left)
    .slice(0, 5);

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>Командный центр</h1>
          <p className="admin__sub">Оперативная сводка школы на сегодня: заявки, уроки, балансы и оплаты.</p>
        </div>
        <div className="row gap8" style={{ flexWrap: "wrap" }}>
          <Link href="/admin/schedule" className="btn btn--soft btn--sm">Календарь →</Link>
          <Link href="/admin/students/new" className="btn btn--accent btn--sm">+ Ученик</Link>
        </div>
      </div>

      {/* Направляющий фокус-баннер */}
      <div className="afocus">
        <div>
          <span className="upper" style={{ color: "var(--accent)", fontSize: 11 }}>Фокус дня</span>
          <div className="afocus__title">
            {newLeads > 0
              ? `Есть ${newLeads} новых заявок — лучше ответить в ближайший час`
              : lowBalanceStudents.length > 0
                ? `У ${lowBalanceStudents.length} учеников заканчивается пакет занятий`
                : "Всё спокойно — можно открыть слоты на следующую неделю"}
          </div>
          <p className="afocus__sub">
            Свободных окон на ближайшие 7 дней: {openSlotsWeek} · Ближайших записей: {upcomingSlots.length}
          </p>
        </div>

        <div className="afocus__pills">
          {newLeads > 0 && (
            <Link href="/admin/leads?status=new" className="afocus__pill afocus__pill--hot">
              <span>Разобрать заявки ({newLeads})</span>
              <span className="afocus__arrow">→</span>
            </Link>
          )}
          {lowBalanceStudents.length > 0 && (
            <Link href="/admin/students?low=1" className="afocus__pill">
              <span>Продлить пакеты ({lowBalanceStudents.length})</span>
              <span className="afocus__arrow">→</span>
            </Link>
          )}
          <Link href="/admin/schedule" className="afocus__pill">
            <span>Управлять расписанием</span>
            <span className="afocus__arrow">→</span>
          </Link>
        </div>
      </div>

      {/* KPI */}
      <div className="adash">
        <Link href="/admin/leads?status=new" className="adash__card">
          <div className="adash__top">
            <span className="adash__label">Новые заявки</span>
            <span className={"adash__ico" + (newLeads > 0 ? " adash__ico--accent" : "")}>✦</span>
          </div>
          <div className="adash__num">{newLeads}</div>
          <div className="adash__meta">
            <span>всего заявок: {totalLeads}</span>
            <span className="adash__go">→</span>
          </div>
        </Link>

        <Link href="/admin/schedule" className="adash__card">
          <div className="adash__top">
            <span className="adash__label">Записей впереди</span>
            <span className="adash__ico">◷</span>
          </div>
          <div className="adash__num">{upcomingSlots.length}</div>
          <div className="adash__meta">
            <span>свободно за 7 дн.: {openSlotsWeek}</span>
            <span className="adash__go">→</span>
          </div>
        </Link>

        <Link href="/admin/students" className="adash__card">
          <div className="adash__top">
            <span className="adash__label">Учеников</span>
            <span className="adash__ico">☺</span>
          </div>
          <div className="adash__num">{students}</div>
          <div className="adash__meta">
            <span>на продление: {lowBalanceStudents.length}</span>
            <span className="adash__go">→</span>
          </div>
        </Link>

        <Link href="/admin/payments?status=paid" className="adash__card">
          <div className="adash__top">
            <span className="adash__label">Оплачено всего</span>
            <span className="adash__ico">₽</span>
          </div>
          <div className="adash__num" style={{ fontSize: 26 }}>{fmt(paidAgg._sum.amount ?? 0)}</div>
          <div className="adash__meta">
            <span>подтверждённые платежи</span>
            <span className="adash__go">→</span>
          </div>
        </Link>
      </div>

      {/* 2-колоночный рабочий экран */}
      <div className="awork">
        {/* Левая колонка: Ближайшие уроки + Заявки */}
        <div>
          <div className="apanel">
            <div className="apanel__head">
              <h2>Ближайшие занятия</h2>
              <Link href="/admin/schedule" className="linklike" style={{ fontSize: 13 }}>Открыть календарь →</Link>
            </div>
            <div className="alist">
              {upcomingSlots.length === 0 && (
                <div className="apanel__body muted" style={{ fontSize: 14 }}>
                  Пока нет активных записей на ближайшие дни.
                </div>
              )}
              {upcomingSlots.map((slot) => (
                <Link
                  key={slot.id}
                  href={slot.bookedByUserId ? `/admin/students/${slot.bookedByUserId}` : "/admin/schedule"}
                  className="alist__item"
                >
                  <div className="aavatar aavatar--accent mono-num" style={{ width: 48, borderRadius: 10, fontSize: 13 }}>
                    {slot.time}
                  </div>
                  <div className="grow">
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {slot.member?.name ?? slot.bookedBy?.name ?? "Ученик"}
                    </div>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {slot.date === today ? "Сегодня" : slot.date} · педагог {slot.teacher.name}
                    </div>
                  </div>
                  <span className="badge">{slot.date === today ? "сегодня" : slot.date.slice(5)}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="apanel">
            <div className="apanel__head">
              <h2>Последние заявки</h2>
              <Link href="/admin/leads" className="linklike" style={{ fontSize: 13 }}>Все заявки →</Link>
            </div>
            <div className="alist">
              {recentLeads.length === 0 && (
                <div className="apanel__body muted" style={{ fontSize: 14 }}>Заявок пока нет.</div>
              )}
              {recentLeads.map((l) => (
                <Link key={l.id} href="/admin/leads" className="alist__item">
                  <div className="aavatar">{l.name[0]?.toUpperCase() ?? "?"}</div>
                  <div className="grow">
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{l.name}</div>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {l.contactType}: {l.contactValue}{l.level ? ` · ${l.level}` : ""}
                    </div>
                  </div>
                  <span className={"badge " + (l.status === "new" ? "badge--new" : "")}>
                    {LEAD_LABEL[l.status] ?? l.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Правая колонка: Продление пакетов + Платежи */}
        <div>
          <div className="apanel">
            <div className="apanel__head">
              <h2>Заканчиваются пакеты</h2>
              <Link href="/admin/students?low=1" className="linklike" style={{ fontSize: 13 }}>Все →</Link>
            </div>
            <div className="alist">
              {lowBalanceStudents.length === 0 && (
                <div className="apanel__body muted" style={{ fontSize: 14 }}>
                  У всех учеников с пакетами достаточно занятий.
                </div>
              )}
              {lowBalanceStudents.map((s) => {
                const pct = s.total > 0 ? Math.min(100, Math.round((s.left / s.total) * 100)) : 0;
                return (
                  <Link key={s.id} href={`/admin/students/${s.id}?tab=packages`} className="alist__item">
                    <div className="aavatar">{s.name[0]?.toUpperCase() ?? "?"}</div>
                    <div className="grow">
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                      <div className="muted" style={{ fontSize: 12.5 }}>{s.packageName ?? "Пакет"}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className={"badge " + (s.left === 0 ? "badge--warn" : "badge--new")}>
                        {s.left} ост.
                      </span>
                      <div className="aminibar">
                        <div className={"aminibar__fill" + (s.left <= 1 ? " aminibar__fill--low" : "")} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="apanel">
            <div className="apanel__head">
              <h2>Последние платежи</h2>
              <Link href="/admin/payments" className="linklike" style={{ fontSize: 13 }}>История →</Link>
            </div>
            <div className="alist">
              {recentPayments.length === 0 && (
                <div className="apanel__body muted" style={{ fontSize: 14 }}>Платежей пока нет.</div>
              )}
              {recentPayments.map((p) => (
                <Link key={p.id} href={`/admin/students/${p.userId}?tab=packages`} className="alist__item">
                  <div className="grow">
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.user.name}</div>
                    <div className="muted" style={{ fontSize: 12.5 }}>{p.packageName} · {p.period}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="mono-num" style={{ fontWeight: 750, fontSize: 14 }}>{fmt(p.amount)}</div>
                    <div className="muted mono-num" style={{ fontSize: 11.5 }}>
                      {p.paidAt ? new Date(p.paidAt).toLocaleDateString("ru-RU") : "—"}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
