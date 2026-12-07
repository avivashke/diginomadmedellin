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
  return Boolean(getEnvVar("PAYPAL_CLIENT_ID") && getEnvVar("PAYPAL_CLIENT_SECRET"));
}

export function isMockPaymentsMode(): boolean {
  // Mock payments are disabled in production: either real PayPal checkout or Direct Quote / WhatsApp mode.
  return false;
}

function getPayPalApiBase(): string {
  const env = (getEnvVar("PAYPAL_ENV") ?? "sandbox").toLowerCase();
  return env === "live" || env === "production"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = getEnvVar("PAYPAL_CLIENT_ID");
  const secret = getEnvVar("PAYPAL_CLIENT_SECRET");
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
}> {
  const token = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalApiBase()}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal capture failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as {
    id: string;
    status: string;
    purchase_units?: Array<{
      payments?: { captures?: Array<{ id: string }> };
    }>;
  };
  const captureId = data.purchase_units?.[0]?.payments?.captures?.[0]?.id ?? data.id;
  return { captureId, status: data.status };
}

export interface CaptureResult {
  providerName: "mock" | "stripe_connect" | "wompi";
  externalId: string;
  mode: "direct" | "live";
}

export interface PaymentProvider {
  readonly name: "mock" | "stripe_connect" | "wompi";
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

export function getPaymentProvider(): PaymentProvider {
  return new DirectPaymentTracker();
}
