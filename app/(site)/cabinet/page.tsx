import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CabinetLogin } from "@/components/site/CabinetLogin";
import { CabinetDashboard } from "@/components/site/CabinetDashboard";
import type { PayTarget } from "@/components/site/Payment";
import { getBalances } from "@/lib/packages";
import { safeUrl } from "@/lib/url";

export const metadata = { title: "Личный кабинет — Paul English" };

const VALID_TABS = new Set(["home", "sched", "journal", "mats", "pay"]);

export default async function CabinetPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string; tab?: string }>;
}) {
  const session = await auth();
  if (!session?.user) return <CabinetLogin />;

  const { paid, tab } = await searchParams;
  const initialTab = tab && VALID_TABS.has(tab) ? tab : "home";

  // У администратора нет ученического профиля — не показываем пустой кабинет.
  if (session.user.role === "admin") {
    return (
      <div className="page cab-login">
        <div className="cab-login__card card--soft">
          <span className="tag tag--ink">Вы вошли как администратор</span>
          <h1 className="display" style={{ fontSize: 38, lineHeight: 0.95, margin: "14px 0 8px" }}>
            Это кабинет ученика
          </h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            У администратора нет расписания и журнала. Управление школой — в админке.
          </p>
          <Link className="btn btn--accent btn--lg" href="/admin" style={{ width: "100%", justifyContent: "center" }}>
            Перейти в админку →
          </Link>
        </div>
      </div>
    );
  }

  const [user, lessons, journal, materials, payments, balances, members] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.lesson.findMany({
      where: { userId: session.user.id },
      orderBy: [{ date: "asc" }, { order: "asc" }],
      include: { member: true, teacher: true, slot: true },
    }),
    prisma.journalEntry.findMany({ where: { userId: session.user.id }, orderBy: { order: "asc" } }),
    prisma.studentMaterial.findMany({ where: { userId: session.user.id }, orderBy: { order: "asc" } }),
    prisma.payment.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" } }),
    getBalances(session.user.id),
    prisma.familyMember.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isSelf: "desc" }, { order: "asc" }],
    }),
  ]);

  if (!user) return <CabinetLogin />;

  let payTarget: PayTarget | null = null;
  if (user.packageName) {
    const pkg = await prisma.package.findFirst({ where: { name: user.packageName } });
    if (pkg && pkg.priceAmount > 0) {
      payTarget = { packageName: pkg.name, period: pkg.per, amount: pkg.priceAmount };
    }
  }

  const lessonsLeft = balances.reduce((sum, b) => sum + b.left, 0);
  const lessonsTotal = balances.reduce((sum, b) => sum + b.total, 0);
  const stats = {
    journal: journal.length,
    upcoming: lessons.filter((l) => l.status !== "done" && l.status !== "canceled").length,
    lastMark: journal[0]?.mark ?? "—",
    left: lessonsLeft,
    total: lessonsTotal,
  };

  return (
    <CabinetDashboard
      name={user.name}
      packageName={user.packageName}
      initialTab={initialTab}
      lessons={lessons.map((l) => ({
        id: l.id,
        time: l.time,
        dateLabel: l.dateLabel,
        date: l.date,
        topic: l.topic,
        status: l.status,
        memberId: l.memberId,
        memberName: l.member && !l.member.isSelf ? l.member.name : null,
        teacherName: l.teacher?.name ?? null,
        meetingUrl: safeUrl(l.meetingUrl) || safeUrl(l.teacher?.meetingUrl) || null,
        slotId: l.slot?.id ?? null,
      }))}
      journal={journal.map((j) => ({
        id: j.id,
        mark: j.mark,
        topic: j.topic,
        date: j.date,
        note: j.note,
        homework: j.homework,
      }))}
      materials={materials.map((m) => ({ id: m.id, tag: m.tag, title: m.title, size: m.size, fileUrl: safeUrl(m.fileUrl) }))}
      payments={payments.map((p) => ({ id: p.id, period: p.period, amount: p.amount, status: p.status, packageName: p.packageName }))}
      payTarget={payTarget}
      balances={balances}
      members={members.map((m) => ({ id: m.id, name: m.name, relation: m.relation, note: m.note, isSelf: m.isSelf }))}
      stats={stats}
      paidBanner={paid === "1"}
    />
  );
}
