"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export type LoginState = { error?: string };

const ALLOWED_REDIRECTS = new Set(["/cabinet", "/admin"]);
const DUMMY_BCRYPT_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

// redirectTo биндится через .bind(null, "/cabinet" | "/admin"), но серверно валидируется
export async function loginAction(
  redirectTo: string,
  requireAdmin: boolean,
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const safeRedirect = ALLOWED_REDIRECTS.has(redirectTo)
    ? redirectTo
    : requireAdmin
      ? "/admin"
      : "/cabinet";

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Заполните оба поля" };
  if (email.length > 160 || password.length > 200) {
    return { error: "Неверный логин или пароль" };
  }

  const ip = await getClientIp();
  const rlIp = checkRateLimit(`login:ip:${ip}`, 12, 10 * 60_000);
  const rlUser = checkRateLimit(`login:user:${email}`, 8, 10 * 60_000);
  if (!rlIp.allowed || !rlUser.allowed) {
    return { error: "Слишком много попыток входа. Подождите несколько минут." };
  }

  // Для входа в админку проверяем пароль И роль единообразно (без утечки существования логина).
  if (requireAdmin) {
    const user = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone: email }] },
    });
    if (!user) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return { error: "Неверный логин или пароль" };
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok || user.role !== "admin") {
      return { error: "Неверный логин или пароль" };
    }
  }

  try {
    await signIn("credentials", { email, password, redirectTo: safeRedirect });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Неверный логин или пароль" };
    }
    throw e; // NEXT_REDIRECT должен пробрасываться
  }
  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

// Выход со страницы админки — возвращаем на её же форму входа.
export async function logoutToAdminLogin() {
  await signOut({ redirectTo: "/admin/login" });
}
