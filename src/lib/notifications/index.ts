import { getEnvVar } from "@/lib/db/client";

export interface EmailSendResult {
  delivered: boolean;
  mode: "resend" | "demo";
  previewNote?: string;
}

export async function sendNotificationEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  const apiKey = getEnvVar("RESEND_API_KEY");
  const from = getEnvVar("EMAIL_FROM") ?? "NomadHub Colombia <noreply@nomadhub.co>";

  if (!apiKey) {
    return {
      delivered: false,
      mode: "demo",
      previewNote: `Demo mode (RESEND_API_KEY not configured) — email to ${input.to} logged in-app.`,
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });
    return { delivered: res.ok, mode: "resend" };
  } catch {
    return { delivered: false, mode: "resend" };
  }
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
  return "http://localhost:3000";
}
