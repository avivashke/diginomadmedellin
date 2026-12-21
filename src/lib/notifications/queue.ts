import { getEnvVar } from "@/lib/db/client";
import type { NotificationQueueRow } from "@/lib/db/types";
import { sendNotificationEmail } from "@/lib/notifications";
import { generateId } from "@/lib/utils";

export interface EnqueueNotificationInput {
  channel?: "email" | "whatsapp";
  recipient: string;
  replyTo?: string | null;
  subject: string;
  bodyHtml: string;
  entityType: string;
  entityId?: string | null;
}

export async function enqueueNotification(
  db: D1Database,
  input: EnqueueNotificationInput
): Promise<string> {
  const id = generateId("nq");
  await db
    .prepare(
      `INSERT INTO notification_queue (
        id, channel, recipient, reply_to, subject, body_html, entity_type, entity_id, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued')`
    )
    .bind(
      id,
      input.channel ?? "email",
      input.recipient,
      input.replyTo ?? null,
      input.subject,
      input.bodyHtml,
      input.entityType,
      input.entityId ?? null
    )
    .run();
  return id;
}

export interface ProcessQueueResult {
  enabled: boolean;
  dryRun: boolean;
  processed: number;
  sent: number;
  skipped: number;
}

export async function processNotificationQueue(
  db: D1Database,
  opts: { limit?: number; dryRun?: boolean } = {}
): Promise<ProcessQueueResult> {
  const enabled = getEnvVar("NOTIFICATION_QUEUE_ENABLED") === "true";
  const dryRun = opts.dryRun ?? !enabled;

  // Processor stays disabled / dry-run unless explicitly enabled via NOTIFICATION_QUEUE_ENABLED=true
  if (!enabled || dryRun) {
    return { enabled, dryRun: true, processed: 0, sent: 0, skipped: 0 };
  }

  const limit = Math.max(1, Math.min(50, opts.limit ?? 10));
  const pending = await db
    .prepare("SELECT * FROM notification_queue WHERE status = 'queued' ORDER BY created_at ASC LIMIT ?")
    .bind(limit)
    .all<NotificationQueueRow>();

  const rows = pending.results ?? [];
  let sent = 0;
  let skipped = 0;

  for (const row of rows) {
    if (row.channel !== "email") {
      await db
        .prepare(
          "UPDATE notification_queue SET status = 'skipped', attempts = attempts + 1, processed_at = datetime('now') WHERE id = ?"
        )
        .bind(row.id)
        .run();
      skipped++;
      continue;
    }

    const res = await sendNotificationEmail({
      to: row.recipient,
      subject: row.subject,
      html: row.body_html,
      replyTo: row.reply_to ?? undefined,
    });

    const nextStatus = res.delivered ? "sent" : res.mode === "skipped" ? "skipped" : "failed";
    if (res.delivered) sent++;
    else skipped++;

    await db
      .prepare(
        "UPDATE notification_queue SET status = ?, attempts = attempts + 1, last_error = ?, processed_at = datetime('now') WHERE id = ?"
      )
      .bind(nextStatus, res.delivered ? null : (res.previewNote ?? null), row.id)
      .run();
  }

  return { enabled: true, dryRun: false, processed: rows.length, sent, skipped };
}
