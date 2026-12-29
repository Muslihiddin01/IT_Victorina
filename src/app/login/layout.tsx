import type { Metadata } from "next";

// Сайт открывается и по старому адресу *.vercel.app — поисковику показываем, что основной этот
export const metadata: Metadata = {
  alternates: { canonical: "/login" },
};

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return children;
}
