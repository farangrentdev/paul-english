"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions/auth";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
};

const Ico = ({ d }: { d: string }) => (
  <svg className="admin__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const TODAY: NavItem[] = [
  { href: "/admin", label: "Сводка", icon: <Ico d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-18v6h8V3h-8z" /> },
  { href: "/admin/leads", label: "Заявки", icon: <Ico d="M4 4h16v12H5.17L4 17.17V4zm4 5h8m-8 4h5" /> },
  { href: "/admin/schedule", label: "Расписание", icon: <Ico d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /> },
];

const SCHOOL: NavItem[] = [
  { href: "/admin/students", label: "Ученики", icon: <Ico d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm11 10v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75" /> },
  { href: "/admin/payments", label: "Платежи", icon: <Ico d="M2 7h20v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7zm0 0V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v2M2 11h20" /> },
  { href: "/admin/team", label: "Педагоги", icon: <Ico d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" /> },
];

const SHOWCASE: NavItem[] = [
  { href: "/admin/packages", label: "Пакеты и цены", icon: <Ico d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /> },
  { href: "/admin/lessons", label: "Виды занятий", icon: <Ico d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /> },
  { href: "/admin/reviews", label: "Отзывы", icon: <Ico d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" /> },
  { href: "/admin/benefits", label: "Преимущества", icon: <Ico d="M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /> },
  { href: "/admin/faq", label: "Частые вопросы", icon: <Ico d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /> },
  { href: "/admin/materials", label: "Материалы", icon: <Ico d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm0 0v6h6" /> },
  { href: "/admin/promos", label: "Акции", icon: <Ico d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" /> },
  { href: "/admin/legal", label: "Правовые документы", icon: <Ico d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /> },
];

const SETTINGS: NavItem[] = [
  { href: "/admin/settings", label: "Сайт и контакты", icon: <Ico d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-2.5l1.6-1.2-1.5-2.6-1.9.5a6.9 6.9 0 0 0-1.5-.9L15.6 6h-3.2l-.5 2.3a6.9 6.9 0 0 0-1.5.9l-1.9-.5-1.5 2.6 1.6 1.2a6.4 6.4 0 0 0 0 1.8l-1.6 1.2 1.5 2.6 1.9-.5c.5.4 1 .7 1.5.9l.5 2.3h3.2l.5-2.3c.5-.2 1-.5 1.5-.9l1.9.5 1.5-2.6-1.6-1.2c.1-.6.1-1.2 0-1.8z" /> },
  { href: "/admin/payment-settings", label: "Приём платежей", icon: <Ico d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /> },
];

export function AdminNav({
  newLeads,
  lowBalanceCount,
  paymentsLive,
}: {
  newLeads: number;
  lowBalanceCount: number;
  paymentsLive: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isOn = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const inShowcase = SHOWCASE.some((item) => isOn(item.href));
  const [showcaseOpen, setShowcaseOpen] = useState(inShowcase);

  const close = () => setOpen(false);
  const allItems = [...TODAY, ...SCHOOL, ...SHOWCASE, ...SETTINGS];
  const currentLabel = allItems.find((item) => isOn(item.href))?.label ?? "Меню";

  const renderItem = (item: NavItem) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={close}
      className={"admin__navi" + (isOn(item.href) ? " on" : "")}
    >
      <span className="admin__navi-l">
        {item.icon}
        <span>{item.label}</span>
      </span>
      {item.href === "/admin/leads" && newLeads > 0 && (
        <span className="admin__count admin__count--pulse" title="Новые заявки">
          {newLeads}
        </span>
      )}
      {item.href === "/admin/students" && lowBalanceCount > 0 && (
        <span className="admin__count admin__count--warn" title="Заканчивается пакет">
          {lowBalanceCount}
        </span>
      )}
      {item.href === "/admin/payment-settings" && (
        <span
          className={"admin__dot " + (paymentsLive ? "admin__dot--ok" : "admin__dot--demo")}
          title={paymentsLive ? "ЮKassa активна" : "Демо-режим оплаты"}
        />
      )}
    </Link>
  );

  return (
    <>
      <div className="admin__mobilebar">
        <Link className="admin__brand" href="/admin" onClick={close}>
          <span className="admin__brand-l">
            <b className="serif">Paul</b>
            <span className="admin__brandtag">admin</span>
          </span>
        </Link>
        <button
          type="button"
          className="btn btn--soft btn--sm"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          {currentLabel} {open ? "▲" : "▼"}
        </button>
      </div>

      <aside className={"admin__side" + (open ? " open" : "")}>
        <Link className="admin__brand" href="/admin" onClick={close}>
          <span className="admin__brand-l">
            <b className="serif">Paul</b>
            <span className="admin__brandtag">admin</span>
          </span>
          <span className="muted" style={{ fontSize: 11.5 }}>школа</span>
        </Link>

        <Link href="/admin/students/new" className="admin__quickcta" onClick={close}>
          <span>+ Новый ученик</span>
        </Link>

        <div className="admin__group">
          <div className="admin__navtitle">Сегодня</div>
          {TODAY.map(renderItem)}
        </div>

        <div className="admin__group">
          <div className="admin__navtitle">Школа</div>
          {SCHOOL.map(renderItem)}
        </div>

        <div className="admin__group">
          <button
            type="button"
            className="admin__navtitle"
            onClick={() => setShowcaseOpen((v) => !v)}
            aria-expanded={showcaseOpen || inShowcase}
          >
            <span>Витрина сайта ({SHOWCASE.length})</span>
            <span className={"admin__chev" + (showcaseOpen || inShowcase ? " open" : "")}>▸</span>
          </button>
          <div className={"admin__collapse" + (showcaseOpen || inShowcase ? " open" : "")}>
            <div className="admin__collapse-in">{SHOWCASE.map(renderItem)}</div>
          </div>
        </div>

        <div className="admin__group">
          <div className="admin__navtitle">Настройки</div>
          {SETTINGS.map(renderItem)}
        </div>

        <div className="admin__foot">
          <Link href="/" target="_blank" className="admin__navi" onClick={close}>
            <span className="admin__navi-l">
              <Ico d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6m4-3h6v6m-11 5L21 3" />
              <span>Открыть сайт</span>
            </span>
          </Link>
          <form action={logoutAction}>
            <button className="btn btn--soft btn--sm" style={{ width: "100%", justifyContent: "center" }}>
              Выйти
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
