import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { seoCopy } from "@/lib/seo";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const copy = seoCopy(locale);
  return (
    <footer className="mt-20 border-t border-sand-300 bg-emerald-900 text-sand-100">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <ShieldCheck className="h-5 w-5 text-terracotta-100" />
            <span>ColomBase</span>
          </div>
          <p className="mt-3 max-w-md text-sm text-sand-200/80">{dict.footer.tagline}</p>
          <p className="mt-4 text-xs text-sand-300/70">
            Medellín (Active) · Bogotá · Cartagena · Cali (Coming Soon)
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sand-300">
            {dict.footer.marketplace}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-sand-200">
            <li>
              <Link href={`/${locale}/providers`} className="hover:text-white">
                {dict.nav.providers}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/bundles`} className="hover:text-white">
                {dict.nav.bundles}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/cities/medellin`} className="hover:text-white">
                Medellín Directory
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/faq`} className="hover:text-white">
                {copy.labels.faq}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/auth/signup?role=provider`} className="hover:text-white">
                {dict.nav.becomeProvider}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sand-300">
            {dict.footer.legal}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-sand-200">
            <li>
              <Link href={`/${locale}/legal/terms`} className="hover:text-white">
                {dict.footer.terms}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/legal/privacy`} className="hover:text-white">
                {dict.footer.privacy}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/legal/accessibility`} className="hover:text-white">
                {locale === "he" ? 'הצהרת נגישות (ת"י 5568)' : "Accessibility Statement"}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/legal/cancel`} className="font-semibold text-terracotta-100 hover:text-white">
                {locale === "he" ? "ביטול עסקה (סעיף 14ט)" : "Cancel Transaction"}
              </Link>
            </li>
            <li>
              <a href="mailto:avivashke95@gmail.com" className="hover:text-white">
                avivashke95@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-emerald-800 py-5 text-center text-xs text-sand-200">
        © {new Date().getFullYear()} ColomBase · אביב אשכנזי (Aviv Ashkenazi). {dict.footer.rights}
        {" · "}
        {locale === "he"
          ? 'המחירים באתר מוצגים ב-USD (שווה ערך משוער בש"ח יוצג טרם תשלום וכולל מע"מ ככל שחל).'
          : "USD prices shown; ILS equivalent and applicable taxes disclosed before payment."}
      </div>
    </footer>
  );
}
