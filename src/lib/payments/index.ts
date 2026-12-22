import { getEnvVar } from "@/lib/db/client";
import { generateId } from "@/lib/utils";

export interface CommissionBreakdown {
  amountCents: number;
  commissionRateBps: number;
  platformFeeCents: number;
  providerPayoutCents: number;
}

export function calculateCommission(
  amountCents: number,
  commissionRateBps = 1200
): CommissionBreakdown {
  const safeAmount = Math.max(0, Math.round(amountCents));
  const safeRate = Math.max(0, Math.min(5000, Math.round(commissionRateBps)));
  const platformFeeCents = Math.round((safeAmount * safeRate) / 10_000);
  const providerPayoutCents = safeAmount - platformFeeCents;
  return {
    amountCents: safeAmount,
    commissionRateBps: safeRate,
    platformFeeCents,
    providerPayoutCents,
  };
}

export function isPayPalConfigured(): boolean {
  const clientId = getEnvVar("PAYPAL_CLIENT_ID")?.trim();
  const secret = getEnvVar("PAYPAL_CLIENT_SECRET")?.trim();
  return Boolean(clientId && secret);
}

export type PayPalEnv = "sandbox" | "live";

// PAYPAL_ENV defaults to sandbox. Any value other than live/production is sandbox.
export function getPayPalEnv(): PayPalEnv {
  const env = (getEnvVar("PAYPAL_ENV") ?? "sandbox").trim().toLowerCase();
  return env === "live" || env === "production" ? "live" : "sandbox";
}

export function isPayPalSandbox(): boolean {
  return getPayPalEnv() === "sandbox";
}

// Quote acceptance checkout (pay_escrow creates a real PayPal order) stays off
// unless explicitly enabled. Production direct_quote mode never reaches it
// because it has no PayPal keys.
export function isQuoteCheckoutEnabled(): boolean {
  return isPayPalConfigured() && getEnvVar("PAYPAL_QUOTE_CHECKOUT_ENABLED")?.trim() === "true";
}

export function isPayPalWebhookEnabled(): boolean {
  return isPayPalConfigured() && getEnvVar("PAYPAL_WEBHOOK_ENABLED")?.trim() === "true";
}

// Current PayPal wiring. With no PAYPAL_ENV and no keys this is sandbox/off,
// and direct_quote stays the live default.
export function getPayPalConfig(): {
  env: PayPalEnv;
  sandbox: boolean;
  configured: boolean;
  quoteCheckoutEnabled: boolean;
  webhookEnabled: boolean;
} {
  return {
    env: getPayPalEnv(),
    sandbox: isPayPalSandbox(),
    configured: isPayPalConfigured(),
    quoteCheckoutEnabled: isQuoteCheckoutEnabled(),
    webhookEnabled: isPayPalWebhookEnabled(),
  };
}

// Sandbox-mode guard: refuse every PayPal HTTP call before it starts when the
// client keys are absent. A live call is never allowed without keys.
export function assertPayPalKeysPresent(): void {
  if (isPayPalConfigured()) return;
  throw new Error(
    getPayPalEnv() === "live"
      ? "Live PayPal calls are refused: PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are not set."
      : "PayPal sandbox calls are refused: PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are not set."
  );
}

export function isMockPaymentsMode(): boolean {
  // Mock payments are disabled in production: either real PayPal checkout or Direct Quote / WhatsApp mode.
  return false;
}

export function getPayPalApiBase(): string {
  return isPayPalSandbox() ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
}

