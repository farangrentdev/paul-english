"use client";

import { useOptimistic, useTransition } from "react";

export function ScheduleToggleButton({
  active,
  labelOn = "Свободно",
  labelOff = "Закрыто",
  titleOn,
  titleOff,
  onToggle,
}: {
  active: boolean;
  labelOn?: string;
  labelOff?: string;
  titleOn?: string;
  titleOff?: string;
  onToggle: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();
  const [optimisticOn, setOptimisticOn] = useOptimistic(active);

  const handleClick = () => {
    startTransition(async () => {
      setOptimisticOn(!optimisticOn);
      await onToggle();
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={"acal__slot " + (optimisticOn ? "acal__slot--open" : "acal__slot--closed")}
      style={pending ? { opacity: 0.65 } : undefined}
      title={optimisticOn ? titleOn : titleOff}
    >
      <span className="acal__dot" aria-hidden />
      <span>{optimisticOn ? labelOn : labelOff}</span>
    </button>
  );
}
