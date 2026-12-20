import { describe, expect, it, vi } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

import {
  buildAuthorizationUrl,
  codeChallengeFromVerifier,
  createCodeVerifier,
  createOAuthState,
  isGoogleConfigured,
  openOAuthState,
  sealOAuthState,
} from "@/lib/auth/google";

describe("Google OAuth PKCE", () => {
  it("matches the RFC 7636 S256 test vector", async () => {
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const challenge = await codeChallengeFromVerifier(verifier);
    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("creates verifiers of the right length/charset", () => {
    for (let i = 0; i < 10; i++) {
      const v = createCodeVerifier();
      expect(v.length).toBeGreaterThanOrEqual(43);
      expect(/^[A-Za-z0-9_-]+$/.test(v)).toBe(true);
    }
  });

  it("creates distinct states", () => {
    expect(createOAuthState()).not.toBe(createOAuthState());
  });

  it("seals and opens state, rejects tampered and expired tokens", async () => {
    const sealed = await sealOAuthState({
      state: "state_123",
      verifier: "verifier_abc",
      locale: "he",
      exp: Date.now() + 600_000,
    });
    const opened = await openOAuthState(sealed);
    expect(opened?.state).toBe("state_123");
    expect(opened?.locale).toBe("he");

    const tampered = sealed.slice(0, -3) + "0".repeat(3);
    expect(await openOAuthState(tampered)).toBeNull();
    expect(await openOAuthState("not-a-token")).toBeNull();

    const expired = await sealOAuthState({
      state: "old",
      verifier: "v",
      locale: "en",
      exp: Date.now() - 1000,
    });
    expect(await openOAuthState(expired)).toBeNull();
  });

  it("builds a Google auth URL with PKCE params", () => {
    process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";
    try {
      const url = new URL(
        buildAuthorizationUrl({
          redirectUri: "https://colombase.pages.dev/api/auth/google/callback",
          state: "s1",
          codeChallenge: "CH",
        })
      );
      expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
      const p = url.searchParams;
      expect(p.get("client_id")).toBe("test-client.apps.googleusercontent.com");
      expect(p.get("response_type")).toBe("code");
      expect(p.get("code_challenge_method")).toBe("S256");
      expect(p.get("code_challenge")).toBe("CH");
      expect(p.get("state")).toBe("s1");
      expect(p.get("scope")).toContain("openid");
    } finally {
      delete process.env.GOOGLE_CLIENT_ID;
    }
  });

  it("reports configured only when both credentials exist", () => {
    const origId = process.env.GOOGLE_CLIENT_ID;
    const origSecret = process.env.GOOGLE_CLIENT_SECRET;
    try {
      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;
      expect(isGoogleConfigured()).toBe(false);
      process.env.GOOGLE_CLIENT_ID = "id";
      process.env.GOOGLE_CLIENT_SECRET = "secret";
      expect(isGoogleConfigured()).toBe(true);
    } finally {
      if (origId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = origId;
      if (origSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
      else process.env.GOOGLE_CLIENT_SECRET = origSecret;
    }
  });
});
