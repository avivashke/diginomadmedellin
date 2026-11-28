import { Badge, Card } from "@/components/ui/primitives";

export const runtime = "edge";

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-12">
      <Badge variant="amber">DRAFT — Pending Colombian Legal Counsel Review</Badge>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink-900">Terms of Service</h1>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          <strong>Important Notice:</strong> These Terms of Service are an MVP draft and must be reviewed by a licensed Colombian attorney before processing live commercial transactions.
        </p>
        <h2 className="font-semibold text-ink-900">1. Marketplace Role</h2>
        <p>
          NomadHub Colombia operates a two-sided marketplace connecting international visitors and residents in Colombia with independent local service providers. Providers are independent contractors, not employees of NomadHub.
        </p>
        <h2 className="font-semibold text-ink-900">2. Verification & Badges</h2>
        <p>
          We manually review government identification (Cédula de Ciudadanía / Extranjería) and submitted professional licenses. Verification confirms identity at onboarding but does not constitute a legal warranty of third-party outcomes.
        </p>
        <h2 className="font-semibold text-ink-900">3. Escrow-Style Payments & 12% Commission</h2>
        <p>
          Booking payments are captured at confirmation and held until the customer confirms service completion, or auto-released 14 calendar days after scheduled delivery if no dispute is opened. NomadHub retains a 12% platform fee (configurable by agreement).
        </p>
        <h2 className="font-semibold text-ink-900">4. Disputes & Refunds</h2>
        <p>
          Customers may open a dispute before escrow release. Our operations team reviews booking message logs and deliverables to issue full or partial refunds where warranted.
        </p>
      </Card>
    </div>
  );
}
