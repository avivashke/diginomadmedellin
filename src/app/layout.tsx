import type { Metadata, Viewport } from "next";
import "./globals.css";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://colombase.pages.dev").replace(/\/$/, "");

export const viewport: Viewport = {
  themeColor: "#1B4332",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "ColomBase — Verified Local Experts in Medellín, Colombia",
    template: "%s | ColomBase",
  },
  description:
    "Connect with vetted immigration lawyers, accountants, handymen, tutors, and relocation concierges in Medellín, Colombia. Transparent USD prices and escrow protection.",
  applicationName: "ColomBase",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ColomBase",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  authors: [{ name: "ColomBase", url: BASE_URL }],
  creator: "ColomBase",
  publisher: "ColomBase",
  category: "travel",
  classification: "Local services marketplace · Colombia",
  formatDetection: { telephone: false, address: false, email: false },
  referrer: "strict-origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "ColomBase",
    locale: "en_US",
    alternateLocale: ["es_CO", "he_IL"],
    url: BASE_URL,
    title: "ColomBase — Verified Local Experts in Medellín, Colombia",
    description:
      "Vetted lawyers, accountants, handymen, tutors and relocation concierges in Medellín — fixed USD prices, escrow-protected bookings, English · Spanish · Hebrew.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "ColomBase — verified local experts in Medellín" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ColomBase — Verified Local Experts in Medellín",
    description:
      "Vetted local providers in Medellín for digital nomads, expats and relocating families. Fixed USD prices and escrow protection.",
    images: ["/og-image.png"],
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION || process.env.BING_SITE_VERIFICATION
    ? {
        verification: {
          ...(process.env.GOOGLE_SITE_VERIFICATION
            ? { google: process.env.GOOGLE_SITE_VERIFICATION }
            : {}),
          ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
