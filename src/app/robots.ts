import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/notifications";

export default function robots(): MetadataRoute.Robots {
  const base = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/*/admin", "/*/dashboard", "/*/provider", "/*/settings"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
