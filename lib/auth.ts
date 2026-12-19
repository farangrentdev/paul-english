import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

// Фиктивный bcrypt-хеш для выравнивания времени ответа, если пользователь не найден.
const DUMMY_BCRYPT_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
const RECHECK_INTERVAL_MS = 5 * 60 * 1000; // перепроверяем пользователя в БД раз в 5 минут

declare module "next-auth" {
  interface Session {
    user: { id: string; role: string } & DefaultSession["user"];
  }
  interface User {
    role?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 дней вместо дефолтных 30
  },
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email или телефон" },
        password: { label: "Пароль", type: "password" },
      },
      authorize: async (creds) => {
        const login = String(creds?.email ?? "").trim().toLowerCase();
        const password = String(creds?.password ?? "");
        if (!login || !password || login.length > 160 || password.length > 200) return null;

        const user = await prisma.user.findFirst({
          where: { OR: [{ email: login }, { phone: login }] },
        });
        if (!user) {
          await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.checkedAt = Date.now();
        return token;
      }

      // Периодически сверяем с БД, что аккаунт ещё существует и роль не изменилась.
      const lastChecked = typeof token.checkedAt === "number" ? token.checkedAt : 0;
      if (token.sub && Date.now() - lastChecked > RECHECK_INTERVAL_MS) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { role: true, name: true, email: true },
        });
        if (!fresh) {
          // Аккаунт удалён — очищаем токен
          return {};
        }
        token.role = fresh.role;
        token.name = fresh.name;
        token.email = fresh.email;
        token.checkedAt = Date.now();
      }
      return token;
    },
    session({ session, token }) {
      if (!token.sub) {
        // Пользователь был удалён — возвращаем пустую сессию
        return { ...session, user: undefined as unknown as SessionUser };
      }
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = (token.role as string) ?? "student";
      }
      return session;
    },
  },
});

type SessionUser = DefaultSession["user"] & { id: string; role: string };
