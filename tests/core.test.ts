import { describe, expect, it, vi } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/auth/crypto";
import { calculateCommission } from "@/lib/payments";
import { classifyByKeywords } from "@/lib/whatsapp/classifier";
import { checkRateLimit, validateDocumentUpload } from "@/lib/security/rate-limit";
import { paymentNotice, safeLocalNextPath } from "@/lib/utils";

describe("Auth Crypto (Cloudflare workerd PBKDF2 100k + HMAC)", () => {
  it("hashes and verifies passwords with 100k iterations", async () => {
    const hash = await hashPassword("NomadHub!2026");
    expect(hash.startsWith("pbkdf2$100000$")).toBe(true);
    expect(await verifyPassword("NomadHub!2026", hash)).toBe(true);
    expect(await verifyPassword("wrong-pass", hash)).toBe(false);
  });

  it("signs, verifies, and rejects tampered session tokens", async () => {
    const secret = "test-secret-32-chars-minimum-value";
    const token = await signSessionToken(
      {
        sub: "usr_123",
        role: "customer",
        email: "alex@nomadhub.test",
        name: "Alex",
        lang: "en",
        exp: Date.now() + 60_000,
      },
      secret
    );
    const verified = await verifySessionToken(token, secret);
    expect(verified?.sub).toBe("usr_123");
    expect(verified?.role).toBe("customer");

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered, secret)).toBeNull();
  });

  it("rejects expired session tokens", async () => {
    const secret = "test-secret";
    const token = await signSessionToken(
      {
        sub: "usr_old",
        role: "admin",
        email: "admin@nomadhub.test",
        name: "Admin",
        lang: "en",
        exp: Date.now() - 1000,
      },
      secret
    );
    expect(await verifySessionToken(token, secret)).toBeNull();
  });
});

describe("Payments & Escrow Commission Math", () => {
  it("splits 12% platform fee and 88% provider payout accurately", () => {
    const res = calculateCommission(45000, 1200);
    expect(res.amountCents).toBe(45000);
    expect(res.platformFeeCents).toBe(5400);
    expect(res.providerPayoutCents).toBe(39600);
    expect(res.platformFeeCents + res.providerPayoutCents).toBe(res.amountCents);
  });

  it("clamps negative or excessive commission rates safely", () => {
    expect(calculateCommission(-100, 1200).amountCents).toBe(0);
    expect(calculateCommission(10000, 9000).commissionRateBps).toBe(5000);
  });
});

describe("WhatsApp Multilingual Category Router", () => {
  it("routes English, Spanish, and Hebrew messages accurately", () => {
    expect(classifyByKeywords("I need help with my Digital Nomad Visa in Medellín")).toBe("immigration-visas");
    expect(classifyByKeywords("Busco contador para declaración de renta DIAN")).toBe("accounting-tax");
    expect(classifyByKeywords("צריך אינסטלטור או הנדימן באל פובלאדו")).toBe("home-handyman");
    expect(classifyByKeywords("Need MDE airport pickup SUV tomorrow")).toBe("airport-drivers");
    expect(classifyByKeywords("Looking for a Spanish tutor in Laureles")).toBe("spanish-tutors");
  });
});

describe("Post-login redirect and payment notices", () => {
  it("keeps only same-locale relative next paths", () => {
    expect(safeLocalNextPath("/en/providers/colombian-passport-visas", "en")).toBe(
      "/en/providers/colombian-passport-visas"
    );
    expect(safeLocalNextPath("/es/bundles?x=1", "es")).toBe("/es/bundles?x=1");
    expect(safeLocalNextPath("//evil.test/en", "en")).toBeNull();
    expect(safeLocalNextPath("/\\evil.test", "en")).toBeNull();
    expect(safeLocalNextPath("https://evil.test/en", "en")).toBeNull();
    expect(safeLocalNextPath("/he/dashboard", "en")).toBeNull();
    expect(safeLocalNextPath("javascript:alert(1)", "en")).toBeNull();
    expect(safeLocalNextPath(null, "en")).toBeNull();
  });

  it("maps payment query codes to fixed messages and ignores unknown codes", () => {
    expect(paymentNotice("paid")?.tone).toBe("success");
    expect(paymentNotice("failed")?.message).toContain("try again");
    expect(paymentNotice("cancelled")?.message).toContain("No money was held");
    expect(paymentNotice("unavailable")?.tone).toBe("error");
    expect(paymentNotice("forbidden")?.tone).toBe("error");
    expect(paymentNotice("<script>")).toBeNull();
    expect(paymentNotice(null)).toBeNull();
  });
});

describe("Security: Rate Limiter & Upload Validation", () => {
  it("enforces sliding window rate limit", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });

  it("validates document MIME type and 5MB cap", () => {
    expect(
      validateDocumentUpload({ fileName: "cedula.pdf", mimeType: "application/pdf", sizeBytes: 120_000 }).ok
    ).toBe(true);
    expect(
      validateDocumentUpload({ fileName: "virus.exe", mimeType: "application/x-msdownload", sizeBytes: 1000 }).ok
    ).toBe(false);
    expect(
      validateDocumentUpload({ fileName: "huge.png", mimeType: "image/png", sizeBytes: 9 * 1024 * 1024 }).ok
    ).toBe(false);
  });
});
