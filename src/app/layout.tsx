import type { Metadata, Viewport } from "next";

import "@fontsource-variable/unbounded";
import "@fontsource-variable/golos-text";
import "@fontsource-variable/roboto-mono"; // буквы в печатании, как на monkeytype (файл грузится только там)
import "./globals.css";

import { ServiceWorker } from "@/components/service-worker";
import { SITE_URL } from "@/lib/site";

const TITLE = "IT Викторина";
const DESCRIPTION =
  "IT Victorina — сайт для учеников IT-курсов: тесты и игры по темам, практика Python и JavaScript, печатание кода и домашние задания.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  // Так ссылка на сайт выглядит в Telegram и других чатах
  openGraph: { type: "website", siteName: TITLE, title: TITLE, description: DESCRIPTION, locale: "ru_RU" },
};

export const viewport: Viewport = {
  themeColor: "#2f54eb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
