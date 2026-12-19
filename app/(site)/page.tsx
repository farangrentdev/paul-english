import type { ReactNode } from "react";
import { getLandingData } from "@/lib/content";
import { parseList } from "@/lib/json";
import { Faq } from "@/components/site/Faq";
import { BookButton, PayButton } from "@/components/site/CTAButtons";
import { ScrollReveal } from "@/components/site/ScrollReveal";
import { ReviewsCarousel } from "@/components/site/ReviewsCarousel";
import { Underline } from "@/components/site/doodles";

function SectionHead({
  kicker,
  title,
  right,
  id,
}: {
  kicker: string;
  title: ReactNode;
  right?: ReactNode;
  id?: string;
}) {
  return (
    <div className="shead" id={id}>
      <div className="shead__l">
        <span className="kicker">{kicker}</span>
        <h2>{title}</h2>
      </div>
      {right}
    </div>
  );
}

const DEFAULT_TAGLINE = "Английский, который наконец-то заговорит";

export default async function HomePage() {
  const { settings, benefits, lessons, packages, team, reviews, faq } = await getLandingData();
  const awards = parseList(settings.awards);
  const aboutBody = parseList(settings.aboutBody);
  const aboutPhoto = settings.aboutPhotoUrl || settings.heroPhotoUrl;
  const isDefaultTagline = !settings.tagline || settings.tagline.trim() === DEFAULT_TAGLINE;

  return (
    <>
      <ScrollReveal />

      {/* ===== HERO ===== */}
      <header className="hero">
        <div className="wrap hero__grid">
          <div className="hero__copy">
            <div className="row center gap12" style={{ marginBottom: 22, flexWrap: "wrap" }}>
              <span className="tag tag--ink">Частная школа английского</span>
              <span className="muted" style={{ fontSize: 14, fontWeight: 600 }}>
                онлайн по всему миру · с 2016 года
              </span>
            </div>

            <h1 className="display hero__title">
              {isDefaultTagline ? (
                <>
                  Английский,<br />
                  который{" "}
                  <span className="relative" style={{ display: "inline-block" }}>
                    <span className="ital">наконец-то</span>{" "}
                    <span className="hl">заговорит</span>
                    <Underline
                      w={360}
                      h={24}
                      sw={4.5}
                      style={{ position: "absolute", left: 0, bottom: -16, width: "100%" }}
                    />
                  </span>
                </>
              ) : (
                settings.tagline
              )}
            </h1>

            <p className="hero__lead">
              Привет, я <b>{settings.teacherName}</b> — {settings.teacherRole.toLowerCase()}. Учу говорить людей,
              которые «учили английский 10 лет и всё равно молчат». Без скучных учебников, со смыслом и по-человечески.
            </p>

            <div className="row gap12 center hero__cta">
              <BookButton className="btn btn--accent btn--lg">
                Бесплатное пробное <span aria-hidden>→</span>
              </BookButton>
              <a className="btn btn--ghost btn--lg" href="#lessons">
                Форматы занятий
              </a>
            </div>

            {awards.length > 0 && (
              <div className="hero__stats">
                {awards.map((a, i) => (
                  <div className="hero__stat" key={i}>
                    <span className="hero__statdot" aria-hidden />
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hero__photo">
            <div className="hero__frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.heroPhotoUrl}
                alt={`${settings.teacherName}, преподаватель английского`}
                className="bw"
              />
              {settings.heroBadge.trim() && (
                <div className="hero__badge">
                  {settings.heroBadge.split("\n").map((line, i, all) => (
                    <span key={i}>
                      {line}
                      {i < all.length - 1 && <br />}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="hero__caption">
              <span>{settings.teacherName} · основатель школы</span>
              <span className="hand" style={{ fontSize: 21, color: "var(--ink-soft)" }}>
                спрашивай что угодно — отвечу по-русски
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ===== TRUST STRIP ===== */}
      <div className="strip">
        <div className="wrap strip__grid">
          <div className="strip__item">
            <b>40 минут бесплатно</b>
            <span>диагностика уровня и план обучения</span>
          </div>
          <div className="strip__item">
            <b>Дети и взрослые</b>
            <span>от первых слов до IELTS и работы</span>
          </div>
          <div className="strip__item">
            <b>Личный кабинет</b>
            <span>расписание, журнал, ДЗ и оплата онлайн</span>
          </div>
          <div className="strip__item">
            <b>Рейтинг {settings.reviewsScore} ★</b>
            <span>{settings.reviewsCount} от учеников и родителей</span>
          </div>
        </div>
      </div>

      {/* ===== ABOUT ===== */}
      <section className="about section reveal" id="about">
        <div className="wrap about__grid">
          <div className="about__photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={aboutPhoto} alt={settings.teacherName} />
            <span className="about__tag">10 лет практики</span>
          </div>

          <div>
            <span className="kicker" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <span style={{ width: 24, height: 2, background: "var(--ink)" }}></span> Обо мне
            </span>
            <p className="about__lead">{settings.aboutLead}</p>
            <div className="about__body">
              {aboutBody.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="about__sign">— {settings.teacherName}</div>
          </div>
        </div>
      </section>

      {/* ===== BENEFITS ===== */}
      <section className="section wrap reveal" id="benefits">
        <SectionHead
          kicker="Почему со мной"
          title={<>Что ты получишь,<br />кроме <span className="ital">грамматики</span></>}
          right={
            <p className="muted" style={{ maxWidth: "22em", margin: 0, fontSize: 15.5 }}>
              Система, живая речь и понятный прогресс после каждого урока.
            </p>
          }
        />
        <div className="bgrid">
          {benefits.map((b) => (
            <div className="bcell" key={b.id}>
              <span className="bcell__n">{b.n}</span>
              <h3>{b.title}</h3>
              <p>{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <hr className="divider" />

      {/* ===== LESSONS ===== */}
      <section className="section wrap reveal" id="lessons">
        <SectionHead
          kicker="Виды занятий"
          title={<>Найди <span className="hl">свой</span> формат</>}
          right={
            <p className="muted" style={{ maxWidth: "24em", margin: 0, fontSize: 15.5 }}>
              Кому бы ни был нужен английский — подберём программу под задачу на первом пробном.
            </p>
          }
        />
        <div className="lgrid">
          {lessons.map((l, i) => (
            <div className="lcard" key={l.id}>
              <div className="row between center">
                <span className="tag tag--accent">{l.tag}</span>
                <span className="idx muted">0{i + 1}</span>
              </div>
              <h3>{l.title}</h3>
              <p>{l.desc}</p>
              <div className="lcard__meta">
                <span>⏱ {l.dur}</span>
                <span>◇ {l.who}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== PRICING ===== */}
      <section className="pricing section reveal" id="pricing">
        <div className="wrap">
          <SectionHead
            kicker="Цены и пакеты"
            title={<>Плати за <span className="ital">результат</span>,<br />а не за воздух</>}
            right={
              <p className="muted" style={{ maxWidth: "22em", margin: 0, fontSize: 15.5 }}>
                Чем больше занятий — тем дешевле каждое. Никаких скрытых платежей и «звёздочек».
              </p>
            }
          />

          <div className="pgrid">
            {packages.map((p) => {
              const feats = parseList(p.feats);
              const btnClass = "btn " + (p.accent ? "btn--accent" : p.isTrial ? "btn--ink" : "btn--soft");
              return (
                <div className={"pcard" + (p.accent ? " pcard--hot" : "")} key={p.id}>
                  {p.popular && <div className="pcard__ribbon">хит ★</div>}
                  <div className="pcard__name">{p.name}</div>
                  <div className="pcard__price display">{p.price}</div>
                  <div className="pcard__per muted">{p.per}</div>
                  <div className="pcard__note">{p.note}</div>
                  <hr className="divider" style={{ margin: "10px 0 14px" }} />
                  <ul className="pcard__feats">
                    {feats.map((f, j) => (
                      <li key={j}><span aria-hidden>✓</span> {f}</li>
                    ))}
                  </ul>
                  {p.isTrial ? (
                    <BookButton className={btnClass} style={{ width: "100%", justifyContent: "center", marginTop: "auto" }}>
                      {p.cta}
                    </BookButton>
                  ) : (
                    <PayButton
                      target={{ packageName: p.name, period: p.per, amount: p.priceAmount }}
                      className={btnClass}
                      style={{ width: "100%", justifyContent: "center", marginTop: "auto" }}
                    >
                      {p.cta}
                    </PayButton>
                  )}
                </div>
              );
            })}
          </div>

          <p className="muted" style={{ textAlign: "center", marginTop: 26, fontSize: 14 }}>
            Оплата картой прямо на сайте · рассрочка по запросу · учёт занятий в личном кабинете
          </p>
        </div>
      </section>

      {/* ===== TEACHERS ===== */}
      <section className="teachers section reveal" id="teachers">
        <div className="wrap">
          <SectionHead
            kicker="Наши педагоги"
            title={<>Маленькая команда,<br />большая <span className="hl">любовь</span> к делу</>}
            right={
              <p className="muted" style={{ maxWidth: "20em", margin: 0, fontSize: 15.5 }}>
                Каждого преподавателя выбирал лично — и за каждого ручаюсь.
              </p>
            }
          />
          <div className="tgrid">
            {team.map((m, i) => {
              const tags = parseList(m.tags);
              return (
                <div className={"tcard" + (m.hero ? " tcard--hero" : "")} key={m.id}>
                  <div className="tcard__photo">
                    {m.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photoUrl} alt={m.name} className={m.hero ? "bw" : undefined} />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "var(--paper-2)",
                          color: "var(--muted)",
                          fontWeight: 700,
                          textAlign: "center",
                          padding: 12,
                        }}
                      >
                        Фото · {m.name}
                      </div>
                    )}
                    {m.hero && <span className="tcard__crown">основатель</span>}
                  </div>
                  <div className="tcard__body">
                    <div className="row between center">
                      <h3>{m.name}</h3>
                      <span className="idx muted">0{i + 1}</span>
                    </div>
                    <div className="tcard__role">{m.role}</div>
                    <p className="tcard__note">{m.note}</p>
                    <div className="tcard__tags">
                      {tags.map((t, j) => (
                        <span className="tag" key={j}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== REVIEWS ===== */}
      <section className="reviews section reveal" id="reviews">
        <div className="wrap">
          <SectionHead
            kicker="Отзывы"
            title={<>Говорят <span className="ital">ученики</span></>}
            right={
              <div className="row center gap12">
                <div className="display" style={{ fontSize: 50, lineHeight: 1 }}>{settings.reviewsScore}</div>
                <div className="col" style={{ gap: 2 }}>
                  <span className="stars" aria-label="5 из 5">★★★★★</span>
                  <span className="muted" style={{ fontSize: 13.5 }}>{settings.reviewsCount}</span>
                </div>
              </div>
            }
          />
        </div>

        <ReviewsCarousel reviews={reviews} />
      </section>

      {/* ===== FAQ ===== */}
      <Faq items={faq} />

      {/* ===== CTA ===== */}
      <section className="cta section reveal" id="contacts">
        <div className="wrap cta__box">
          <span className="tag tag--accent">Первое занятие — 0 ₽</span>
          <h2 className="display cta__title">
            Попробуйте <span className="hl" style={{ color: "var(--ink)" }}>бесплатно</span>.<br />
            Без карты и обязательств.
          </h2>
          <p className="cta__lead">
            40 минут, чтобы понять ваш уровень, цель и подходим ли мы друг другу. Дальше — только если захотите.
          </p>
          <div className="row gap12 center" style={{ flexWrap: "wrap", justifyContent: "center" }}>
            <BookButton className="btn btn--accent btn--lg">Записаться на пробное →</BookButton>
            <a
              className="btn btn--ghost btn--lg"
              href={`https://t.me/${settings.telegram.replace(/^@/, "")}`}
              target="_blank"
              rel="noreferrer"
              style={{ color: "var(--paper)", borderColor: "rgba(246,243,235,0.4)" }}
            >
              Написать в Telegram
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
