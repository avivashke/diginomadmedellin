import { getEnvVar } from "@/lib/db/client";

export const VALID_CATEGORY_SLUGS = [
  "immigration-visas",
  "legal-real-estate",
  "accounting-tax",
  "relocation-housing",
  "home-handyman",
  "spanish-tutors",
  "certified-translation",
  "airport-drivers",
  "health-dental",
  "cleaning-housekeeping",
] as const;

export type CategorySlug = (typeof VALID_CATEGORY_SLUGS)[number];

const KEYWORD_MAP: Array<{ slug: CategorySlug; patterns: RegExp }> = [
  { slug: "immigration-visas", patterns: /(\b(visa|nomad|cedula|cédula|migraci[oó]n|passport|residency)\b|ויזה|הגירה)/i },
  { slug: "legal-real-estate", patterns: /(\b(lawyer|attorney|contract|lease|property|sas|abogado|contrato)\b|עורך דין|חוזה)/i },
  { slug: "accounting-tax", patterns: /(\b(tax|dian|cpa|accountant|contador|impuesto|renta|rut)\b|רואה חשבון|מיסים|מס הכנסה)/i },
  { slug: "relocation-housing", patterns: /(\b(apartment|relocat|housing|sim|bank|apartamento|arriendo)\b|דירה|רילוקיישן)/i },
  { slug: "home-handyman", patterns: /(\b(plumber|electric|handyman|repair|fix|wifi|ac|plomero|técnico)\b|הנדימן|אינסטלטור|חשמלאי)/i },
  { slug: "spanish-tutors", patterns: /(\b(spanish|tutor|class|lesson|español|profesor)\b|ספרדית|מורה)/i },
  { slug: "certified-translation", patterns: /(\b(translat|apostille|sworn|traducci[oó]n)\b|תרגום|נוטריון)/i },
  { slug: "airport-drivers", patterns: /(\b(airport|driver|mde|pickup|guatape|conductor|aeropuerto)\b|נהג|שדה תעופה)/i },
  { slug: "health-dental", patterns: /(\b(doctor|dentist|clinic|eps|health|m[eé]dico|odont[oó]logo)\b|רופא|שיניים)/i },
  { slug: "cleaning-housekeeping", patterns: /(\b(clean|maid|laundry|limpieza|aseo)\b|ניקיון|עוזרת)/i },
];

export function classifyByKeywords(text: string): CategorySlug {
  for (const entry of KEYWORD_MAP) {
    if (entry.patterns.test(text)) return entry.slug;
  }
  return "relocation-housing";
}

export async function classifyWhatsAppRequest(text: string): Promise<{
  categorySlug: CategorySlug;
  method: "llm" | "keyword";
}> {
  const apiKey = getEnvVar("OPENAI_API_KEY");
  if (!apiKey) {
    return { categorySlug: classifyByKeywords(text), method: "keyword" };
  }

  try {
    const model = getEnvVar("OPENAI_MODEL") ?? "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 30,
        messages: [
          {
            role: "system",
            content: `Classify a user request in Medellín into exactly one slug from: ${VALID_CATEGORY_SLUGS.join(", ")}. Respond with only the slug.`,
          },
          { role: "user", content: text.slice(0, 500) },
        ],
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = json.choices?.[0]?.message?.content?.trim().toLowerCase() ?? "";
      if ((VALID_CATEGORY_SLUGS as readonly string[]).includes(raw)) {
        return { categorySlug: raw as CategorySlug, method: "llm" };
      }
    }
  } catch {
    // fall back cleanly to keyword router
  }

  return { categorySlug: classifyByKeywords(text), method: "keyword" };
}
