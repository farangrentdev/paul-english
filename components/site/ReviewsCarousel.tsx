"use client";

import { useRef } from "react";

type ReviewItem = {
  id: number;
  name: string;
  who: string;
  stars: number;
  text: string;
};

export function ReviewsCarousel({ reviews }: { reviews: ReviewItem[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: "smooth" });
  };

  return (
    <>
      <div className="rscroll" ref={scrollerRef}>
        <div className="rscroll__track">
          {reviews.map((r) => (
            <figure className="rcard card--soft" key={r.id}>
              <span className="stars" aria-label={`${r.stars} из 5`}>
                {"★".repeat(r.stars)}
              </span>
              <blockquote>{r.text}</blockquote>
              <figcaption>
                <span className="ravatar">{r.name[0]}</span>
                <span>
                  <b>{r.name}</b>
                  <br />
                  <span className="muted" style={{ fontSize: 13 }}>{r.who}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="wrap row between center gap12" style={{ marginTop: 18, flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 13.5 }}>
          Все отзывы реальны · можно листать свайпом или кнопками
        </span>
        <div className="row gap8">
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={() => scrollBy(-1)}
            aria-label="Предыдущие отзывы"
          >
            ←
          </button>
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={() => scrollBy(1)}
            aria-label="Следующие отзывы"
          >
            →
          </button>
        </div>
      </div>
    </>
  );
}
