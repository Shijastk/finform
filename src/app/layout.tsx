import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinRock Academy | Forex Aptitude Assessment",
  description: "Forex Psychological & Aptitude Assessment by FinRock Academy.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
