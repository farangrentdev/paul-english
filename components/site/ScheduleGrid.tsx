"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSiteModals } from "./SiteModals";
import { bookSlot } from "@/lib/actions/schedule";

export type CellState = "free" | "booked" | "mine" | "closed" | "past" | "none";

export type Cell = { id?: string; state: CellState };

type Day = { key: string; weekday: number; dayLabel: string; dateLabel: string };
export type Member = { id: string; name: string; relation: string; isSelf: boolean };

export function ScheduleGrid({
  days,
  times,
  cells,
  members,
  isAuthed,
}: {
  days: Day[];
  times: string[];
  cells: Record<string, Cell>; // "YYYY-MM-DD|HH:MM"
  members: Member[];
  isAuthed: boolean;
}) {
  const router = useRouter();
  const { openBook } = useSiteModals();
  const [sel, setSel] = useState<{ day: Day; time: string; id: string } | null>(null);
  const [memberId, setMemberId] = useState<string>(members.find((m) => m.isSelf)?.id ?? members[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const key = (date: string, time: string) => `${date}|${time}`;

  // Для мобильной версии — выбираем первый день, где есть свободные слоты (или первый день недели).
  const firstFreeDay =
    days.find((d) => times.some((t) => cells[key(d.key, t)]?.state === "free"))?.key ??
    days[0]?.key ??
    "";
  const [activeDayKey, setActiveDayKey] = useState<string>(firstFreeDay);
  const activeDay = days.find((d) => d.key === activeDayKey) ?? days[0];

  const pick = (day: Day, time: string) => {
    const cell = cells[key(day.key, time)];
    if (!cell || cell.state !== "free" || !cell.id) return;
    setError(null);
    setFlash(null);
    setSel({ day, time, id: cell.id });
  };

  const confirm = async () => {
    if (!sel) return;
    if (!isAuthed) {
      setSel(null);
      openBook();
      return;
    }
    setBusy(true);
    const res = await bookSlot(sel.id, memberId || undefined);
    setBusy(false);
    if (res.ok) {
      const who = members.find((m) => m.id === memberId);
      setFlash(
        `Записали${who && !who.isSelf ? ` (${who.name})` : ""} на ${sel.day.dayLabel}, ${sel.day.dateLabel} в ${sel.time}. Занятие уже в личном кабинете.`
      );
      setSel(null);
      router.refresh();
    } else {
      setError(res.error ?? "Не удалось забронировать");
      setSel(null);
    }
  };

  const selectedMember = members.find((m) => m.id === memberId);

  return (
    <>
      {flash && <div className="flash flash--ok" style={{ marginBottom: 16 }}>✓ {flash}</div>}
      {error && <p className="error-text" style={{ marginBottom: 14 }}>{error}</p>}

      {/* Десктопная и планшетная сетка */}
      <div className="sch sch--desktop" style={{ gridTemplateColumns: `72px repeat(${days.length}, 1fr)` }}>
        <div className="sch__corner muted upper">время</div>
        {days.map((d) => (
          <div className="sch__day" key={d.key}>
            <b>{d.dayLabel}</b>
            <span className="muted">{d.dateLabel}</span>
          </div>
        ))}

        {times.map((t) => (
          <div key={t} style={{ display: "contents" }}>
            <div className="sch__time mono-num">{t}</div>
            {days.map((d) => {
              const cell = cells[key(d.key, t)] ?? { state: "none" as CellState };
              const isSel = sel?.day.key === d.key && sel?.time === t;
              const cls =
                cell.state === "free" ? "s-free" :
                cell.state === "mine" ? "s-mine" : "s-booked";
              const label =
                cell.state === "free" ? (isSel ? "выбрано" : "свободно") :
                cell.state === "mine" ? "★ ваша" :
                cell.state === "booked" ? "занято" : "";
              const dim =
                cell.state === "none" ? 0.28 :
                cell.state === "past" ? 0.42 :
                cell.state === "closed" ? 0.52 : undefined;
              return (
                <button
                  key={d.key}
                  className={"sch__slot " + cls + (isSel ? " sel" : "")}
                  onClick={() => pick(d, t)}
                  disabled={cell.state !== "free"}
                  style={dim ? { opacity: dim } : undefined}
                  title={
                    cell.state === "past" ? "время прошло" :
                    cell.state === "closed" ? "недоступно" :
                    cell.state === "none" ? "занятий нет" : undefined
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Мобильный вид: выбор дня + список слотов */}
      {activeDay && (
        <div className="sch-mob">
          <div className="sch-mob__days">
            {days.map((d) => {
              const freeCount = times.filter((t) => cells[key(d.key, t)]?.state === "free").length;
              return (
                <button
                  key={d.key}
                  className={"sch-mob__day" + (d.key === activeDay.key ? " on" : "")}
                  onClick={() => setActiveDayKey(d.key)}
                >
                  <b>{d.dayLabel}</b>
                  <span>{d.dateLabel}</span>
                  {freeCount > 0 && <i className="sch-mob__dot" aria-label={`${freeCount} свободно`} />}
                </button>
              );
            })}
          </div>
          <div className="sch-mob__slots">
            {times.map((t) => {
              const cell = cells[key(activeDay.key, t)] ?? { state: "none" as CellState };
              if (cell.state === "none") return null;
              const isSel = sel?.day.key === activeDay.key && sel?.time === t;
              const cls =
                cell.state === "free" ? "s-free" :
                cell.state === "mine" ? "s-mine" : "s-booked";
              return (
                <button
                  key={t}
                  className={"sch__slot sch-mob__slot " + cls + (isSel ? " sel" : "")}
                  disabled={cell.state !== "free"}
                  onClick={() => pick(activeDay, t)}
                >
                  <span className="mono-num">{t}</span>
                  <span style={{ fontSize: 12, opacity: 0.85 }}>
                    {cell.state === "free" ? (isSel ? "выбрано" : "свободно") :
                     cell.state === "mine" ? "★ ваша запись" :
                     cell.state === "past" ? "прошло" : "занято"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>
        Нет удобного времени?{" "}
        <button className="linklike" onClick={openBook}>Оставь заявку</button> — подберём индивидуально.
      </p>

      {sel && (
        <div className="sch__confirm">
          <div className="wrap row between center" style={{ flexWrap: "wrap", gap: 14 }}>
            <div>
              <span className="muted upper">выбран слот</span>
              <div style={{ fontWeight: 800, fontSize: 20 }}>
                {sel.day.dayLabel}, {sel.day.dateLabel} · {sel.time}
              </div>
            </div>

            {isAuthed && members.length > 1 && (
              <div className="field" style={{ minWidth: 220 }}>
                <label>Кто занимается</label>
                <select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.isSelf ? `${m.name} (я)` : `${m.name} · ${m.relation}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="row gap12 center">
              <button className="btn btn--soft btn--sm" onClick={() => setSel(null)} disabled={busy}>Отмена</button>
              <button className="btn btn--accent" onClick={confirm} disabled={busy}>
                {busy
                  ? "Бронируем…"
                  : selectedMember && !selectedMember.isSelf
                    ? `Записать ${selectedMember.name} →`
                    : "Забронировать →"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
