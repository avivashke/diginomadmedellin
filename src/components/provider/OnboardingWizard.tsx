"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import type { CategoryRow, NeighborhoodRow } from "@/lib/db/types";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";

export function OnboardingWizard({
  locale,
  categories,
  neighborhoods,
  defaultName,
}: {
  locale: string;
  categories: CategoryRow[];
  neighborhoods: NeighborhoodRow[];
  defaultName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(defaultName);
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [neighborhoodId, setNeighborhoodId] = useState(neighborhoods[0]?.id ?? "");
  const [languages, setLanguages] = useState<Array<"en" | "es" | "he" | "ru" | "ru">>(["en", "es"]);
  const [startingPriceUsd, setStartingPriceUsd] = useState("80");
  const [firstServiceTitle, setFirstServiceTitle] = useState("");
  const [firstServiceDescription, setFirstServiceDescription] = useState("");
  const [firstServiceDuration, setFirstServiceDuration] = useState("2 hours");
  const [docType, setDocType] = useState<"cedula" | "license" | "reference">("cedula");
  const [filePayload, setFilePayload] = useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    dataBase64: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toggleLang = (lang: "en" | "es" | "he" | "ru") => {
    setLanguages((prev) =>
      prev.includes(lang) ? (prev.length > 1 ? prev.filter((l) => l !== lang) : prev) : [...prev, lang]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("File must be smaller than 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setFilePayload({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        dataBase64: base64,
      });
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/provider/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName,
        headline,
        bio,
        categoryId,
        neighborhoodId,
        languages,
        startingPriceUsd: Number(startingPriceUsd),
        firstServiceTitle,
        firstServiceDescription,
        firstServiceDuration,
        document: filePayload ? { docType, ...filePayload } : undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error ?? "Submission failed.");
      return;
    }
    router.push(`/${locale}/provider`);
    router.refresh();
  };

  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-6 flex items-center gap-2 text-xs font-semibold">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setStep(n as 1 | 2 | 3)}
            className={`flex-1 rounded-xl py-2 ${
              step === n ? "bg-emerald-800 text-white" : "bg-sand-100 text-ink-600"
            }`}
          >
            Step {n}: {n === 1 ? "Profile" : n === 2 ? "First Service" : "Verification Doc"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {step === 1 && (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Public Business / Pro Name</label>
              <Input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Headline</label>
              <Input
                required
                minLength={8}
                placeholder="e.g. Licensed Medellín Immigration Lawyer · Nomad Visas"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Category</label>
                <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_en}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Primary Medellín Neighborhood</label>
                <Select value={neighborhoodId} onChange={(e) => setNeighborhoodId(e.target.value)}>
                  {neighborhoods.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Languages Spoken</label>
              <div className="flex gap-2">
                {(["en", "es", "he", "ru"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLang(lang)}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                      languages.includes(lang)
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                        : "border-sand-300 bg-white text-ink-600"
                    }`}
                  >
                    {lang === "he" ? "עברית (Hebrew)" : lang === "es" ? "Español" : lang === "ru" ? "Русский (Russian)" : "English"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Bio & Experience</label>
              <Textarea
                required
                minLength={20}
                rows={4}
                placeholder="Tell foreigners about your experience, credentials, and what makes your service trustworthy..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <Button type="button" onClick={() => setStep(2)}>
              Continue to Step 2 →
            </Button>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">First Fixed-Price Service Title</label>
              <Input
                required
                minLength={4}
                placeholder="e.g. Digital Nomad Visa Strategy Call"
                value={firstServiceTitle}
                onChange={(e) => setFirstServiceTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Price (USD)</label>
                <Input
                  type="number"
                  min={10}
                  required
                  value={startingPriceUsd}
                  onChange={(e) => setStartingPriceUsd(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Turnaround / Duration</label>
                <Input
                  required
                  value={firstServiceDuration}
                  onChange={(e) => setFirstServiceDuration(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">What is included?</label>
              <Textarea
                required
                minLength={10}
                rows={3}
                value={firstServiceDescription}
                onChange={(e) => setFirstServiceDescription(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>← Back</Button>
              <Button type="button" onClick={() => setStep(3)}>Continue to Step 3 →</Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-700">Document Type</label>
              <Select
                value={docType}
                onChange={(e) => setDocType(e.target.value as "cedula" | "license" | "reference")}
              >
                <option value="cedula">Colombian Cédula / Passport</option>
                <option value="license">Professional License (Tarjeta Profesional)</option>
                <option value="reference">Client Reference Letter</option>
              </Select>
            </div>
            <div className="rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50 p-6 text-center">
              <Upload className="mx-auto h-7 w-7 text-emerald-700" />
              <p className="mt-2 text-sm font-medium text-ink-800">
                Upload PDF, JPG, or PNG (max 5 MB)
              </p>
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp,text/plain"
                onChange={handleFileChange}
                className="mt-3 text-xs"
              />
              {filePayload && (
                <p className="mt-2 text-xs font-semibold text-emerald-800">
                  Attached: {filePayload.fileName} ({Math.round(filePayload.sizeBytes / 1024)} KB)
                </p>
              )}
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>← Back</Button>
              <Button type="submit" disabled={submitting} variant="secondary">
                {submitting ? "Submitting Application..." : "Submit for Admin Verification"}
              </Button>
            </div>
          </>
        )}
      </form>
    </Card>
  );
}
