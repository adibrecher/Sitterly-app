import type { Metadata } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Sitterly",
  description: "מוצאים שמרטפית פנויה, שולחים בקשה ומקבלים תשובה.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={fredoka.className}>
      <body>{children}</body>
    </html>
  );
}
