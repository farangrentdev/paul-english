import Link from "next/link";
import { prisma } from "@/lib/db";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { OpenPeriodForm } from "@/components/admin/OpenPeriodForm";
import { ScheduleToggleButton } from "@/components/admin/ScheduleToggleButton";
import {
  toggleSlotAvailability,
  closeDay,
  openDay,
  cancelBooking,
  toggleWorkingSlot,
  addWorkingTime,
  removeWorkingTime,
} from "@/lib/admin/schedule-actions";
import {
  addDays,
  mondayOf,
  todayKey,
  weekDays,
  weekLabel,
  WEEKDAY_LABELS,
} from "@/lib/week";

export default async function AdminSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ teacher?: string; week?: string; tab?: string }>;
}) {
  const { teacher, week, tab } = await searchParams;
  const offset = Math.max(parseInt(week ?? "0", 10) || 0, 0);
  const showTemplate = tab === "template";
  const today = todayKey();

  const teachers = await prisma.teamMember.findMany({ orderBy: { order: "asc" } });
  const bookable = teachers.filter((t) => t.takesBookings);

  if (bookable.length === 0) {
    return (
      <>
        <div className="admin__head">
          <div>
            <h1>Расписание</h1>
            <p className="admin__sub">Ни один педагог ещё не участвует в онлайн-записи.</p>
          </div>
        </div>
        <div className="acard">
          <p style={{ marginTop: 0 }}>
            Откройте раздел <Link href="/admin/team"><b>Педагоги</b></Link>, отредактируйте нужного преподавателя
            и включите галочку <b>«Участвует в онлайн-записи»</b>. После этого здесь появится его календарь.
          </p>
          <Link href="/admin/team" className="btn btn--accent btn--sm">Перейти к педагогам →</Link>
        </div>
      </>
    );
  }

  const active = bookable.find((t) => String(t.id) === teacher) ?? bookable[0];
  const monday = addDays(mondayOf(today), offset * 7);
  const days = weekDays(monday);
  const weekEnd = addDays(monday, 6);

  const [slots, template, bookings] = await Promise.all([
    prisma.scheduleSlot.findMany({
      where: { teacherId: active.id, date: { gte: monday, lte: weekEnd } },
      include: { bookedBy: true, member: true },
    }),
    prisma.workingSlot.findMany({
      where: { teacherId: active.id },
      orderBy: [{ time: "asc" }, { weekday: "asc" }],
    }),
    prisma.scheduleSlot.findMany({
      where: { teacherId: active.id, status: "booked", date: { gte: today } },
      orderBy: [{ date: "asc" }, { time: "asc" }],
      include: { bookedBy: true, member: true },
      take: 40,
    }),
  ]);

  const times = [...new Set(slots.map((s) => s.time))].sort();
  const byKey = new Map(slots.map((s) => [`${s.date}|${s.time}`, s]));

  const openCount = slots.filter((s) => s.status === "open").length;
  const bookedCount = slots.filter((s) => s.status === "booked").length;
  const closedCount = slots.filter((s) => s.status === "closed").length;

  const templateTimes = [...new Set(template.map((t) => t.time))].sort();
  const templateOn = new Map(template.map((t) => [`${t.weekday}|${t.time}`, t.enabled]));

  const link = (params: { week?: number; tab?: string; teacher?: number }) => {
    const w = params.week ?? offset;
    const t = params.teacher ?? active.id;
    const tb = params.tab ?? (showTemplate ? "template" : "");
    return `/admin/schedule?teacher=${t}&week=${w}${tb ? `&tab=${tb}` : ""}`;
  };

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>Расписание</h1>
          <p className="admin__sub">
            Управляйте рабочими часами и живым календарём педагога {active.name}.
          </p>
        </div>

        {/* Переключение режима: Календарь / Шаблон */}
        <div className="afilter__tabs">
          <Link href={link({ tab: "" })} className={"atab" + (!showTemplate ? " on" : "")}>
            Живой календарь
          </Link>
          <Link href={link({ tab: "template" })} className={"atab" + (showTemplate ? " on" : "")}>
            Рабочие часы по умолчанию
          </Link>
        </div>
      </div>

      {/* Выбор преподавателя, если их больше одного */}
      {bookable.length > 1 && (
        <div className="afilter" style={{ marginBottom: 18 }}>
          <div className="row gap8 center" style={{ flexWrap: "wrap" }}>
            <span className="upper muted">Педагог:</span>
            {bookable.map((t) => (
              <Link
                key={t.id}
                href={link({ teacher: t.id, week: 0 })}
                className="chip"
                data-on={t.id === active.id}
                style={{ textDecoration: "none", padding: "6px 14px", fontSize: 13.5 }}
              >
                {t.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {showTemplate ? (
        <div className="awork--split">
          <div className="apanel">
            <div className="acal__bar">
              <div>
                <b style={{ fontSize: 15.5 }}>Типовая рабочая неделя · {active.name}</b>
                <div className="muted" style={{ fontSize: 13 }}>
                  Клик по ячейке включает или выключает час. Эти часы используются при открытии новых недель.
                </div>
              </div>
              <div className="acal__legend">
                <span className="acal__legitem"><i className="acal__swatch acal__swatch--open" /> Рабочий час</span>
                <span className="acal__legitem"><i className="acal__swatch acal__swatch--closed" /> Выходной</span>
              </div>
            </div>

            <div className="acal__wrap">
              <table className="acal__table">
                <thead>
                  <tr>
                    <th className="acal__timecol">Время</th>
                    {WEEKDAY_LABELS.map((d) => (
                      <th key={d}>{d}</th>
                    ))}
                    <th style={{ width: 64, background: "transparent" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {templateTimes.length === 0 && (
                    <tr>
                      <td colSpan={9} className="muted" style={{ textAlign: "center", padding: 28 }}>
                        Рабочих часов пока нет — добавьте первое время в панели справа →
                      </td>
                    </tr>
                  )}
                  {templateTimes.map((t) => (
                    <tr key={t}>
                      <td className="acal__timecol">{t}</td>
                      {WEEKDAY_LABELS.map((_, i) => {
                        const weekday = i + 1;
                        const on = templateOn.get(`${weekday}|${t}`) ?? false;
                        return (
                          <td key={weekday} className="acal__cell">
                            <ScheduleToggleButton
                              active={on}
                              labelOn="Рабочий"
                              labelOff="Выходной"
                              titleOn="Включено в шаблон"
                              titleOff="Выключено"
                              onToggle={toggleWorkingSlot.bind(null, active.id, weekday, t)}
                            />
                          </td>
                        );
                      })}
                      <td style={{ textAlign: "center" }}>
                        <ConfirmSubmit
                          action={removeWorkingTime.bind(null, active.id, t)}
                          confirmText={`Убрать ${t} из рабочих часов ${active.name}?`}
                          style={{ color: "var(--danger)", fontSize: 12.5 }}
                        >
                          Убрать
                        </ConfirmSubmit>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="awork__sticky">
            <div className="apanel">
              <div className="apanel__head">
                <h2>Добавить время</h2>
              </div>
              <div className="apanel__body">
                <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
                  Новое время автоматически включится с понедельника по пятницу — выходные можно включить кликом.
                </p>
                <form action={addWorkingTime.bind(null, active.id)} className="stack gap12">
                  <div className="field">
                    <label>Час начала урока (ЧЧ:ММ)</label>
                    <input className="input mono-num" name="time" placeholder="19:00" pattern="[0-9]{2}:[0-9]{2}" required />
                  </div>
                  <button className="btn btn--accent btn--sm" style={{ justifyContent: "center" }}>
                    + Добавить в шаблон
                  </button>
                </form>
              </div>
            </div>

            <div className="apanel">
              <div className="apanel__head">
                <h2>Как это работает</h2>
              </div>
              <div className="apanel__body muted" style={{ fontSize: 13.5 }}>
                <p style={{ marginTop: 0 }}><b>1.</b> Настройте здесь обычные рабочие часы педагога.</p>
                <p><b>2.</b> Перейдите в «Живой календарь» и нажмите <b>+1 / +2 / +4 недели</b>.</p>
                <p style={{ marginBottom: 0 }}><b>3.</b> Если в конкретный день педагог занят — просто кликните по слоту, чтобы закрыть его.</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="awork--split">
          {/* Левая широкая область: Живой недельный календарь */}
          <div>
            <div className="apanel">
              {/* Навигация по неделям + статистика недели */}
              <div className="acal__bar">
                <div className="row gap8 center" style={{ flexWrap: "wrap" }}>
                  <Link className="btn btn--soft btn--sm" href={link({ week: Math.max(0, offset - 1) })}>← Пред.</Link>
                  <b style={{ fontSize: 16, padding: "0 6px" }}>{weekLabel(monday)}</b>
                  <Link className="btn btn--soft btn--sm" href={link({ week: offset + 1 })}>След. →</Link>
                  {offset !== 0 && (
                    <Link className="btn btn--accent btn--sm" href={link({ week: 0 })}>Эта неделя</Link>
                  )}
                </div>

                <div className="acal__legend">
                  <span className="acal__legitem">
                    <i className="acal__swatch acal__swatch--booked" /> Занято: <b>{bookedCount}</b>
                  </span>
                  <span className="acal__legitem">
                    <i className="acal__swatch acal__swatch--open" /> Свободно: <b>{openCount}</b>
                  </span>
                  <span className="acal__legitem">
                    <i className="acal__swatch acal__swatch--closed" /> Закрыто: <b>{closedCount}</b>
                  </span>
                </div>
              </div>

              {times.length === 0 ? (
                <div className="apanel__body" style={{ padding: "32px 24px", textAlign: "center" }}>
                  <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
                    На неделю {weekLabel(monday)} ещё не открыты окна
                  </div>
                  <p className="muted" style={{ fontSize: 14, maxWidth: "34em", margin: "0 auto 14px" }}>
                    Нажмите <b>«+1 неделя»</b> в панели справа — слоты создадутся автоматически по вашим «Рабочим часам по умолчанию».
                  </p>
                  <Link href={link({ tab: "template" })} className="linklike" style={{ fontSize: 13.5 }}>
                    Посмотреть или изменить рабочие часы по умолчанию →
                  </Link>
                </div>
              ) : (
                <div className="acal__wrap">
                  <table className="acal__table">
                    <thead>
                      <tr>
                        <th className="acal__timecol">Время</th>
                        {days.map((d) => {
                          const isToday = d.key === today;
                          const isPastDay = d.key < today;
                          return (
                            <th
                              key={d.key}
                              className={isToday ? "acal__today" : isPastDay ? "acal__past" : undefined}
                            >
                              <div>{d.dayLabel}</div>
                              <span className="muted" style={{ fontWeight: 500, fontSize: 11.5 }}>
                                {isToday ? "Сегодня" : d.dateLabel}
                              </span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {times.map((t) => (
                        <tr key={t}>
                          <td className="acal__timecol">{t}</td>
                          {days.map((d) => {
                            const isPastDay = d.key < today;
                            const slot = byKey.get(`${d.key}|${t}`);
                            if (!slot) {
                              return (
                                <td key={d.key} className={"acal__cell" + (isPastDay ? " acal__cell--past" : "")}>
                                  <div className="acal__empty">·</div>
                                </td>
                              );
                            }
                            if (slot.status === "booked") {
                              const who = slot.member?.name ?? slot.bookedBy?.name ?? "Занято";
                              return (
                                <td key={d.key} className={"acal__cell" + (isPastDay ? " acal__cell--past" : "")}>
                                  <Link
                                    href={slot.bookedByUserId ? `/admin/students/${slot.bookedByUserId}` : "#bookings"}
                                    className="acal__slot acal__slot--booked"
                                    title={`Записан: ${who} (${slot.bookedBy?.email ?? ""}) — открыть карточку`}
                                  >
                                    <span className="acal__booked-name">{who}</span>
                                    <span className="acal__booked-sub">занято</span>
                                  </Link>
                                </td>
                              );
                            }
                            const isOpen = slot.status === "open";
                            return (
                              <td key={d.key} className={"acal__cell" + (isPastDay ? " acal__cell--past" : "")}>
                                <ScheduleToggleButton
                                  active={isOpen}
                                  labelOn="Свободно"
                                  labelOff="Закрыто"
                                  titleOn="Открыт для записи — клик закроет"
                                  titleOff="Закрыт — клик снова откроет"
                                  onToggle={toggleSlotAvailability.bind(null, slot.id)}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      <tr>
                        <td className="acal__timecol" style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)" }}>
                          весь день
                        </td>
                        {days.map((d) => (
                          <td key={d.key} className="acal__cell">
                            <div className="acal__dayacts">
                              <form action={closeDay.bind(null, active.id, d.key)}>
                                <button className="linklike" style={{ fontSize: 11.5 }}>закрыть</button>
                              </form>
                              <span className="muted">/</span>
                              <form action={openDay.bind(null, active.id, d.key)}>
                                <button className="linklike" style={{ fontSize: 11.5 }}>открыть</button>
                              </form>
                            </div>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Правая sticky-панель: Открытие недель + Ближайшие записи */}
          <div className="awork__sticky">
            <OpenPeriodForm teacherId={active.id} monday={monday} weekLabelText={weekLabel(monday)} />

            <div className="apanel" id="bookings">
              <div className="apanel__head">
                <h2>Ближайшие записи ({bookings.length})</h2>
              </div>
              <div className="alist">
                {bookings.length === 0 && (
                  <div className="apanel__body muted" style={{ fontSize: 13.5 }}>
                    Записей к {active.name} пока нет.
                  </div>
                )}
                {bookings.map((b) => (
                  <div key={b.id} className="alist__item" style={{ alignItems: "flex-start" }}>
                    <div className="aavatar aavatar--accent mono-num" style={{ width: 46, borderRadius: 9, fontSize: 12.5 }}>
                      {b.time}
                    </div>
                    <div className="grow">
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {b.bookedByUserId ? (
                          <Link href={`/admin/students/${b.bookedByUserId}`} style={{ textDecoration: "none" }}>
                            {b.member?.name ?? b.bookedBy?.name ?? "Ученик"}
                          </Link>
                        ) : (
                          b.member?.name ?? b.bookedBy?.name ?? "Ученик"
                        )}
                      </div>
                      <div className="muted mono-num" style={{ fontSize: 12 }}>
                        {b.date === today ? "Сегодня" : b.date}
                        {b.member && !b.member.isSelf ? ` · ${b.member.relation}` : ""}
                      </div>
                    </div>
                    <ConfirmSubmit
                      action={cancelBooking.bind(null, b.id)}
                      confirmText="Снять запись? Занятие удалится, а слот снова станет свободным."
                      style={{ color: "var(--danger)", fontSize: 12.5 }}
                    >
                      Снять
                    </ConfirmSubmit>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
