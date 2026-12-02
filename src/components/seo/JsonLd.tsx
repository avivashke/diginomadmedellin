import React from "react";

/**
 * Renders JSON-LD structured data. Used for Organization, WebSite, FAQPage,
 * BreadcrumbList, ItemList and LocalBusiness markup so search engines and
 * answer engines (Google AI Overviews, ChatGPT Search, Perplexity, Bing Copilot)
 * can parse the page's entities without guessing.
 */
export function JsonLd({ data }: { data: unknown | unknown[] }) {
  const payload = Array.isArray(data) ? data : [data];
  return (
    <>
      {payload.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
