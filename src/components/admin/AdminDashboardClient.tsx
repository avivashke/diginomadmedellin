"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, PauseCircle, Plus } from "lucide-react";
import type { BundleWithItems, CategoryRow, ProviderDocumentRow, ProviderRow } from "@/lib/db/types";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

export interface AdminProviderItem extends ProviderRow {
  documents: ProviderDocumentRow[];
}

export function AdminDashboardClient({
  providers,
  bundles,
  categories,
  commissionPercent,
}: {
  providers: AdminProviderItem[];
  bundles: BundleWithItems[];
  categories: CategoryRow[];
  commissionPercent: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rate, setRate] = useState(String(commissionPercent));
  const [msg, setMsg] = useState("");

  // New bundle form
  const [bTitleEn, setBTitleEn] = useState("");
  const [bTitleEs, setBTitleEs] = useState("");
  const [bTitleHe, setBTitleHe] = useState("");
  const [bDesc, setBDesc] = useState("");
  const [bPrice, setBPrice] = useState("299");
  const [bItemsText, setBItemsText] = useState("Airport pickup\nLocal SIM setup\nApartment shortlist");

  // New category form
  const [cEn, setCEn] = useState("");
  const [cEs, setCEs] = useState("");
  const [cHe, setCHe] = useState("");
  const [cDesc, setCDesc] = useState("");

  const postAdmin = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (res.ok) {
      setMsg(successMsg);
      router.refresh();
    }
  };

  return (
    <div className="space-y-8">
      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {msg}
        </div>
      )}

      {/* Provider Approval Queue */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-bold text-ink-900">
          Provider Approval Queue & Directory ({providers.length})
        </h2>
        <div className="mt-4 divide-y divide-sand-200">
          {providers.map((p) => (
            <div key={p.id} className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink-900">{p.display_name}</span>
                  <Badge
                    variant={
                      p.status === "approved" ? "emerald" : p.status === "suspended" ? "red" : "amber"
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-500">{p.headline}</p>
                {p.documents.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {p.documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={`data:${doc.mime_type};base64,${doc.data_base64}`}
                        download={doc.file_name}
                        className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-sand-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-sand-100"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {doc.doc_type}: {doc.file_name} ({Math.max(1, Math.round(doc.size_bytes / 1024))} KB)
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {p.status !== "approved" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      void postAdmin(
                        { action: "set_provider_status", providerId: p.id, status: "approved" },
                        `Approved ${p.display_name}`
                      )
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                )}
                {p.status !== "suspended" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void postAdmin(
                        { action: "set_provider_status", providerId: p.id, status: "suspended" },
                        `Suspended ${p.display_name}`
                      )
                    }
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Suspend
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Commission + Category */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Platform Commission Rate</h2>
          <p className="mt-1 text-xs text-ink-500">Default 12%. Applies to all new bookings & bundles.</p>
          <div className="mt-4 flex gap-2">
            <Input
              type="number"
              min={0}
              max={40}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void postAdmin(
                  { action: "set_commission", commissionPercent: Number(rate) },
                  `Commission updated to ${rate}%`
                )
              }
            >
              Update %
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">
            Add Category ({categories.length} active)
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void postAdmin(
                {
                  action: "create_category",
                  nameEn: cEn,
                  nameEs: cEs || cEn,
                  nameHe: cHe || cEn,
                  descriptionEn: cDesc,
                },
                `Category "${cEn}" added`
              );
              setCEn("");
              setCEs("");
              setCHe("");
              setCDesc("");
            }}
            className="mt-3 space-y-2.5"
          >
            <div className="grid gap-2 sm:grid-cols-3">
              <Input required placeholder="Name (EN)" value={cEn} onChange={(e) => setCEn(e.target.value)} />
              <Input placeholder="Name (ES)" value={cEs} onChange={(e) => setCEs(e.target.value)} />
              <Input placeholder="Name (HE)" value={cHe} onChange={(e) => setCHe(e.target.value)} />
            </div>
            <Input
              required
              placeholder="Short English description"
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
            />
            <Button type="submit" size="sm" variant="secondary" disabled={busy}>
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          </form>
        </Card>
      </div>

      {/* Bundles Management */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-bold text-ink-900">
          Relocation Concierge Bundles ({bundles.length})
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {bundles.map((b) => (
            <div key={b.id} className="rounded-xl border border-sand-300 bg-sand-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink-900">{b.title_en}</span>
                <Badge variant={b.active ? "emerald" : "neutral"}>
                  {b.active ? "Active" : "Hidden"}
                </Badge>
              </div>
              <div className="mt-1 text-sm font-bold text-emerald-900">{formatUsd(b.price_cents)}</div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                disabled={busy}
                onClick={() =>
                  void postAdmin(
                    { action: "toggle_bundle", bundleId: b.id, active: b.active === 0 },
                    `Updated bundle "${b.title_en}"`
                  )
                }
              >
                {b.active ? "Deactivate" : "Activate"}
              </Button>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const items = bItemsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean);
            void postAdmin(
              {
                action: "create_bundle",
                titleEn: bTitleEn,
                titleEs: bTitleEs || bTitleEn,
                titleHe: bTitleHe || bTitleEn,
                descriptionEn: bDesc,
                priceUsd: Number(bPrice),
                items,
              },
              `Created bundle "${bTitleEn}"`
            );
            setBTitleEn("");
            setBTitleEs("");
            setBTitleHe("");
            setBDesc("");
          }}
          className="mt-6 space-y-2.5 border-t border-sand-200 pt-5"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Create New Relocation Bundle
          </h3>
          <div className="grid gap-2 sm:grid-cols-4">
            <Input required placeholder="Title (EN)" value={bTitleEn} onChange={(e) => setBTitleEn(e.target.value)} />
            <Input placeholder="Title (ES)" value={bTitleEs} onChange={(e) => setBTitleEs(e.target.value)} />
            <Input placeholder="Title (HE)" value={bTitleHe} onChange={(e) => setBTitleHe(e.target.value)} />
            <Input type="number" min={20} required placeholder="Price USD" value={bPrice} onChange={(e) => setBPrice(e.target.value)} />
          </div>
          <Input
            required
            placeholder="Bundle description"
            value={bDesc}
            onChange={(e) => setBDesc(e.target.value)}
          />
          <textarea
            rows={3}
            className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm"
            placeholder="One included item per line"
            value={bItemsText}
            onChange={(e) => setBItemsText(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={busy}>
            <Plus className="h-4 w-4" />
            Create Bundle
          </Button>
        </form>
      </Card>
    </div>
  );
}
