import { generateId } from "@/lib/utils";

// Dry-run lead notification queue.
// A row is rendered from a fixed template and stored in D1 with status
// "dry_run". This module never calls fetch and never imports a mail or
// messaging client, so queueing a row cannot contact a provider or customer.
export const LEAD_NOTIFICATION_STATUS = "dry_run" as const;
export const LEAD_NOTIFICATION_TEMPLATE_KEY = "lead_new_request" as const;

export interface LeadNotificationInput {
  bookingId: string;
  title: string;
  bookingType: string;
  locale: string;
  customerName: string;
  customerEmail: string;
  providerName: string | null;
  providerEmail: string | null;
  preferredDate: string | null;
  notes: string;
  bookingUrl: string;
}

export interface RenderedLeadNotification {
  channel: "email";
  recipientRole: "provider";
  recipientEmail: string | null;
  templateKey: typeof LEAD_NOTIFICATION_TEMPLATE_KEY;
  subject: string;
  body: string;
  status: typeof LEAD_NOTIFICATION_STATUS;
}

export function renderLeadNotification(input: LeadNotificationInput): RenderedLeadNotification {
  const subject = `New ColomBase request: ${input.title}`;
  const lines = [
    `Hello ${input.providerName ?? "provider"},`,
    "",
    "A customer sent you a new request on ColomBase.",
    "",
    `Request: ${input.title}`,
    `Type: ${input.bookingType}`,
    `Booking ID: ${input.bookingId}`,
    `Preferred date: ${input.preferredDate ?? "Not set"}`,
    `Language: ${input.locale}`,
    "",
    "Customer message:",
    input.notes,
    "",
    `Open the request: ${input.bookingUrl}`,
    "",
    "No payment is taken on ColomBase for this request. Agree the price in the",
    "request thread and get paid directly.",
    "",
    "DRY RUN: this message was not sent. It is stored for review only.",
  ];
  return {
    channel: "email",
    recipientRole: "provider",
    recipientEmail: input.providerEmail,
    templateKey: LEAD_NOTIFICATION_TEMPLATE_KEY,
    subject,
    body: lines.join("\n"),
    status: LEAD_NOTIFICATION_STATUS,
  };
}

export async function enqueueLeadNotification(db: D1Database, input: LeadNotificationInput) {
  const rendered = renderLeadNotification(input);
  const id = generateId("ntf");
  await db
    .prepare(
      `INSERT INTO notification_queue (
        id, booking_id, channel, recipient_role, recipient_email,
        template_key, subject, body, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.bookingId,
      rendered.channel,
      rendered.recipientRole,
      rendered.recipientEmail,
      rendered.templateKey,
      rendered.subject,
      rendered.body,
      rendered.status
    )
    .run();
  return { id, ...rendered };
}
