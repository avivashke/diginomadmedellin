"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { ProviderRow, ServiceRow } from "@/lib/db/types";
import { Button, Card, Input, Textarea } from "@/components/ui/primitives";
import { formatUsd } from "@/lib/utils";

export function ProviderDashboardClient({
  provider,
  services,
}: {
  provider: ProviderRow;
  services: ServiceRow[];
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(provider.display_name);
  const [headline, setHeadline] = useState(provider.headline);
  const [bio, setBio] = useState(provider.bio);
  const [availabilityNote, setAvailabilityNote] = useState(provider.availability_note);
  const [available, setAvailable] = useState(provider.available === 1);
  const [responseTimeHours, setResponseTimeHours] = useState(String(provider.response_time_hours));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  // New service form
  const [svcTitle, setSvcTitle] = useState("");
  const [svcDesc, setSvcDesc] = useState("");
  const [svcPriceUsd, setSvcPriceUsd] = useState("100");
  const [svcDuration, setSvcDuration] = useState("Fixed package");

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    await fetch("/api/provider/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_profile",
        displayName,
        headline,
        bio,
        availabilityNote,
        available,
        responseTimeHours: Number(responseTimeHours) || 4,
      }),
    });
    setSaving(false);
    setMsg("Profile updated.");
    router.refresh();
  };

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/provider/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_service",
        title: svcTitle,
        description: svcDesc,
        priceUsd: Number(svcPriceUsd),
        durationLabel: svcDuration,
        pricingType: "fixed",
      }),
    });
    setSvcTitle("");
    setSvcDesc("");
    setSaving(false);
    router.refresh();
  };

  const deleteService = async (serviceId: string) => {
    await fetch("/api/provider/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_service", serviceId }),
    });
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Edit Provider Profile</h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-3">
          <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          <Input value={headline} onChange={(e) => setHeadline(e.target.value)} required />
          <Textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              value={availabilityNote}
              onChange={(e) => setAvailabilityNote(e.target.value)}
              placeholder="Availability hours"
            />
            <Input
              type="number"
              min={1}
              max={72}
              value={responseTimeHours}
              onChange={(e) => setResponseTimeHours(e.target.value)}
              placeholder="Response hours"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-ink-700">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
            />
            Accepting new bookings in Medellín
          </label>
          {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">
          Your Services & Fixed Prices ({services.length})
        </h2>
        <div className="mt-4 space-y-2.5">
          {services.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl bg-sand-50 p-3 text-sm">
              <div>
                <div className="font-semibold text-ink-900">{s.title}</div>
                <div className="text-xs text-ink-500">
                  {formatUsd(s.price_cents)} · {s.duration_label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void deleteService(s.id)}
                className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                title="Remove service"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={addService} className="mt-5 space-y-2.5 border-t border-sand-200 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Add New Service</h3>
          <Input
            required
            placeholder="Service title"
            value={svcTitle}
            onChange={(e) => setSvcTitle(e.target.value)}
          />
          <Textarea
            required
            rows={2}
            placeholder="Short description"
            value={svcDesc}
            onChange={(e) => setSvcDesc(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min={5}
              required
              placeholder="Price USD"
              value={svcPriceUsd}
              onChange={(e) => setSvcPriceUsd(e.target.value)}
            />
            <Input
              required
              placeholder="Duration"
              value={svcDuration}
              onChange={(e) => setSvcDuration(e.target.value)}
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" disabled={saving}>
            <Plus className="h-4 w-4" />
            Add Service
          </Button>
        </form>
      </Card>
    </div>
  );
}
