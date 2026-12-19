import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";

const DEFAULT_SETTINGS = {
  id: 1,
  logoUrl: null as string | null,
  teacherName: "Павел",
  teacherRole: "Преподаватель английского · автор методики",
  tagline: "Английский, который наконец-то заговорит",
  awards: "[]",
  heroPhotoUrl: "/uploads/pavel.jpg",
  aboutPhotoUrl: null as string | null,
  heroBadge: "",
  aboutLead: "",
  aboutBody: "[]",
  reviewsScore: "4.9",
  reviewsCount: "120+ оценок",
  email: "hello@pavelenglish.ru",
  phone: "+7 (000) 000-00-00",
  telegram: "@pavelenglish",
  socials: "[]",
  footerLegal: "© 2026 Paul English",
  updatedAt: new Date(0),
};

export const getSettings = unstable_cache(
  async () => {
    const s = await prisma.siteSettings.findUnique({ where: { id: 1 } });
    return s ?? DEFAULT_SETTINGS;
  },
  ["site-settings"],
  { tags: ["landing"], revalidate: 300 }
);

export const getLandingData = unstable_cache(
  async () => {
    const [settings, benefits, lessons, packages, promos, team, reviews, faq] =
      await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 1 } }),
        prisma.benefit.findMany({ orderBy: { order: "asc" } }),
        prisma.lessonType.findMany({ orderBy: { order: "asc" } }),
        prisma.package.findMany({ orderBy: { order: "asc" } }),
        prisma.promo.findMany({ orderBy: { order: "asc" } }),
        prisma.teamMember.findMany({ orderBy: { order: "asc" } }),
        prisma.review.findMany({ where: { published: true }, orderBy: { order: "asc" } }),
        prisma.faq.findMany({ orderBy: { order: "asc" } }),
      ]);
    return {
      settings: settings ?? DEFAULT_SETTINGS,
      benefits,
      lessons,
      packages,
      promos,
      team,
      reviews,
      faq,
    };
  },
  ["landing-data"],
  { tags: ["landing"], revalidate: 300 }
);
