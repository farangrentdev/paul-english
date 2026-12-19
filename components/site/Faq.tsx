"use client";

import { useState } from "react";
import { BookButton } from "./CTAButtons";

export function Faq({ items }: { items: { id: number; q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="faq section reveal" id="faq">
      <div className="wrap faq__grid">
        <div className="faq__aside">
          <span className="kicker" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ width: 26, height: 2, background: "var(--ink)" }}></span> Q &amp; A
          </span>
          <h2 className="display" style={{ fontSize: "clamp(40px,5vw,62px)", lineHeight: 0.94 }}>
            Частые<br />
            <span className="ital">вопросы</span>
          </h2>
          <p className="muted" style={{ margin: "18px 0 20px", maxWidth: "24em" }}>
            Не нашли ответ на свой вопрос? Обсудим на бесплатном пробном за 40 минут.
          </p>
          <BookButton className="btn btn--ink">Задать вопрос на пробном</BookButton>
        </div>

        <div className="faq__list">
          {items.map((f, i) => {
            const on = open === i;
            return (
              <div className={"qitem" + (on ? " open" : "")} key={f.id}>
                <button
                  type="button"
                  className="qitem__q"
                  aria-expanded={on}
                  onClick={() => setOpen(on ? -1 : i)}
                >
                  <span>{f.q}</span>
                  <span className="qitem__plus" aria-hidden>{on ? "−" : "+"}</span>
                </button>
                <div className="qitem__a">
                  <div className="qitem__inner">
                    <p>{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
