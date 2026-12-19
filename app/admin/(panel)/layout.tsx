import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminToast } from "@/components/admin/AdminToast";
import "@/app/styles/admin.css";

export const metadata = { title: "Админка — Paul English" };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  // Вошли под учеником — не уводим молча в кабинет, а объясняем на странице входа.
  if (session.user.role !== "admin") redirect("/admin/login?forbidden=1");

  const [newLeads, studentsWithPkgs, paySettings] = await Promise.all([
    prisma.lead.count({ where: { status: "new" } }),
    prisma.user.findMany({
      where: { role: "student", purchases: { some: {} } },
      select: { purchases: { select: { lessonsTotal: true, lessonsUsed: true } } },
    }),
    prisma.paymentSettings.findUnique({ where: { id: 1 }, select: { enabled: true } }),
  ]);

  const lowBalanceCount = studentsWithPkgs.filter((s) => {
    const left = s.purchases.reduce((sum, p) => sum + Math.max(0, p.lessonsTotal - p.lessonsUsed), 0);
    return left <= 1;
  }).length;

  return (
    <div className="admin">
      <AdminNav
        newLeads={newLeads}
        lowBalanceCount={lowBalanceCount}
        paymentsLive={Boolean(paySettings?.enabled)}
      />
      <main className="admin__main">{children}</main>
      <Suspense fallback={null}>
        <AdminToast />
      </Suspense>
    </div>
  );
}