async function getPayPalAccessToken(): Promise<string> {
  // Guard before any network call: no keys means no PayPal request at all.
  assertPayPalKeysPresent();
  const clientId = getEnvVar("PAYPAL_CLIENT_ID")?.trim();
  const secret = getEnvVar("PAYPAL_CLIENT_SECRET")?.trim();
  if (!clientId || !secret) {
    throw new Error("PayPal credentials are not configured.");
  }
  const auth = btoa(`${clientId}:${secret}`);
  const res = await fetch(`${getPayPalApiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    throw new Error(`PayPal OAuth failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createPayPalOrder(input: {
  bookingId: string;
  title: string;
  amountCents: number;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ orderId: string; approveUrl: string }> {
  const token = await getPayPalAccessToken();
  const value = (input.amountCents / 100).toFixed(2);
  const res = await fetch(`${getPayPalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: input.bookingId,
          custom_id: input.bookingId,
          description: input.title.slice(0, 120),
          amount: {
            currency_code: "USD",
            value,
          },
        },
      ],
      application_context: {
        brand_name: "ColomBase",
        user_action: "PAY_NOW",
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal order creation failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    id: string;
    links?: Array<{ rel: string; href: string }>;
  };
  const approveUrl = data.links?.find((l) => l.rel === "approve")?.href;
  if (!approveUrl) {
    throw new Error("PayPal did not return an approval URL.");
  }
  return { orderId: data.id, approveUrl };
}

export async function capturePayPalOrder(orderId: string): Promise<{
  captureId: string;
  status: string;
  orderId: string;
  customId: string | null;
  referenceId: string | null;
  amountValue: string | null;
  currencyCode: string | null;
}> {
  const token = await getPayPalAccessToken();
  const res = await fetch(
    `${getPayPalApiBase()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal capture failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as {
    id: string;
    status: string;
    purchase_units?: Array<{
      custom_id?: string;
      reference_id?: string;
      amount?: { currency_code?: string; value?: string };
      payments?: { captures?: Array<{ id: string }> };
    }>;
  };
  const unit = data.purchase_units?.[0];
  const captureId = unit?.payments?.captures?.[0]?.id ?? data.id;
  return {
    captureId,
    status: data.status,
    orderId: data.id,
    customId: unit?.custom_id ?? null,
    referenceId: unit?.reference_id ?? null,
    amountValue: unit?.amount?.value ?? null,
    currencyCode: unit?.amount?.currency_code ?? null,
  };
}

export async function refundPayPalCapture(
  captureId: string
): Promise<{ refundId: string; status: string }> {
  const token = await getPayPalAccessToken();
  const res = await fetch(
    `${getPayPalApiBase()}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal refund failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id: string; status: string };
  return { refundId: data.id, status: data.status };
}

export type PayPalWebhookHeaders = {
  "paypal-auth-algo": string | null;
  "paypal-cert-url": string | null;
  "paypal-transmission-id": string | null;
  "paypal-transmission-sig": string | null;
  "paypal-transmission-time": string | null;
};

/**
 * Verify a PayPal webhook signature.
 *
 * Real path: calls PayPal's verify-webhook-signature API with PAYPAL_WEBHOOK_ID.
 * Sandbox stub: PAYPAL_WEBHOOK_VERIFY_STUB=true (sandbox only) accepts a
 * request when all five PayPal signature headers are present. It never
 * performs a cryptographic check, so it is refused when PAYPAL_ENV is live.
 */
export async function verifyPayPalWebhookSignature(input: {
  headers: PayPalWebhookHeaders;
  event: unknown;
}): Promise<{ valid: boolean; stub: boolean }> {
  const required: Array<keyof PayPalWebhookHeaders> = [
    "paypal-auth-algo",
    "paypal-cert-url",
    "paypal-transmission-id",
    "paypal-transmission-sig",
    "paypal-transmission-time",
  ];

  if (getEnvVar("PAYPAL_WEBHOOK_VERIFY_STUB")?.trim() === "true") {
    if (!isPayPalSandbox()) {
      throw new Error("PAYPAL_WEBHOOK_VERIFY_STUB is only allowed in sandbox.");
    }
    const valid = required.every((name) => Boolean(input.headers[name]));
    return { valid, stub: true };
  }

  const webhookId = getEnvVar("PAYPAL_WEBHOOK_ID");
  if (!webhookId) {
    throw new Error("PayPal webhook ID is not configured.");
  }
  const token = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalApiBase()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      auth_algo: input.headers["paypal-auth-algo"],
      cert_url: input.headers["paypal-cert-url"],
      transmission_id: input.headers["paypal-transmission-id"],
      transmission_sig: input.headers["paypal-transmission-sig"],
      transmission_time: input.headers["paypal-transmission-time"],
      webhook_id: webhookId,
      webhook_event: input.event,
    }),
  });
  if (!res.ok) {
    return { valid: false, stub: false };
  }
  const data = (await res.json()) as { verification_status?: string };
  return { valid: data.verification_status === "SUCCESS", stub: false };
}

export interface CaptureResult {
  providerName: "mock" | "stripe_connect" | "wompi" | "paypal";
  externalId: string;
  mode: "direct" | "live";
}

export interface PaymentProvider {
  readonly name: "mock" | "stripe_connect" | "wompi" | "paypal";
  captureEscrow(input: {
    bookingId: string;
    amountCents: number;
    platformFeeCents: number;
    customerEmail: string;
  }): Promise<CaptureResult>;
  releaseEscrow(input: {
    externalPaymentId: string;
    providerPayoutCents: number;
  }): Promise<{ payoutExternalId: string }>;
  refundEscrow(input: { externalPaymentId: string }): Promise<{ refundExternalId: string }>;
}

class DirectPaymentTracker implements PaymentProvider {
  readonly name = "mock" as const;

  async captureEscrow(input: { bookingId: string }): Promise<CaptureResult> {
    return {
      providerName: "mock",
      externalId: `direct_${input.bookingId}_${generateId().slice(0, 8)}`,
      mode: "direct",
    };
  }

  async releaseEscrow(): Promise<{ payoutExternalId: string }> {
    return { payoutExternalId: `payout_${generateId().slice(0, 10)}` };
  }

  async refundEscrow(): Promise<{ refundExternalId: string }> {
    return { refundExternalId: `refund_${generateId().slice(0, 10)}` };
  }
}

/**
 * PayPal provider for escrow follow-up steps.
 * - Refund calls PayPal Payments v2 on the saved capture id.
 * - Provider payout is not implemented: PayPal Payouts is not enabled in the
 *   sandbox app, so release fails loudly and leaves the escrow held.
 */
class PayPalPaymentProvider implements PaymentProvider {
  readonly name = "paypal" as const;

  async captureEscrow(): Promise<CaptureResult> {
    throw new Error("PayPal capture is handled by the return callback or webhook, not captureEscrow.");
  }

  async releaseEscrow(): Promise<{ payoutExternalId: string }> {
    throw new Error("PayPal provider payout release is not implemented.");
  }

  async refundEscrow(input: { externalPaymentId: string }): Promise<{ refundExternalId: string }> {
    if (!input.externalPaymentId.startsWith("paypal_")) {
      throw new Error("PayPal refund needs a PayPal capture id.");
    }
    const captureId = input.externalPaymentId.slice("paypal_".length);
    const refund = await refundPayPalCapture(captureId);
    return { refundExternalId: `paypal_${refund.refundId}` };
  }
}

export function getPaymentProvider(): PaymentProvider {
  // With PayPal keys set, escrow follow-up steps must use PayPal, never the mock
  // tracker. Direct_quote mode (no keys) keeps the old tracker, and pay_escrow
  // is refused there before any capture happens.
  return isPayPalConfigured() ? new PayPalPaymentProvider() : new DirectPaymentTracker();
}

export function extractBookingIdFromCaptureResource(resource: Record<string, unknown>): string | null {
  if (typeof resource.custom_id === "string" && resource.custom_id) return resource.custom_id;
  const purchaseUnits = resource.purchase_units;
  if (Array.isArray(purchaseUnits)) {
    const first = purchaseUnits[0] as Record<string, unknown> | undefined;
    if (first && typeof first.reference_id === "string" && first.reference_id) {
      return first.reference_id;
    }
    if (first && typeof first.custom_id === "string" && first.custom_id) {
      return first.custom_id;
    }
  }
  return null;
}

export function extractCaptureAmount(resource: Record<string, unknown>): {
  currencyCode: string | null;
  value: string | null;
} {
  const direct = resource.amount as Record<string, unknown> | undefined;
  if (direct && typeof direct.currency_code === "string" && typeof direct.value === "string") {
    return { currencyCode: direct.currency_code, value: direct.value };
  }
  const purchaseUnits = resource.purchase_units;
  if (Array.isArray(purchaseUnits)) {
    const first = purchaseUnits[0] as Record<string, unknown> | undefined;
    const nested = first?.amount as Record<string, unknown> | undefined;
    if (nested && typeof nested.currency_code === "string" && typeof nested.value === "string") {
      return { currencyCode: nested.currency_code, value: nested.value };
    }
  }
  return { currencyCode: null, value: null };
}
