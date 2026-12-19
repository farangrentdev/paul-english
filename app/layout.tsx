import type { Metadata } from "next";
import { Cormorant, Golos_Text, Caveat } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-loaded",
  display: "swap",
});

const golos = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans-loaded",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hand-loaded",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Paul English — частная школа английского",
  description:
    "Английский, который наконец-то заговорит. Частная школа Павла: дети и взрослые, онлайн по всему миру. Бесплатное пробное занятие.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ru"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${golos.variable} ${caveat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
