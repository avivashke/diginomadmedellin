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

export interface CaptureResult {
  providerName: "mock" | "stripe_connect" | "wompi";
  externalId: string;
  mode: "mock" | "live";
}

export interface PaymentProvider {
  readonly name: "mock" | "stripe_connect" | "wompi";
  readonly isMock: boolean;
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

class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;
  readonly isMock = true;

  async captureEscrow(input: { bookingId: string }): Promise<CaptureResult> {
    return {
      providerName: "mock",
      externalId: `mock_pi_${input.bookingId}_${generateId().slice(0, 8)}`,
      mode: "mock",
    };
  }

  async releaseEscrow(): Promise<{ payoutExternalId: string }> {
    return { payoutExternalId: `mock_po_${generateId().slice(0, 10)}` };
  }

  async refundEscrow(): Promise<{ refundExternalId: string }> {
    return { refundExternalId: `mock_rf_${generateId().slice(0, 10)}` };
  }
}

class StripeConnectProvider implements PaymentProvider {
  readonly name = "stripe_connect" as const;
  readonly isMock = false;

  constructor(private readonly secretKey: string) {}

  async captureEscrow(input: {
    bookingId: string;
    amountCents: number;
    platformFeeCents: number;
    customerEmail: string;
  }): Promise<CaptureResult> {
    const body = new URLSearchParams({
      amount: String(input.amountCents),
      currency: "usd",
      "metadata[booking_id]": input.bookingId,
      receipt_email: input.customerEmail,
      "automatic_payment_methods[enabled]": "true",
    });

    const res = await fetch("https://api.stripe.com/v1/payment_intents", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Stripe PaymentIntent failed (${res.status}): ${errText}`);
    }
    const data = (await res.json()) as { id: string };
    return {
      providerName: "stripe_connect",
      externalId: data.id,
      mode: "live",
    };
  }

  async releaseEscrow(input: {
    externalPaymentId: string;
    providerPayoutCents: number;
  }): Promise<{ payoutExternalId: string }> {
    // In full Connect onboarding, transfer to provider's connected Stripe account here.
    return {
      payoutExternalId: `tr_pending_connect_${input.externalPaymentId}_${input.providerPayoutCents}`,
    };
  }

  async refundEscrow(input: { externalPaymentId: string }): Promise<{ refundExternalId: string }> {
    const body = new URLSearchParams({ payment_intent: input.externalPaymentId });
    const res = await fetch("https://api.stripe.com/v1/refunds", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    if (!res.ok) {
      throw new Error(`Stripe refund failed (${res.status})`);
    }
    const data = (await res.json()) as { id: string };
    return { refundExternalId: data.id };
  }
}

export function getPaymentProvider(): PaymentProvider {
  const stripeKey = getEnvVar("STRIPE_SECRET_KEY");
  if (stripeKey && stripeKey.startsWith("sk_")) {
    return new StripeConnectProvider(stripeKey);
  }
  return new MockPaymentProvider();
}

export function isMockPaymentsMode(): boolean {
  const stripeKey = getEnvVar("STRIPE_SECRET_KEY");
  return !(stripeKey && stripeKey.startsWith("sk_"));
}
