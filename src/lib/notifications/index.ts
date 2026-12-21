import { getEnvVar } from "@/lib/db/client";

export interface EmailSendResult {
  delivered: boolean;
  mode: "resend" | "demo" | "skipped";
  statusCode?: number;
  previewNote?: string;
}

const RESEND_ONBOARDING_FROM = "ColomBase Alerts <onboarding@resend.dev>";

export function isDeliverableEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  if (!clean.includes("@")) return false;
  if (clean.endsWith(".local") || clean.endsWith(".test") || clean.endsWith("@anonymized.nomadhub.local")) {
    return false;
  }
  return true;
}

export async function sendNotificationEmail(input: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailSendResult> {
  if (!isDeliverableEmail(input.to)) {
    return {
      delivered: false,
      mode: "skipped",
      previewNote: `Skipped non-routable recipient ${input.to}.`,
    };
  }

  const apiKey = getEnvVar("RESEND_API_KEY");
  const configuredFrom = getEnvVar("EMAIL_FROM");
  const adminEmail = getEnvVar("ADMIN_EMAIL")?.trim().toLowerCase();
  const isToAdmin = Boolean(adminEmail && input.to.trim().toLowerCase() === adminEmail);

  // Use configured EMAIL_FROM if present; otherwise use Resend's zero-DNS onboarding sender
  const primaryFrom =
    configuredFrom && !configuredFrom.endsWith("@colombase.co>") && configuredFrom !== "noreply@colombase.co"
      ? configuredFrom
      : RESEND_ONBOARDING_FROM;

  if (!apiKey) {
    return {
      delivered: false,
      mode: "demo",
      previewNote: `Email queued in-app (set RESEND_API_KEY in Cloudflare Pages to deliver live emails to ${input.to}).`,
    };
  }

  const sendViaResend = async (fromAddress: string) => {
    return fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        ...(input.replyTo && isDeliverableEmail(input.replyTo) ? { reply_to: input.replyTo } : {}),
      }),
    });
  };

  try {
    let res = await sendViaResend(primaryFrom);

    // If custom EMAIL_FROM domain is not verified yet in Resend (403) and recipient is Admin,
    // fall back to onboarding@resend.dev so owner lead alerts still arrive immediately at $0.
    if (res.status === 403 && isToAdmin && primaryFrom !== RESEND_ONBOARDING_FROM) {
      res = await sendViaResend(RESEND_ONBOARDING_FROM);
    }

    return {
      delivered: res.ok,
      mode: "resend",
      statusCode: res.status,
      ...(res.ok ? {} : { previewNote: `Resend HTTP ${res.status}` }),
    };
  } catch {
    return { delivered: false, mode: "resend", previewNote: "Network error contacting Resend API" };
  }
}

export async function notifyAdminLead(input: {
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailSendResult> {
  const adminEmail = getEnvVar("ADMIN_EMAIL")?.trim();
  if (!adminEmail || !isDeliverableEmail(adminEmail)) {
    return { delivered: false, mode: "skipped", previewNote: "ADMIN_EMAIL not configured." };
  }
  return sendNotificationEmail({
    to: adminEmail,
    subject: input.subject,
    html: input.html,
    replyTo: input.replyTo,
  });
}

export function getAppBaseUrl(requestUrl?: string): string {
  const configured = getEnvVar("NEXT_PUBLIC_APP_URL");
  if (configured) return configured.replace(/\/$/, "");
  if (requestUrl) {
    try {
      return new URL(requestUrl).origin;
    } catch {
      // fall through
    }
  }
  return process.env.NODE_ENV === "production"
    ? "https://colombase.pages.dev"
    : "http://localhost:3000";
}
