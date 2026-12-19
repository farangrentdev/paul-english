"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { isPast, todayKey, weekdayOf, WEEKDAY_LABELS } from "@/lib/week";
import { getActivePurchase } from "@/lib/packages";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_ACTIVE_BOOKINGS = 16;

/**
 * Бронь слота учеником. Сразу создаёт занятие в кабинете и у преподавателя,
 * с указанием, кто именно занимается (сам или член семьи).
 */
export async function bookSlot(
  slotId: string,
  memberId?: string
): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Нужно войти в кабинет" };

  const ip = await getClientIp();
  const rl = checkRateLimit(`book:${session.user.id}:${ip}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return { ok: false, error: "Слишком много действий подряд. Подождите пару минут." };
  }

  // Защита от массового бронирования всего календаря одним аккаунтом
  const activeBookings = await prisma.scheduleSlot.count({
    where: {
      bookedByUserId: session.user.id,
      status: "booked",
      date: { gte: todayKey() },
    },
  });
  if (activeBookings >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Достигнут лимит активных записей (${MAX_ACTIVE_BOOKINGS}). Напишите преподавателю, если нужно больше.`,
    };
  }

  const slot = await prisma.scheduleSlot.findUnique({
    where: { id: slotId },
    include: { teacher: true },
  });
  if (!slot) return { ok: false, error: "Слот не найден" };
  if (slot.status !== "open") return { ok: false, error: "Слот уже занят" };
  if (isPast(slot.date, slot.time)) return { ok: false, error: "Это время уже прошло" };

  let member = null;
  if (memberId) {
    member = await prisma.familyMember.findFirst({
      where: { id: memberId, userId: session.user.id },
    });
    if (!member) return { ok: false, error: "Некорректный участник" };
  } else {
    member = await prisma.familyMember.findFirst({
      where: { userId: session.user.id, isSelf: true },
    });
  }

  const purchase = await getActivePurchase(session.user.id);
  const weekdayLabel = WEEKDAY_LABELS[weekdayOf(slot.date) - 1];
  const [, m, d] = slot.date.split("-");

  try {
    await prisma.$transaction(async (tx) => {
      const lesson = await tx.lesson.create({
        data: {
          userId: session.user.id,
          memberId: member?.id ?? null,
          teacherId: slot.teacherId,
          purchaseId: purchase?.id ?? null,
          date: slot.date,
          dateLabel: `${weekdayLabel}, ${Number(d)}.${m}`,
          time: slot.time,
          topic: "Занятие",
          status: "plan",
        },
      });
      await tx.scheduleSlot.update({
        where: { id: slot.id, status: "open" },
        data: {
          status: "booked",
          bookedByUserId: session.user.id,
          memberId: member?.id ?? null,
          lessonId: lesson.id,
        },
      });
    });
  } catch {
    return { ok: false, error: "Слот только что заняли" };
  }

  revalidatePath("/schedule");
  revalidatePath("/cabinet");
  return { ok: true };
}

/** Отмена своей предстоящей записи учеником. */
export async function cancelMyBooking(slotId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Нужно войти" };

  const slot = await prisma.scheduleSlot.findUnique({
    where: { id: slotId },
    include: { lesson: true },
  });
  if (!slot || slot.bookedByUserId !== session.user.id) {
    return { ok: false, error: "Запись не найдена" };
  }
  if (isPast(slot.date, slot.time) || slot.lesson?.status === "done") {
    return { ok: false, error: "Проведённое или прошедшее занятие отменить нельзя" };
  }

  await prisma.$transaction(async (tx) => {
    if (slot.lessonId) {
      await tx.lesson.delete({ where: { id: slot.lessonId } });
    }
    await tx.scheduleSlot.update({
      where: { id: slot.id },
      data: { status: "open", bookedByUserId: null, memberId: null, lessonId: null },
    });
  });

  revalidatePath("/schedule");
  revalidatePath("/cabinet");
  return { ok: true };
}
