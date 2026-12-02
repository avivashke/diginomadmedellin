import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bg" cx="80%" cy="10%" r="95%">
      <stop offset="0%" stop-color="#2F6B52"/>
      <stop offset="52%" stop-color="#1B4332"/>
      <stop offset="100%" stop-color="#123024"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E07A5F" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#E07A5F" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1.5" fill="#FAF7F2" fill-opacity="0.16"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <circle cx="1080" cy="650" r="330" fill="url(#glow)"/>

  <!-- brand mark -->
  <rect x="72" y="58" width="58" height="58" rx="16" fill="#FAF7F2"/>
  <text x="101" y="97" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="26" font-weight="700" fill="#1B4332" text-anchor="middle">CB</text>
  <text x="148" y="98" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="31" font-weight="700" fill="#FAF7F2" letter-spacing="-0.5">ColomBase</text>

  <!-- kicker -->
  <rect x="72" y="176" width="286" height="44" rx="22" fill="none" stroke="#FAF7F2" stroke-opacity="0.28"/>
  <text x="94" y="204" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="17" letter-spacing="2.4" fill="#F2C6B8">MEDELLÍN · COLOMBIA</text>

  <!-- headline -->
  <text x="70" y="316" font-family="Georgia, Times New Roman, serif" font-size="72" font-weight="700" fill="#FAF7F2" letter-spacing="-1.5">Verified local pros in</text>
  <text x="70" y="398" font-family="Georgia, Times New Roman, serif" font-size="72" font-weight="700" fill="#F2C6B8" letter-spacing="-1.5">Medellín.</text>

  <!-- subline -->
  <text x="72" y="466" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="24" fill="#D7E3DA">Lawyers, accountants, handymen and relocation help for foreigners</text>
  <text x="72" y="502" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="24" fill="#D7E3DA">— fixed USD prices and escrow protection.</text>

  <!-- chips -->
  <rect x="72" y="544" width="330" height="48" rx="24" fill="#E07A5F"/>
  <text x="96" y="575" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#FFFFFF">English · Español · עברית</text>

  <rect x="418" y="544" width="248" height="48" rx="24" fill="#FAF7F2" fill-opacity="0.1" stroke="#FAF7F2" stroke-opacity="0.18"/>
  <text x="442" y="575" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#E9F0EA">15+ verified providers</text>

  <rect x="682" y="544" width="220" height="48" rx="24" fill="#FAF7F2" fill-opacity="0.1" stroke="#FAF7F2" stroke-opacity="0.18"/>
  <text x="706" y="575" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#E9F0EA">Escrow protected</text>
</svg>
`;

await mkdir("public", { recursive: true });
const output = "public/og-image.png";
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
const meta = await sharp(output).metadata();
console.log(`wrote ${output} (${meta.width}x${meta.height})`);
