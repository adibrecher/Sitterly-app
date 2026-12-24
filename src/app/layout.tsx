import type { Metadata } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Sitterly",
  description: "מוצאים בייביסיטר בלי לשאול את כל השכונה. מחפשים, שולחים בקשה, ויוצאים.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={fredoka.className}>
      <body>{children}</body>
    </html>
  );
}
