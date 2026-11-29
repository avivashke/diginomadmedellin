import { NextResponse } from "next/server";
import { getEnvVar } from "@/lib/db/client";
import { logAudit, searchProviders } from "@/lib/db/queries";
import { classifyWhatsAppRequest } from "@/lib/whatsapp/classifier";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "edge";

// Meta WhatsApp Cloud API webhook verification challenge
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = getEnvVar("WHATSAPP_VERIFY_TOKEN") ?? "nomadhub-verify-token";

  if (mode === "subscribe" && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

// Inbound WhatsApp request -> LLM / keyword classification -> route to verified Medellín providers
export async function POST(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!checkRateLimit(`wa:${ip}`, 40, 60_000).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const payload = (await request.json()) as {
      text?: string;
      from?: string;
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{ from?: string; text?: { body?: string } }>;
          };
        }>;
      }>;
    };

    const inboundMsg = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const text = inboundMsg?.text?.body ?? payload.text ?? "";
    const from = inboundMsg?.from ?? payload.from ?? "unknown";

    if (!text.trim()) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const classification = await classifyWhatsAppRequest(text);
    const matchedProviders = (await searchProviders({ category: classification.categorySlug })).slice(0, 3);

    const waToken = getEnvVar("WHATSAPP_TOKEN");
    const waPhoneId = getEnvVar("WHATSAPP_PHONE_NUMBER_ID");
    let whatsappSent = false;

    const replyBody =
      matchedProviders.length > 0
        ? `ColomBase Medellín matched your request (${classification.categorySlug}) with:\n` +
          matchedProviders
            .map((p) => `• ${p.display_name} (${p.neighborhood_name}, ★${p.rating_avg.toFixed(1)})`)
            .join("\n")
        : `ColomBase Medellín received your request (${classification.categorySlug}). Our concierge will reply shortly.`;

    if (waToken && waPhoneId && from !== "unknown") {
      const res = await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${waToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: from,
          type: "text",
          text: { body: replyBody },
        }),
      });
      whatsappSent = res.ok;
    }

    await logAudit(null, "whatsapp.routed", "whatsapp", from, {
      categorySlug: classification.categorySlug,
      method: classification.method,
      matchedCount: matchedProviders.length,
      whatsappSent,
    });

    return NextResponse.json({
      ok: true,
      categorySlug: classification.categorySlug,
      classificationMethod: classification.method,
      matchedProviders: matchedProviders.map((p) => ({
        slug: p.slug,
        displayName: p.display_name,
        neighborhood: p.neighborhood_name,
      })),
      whatsappSent,
      replyPreview: replyBody,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 400 }
    );
  }
}
