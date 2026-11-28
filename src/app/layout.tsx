import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NomadHub Colombia — Verified Local Experts in Medellín",
    template: "%s | NomadHub Colombia",
  },
  description:
    "Connect with vetted immigration lawyers, accountants, handymen, tutors, and relocation concierges in Medellín, Colombia. Transparent USD prices and escrow protection.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
