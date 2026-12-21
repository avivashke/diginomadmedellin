import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword } from "../src/lib/auth/crypto";

// LOCAL ONLY. Seeds a test admin into the local Wrangler D1 database so the
// admin pages can be checked on the local dev server. It always passes
// `--local` to Wrangler, so it never touches the remote D1 database.
// Test-only credentials; do not use outside local development.

const ADMIN_ID = "usr_local_admin";
const ADMIN_EMAIL = process.env.LOCAL_ADMIN_EMAIL?.trim().toLowerCase() || "local-admin@colombase.test";
const ADMIN_PASSWORD = process.env.LOCAL_ADMIN_PASSWORD || "LocalAdmin!2026";

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

async function main() {
  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  const sql = `INSERT INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified, deleted_at)
VALUES (${sqlString(ADMIN_ID)}, ${sqlString(ADMIN_EMAIL)}, ${sqlString(passwordHash)}, 'admin', 'Local Test Admin', 'en', 1, NULL)
ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, role = 'admin', email_verified = 1, deleted_at = NULL;
`;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "colombase-local-admin-"));
  const sqlFile = path.join(tmpDir, "seed-local-admin.sql");
  fs.writeFileSync(sqlFile, sql, "utf8");

  try {
    const result = spawnSync(
      "npx",
      ["wrangler", "d1", "execute", "nomadhub-db", "--local", "--file", sqlFile],
      { stdio: "inherit", shell: process.platform === "win32" }
    );
    if (result.error) {
      console.error("Failed to run wrangler:", result.error.message);
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`\nLocal test admin ready: ${ADMIN_EMAIL} (local D1 only)`);
}

void main();
