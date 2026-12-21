import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUsd(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: dollars % 1 === 0 ? 0 : 2,
  }).format(dollars);
}

export function formatDate(iso: string, locale = "en"): string {
  try {
    return new Intl.DateTimeFormat(locale === "he" ? "he-IL" : locale === "es" ? "es-CO" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

/**
 * Accept only same-site absolute paths under the active locale.
 * Blocks open redirects such as //evil.test, /\\evil.test, or https://evil.test.
 */
export function safeLocalNextPath(next: string | null | undefined, locale: string): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  if (/[^A-Za-z0-9/_\-.?=&%#~]/.test(next)) return null;
  const prefix = `/${locale}`;
  if (next !== prefix && !next.startsWith(`${prefix}/`) && !next.startsWith(`${prefix}?`)) return null;
  return next;
}

export type PaymentNotice = { tone: "success" | "warning" | "error"; message: string };

/** Map a PayPal return or redirect query code to a safe, fixed user message. */
export function paymentNotice(code: string | null | undefined): PaymentNotice | null {
  switch (code) {
    case "paid":
      return { tone: "success", message: "Payment received. Escrow is now held for this booking." };
    case "failed":
      return { tone: "error", message: "Payment failed or expired. No money was held. You can try again." };
    case "cancelled":
      return { tone: "warning", message: "Payment was cancelled. No money was held." };
    case "unavailable":
      return { tone: "error", message: "This booking can no longer be paid." };
    case "invalid":
      return { tone: "error", message: "The payment link was incomplete. Open your booking to try again." };
    case "not_found":
      return { tone: "error", message: "We could not find that booking." };
    case "forbidden":
      return { tone: "error", message: "That payment belongs to a different account." };
    default:
      return null;
  }
}

export function generateId(prefix = ""): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return prefix ? `${prefix}_${hex}` : hex;
}
