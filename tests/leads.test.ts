import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetCurrentUser = vi.fn();
const mockAll = vi.fn();
const mockPrepare = vi.fn(() => ({ all: mockAll }));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/db/client", () => ({
  ensureDatabaseReady: async () => ({
    prepare: mockPrepare,
  }),
  getEnvVar: () => undefined,
}));

import { GET } from "@/app/api/leads/route";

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
