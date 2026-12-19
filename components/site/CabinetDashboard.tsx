"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteModals } from "./SiteModals";
import type { PayTarget } from "./Payment";
import { logoutAction } from "@/lib/actions/auth";
import { cancelMyBooking } from "@/lib/actions/schedule";

type Lesson = {
  id: string;
  time: string;
  dateLabel: string;
  date: string | null;
  topic: string;
  status: string;
  memberId: string | null;
  memberName?: string | null;
  teacherName?: string | null;
  meetingUrl?: string | null;
  slotId?: string | null;
};
type Balance = { id: string; packageName: string; total: number; used: number; left: number };
type Member = { id: string; name: string; relation: string; note?: string | null; isSelf: boolean };
type Journal = { id: string; mark: string; topic: string; date: string; note: string; homework?: string | null };
type Mat = { id: string; tag: string; title: string; size: string; fileUrl: string | null };
type Pay = { id: string; period: string; amount: number; status: string; packageName: string };

const TABS = [
  { id: "home", t: "Обзор" },
  { id: "sched", t: "Расписание" },
  { id: "journal", t: "Журнал" },
  { id: "mats", t: "Материалы" },
  { id: "pay", t: "Оплата" },
];

const fmt = (n: number) => n.toLocaleString("ru-RU") + " ₽";

