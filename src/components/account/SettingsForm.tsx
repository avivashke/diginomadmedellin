"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2 } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";

export function SettingsForm({
  locale,
  initial,
}: {
  locale: string;
  initial: {
    fullName: string;
    email: string;
    preferredLanguage: "en" | "es" | "he" | "ru";
    phone: string;
    role: string;
  };
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.fullName);
  const [preferredLanguage, setPreferredLanguage] = useState(initial.preferredLanguage);
  const [phone, setPhone] = useState(initial.phone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        preferredLanguage,
        phone,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Update failed.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setMsg("Account updated.");
    router.refresh();
  };

  const handleDelete = async () => {
    if (!window.confirm("Permanently anonymize and delete your account? This cannot be undone.")) return;
    await fetch("/api/account", { method: "DELETE" });
    router.push(`/${locale}`);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Profile & Preferences</h2>
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Full Name</label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Email (Read-only)</label>
              <Input value={initial.email} disabled />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Preferred Language</label>
              <Select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as "en" | "es" | "he" | "ru")}
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="he">עברית (Hebrew)</option>
                <option value="ru">Русский (Russian)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">WhatsApp / Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+57 300 000 0000" />
            </div>
          </div>

          <div className="border-t border-sand-200 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Change Password (Optional)
            </h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="New password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}
          {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Privacy & Data Controls</h2>
        <p className="mt-1 text-sm text-ink-500">
          Export your full ColomBase account data as JSON or permanently anonymize your profile.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.assign("/api/account")}
          >
            <Download className="h-4 w-4" />
            Download My Data (JSON)
          </Button>
          <Button type="button" variant="danger" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
}
