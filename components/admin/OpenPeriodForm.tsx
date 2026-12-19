"use client";

import { useState, useTransition } from "react";
import { openPeriod } from "@/lib/admin/schedule-actions";

export function OpenPeriodForm({
  teacherId,
  monday,
  weekLabelText,
}: {
  teacherId: number;
  monday: string;
  weekLabelText: string;
}) {
  const [pending, start] = useTransition();
  const [activeWeeks, setActiveWeeks] = useState<number | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const run = (weeks: number) => {
    setResult(null);
    setActiveWeeks(weeks);
    start(async () => {
      const res = await openPeriod(teacherId, monday, weeks);
      setActiveWeeks(null);
      setResult(
        res.created > 0
          ? `Открыто новых окон: ${res.created}`
          : "Все окна на этот период уже открыты (или пуст шаблон рабочих часов)"
      );
    });
  };

  return (
    <div className="apanel">
      <div className="apanel__head">
        <h2>Открыть окна для записи</h2>
      </div>
      <div className="apanel__body">
        <p className="muted" style={{ fontSize: 13.5, margin: "0 0 12px" }}>
          Раскатывает ваши «Рабочие часы по умолчанию» начиная с недели <b>{weekLabelText}</b>.
          Существующие брони и закрытые вручную слоты не затрагиваются.
        </p>
        <div className="row gap8" style={{ flexWrap: "wrap" }}>
          {[
            { w: 1, label: "+1 неделя" },
            { w: 2, label: "+2 недели" },
            { w: 4, label: "+4 недели" },
          ].map(({ w, label }) => (
            <button
              key={w}
              type="button"
              className={"btn btn--sm " + (w === 1 ? "btn--accent" : "btn--soft")}
              disabled={pending}
              onClick={() => run(w)}
            >
              {pending && activeWeeks === w ? "Открываем…" : label}
            </button>
          ))}
        </div>
        {result && (
          <div className="flash flash--ok" style={{ margin: "12px 0 0", padding: "9px 12px", fontSize: 13 }}>
            ✓ {result}
          </div>
        )}
      </div>
    </div>
  );
}