export function CabinetDashboard({
  name,
  packageName,
  initialTab,
  lessons,
  journal,
  materials,
  payments,
  payTarget,
  balances,
  members,
  stats,
  paidBanner,
}: {
  name: string;
  packageName: string | null;
  initialTab: string;
  lessons: Lesson[];
  journal: Journal[];
  materials: Mat[];
  payments: Pay[];
  payTarget: PayTarget | null;
  balances: Balance[];
  members: Member[];
  stats: { journal: number; upcoming: number; lastMark: string; left: number; total: number };
  paidBanner: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { openPay } = useSiteModals();

  const switchTab = (nextTab: string) => {
    setTab(nextTab);
    setNotice(null);
    setError(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "home") url.searchParams.delete("tab");
      else url.searchParams.set("tab", nextTab);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const upcomingLessons = lessons.filter((l) => l.status !== "done" && l.status !== "canceled");
  const next = upcomingLessons.find((l) => l.status === "soon") ?? upcomingLessons[0];
  const filteredLessons =
    memberFilter === "all" ? lessons : lessons.filter((l) => l.memberId === memberFilter);
  const lowBalance = stats.total > 0 && stats.left <= 2;

  const handleCancelOrReschedule = (lesson: Lesson, goSchedule: boolean) => {
    if (!lesson.slotId) {
      router.push("/schedule");
      return;
    }
    const msg = goSchedule
      ? `Отменить запись на ${lesson.dateLabel} в ${lesson.time} и выбрать другое время?`
      : `Отменить запись на ${lesson.dateLabel} в ${lesson.time}?`;
    if (!window.confirm(msg)) return;

    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await cancelMyBooking(lesson.slotId!);
      if (!res.ok) {
        setError(res.error ?? "Не удалось отменить запись");
        return;
      }
      if (goSchedule) {
        router.push("/schedule");
      } else {
        setNotice(`Запись на ${lesson.dateLabel} в ${lesson.time} отменена. Слот снова свободен.`);
        router.refresh();
      }
    });
  };

  return (
    <div className="page cab">
      <div className="wrap cab__grid">
        <aside className="cab__side">
          <div className="cab__user card--soft">
            <span className="ravatar" style={{ width: 44, height: 44, fontSize: 18 }}>{name[0]}</span>
            <div className="grow">
              <div style={{ fontWeight: 700, fontSize: 15.5, lineHeight: 1.2 }}>{name}</div>
              <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                {packageName ? `Пакет «${packageName}»` : "Без активного пакета"}
              </div>
            </div>
          </div>

          <nav className="cab__nav" aria-label="Разделы кабинета">
            {TABS.map((x) => (
              <button
                key={x.id}
                className={"cab__navi" + (tab === x.id ? " on" : "")}
                onClick={() => switchTab(x.id)}
              >
                <span>{x.t}</span>
                {x.id === "sched" && stats.upcoming > 0 && (
                  <span className="cab__pill mono-num">{stats.upcoming}</span>
                )}
                {x.id === "pay" && (lowBalance || payTarget) && (
                  <span className="cab__alert" title="Требует внимания">!</span>
                )}
              </button>
            ))}
          </nav>

          <Link href="/schedule" className="btn btn--accent btn--sm" style={{ marginTop: 14, width: "100%", justifyContent: "center" }}>
            + Записаться на урок
          </Link>

          <form action={logoutAction}>
            <button className="btn btn--soft btn--sm" style={{ marginTop: 8, width: "100%", justifyContent: "center" }}>
              Выйти
            </button>
          </form>
        </aside>

        <div className="cab__main">
          {paidBanner && <div className="flash flash--ok">✓ Оплата прошла! Пакет активен — чек и баланс уже обновлены.</div>}
          {notice && <div className="flash flash--ok">✓ {notice}</div>}
          {error && <div className="flash" style={{ background: "var(--danger-soft)", borderColor: "rgba(192,57,43,0.35)", color: "var(--danger)" }}>{error}</div>}

          {tab === "home" && (
            <>
              <div className="cab__header">
                <div>
                  <span className="kicker">Личный кабинет</span>
                  <h1 className="cab__title">Привет, {name}!</h1>
                </div>
                <Link href="/schedule" className="btn btn--accent btn--sm">
                  Выбрать время →
                </Link>
              </div>

              <div className="cab__kpis">
                <div className="cab__kpi card--soft">
                  <span className="muted">Осталось занятий</span>
                  <div className="cab__kpinum mono-num">{stats.left}</div>
                  {lowBalance && <span className="tag tag--warn" style={{ marginTop: 6 }}>Пора продлить</span>}
                </div>
                <div className="cab__kpi card--soft">
                  <span className="muted">Впереди по плану</span>
                  <div className="cab__kpinum mono-num">{stats.upcoming}</div>
                </div>
                <div className="cab__kpi card--soft">
                  <span className="muted">Записей в журнале</span>
                  <div className="cab__kpinum mono-num">{stats.journal}</div>
                </div>
                <div className="cab__kpi card--soft">
                  <span className="muted">Последняя оценка</span>
                  <div className="cab__kpinum">{stats.lastMark}</div>
                </div>
              </div>

              <div className="cab__cards">
                <div className="cab__big card--soft">
                  <div className="row between center gap12">
                    <span className="tag tag--accent">Ближайшее занятие</span>
                    {next?.teacherName && <span className="muted" style={{ fontSize: 13 }}>педагог: {next.teacherName}</span>}
                  </div>
                  {next ? (
                    <>
                      <div className="cab__next">
                        <div className="cab__nexttime mono-num">{next.time}</div>
                        <div className="grow">
                          <div style={{ fontWeight: 700, fontSize: 17 }}>{next.dateLabel}</div>
                          <div className="muted" style={{ fontSize: 14.5, marginTop: 2 }}>
                            {next.topic}
                            {next.memberName ? ` · занимается ${next.memberName}` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="row gap12" style={{ flexWrap: "wrap", marginTop: "auto" }}>
                        {next.meetingUrl ? (
                          <a className="btn btn--accent btn--sm" href={next.meetingUrl} target="_blank" rel="noreferrer">
                            Подключиться к уроку ↗
                          </a>
                        ) : (
                          <span className="tag tag--soft">Ссылка на урок появится здесь</span>
                        )}
                        <button
                          className="btn btn--soft btn--sm"
                          disabled={pending}
                          onClick={() => handleCancelOrReschedule(next, true)}
                        >
                          Перенести
                        </button>
                      </div>
                    </>
                  ) : (
                    <div style={{ marginTop: 8 }}>
                      <p className="muted" style={{ marginBottom: 14 }}>Пока нет запланированных занятий.</p>
                      <Link href="/schedule" className="btn btn--accent btn--sm">Записаться в расписании →</Link>
                    </div>
                  )}
                </div>

                {payTarget ? (
                  <div className="cab__remind card--soft">
                    <span className={lowBalance ? "tag tag--warn" : "tag tag--soft"}>
                      {lowBalance ? "Заканчивается пакет" : "Продление"}
                    </span>
                    <div style={{ fontWeight: 700, fontSize: 17, marginTop: 12 }}>
                      Пакет «{payTarget.packageName}»
                    </div>
                    <p className="muted" style={{ fontSize: 14.5, margin: "4px 0 16px" }}>
                      {payTarget.period} · онлайн-оплата картой
                    </p>
                    <button
                      className="btn btn--ink btn--sm"
                      style={{ marginTop: "auto", justifyContent: "center" }}
                      onClick={() => openPay(payTarget)}
                    >
                      Оплатить {fmt(payTarget.amount)}
                    </button>
                  </div>
                ) : (
                  <div className="cab__remind card--soft">
                    <span className="tag tag--soft">Баланс</span>
                    <p className="muted" style={{ fontSize: 14.5, margin: "12px 0 16px" }}>
                      Посмотреть активные пакеты и историю оплат можно во вкладке «Оплата».
                    </p>
                    <button className="btn btn--soft btn--sm" style={{ marginTop: "auto" }} onClick={() => switchTab("pay")}>
                      Перейти к оплатам →
                    </button>
                  </div>
                )}
              </div>

              {balances.length > 0 && (
                <div className="card--soft" style={{ padding: "20px 22px" }}>
                  <div className="row between center" style={{ marginBottom: 14 }}>
                    <h2 style={{ fontSize: 17, fontWeight: 700 }}>Прогресс по пакетам</h2>
                    <button className="linklike" style={{ fontSize: 13.5 }} onClick={() => switchTab("pay")}>
                      Подробнее
                    </button>
                  </div>
                  <div className="stack gap12">
                    {balances.map((b) => {
                      const pct = b.total > 0 ? Math.min(100, Math.round((b.left / b.total) * 100)) : 0;
                      return (
                        <div key={b.id} className="cab__pkg">
                          <div className="row between center gap12">
                            <b>{b.packageName}</b>
                            <span className="mono-num muted" style={{ fontSize: 13.5 }}>
                              осталось <b style={{ color: "var(--ink)" }}>{b.left}</b> из {b.total}
                            </span>
                          </div>
                          <div className="cab__bar" aria-hidden>
                            <div className="cab__barfill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {members.filter((m) => !m.isSelf).length > 0 && (
                <div className="card--soft" style={{ padding: "20px 22px" }}>
                  <div className="row between center" style={{ marginBottom: 12 }}>
                    <h2 style={{ fontSize: 17, fontWeight: 700 }}>Кто занимается на аккаунте</h2>
                    <span className="muted" style={{ fontSize: 13 }}>список ведёт преподаватель</span>
                  </div>
                  <div className="cab__members">
                    {members.map((m) => (
                      <div className="cab__member" key={m.id}>
                        <b>{m.name}</b>
                        <span className="muted" style={{ fontSize: 13 }}>
                          {m.isSelf ? "владелец" : m.relation}
                        </span>
                        {m.note && <span className="muted" style={{ fontSize: 12.5 }}>{m.note}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "sched" && (
            <>
              <div className="cab__header">
                <div>
                  <span className="kicker">Занятия</span>
                  <h1 className="cab__title">Расписание</h1>
                </div>
                <Link href="/schedule" className="btn btn--accent btn--sm">+ Записаться</Link>
              </div>

              {members.length > 1 && (
                <div className="bk__chips">
                  <button
                    className="chip"
                    data-on={memberFilter === "all"}
                    onClick={() => setMemberFilter("all")}
                  >
                    Все ({lessons.length})
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      className="chip"
                      data-on={memberFilter === m.id}
                      onClick={() => setMemberFilter(m.id)}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="cab__list">
                {filteredLessons.length === 0 && (
                  <div className="card--soft" style={{ padding: 24 }}>
                    <p className="muted" style={{ margin: 0 }}>Занятий пока нет. Выберите удобный слот в онлайн-расписании.</p>
                  </div>
                )}
                {filteredLessons.map((l) => (
                  <div className={"cab__row card--soft" + (l.status === "soon" ? " hot" : "")} key={l.id}>
                    <div className="cab__rowtime">
                      <b className="mono-num">{l.time}</b>
                      <span className="muted">{l.dateLabel}</span>
                    </div>
                    <div className="grow">
                      <b>{l.topic}</b>
                      {(l.memberName || l.teacherName) && (
                        <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                          {l.memberName ? `занимается ${l.memberName}` : ""}
                          {l.memberName && l.teacherName ? " · " : ""}
                          {l.teacherName ? `педагог ${l.teacherName}` : ""}
                        </div>
                      )}
                    </div>
                    <div className="row gap8 center" style={{ flexWrap: "wrap" }}>
                      {l.status === "done" ? (
                        <span className="tag tag--ok">✓ проведено</span>
                      ) : l.status === "canceled" ? (
                        <span className="tag tag--soft">отменено</span>
                      ) : (
                        <>
                          {l.meetingUrl && (
                            <a className="btn btn--accent btn--sm" href={l.meetingUrl} target="_blank" rel="noreferrer">
                              Подключиться ↗
                            </a>
                          )}
                          <button
                            className="btn btn--soft btn--sm"
                            disabled={pending}
                            onClick={() => handleCancelOrReschedule(l, true)}
                          >
                            Перенести
                          </button>
                          {l.slotId && (
                            <button
                              className="btn btn--danger btn--sm"
                              disabled={pending}
                              onClick={() => handleCancelOrReschedule(l, false)}
                            >
                              Отменить
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 6 }}>
                Напоминание приходит в Telegram за час до занятия.
              </p>
            </>
          )}

          {tab === "journal" && (
            <>
              <div className="cab__header">
                <div>
                  <span className="kicker">Прогресс</span>
                  <h1 className="cab__title">Журнал занятий</h1>
                </div>
              </div>
              <div className="cab__list">
                {journal.length === 0 && (
                  <div className="card--soft" style={{ padding: 24 }}>
                    <p className="muted" style={{ margin: 0 }}>После первых занятий здесь появятся темы, оценки и домашние задания.</p>
                  </div>
                )}
                {journal.map((j) => (
                  <div className="cab__jrow card--soft" key={j.id}>
                    <div className="cab__mark">{j.mark}</div>
                    <div className="grow">
                      <div className="row between center gap12" style={{ flexWrap: "wrap" }}>
                        <b style={{ fontSize: 16 }}>{j.topic}</b>
                        <span className="muted" style={{ fontSize: 13 }}>{j.date}</span>
                      </div>
                      <p className="muted" style={{ margin: "6px 0 0", fontSize: 14.5 }}>{j.note}</p>
                      {j.homework && (
                        <div className="cab__hw">
                          <span className="upper" style={{ fontSize: 10.5, color: "var(--accent-ink)" }}>Домашнее задание</span>
                          <div style={{ fontSize: 14, marginTop: 2 }}>{j.homework}</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "mats" && (
            <>
              <div className="cab__header">
                <div>
                  <span className="kicker">Библиотека</span>
                  <h1 className="cab__title">Мои материалы</h1>
                </div>
                <Link href="/materials" className="btn btn--soft btn--sm">Общие материалы →</Link>
              </div>
              <div className="cab__list">
                {materials.length === 0 && (
                  <div className="card--soft" style={{ padding: 24 }}>
                    <p className="muted" style={{ margin: 0 }}>Персональных материалов пока нет.</p>
                  </div>
                )}
                {materials.map((m) => (
                  <div className="cab__row card--soft" key={m.id}>
                    <span className="tag tag--soft">{m.tag}</span>
                    <div className="grow">
                      <b>{m.title}</b>
                      {m.size && <div className="muted" style={{ fontSize: 12.5 }}>{m.size}</div>}
                    </div>
                    {m.fileUrl ? (
                      <a className="btn btn--accent btn--sm" href={m.fileUrl} target="_blank" rel="noreferrer" download>
                        Скачать ↓
                      </a>
                    ) : (
                      <button className="btn btn--soft btn--sm" disabled>Скоро</button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "pay" && (
            <>
              <div className="cab__header">
                <div>
                  <span className="kicker">Финансы</span>
                  <h1 className="cab__title">Оплата и пакеты</h1>
                </div>
              </div>

              {balances.length > 0 && (
                <div className="cab__list">
                  {balances.map((b) => {
                    const pct = b.total > 0 ? Math.min(100, Math.round((b.left / b.total) * 100)) : 0;
                    return (
                      <div className="cab__row card--soft" key={b.id} style={{ alignItems: "stretch", flexDirection: "column", gap: 10 }}>
                        <div className="row between center gap12">
                          <div>
                            <b>Пакет «{b.packageName}»</b>
                            <div className="muted" style={{ fontSize: 13.5 }}>
                              проведено {b.used} · осталось {b.left} из {b.total}
                            </div>
                          </div>
                          <span className={"tag " + (b.left > 0 ? "tag--accent" : "tag--soft")}>
                            {b.left} ост.
                          </span>
                        </div>
                        <div className="cab__bar" aria-hidden>
                          <div className="cab__barfill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {payTarget && (
                <div className="card--soft" style={{ padding: "22px 24px", borderColor: "var(--ink)" }}>
                  <div className="row between center" style={{ flexWrap: "wrap", gap: 16 }}>
                    <div>
                      <span className="tag tag--accent">Онлайн-оплата</span>
                      <div style={{ fontWeight: 700, fontSize: 18, margin: "10px 0 4px" }}>
                        Пакет «{payTarget.packageName}» · {payTarget.period}
                      </div>
                      <span className="muted" style={{ fontSize: 14 }}>Оплата банковской картой через ЮKassa</span>
                    </div>
                    <div className="row gap16 center">
                      <div className="mono-num" style={{ fontSize: 28, fontWeight: 800 }}>{fmt(payTarget.amount)}</div>
                      <button className="btn btn--accent" onClick={() => openPay(payTarget)}>Оплатить картой</button>
                    </div>
                  </div>
                </div>
              )}

              <h2 style={{ fontSize: 18, fontWeight: 700, marginTop: 10 }}>История платежей</h2>
              <div className="cab__list">
                {payments.length === 0 && (
                  <div className="card--soft" style={{ padding: 22 }}>
                    <p className="muted" style={{ margin: 0 }}>Платежей пока нет.</p>
                  </div>
                )}
                {payments.map((p) => (
                  <div className="cab__row card--soft" key={p.id}>
                    <div className="grow">
                      <b>Пакет «{p.packageName}»</b>
                      <div className="muted" style={{ fontSize: 13 }}>{p.period}</div>
                    </div>
                    <span className="mono-num" style={{ fontWeight: 700 }}>{fmt(p.amount)}</span>
                    <span className={"tag " + (p.status === "paid" ? "tag--ok" : "tag--soft")}>
                      {p.status === "paid" ? "✓ оплачено" : p.status === "pending" ? "ожидает" : "ошибка"}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
