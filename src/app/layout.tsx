import "@fontsource-variable/inter/index.css";

import "@fontsource-variable/oswald/index.css";
import "@fontsource/anton/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";
import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/meta";
export const viewport: Viewport = { viewportFit: "cover" };
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "STREET BEAR — Кроссовки", template: "%s — STREET BEAR" },
  description:
    "Шесть городских силуэтов в деталях. Рассмотри кроссовки со всех сторон, выбери размер и собери свою коллекцию.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
