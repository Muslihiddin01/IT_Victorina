import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Без входа открыта только страница входа, остальное поисковику не видно
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/login` }];
}
