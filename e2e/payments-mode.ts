import type { Page } from "@playwright/test";

// The app has two payment modes:
// - direct_quote (default): no PayPal keys on the server. No money moves on the
//   site. The booking page hides "Pay & Hold in Escrow" and the API refuses
//   pay_escrow with 400.
// - escrow: PayPal keys are set on the server. Fixed-price bookings (provider
//   service or bundle) create a PayPal order at creation time and redirect the
//   browser to PayPal. Quote bookings stay unpaid until the provider sends a
//   quote; the customer then uses "Pay & Hold in Escrow" to create a PayPal
//   order and redirect. The escrow tests need WORKING PayPal sandbox keys on
//   the local dev server. Dummy keys make booking creation fail with 500.
//
// Set E2E_PAYPAL_CONFIGURED=true only when the local dev server has working
// PayPal sandbox keys. Without it, the specs run the direct_quote checks.
export const ESCROW_MODE = process.env.E2E_PAYPAL_CONFIGURED === "true";

export const PAY_BUTTON = /Pay & Hold in Escrow/;
export const DIRECT_QUOTE_NOTE = /Direct quote mode: no payment is taken on ColomBase/;

export const ESCROW_SANDBOX_ONLY =
  "Escrow mode only: set E2E_PAYPAL_CONFIGURED=true and working PayPal sandbox keys on the local dev server (booking creation calls PayPal Orders v2).";
export const DIRECT_QUOTE_ONLY = "Direct quote mode only: run without PayPal keys on the local dev server.";

// Records every browser request to a host that is not the local dev server.
// A direct_quote booking must make zero such requests (no email, PayPal or
// WhatsApp call leaves the browser).
export function trackExternalRequests(page: Page): string[] {
  const external: string[] = [];
  page.on("request", (req) => {
    try {
      const host = new URL(req.url()).hostname;
      if (host !== "localhost" && host !== "127.0.0.1" && host !== "::1") external.push(req.url());
    } catch {
      // Not a URL we can parse; ignore.
    }
  });
  return external;
}

// Calls the booking PATCH endpoint from inside the page, so the session cookie
// and origin headers match a real button click.
export async function patchPayEscrow(
  page: Page,
  bookingId: string
): Promise<{ status: number; body: { error?: string } }> {
  return page.evaluate(async (id) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "pay_escrow" }),
    });
    const body = (await res.json()) as { error?: string };
    return { status: res.status, body };
  }, bookingId);
}
