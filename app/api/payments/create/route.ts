import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { createPayment, yookassaConfigured } from "@/lib/yookassa";
import { createPurchaseForPayment } from "@/lib/packages";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Требуется вход" }, { status: 401 });
  }

  const ip = await getClientIp();
  const rl = checkRateLimit(`pay:${session.user.id}:${ip}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Слишком много запросов на оплату. Попробуйте через пару минут." },
      { status: 429 }
    );
  }

  let body: { packageName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const packageName = String(body.packageName ?? "").trim();
  if (!packageName) {
    return NextResponse.json({ error: "Не указан пакет" }, { status: 400 });
  }

  // КРИТИЧНО: сумму и период берём строго из БД, никогда не доверяем клиенту.
  const pkg = await prisma.package.findFirst({ where: { name: packageName } });
  if (!pkg || pkg.isTrial || pkg.priceAmount <= 0) {
    return NextResponse.json({ error: "Пакет недоступен для онлайн-оплаты" }, { status: 400 });
  }

  const amount = pkg.priceAmount;
  const period = pkg.per;

  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const returnUrl = `${appUrl}/cabinet?paid=1`;
  const configured = await yookassaConfigured();

  // В production при выключенной ЮKassa демо-оплата запрещена (не начисляем бесплатные пакеты).
  if (!configured && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Онлайн-оплата временно отключена. Напишите преподавателю для продления пакета." },
      { status: 503 }
    );
  }

  const payment = await prisma.payment.create({
    data: { userId: session.user.id, packageName: pkg.name, period, amount, status: "pending" },
  });

  // Только для локальной разработки без ключей ЮKassa — режим демонстрации.
  if (!configured) {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: "paid", paidAt: new Date() },
      }),
      prisma.user.update({
        where: { id: session.user.id },
        data: { packageName: pkg.name },
      }),
    ]);
    await createPurchaseForPayment(payment.id);
    return NextResponse.json({ confirmationUrl: returnUrl, demo: true });
  }

  try {
    const yoo = await createPayment({
      amount,
      description: `Пакет «${pkg.name}» · ${period}`,
      returnUrl,
      metadata: { paymentId: payment.id },
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { yookassaId: yoo.id },
    });
    if (!yoo.confirmationUrl) {
      return NextResponse.json({ error: "Платёжный шлюз не вернул ссылку оплаты" }, { status: 502 });
    }
    return NextResponse.json({ confirmationUrl: yoo.confirmationUrl });
  } catch (e) {
    console.error("[payments/create] YooKassa error:", e);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "failed" },
    });
    return NextResponse.json(
      { error: "Не удалось создать платёж в ЮKassa. Попробуйте позже." },
      { status: 502 }
    );
  }
}
