import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetCurrentUser = vi.fn();
const mockAll = vi.fn();
const mockRun = vi.fn();
const mockFirst = vi.fn();
const mockPrepare = vi.fn(() => ({
  all: mockAll,
  bind: vi.fn(() => ({
    first: mockFirst,
    run: mockRun,
  })),
}));
const mockNotifyAdminLead = vi.fn();
const mockSendNotificationEmail = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/db/client", () => ({
  ensureDatabaseReady: async () => ({
    prepare: mockPrepare,
  }),
  getEnvVar: () => undefined,
}));

vi.mock("@/lib/db/queries", () => ({
  logAudit: vi.fn(async () => {}),
}));

vi.mock("@/lib/notifications", () => ({
  getAppBaseUrl: () => "https://colombase.pages.dev",
  notifyAdminLead: (...args: unknown[]) => mockNotifyAdminLead(...args),
  sendNotificationEmail: (...args: unknown[]) => mockSendNotificationEmail(...args),
}));

import { GET, POST } from "@/app/api/leads/route";

function makeLeadRequest(
  body: unknown,
  opts: { ip?: string; origin?: string; rawBody?: string; headers?: Record<string, string> } = {}
): Request {
  const payload = opts.rawBody ?? JSON.stringify(body);
  return new Request("https://colombase.pages.dev/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin: opts.origin ?? "https://colombase.pages.dev",
      "cf-connecting-ip": opts.ip ?? `198.51.100.${Math.floor(Math.random() * 200) + 1}`,
      ...(opts.headers ?? {}),
    },
    body: payload,
  });
}

describe("GET /api/leads (Admin Lead Inbox)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated as non-admin", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: "usr_cust",
      role: "customer",
      email: "cust@example.com",
      full_name: "Customer",
    });
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("returns 200 with seeded leads when authenticated as admin", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: "usr_admin",
      role: "admin",
      email: "admin@example.com",
      full_name: "Admin",
    });
    const seededLead = {
      id: "lead_test_1",
      full_name: "Test Nomad",
      email: "nomad@example.com",
      whatsapp_phone: "+573001112233",
      provider_id: "prov_1",
      provider_name: "ExpatGroup Medellín",
      service_id: null,
      bundle_id: null,
      inquiry_type: "quote",
      title: "Quote Request: ExpatGroup Medellín",
      notes: "Need help with Digital Nomad Visa",
      preferred_date: "2026-12-28",
      locale: "en",
      status: "new",
      created_at: "2026-12-21T09:00:00Z",
    };
    mockAll.mockResolvedValue({ results: [seededLead] });

    const res = await GET();
    expect(res.status).toBe(200);
    const data = (await res.json()) as { leads: Array<{ id: string; title: string }> };
    expect(data.leads).toHaveLength(1);
    expect(data.leads[0]?.id).toBe("lead_test_1");
    expect(data.leads[0]?.title).toContain("ExpatGroup Medellín");
  });
});

describe("POST /api/leads (Abuse Defences)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("refuses cross-origin requests with 403", async () => {
    const req = makeLeadRequest(
      { fullName: "Alice", email: "alice@example.com", notes: "Visa help please" },
      { origin: "https://evil.example" }
    );
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("rejects oversized payloads (> 8192 bytes) with 413", async () => {
    const hugeNotes = "x".repeat(9000);
    const req = makeLeadRequest({
      fullName: "Alice",
      email: "alice@example.com",
      notes: hugeNotes,
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON with 400", async () => {
    const req = makeLeadRequest(null, { rawBody: "{bad json" });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("rejects whitespace-only fullName/notes with 400", async () => {
    const req = makeLeadRequest({
      fullName: "   ",
      email: "alice@example.com",
      notes: "    ",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("silently drops honeypot bot submissions without DB writes or emails", async () => {
    const req = makeLeadRequest({
      fullName: "Bot User",
      email: "bot@example.com",
      notes: "Automated spam inquiry",
      website: "https://spam.example",
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; ignored?: boolean };
    expect(data.ok).toBe(true);
    expect(data.ignored).toBe(true);
    expect(mockPrepare).not.toHaveBeenCalled();
    expect(mockNotifyAdminLead).not.toHaveBeenCalled();
    expect(mockSendNotificationEmail).not.toHaveBeenCalled();
  });

  it("enforces 10 requests/min rate limit with 429", async () => {
    const ip = "203.0.113.77";
    for (let i = 0; i < 10; i++) {
      const req = makeLeadRequest(
        {
          fullName: "Valid User",
          email: "valid@example.com",
          notes: "Need help with visa",
          website: "honeypot-skip-db",
        },
        { ip }
      );
      const res = await POST(req);
      expect(res.status).toBe(200);
    }
    const blocked = await POST(
      makeLeadRequest(
        { fullName: "Valid User", email: "valid@example.com", notes: "11th request" },
        { ip }
      )
    );
    expect(blocked.status).toBe(429);
  });

  it("persists a valid provider quote lead and notifies admin + customer", async () => {
    mockFirst.mockResolvedValue({
      id: "prov_expat",
      display_name: "ExpatGroup Medellín",
      starting_price_cents: 45000,
    });
    mockRun.mockResolvedValue({ success: true });
    mockNotifyAdminLead.mockResolvedValue({ delivered: false, mode: "demo" });
    mockSendNotificationEmail.mockResolvedValue({ delivered: false, mode: "demo" });

    const req = makeLeadRequest({
      fullName: "Dana Cohen",
      email: "dana@example.com",
      whatsappPhone: "+972501234567",
      inquiryType: "quote",
      providerId: "prov_expat",
      notes: "Need Digital Nomad Visa help in El Poblado",
      locale: "he",
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; leadId?: string };
    expect(data.ok).toBe(true);
    expect(data.leadId).toMatch(/^lead_/);
    expect(mockRun).toHaveBeenCalledTimes(1);
    expect(mockNotifyAdminLead).toHaveBeenCalledTimes(1);
    expect(mockSendNotificationEmail).toHaveBeenCalledTimes(1);
  });
});
