import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRun = vi.fn(async () => ({ success: true }));
const mockAll = vi.fn(async () => ({ results: [] }));
const mockBind = vi.fn(() => ({ run: mockRun, all: mockAll }));
const mockPrepare = vi.fn(() => ({ bind: mockBind, all: mockAll }));
const mockGetEnvVar = vi.fn<() => string | undefined>(() => undefined);
const mockSendNotificationEmail = vi.fn();

vi.mock("@/lib/db/client", () => ({
  getEnvVar: () => mockGetEnvVar(),
}));

vi.mock("@/lib/notifications", () => ({
  sendNotificationEmail: (...args: unknown[]) => mockSendNotificationEmail(...args),
}));

import { enqueueNotification, processNotificationQueue } from "@/lib/notifications/queue";

describe("Notification Queue (0004_notification_queue)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetEnvVar.mockReturnValue(undefined);
  });

  it("enqueues notification with queued status and returns nq_ id", async () => {
    const db = { prepare: mockPrepare } as unknown as D1Database;
    const id = await enqueueNotification(db, {
      channel: "email",
      recipient: "nomad@example.com",
      subject: "Test Subject",
      bodyHtml: "<p>Hello</p>",
      entityType: "lead_inquiry",
      entityId: "lead_123",
    });

    expect(id).toMatch(/^nq_/);
    expect(mockPrepare).toHaveBeenCalledTimes(1);
    expect(mockRun).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when processor is disabled (default dry-run)", async () => {
    const db = { prepare: mockPrepare } as unknown as D1Database;
    const res = await processNotificationQueue(db);

    expect(res).toEqual({
      enabled: false,
      dryRun: true,
      processed: 0,
      sent: 0,
      skipped: 0,
    });
    expect(mockPrepare).not.toHaveBeenCalled();
    expect(mockSendNotificationEmail).not.toHaveBeenCalled();
  });

  it("sends nothing when dryRun=true even if enabled", async () => {
    mockGetEnvVar.mockReturnValue("true");
    const db = { prepare: mockPrepare } as unknown as D1Database;
    const res = await processNotificationQueue(db, { dryRun: true });

    expect(res.dryRun).toBe(true);
    expect(res.processed).toBe(0);
    expect(mockSendNotificationEmail).not.toHaveBeenCalled();
  });
});
