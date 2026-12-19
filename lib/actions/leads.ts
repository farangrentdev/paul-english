"use server";

import { prisma } from "@/lib/db";
import { stringifyList } from "@/lib/json";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export type LeadInput = {
  name: string;
  contact: string; // Telegram | WhatsApp | Звонок | Email
  contactVal: string;
  level: string;
  goals: string[];
  days: string[];
  time: string;
};

const ALLOWED_CONTACTS = new Set(["Telegram", "WhatsApp", "Звонок", "Email"]);

const cleanList = (arr: unknown, maxItems = 10, maxLen = 80): string[] => {
  if (!Array.isArray(arr)) return [];
  return arr
    .slice(0, maxItems)
    .map((x) => String(x ?? "").trim().slice(0, maxLen))
    .filter(Boolean);
};

export async function createLead(input: LeadInput): Promise<{ ok: boolean; error?: string }> {
  const ip = await getClientIp();
  const rl = checkRateLimit(`lead:${ip}`, 5, 15 * 60_000);
  if (!rl.allowed) {
    return { ok: false, error: "Слишком много заявок. Попробуйте позже." };
  }

  const name = String(input?.name ?? "").trim().slice(0, 120);
  const contactValue = String(input?.contactVal ?? "").trim().slice(0, 160);
  if (!name || !contactValue) return { ok: false };

  const contactType = ALLOWED_CONTACTS.has(input?.contact) ? input.contact : "Telegram";
  const level = String(input?.level ?? "").trim().slice(0, 80) || null;
  const time = String(input?.time ?? "").trim().slice(0, 60) || null;
  const goals = cleanList(input?.goals);
  const days = cleanList(input?.days);

  await prisma.lead.create({
    data: {
      name,
      contactType,
      contactValue,
      level,
      goals: stringifyList(goals),
      days: stringifyList(days),
      time,
    },
  });

  return { ok: true };
}
