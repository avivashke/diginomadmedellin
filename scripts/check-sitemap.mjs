// Verify every URL in a sitemap resolves, and check canonical/hreflang consistency.
// Usage: node scripts/check-sitemap.mjs [baseUrl]
// Read-only. Never touches a database or sends anything.
const base = (process.argv[2] ?? "https://colombase.pages.dev").replace(/\/$/, "");
const PRIVATE = /\/(dashboard|provider|admin|settings|bookings|auth|api)(\/|$)/;

const sitemapXml = await (await fetch(`${base}/sitemap.xml`)).text();
const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const unique = new Set(locs);
console.log(`sitemap URLs: ${locs.length} (unique: ${unique.size})`);

const privateHits = [...unique].filter((u) => PRIVATE.test(new URL(u).pathname));
console.log(`private/admin URLs in sitemap: ${privateHits.length}`);
for (const u of privateHits) console.log(`  PRIVATE ${u}`);

let ok = 0;
const failures = [];
const canonicalMismatch = [];
const hreflangMismatch = [];
const BATCH = 8;
for (let i = 0; i < locs.length; i += BATCH) {
  const slice = locs.slice(i, i + BATCH);
  await Promise.all(
    slice.map(async (url) => {
      const res = await fetch(url, { redirect: "manual" });
      const status = res.status;
      if (status === 200) ok++;
      else failures.push({ url, status });
      if (status !== 200) return;
      const html = await res.text();
      const linkTags = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
      const canonTag = linkTags.find((t) => /rel="canonical"/i.test(t));
      const canon = canonTag?.match(/href="([^"]+)"/i)?.[1];
      if (canon !== url) canonicalMismatch.push({ url, canon: canon ?? null });
      const langs = {};
      for (const tag of linkTags) {
        if (!/rel="alternate"/i.test(tag)) continue;
        const hl = tag.match(/hreflang="([^"]+)"/i)?.[1];
        const href = tag.match(/href="([^"]+)"/i)?.[1];
        if (hl && href) langs[hl] = href;
      }
      for (const l of ["en", "es", "he", "x-default"]) {
        if (!langs[l]) hreflangMismatch.push({ url, missing: l });
      }
      const path = new URL(url).pathname.replace(/^\/(en|es|he)/, "");
      for (const l of ["en", "es", "he"]) {
        const expected = `${base}/${l}${path}`;
        if (langs[l] !== expected) {
          hreflangMismatch.push({ url, lang: l, got: langs[l], expected });
        }
      }
      if (langs["x-default"] !== `${base}/en${path}`) {
        hreflangMismatch.push({ url, lang: "x-default", got: langs["x-default"], expected: `${base}/en${path}` });
      }
    })
  );
}
console.log(`resolved 200: ${ok}/${locs.length}`);
console.log(`failures: ${failures.length}`);
for (const f of failures) console.log(`  ${f.status} ${f.url}`);
console.log(`canonical mismatches: ${canonicalMismatch.length}`);
for (const c of canonicalMismatch) console.log(`  ${c.url} -> ${c.canon}`);
console.log(`hreflang mismatches: ${hreflangMismatch.length}`);
for (const h of hreflangMismatch.slice(0, 20)) console.log(`  ${h.url} ${h.lang ?? ""} ${h.missing ? "missing" : `${h.got} != ${h.expected}`}`);

// robots.txt checks
const robotsTxt = await (await fetch(`${base}/robots.txt`)).text();
console.log(`robots has sitemap: ${robotsTxt.includes(`Sitemap: ${base}/sitemap.xml`)}`);
console.log(`robots has host: ${robotsTxt.includes(`Host: ${base}`)}`);
for (const p of ["/api/", "/*/admin", "/*/dashboard", "/*/provider", "/*/settings", "/*/bookings", "/*/auth/"]) {
  if (!robotsTxt.includes(`Disallow: ${p}`)) console.log(`  robots missing disallow ${p}`);
}
const llmsRes = await fetch(`${base}/llms.txt`);
console.log(`llms.txt status: ${llmsRes.status}`);
const llmsTxt = await llmsRes.text();
console.log(`llms.txt has canonical host: ${llmsTxt.includes(`https://${new URL(base).host}`)}`);

if (failures.length || privateHits.length || canonicalMismatch.length || hreflangMismatch.length) {
  process.exitCode = 1;
}
