import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Закрывать /api нельзя: главная спрашивает /api/me, чтобы отправить на вход, и робот Google делает так же
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
