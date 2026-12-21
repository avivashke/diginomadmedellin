import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetCurrentUser = vi.fn();
const mockAll = vi.fn();
const mockPrepare = vi.fn((_sql: string) => ({ all: mockAll }));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/db/client", () => ({
  ensureDatabaseReady: async () => ({
    prepare: mockPrepare,
  }),
  getEnvVar: () => undefined,
}));

import { GET } from "@/app/api/admin/notification-queue/route";

const admin = {
  id: "usr_admin",
  role: "admin",
  email: "admin@example.com",
  full_name: "Admin",
};

describe("GET /api/admin/notification-queue (read-only dry-run queue)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated and reads nothing", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("returns 403 when authenticated as non-admin and reads nothing", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: "usr_cust",
      role: "customer",
      email: "cust@example.com",
      full_name: "Customer",
    });
    const res = await GET();
    expect(res.status).toBe(403);
    expect(mockPrepare).not.toHaveBeenCalled();
  });

  it("returns 200 with dry_run rows when authenticated as admin and calls no external service", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      mockGetCurrentUser.mockResolvedValue(admin);
      const row = {
        id: "ntf_1",
        booking_id: "bk_1",
        channel: "email",
        recipient_role: "provider",
        recipient_email: "prov@test.local",
        template_key: "lead_new_request",
        subject: "New ColomBase request: Quote Request: Test Provider",
        body: "DRY RUN: this message was not sent.",
        status: "dry_run",
        created_at: "2026-12-21T10:00:00Z",
        booking_title: "Quote Request: Test Provider",
        booking_status: "requested",
        booking_escrow_status: "unpaid",
      };
      mockAll.mockResolvedValue({ results: [row] });

      const res = await GET();
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        notifications: Array<{ id: string; status: string }>;
        readOnly: boolean;
      };
      expect(data.readOnly).toBe(true);
      expect(data.notifications).toHaveLength(1);
      expect(data.notifications[0]?.id).toBe("ntf_1");
      expect(data.notifications[0]?.status).toBe("dry_run");

      // Only one read query, filtered to dry_run, and no external call.
      expect(mockPrepare).toHaveBeenCalledTimes(1);
      const sql = String(mockPrepare.mock.calls[0]?.[0] ?? "");
      expect(sql).toMatch(/^\s*SELECT/);
      expect(sql).toContain("FROM notification_queue");
      expect(sql).toContain("status = 'dry_run'");
      expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE)\b/i);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
