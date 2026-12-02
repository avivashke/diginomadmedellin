import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/**
 * robots.txt — classic crawlers plus the AI answer engines (GEO/AEO).
 * Everything that is public content is explicitly allowed; private app areas,
 * auth screens and API routes stay out of the index.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();

  const disallow = [
    "/api/",
    "/*/admin",
    "/*/dashboard",
    "/*/provider",
    "/*/settings",
    "/*/bookings",
    "/*/auth/",
  ];

  const aiCrawlers = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "anthropic-ai",
    "Google-Extended",
    "Applebot",
    "Applebot-Extended",
    "Bingbot",
    "CCBot",
    "cohere-ai",
    "meta-externalagent",
  ];

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      ...aiCrawlers.map((userAgent) => ({ userAgent, allow: "/", disallow })),
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
