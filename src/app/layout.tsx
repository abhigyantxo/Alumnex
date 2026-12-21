import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-editorial-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ALUMNEX — Beyond Campus. Beyond Graduation.",
  description:
    "An intelligent digital ecosystem connecting universities, students, recruiters, placement officers, and alumni through one integrated platform.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body className="min-h-screen bg-ivory font-sans text-obsidian antialiased">
        {children}
      </body>
    </html>
  );
}
