import fs from "node:fs";
import path from "node:path";
import { SEED_PASSWORD_PLAIN } from "../src/lib/db/seed-data";

const accounts = [
  { role: "Admin", email: "admin@nomadhub.test", password: SEED_PASSWORD_PLAIN, route: "/en/admin" },
  { role: "Customer", email: "customer@nomadhub.test", password: SEED_PASSWORD_PLAIN, route: "/en/dashboard" },
  { role: "Provider (Approved)", email: "provider@nomadhub.test", password: SEED_PASSWORD_PLAIN, route: "/en/provider" },
];

const md = `# NomadHub Colombia — Seed Accounts (Git-Ignored)

These accounts are seeded automatically into Cloudflare D1 on first bootstrap.

| Role | Email | Password | Post-Login Route |
|---|---|---|---|
${accounts.map((a) => `| ${a.role} | \`${a.email}\` | \`${a.password}\` | \`${a.route}\` |`).join("\n")}

Set \`ADMIN_EMAIL\` in Cloudflare Pages environment variables to automatically promote your own email as an additional admin.
`;

fs.writeFileSync(path.join(process.cwd(), "SEED_ACCOUNTS.md"), md, "utf8");

console.log("\nNomadHub Colombia — Seed Accounts (Cloudflare D1)");
console.table(accounts);
console.log("Wrote git-ignored SEED_ACCOUNTS.md.\n");
console.log("To apply schema locally to Cloudflare D1 run: npm run db:migrate:local");
console.log("On first HTTP request (e.g. GET /api/health), D1 auto-bootstraps all 16 providers, 10 categories, 3 bundles, and these accounts.\n");
