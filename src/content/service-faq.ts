import type { Locale } from "@/i18n/config";
import type { FaqItem } from "@/content/faq";

/**
 * Answer-first FAQs for the top service pages (category pages and the bundles
 * page). Each answer is written to stand on its own so search engines and AI
 * answer engines can quote it. Numbers match the rest of the site: 12% platform
 * fee, 14-day auto release, 48-hour provider review, USD prices.
 */

type ServiceFaqSet = Record<Locale, FaqItem[]>;

const CATEGORY_FAQS: Record<string, ServiceFaqSet> = {
  "immigration-visas": {
    en: [
      {
        q: "How much does a Colombian Digital Nomad Visa cost through ColomBase?",
        a: "A full Digital Nomad Visa (Visa V) filing starts at USD 450 and typically takes 2 to 3 weeks. The Digital Nomad Visa + Relocation Pro bundle costs USD 790 and includes attorney representation, up to four sworn translations, Cédula de Extranjería accompaniment and a bank/tax briefing. Prices are fixed in USD and protected by escrow.",
      },
      {
        q: "What documents do I need for the Digital Nomad Visa?",
        a: "You need a valid passport, proof of remote income or savings that meets the current Cancillería threshold, a background certificate, passport photos and sworn Spanish translations of foreign documents. A licensed immigration attorney on ColomBase reviews your file before submission and coordinates the translations.",
      },
      {
        q: "Do the immigration lawyers speak English or Hebrew?",
        a: "Many immigration attorneys on ColomBase work in English and Spanish, and some also work in Hebrew. Filter the provider directory by language to see only providers that work in your language, and compare fixed USD prices and verified reviews on each profile.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta la Visa Nómada Digital colombiana con ColomBase?",
        a: "El trámite completo de la Visa Nómada Digital (Visa V) parte de USD 450 y suele tardar de 2 a 3 semanas. El paquete Visa Nómada Digital + Reubicación Pro cuesta USD 790 e incluye representación legal, hasta cuatro traducciones oficiales, acompañamiento para la Cédula de Extranjería y una asesoría bancaria y fiscal. Los precios son fijos en USD y están protegidos con escrow.",
      },
      {
        q: "¿Qué documentos necesito para la Visa Nómada Digital?",
        a: "Necesitas pasaporte vigente, prueba de ingresos o ahorros remotos que cumpla el umbral vigente de la Cancillería, certificado de antecedentes, fotos y traducciones oficiales al español de los documentos extranjeros. Un abogado de inmigración con licencia en ColomBase revisa tu expediente antes de la radicación y coordina las traducciones.",
      },
      {
        q: "¿Los abogados de inmigración hablan inglés o hebreo?",
        a: "Muchos abogados de inmigración en ColomBase atienden en inglés y español, y algunos también en hebreo. Usa el filtro de idioma en el directorio para ver solo profesionales que trabajen en tu idioma, y compara precios fijos en USD y reseñas verificadas en cada perfil.",
      },
    ],
    he: [
      {
        q: "כמה עולה ויזת נווד דיגיטלי בקולומביה דרך ColomBase?",
        a: "הגשה מלאה לויזת נווד דיגיטלי (Visa V) מתחילה ב-450 דולר ונמשכת בדרך כלל 2–3 שבועות. חבילת 'ויזת נוודים + רילוקיישן' עולה 790 דולר וכוללת ייצוג משפטי, עד ארבעה תרגומים מוסמכים, ליווי לרישום Cédula de Extranjería ותדריך בנקאי ומיסוי. המחירים קבועים בדולר והתשלום מוגן ב-Escrow.",
      },
      {
        q: "אילו מסמכים נדרשים לוויזת נווד דיגיטלי?",
        a: "נדרשים דרכון בתוקף, הוכחת הכנסות או חיסכון מרחוק בהתאם לסף העדכני של Cancillería, אישור משפטי ללא עבר פלילי, תמונות דרכון ותרגומים מוסמכים לספרדית של מסמכים זרים. עורך דין הגירה בעל רישיון ב-ColomBase בודק את התיק לפני ההגשה ומתאם את התרגומים.",
      },
      {
        q: "האם עורכי הדין להגירה מדברים אנגלית או עברית?",
        a: "עורכי דין רבים להגירה ב-ColomBase עובדים באנגלית ובספרדית, וחלקם גם בעברית. אפשר לסנן את המדריך לפי שפה כדי לראות רק בעלי מקצוע שעובדים בשפה שלך, ולהשוות מחירים קבועים בדולר וביקורות מאומתות בכל פרופיל.",
      },
    ],
  },
  "legal-real-estate": {
    en: [
      {
        q: "How much does a lease review cost in Medellín?",
        a: "A bilingual lawyer on ColomBase reviews your lease before you sign, checking clauses on deposits, early exit, subletting, maintenance and renewal. Fixed prices are listed in USD on each provider profile, and payment stays in escrow until the review is delivered.",
      },
      {
        q: "Can a lawyer help me buy property in Medellín as a foreigner?",
        a: "Foreigners can buy property in Colombia with a passport and a Colombian tax ID (RUT). A real-estate attorney checks the title, the seller's debts and the property's permits, and accompanies you to the notary. Book a fixed-price consultation on ColomBase to confirm your case.",
      },
      {
        q: "Can I form a Colombian company (SAS) remotely?",
        a: "A Colombian SAS company can be formed online: a local attorney prepares the bylaws, files with the Chamber of Commerce and obtains the RUT. Legal providers on ColomBase list their service scope and turnaround in USD before you book.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta revisar un contrato de arriendo en Medellín?",
        a: "Un abogado bilingüe de ColomBase revisa tu contrato antes de firmar: cláusulas de depósito, salida anticipada, subarriendo, mantenimiento y renovación. Cada perfil muestra precios fijos en USD y el pago queda en escrow hasta entregar la revisión.",
      },
      {
        q: "¿Puede un abogado ayudarme a comprar inmueble en Medellín siendo extranjero?",
        a: "Los extranjeros pueden comprar inmuebles en Colombia con pasaporte y RUT. Un abogado inmobiliario revisa títulos, deudas del vendedor y permisos del inmueble, y te acompaña a la notaría. Reserva una consulta con precio fijo en ColomBase para confirmar tu caso.",
      },
      {
        q: "¿Puedo crear una empresa SAS en Colombia a distancia?",
        a: "Una SAS colombiana se puede constituir en línea: un abogado local prepara los estatutos, radica en la Cámara de Comercio y obtiene el RUT. Los prestadores legales de ColomBase publican el alcance y el plazo en USD antes de reservar.",
      },
    ],
    he: [
      {
        q: "כמה עולה בדיקת חוזה שכירות במדיין?",
        a: "עורך דין דו-לשוני ב-ColomBase בודק את החוזה לפני החתימה: סעיפי פיקדון, יציאה מוקדמת, השכרת משנה, תחזוקה וחידוש. כל פרופיל מציג מחיר קבוע בדולר, והתשלום נשמר ב-Escrow עד למסירת הבדיקה.",
      },
      {
        q: "האם עורך דין יכול לעזור לזר לקנות נכס במדיין?",
        a: "זרים יכולים לקנות נכסים בקולומביה עם דרכון ומספר מס מקומי (RUT). עורך דין לנדל\"ן בודק זכויות בעלות, חובות המוכר והיתרים של הנכס ומלווה אתכם לנוטריון. אפשר להזמין פגישת ייעוץ במחיר קבוע ב-ColomBase.",
      },
      {
        q: "אפשר להקים חברת SAS בקולומביה מרחוק?",
        a: "אפשר להקים חברת SAS בקולומביה באופן מקוון: עורך דין מקומי מכין את התקנון, מגיש ללשכת המסחר ומפיק את ה-RUT. בעלי המקצוע המשפטיים ב-ColomBase מפרסמים את היקף השירות והזמן בדולר לפני ההזמנה.",
      },
    ],
  },
  "accounting-tax": {
    en: [
      {
        q: "When do I become a Colombian tax resident?",
        a: "Colombia treats you as a tax resident once you spend 183 days in the country in a calendar year, with limited exceptions. Tax residents generally file a Colombian income tax return on worldwide income. A bilingual CPA on ColomBase can review your days and income before you file.",
      },
      {
        q: "How much does a Colombian tax return cost?",
        a: "A strategy call with a bilingual Contador Público starts at USD 95, and a full annual return starts at USD 320. Each provider profile lists fixed USD prices, and payment stays in escrow until the work is delivered.",
      },
      {
        q: "Can an accountant help me get a RUT and open a bank account?",
        a: "Bilingual accountants on ColomBase handle RUT registration, DIAN filings and 183-day planning, and can brief you on the documents local banks request when you open an account as a foreigner.",
      },
    ],
    es: [
      {
        q: "¿Cuándo soy residente fiscal en Colombia?",
        a: "Colombia considera residente fiscal a quien permanece 183 días en el país en un año calendario, con excepciones limitadas. En general, los residentes presentan declaración de renta sobre ingresos mundiales. Un contador bilingüe de ColomBase puede revisar tus días y tus ingresos antes de declarar.",
      },
      {
        q: "¿Cuánto cuesta una declaración de renta en Colombia?",
        a: "Una llamada de estrategia con un Contador Público bilingüe parte de USD 95 y una declaración anual completa parte de USD 320. Cada perfil muestra precios fijos en USD y el pago queda en escrow hasta entregar el trabajo.",
      },
      {
        q: "¿Un contador me ayuda con el RUT y la cuenta bancaria?",
        a: "Los contadores bilingües de ColomBase tramitan el RUT, obligaciones ante la DIAN y planeación de 183 días, y te orientan sobre los documentos que piden los bancos locales para abrir una cuenta siendo extranjero.",
      },
    ],
    he: [
      {
        q: "מתי אני הופך לתושב מס בקולומביה?",
        a: "קולומביה מחשיבה תושב לצורכי מס את מי ששוהה במדינה 183 ימים בשנה קלנדרית, עם חריגים מוגבלים. תושבי מס מגישים בדרך כלל דוח הכנסה קולומביאני על הכנסות מכל העולם. רואה חשבון דו-לשוני ב-ColomBase יכול לבדוק את הימים וההכנסות לפני ההגשה.",
      },
      {
        q: "כמה עולה דוח הכנסה בקולומביה?",
        a: "שיחת אסטרטגיה עם רואה חשבון ציבורי (Contador Público) דו-לשוני מתחילה ב-95 דולר, ודוח שנתי מלא מתחיל ב-320 דולר. כל פרופיל מציג מחיר קבוע בדולר, והתשלום נשמר ב-Escrow עד לסיום העבודה.",
      },
      {
        q: "האם רואה חשבון עוזר ב-RUT ובפתיחת חשבון בנק?",
        a: "רואי חשבון דו-לשוניים ב-ColomBase מטפלים ברישום RUT, בדיווחים ל-DIAN ובתכנון 183 הימים, ומסבירים אילו מסמכים בנקים מקומיים מבקשים מזרים לפתיחת חשבון.",
      },
    ],
  },
  "relocation-housing": {
    en: [
      {
        q: "How much do Medellín relocation bundles cost?",
        a: "Fixed-price bundles on ColomBase cost USD 179 for the Remote-Work Apartment Setup, USD 349 for the Medellín Soft-Landing Kit and USD 790 for the Digital Nomad Visa + Relocation Pro package. Each price is shown in USD before you confirm and is protected by escrow.",
      },
      {
        q: "Which Medellín neighborhoods can I find housing in?",
        a: "ColomBase covers El Poblado, Laureles, Envigado, Belén, Sabaneta and Centro/Estadio. A relocation concierge can shortlist apartments in your preferred neighborhood, review the lease and join the handover before you pay a deposit.",
      },
      {
        q: "What is included in the Medellín Soft-Landing Kit?",
        a: "The Soft-Landing Kit covers your first 7 days: a private SUV pickup at MDE airport, a local SIM with data setup, a 2-hour neighborhood orientation and a curated shortlist of 5 apartments with lease review. The quoted price is fixed in USD and protected by escrow.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuestan los paquetes de reubicación en Medellín?",
        a: "Los paquetes de precio fijo de ColomBase cuestan USD 179 (Apartamento listo para trabajar), USD 349 (Kit de Llegada a Medellín) y USD 790 (Visa Nómada Digital + Reubicación Pro). Cada precio se muestra en USD antes de confirmar y está protegido con escrow.",
      },
      {
        q: "¿En qué barrios de Medellín puedo buscar vivienda?",
        a: "ColomBase cubre El Poblado, Laureles, Envigado, Belén, Sabaneta y Centro/Estadio. Un concierge de reubicación puede preseleccionar apartamentos en tu barrio preferido, revisar el contrato y acompañarte en la entrega antes de pagar el depósito.",
      },
      {
        q: "¿Qué incluye el Kit de Llegada a Medellín?",
        a: "El Kit de Llegada cubre tus primeros 7 días: recogida privada en SUV en el aeropuerto MDE, SIM local con configuración de datos, recorrido de 2 horas por barrios y una selección de 5 apartamentos con revisión de contrato. El precio es fijo en USD y está protegido con escrow.",
      },
    ],
    he: [
      {
        q: "כמה עולות חבילות רילוקיישן למדיין?",
        a: "חבילות במחיר קבוע ב-ColomBase: 179 דולר להכנת דירה לעבודה מרחוק, 349 דולר ל'חבילת נחיתה רכה במדיין' ו-790 דולר ל'ויזת נוודים + רילוקיישן'. כל מחיר מוצג בדולר לפני האישור ומוגן ב-Escrow.",
      },
      {
        q: "באילו שכונות במדיין אפשר למצוא דיור?",
        a: "ColomBase מכסה את אל פובלאדו, לאורלס, אנויגאדו, בלן, סבנטה וסנטרו/אסטאדיו. קונסיירז' רילוקיישן יכול להכין רשימת דירות מומלצות בשכונה המועדפת עליכם, לבדוק את החוזה וללוות במסירה לפני תשלום פיקדון.",
      },
      {
        q: "מה כלול ב'חבילת נחיתה רכה במדיין'?",
        a: "החבילה מכסה את 7 הימים הראשונים: איסוף פרטי ב-SUV משדה התעופה MDE, סים מקומי עם הגדרת דאטה, סיור היכרות של שעתיים בשכונות ורשימת 5 דירות מאומתות עם בדיקת חוזה. המחיר קבוע בדולר ומוגן ב-Escrow.",
      },
    ],
  },
  "home-handyman": {
    en: [
      {
        q: "How much does a handyman cost in Medellín?",
        a: "Handyman services on ColomBase are listed at fixed USD prices per job or per visit, and each provider profile shows the price before you book. Payment stays in escrow until you confirm the work is complete.",
      },
      {
        q: "Can I find an English-speaking handyman in Medellín?",
        a: "Filter the provider directory by language to see handymen who work in English, Spanish or Hebrew. Each profile lists the languages the provider actually works in, the neighborhood and verified reviews from completed bookings.",
      },
      {
        q: "What home repairs can I book in Medellín?",
        a: "Typical jobs include plumbing, electrical repairs, AC installation, TV mounting, furniture assembly and small apartment fixes. Describe the job in your request and the provider confirms timing before any payment is captured.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta un técnico de mantenimiento en Medellín?",
        a: "Los servicios de mantenimiento en ColomBase tienen precios fijos en USD por trabajo o visita, y cada perfil muestra el precio antes de reservar. El pago queda en escrow hasta que confirmes que el trabajo terminó.",
      },
      {
        q: "¿Puedo encontrar un técnico que hable inglés en Medellín?",
        a: "Filtra el directorio por idioma para ver técnicos que trabajan en inglés, español o hebreo. Cada perfil indica los idiomas reales del prestador, su barrio y reseñas verificadas de reservas completadas.",
      },
      {
        q: "¿Qué reparaciones puedo reservar en Medellín?",
        a: "Trabajos habituales: plomería, electricidad, instalación de aire acondicionado, montaje de TV, armado de muebles y arreglos menores. Describe el trabajo en tu solicitud y el prestador confirma el horario antes de capturar cualquier pago.",
      },
    ],
    he: [
      {
        q: "כמה עולה הנדימן במדיין?",
        a: "שירותי הנדימן ב-ColomBase מפורסמים במחיר קבוע בדולר לפי עבודה או ביקור, וכל פרופיל מציג את המחיר לפני ההזמנה. התשלום נשמר ב-Escrow עד לאישור סיום העבודה.",
      },
      {
        q: "אפשר למצוא הנדימן דובר אנגלית במדיין?",
        a: "אפשר לסנן את המדריך לפי שפה כדי לראות הנדימנים שעובדים באנגלית, ספרדית או עברית. כל פרופיל מציין את השפות האמיתיות של בעל המקצוע, את השכונה וביקורות מאומתות מהזמנות שהושלמו.",
      },
      {
        q: "אילו תיקוני בית אפשר להזמין במדיין?",
        a: "עבודות נפוצות כוללות אינסטלציה, חשמל, התקנת מיזוג, תליית טלוויזיה, הרכבת רהיטים ותיקונים קטנים בדירה. מתארים את העבודה בבקשה ובעל המקצוע מאשר מועד לפני חיוב.",
      },
    ],
  },
};

const BUNDLE_FAQS: ServiceFaqSet = {
  en: [
    {
      q: "What is included in ColomBase relocation bundles?",
      a: "ColomBase offers three fixed-price bundles: the Remote-Work Apartment Setup (USD 179), the Medellín Soft-Landing Kit (USD 349) and the Digital Nomad Visa + Relocation Pro (USD 790). Each bundle lists every included item on this page and is managed by the ColomBase team in Medellín.",
    },
    {
      q: "How do I pay for a bundle and when is the money released?",
      a: "You confirm the bundle request, then pay in USD with escrow protection. ColomBase holds the payment until you confirm completion. If you do not confirm and do not open a dispute, funds auto-release 14 days after the scheduled delivery date.",
    },
    {
      q: "Can I cancel a bundle before it is delivered?",
      a: "You can open a dispute or cancel before escrow release, and the ColomBase team reviews the booking message log and delivered items for a full or partial refund. Israeli consumers also have statutory cancellation rights under the terms.",
    },
    {
      q: "What if I have not chosen an arrival date yet?",
      a: "You can book now and leave the preferred date empty or approximate; the concierge contacts you in the booking thread to fix the arrival date, airport pickup and neighborhood preferences before work starts.",
    },
  ],
  es: [
    {
      q: "¿Qué incluyen los paquetes de reubicación de ColomBase?",
      a: "ColomBase ofrece tres paquetes de precio fijo: Apartamento listo para trabajar (USD 179), Kit de Llegada a Medellín (USD 349) y Visa Nómada Digital + Reubicación Pro (USD 790). Cada paquete enumera todos los elementos incluidos en esta página y lo gestiona el equipo de ColomBase en Medellín.",
    },
    {
      q: "¿Cómo pago un paquete y cuándo se libera el dinero?",
      a: "Confirmas la solicitud del paquete y pagas en USD con protección escrow. ColomBase retiene el pago hasta que confirmas la finalización. Si no confirmas ni abres una disputa, los fondos se liberan automáticamente 14 días después de la fecha de entrega programada.",
    },
    {
      q: "¿Puedo cancelar un paquete antes de recibirlo?",
      a: "Puedes abrir una disputa o cancelar antes de la liberación del escrow, y el equipo de ColomBase revisa el historial de mensajes y los elementos entregados para un reembolso total o parcial. Los consumidores israelíes tienen además derechos legales de cancelación según los términos.",
    },
    {
      q: "¿Y si todavía no tengo fecha de llegada?",
      a: "Puedes reservar ahora y dejar la fecha preferida vacía o aproximada; el concierge te contacta en el hilo de la reserva para fijar la fecha de llegada, la recogida en el aeropuerto y el barrio preferido antes de empezar.",
    },
  ],
  he: [
    {
      q: "מה כלול בחבילות הרילוקיישן של ColomBase?",
      a: "ColomBase מציעה שלוש חבילות במחיר קבוע: הכנת דירה לעבודה מרחוק (179 דולר), חבילת נחיתה רכה במדיין (349 דולר) וחבילת ויזת נוודים + רילוקיישן (790 דולר). כל חבילה מפרטת את כל הפריטים הכלולים בעמוד הזה, והצוות של ColomBase במדיין מנהל אותה.",
    },
    {
      q: "איך משלמים על חבילה ומתי משתחרר הכסף?",
      a: "מאשרים את בקשת החבילה ומשלמים בדולר עם הגנת Escrow. ColomBase מחזיקה את התשלום עד לאישור ההשלמה. אם לא מאשרים ולא פותחים מחלוקת, הכספים משתחררים אוטומטית 14 יום לאחר תאריך האספקה שנקבע.",
    },
    {
      q: "אפשר לבטל חבילה לפני שהיא סופקה?",
      a: "אפשר לפתוח מחלוקת או לבטל לפני שחרור ה-Escrow, וצוות ColomBase בודק את היסטוריית ההודעות ואת הפריטים שסופקו לצורך החזר מלא או חלקי. לצרכנים מישראל קיימות גם זכויות ביטול על פי התנאים.",
    },
    {
      q: "מה אם עדיין אין לי תאריך הגעה?",
      a: "אפשר להזמין עכשיו ולהשאיר את התאריך המועדף ריק או משוער; הקונסיירז' יוצר קשר בשיחת ההזמנה כדי לקבוע את תאריך ההגעה, האיסוף משדה התעופה והשכונה המועדפת לפני תחילת העבודה.",
    },
  ],
};

/** Generic localized fallback for categories that do not have curated FAQs yet. */
function genericCategoryFaqs(locale: Locale, name: string, count: number): FaqItem[] {
  if (locale === "es") {
    return [
      {
        q: `¿Cuánto cuestan los servicios de ${name} en Medellín?`,
        a: `ColomBase lista ${count} prestadores verificados de ${name} en Medellín con precios fijos en USD en cada perfil. La comisión del 12% se muestra antes de confirmar y el pago queda en escrow hasta que confirmes que el trabajo terminó.`,
      },
      {
        q: `¿Cómo se verifican los prestadores de ${name} en Medellín?`,
        a: `Cada prestador entrega su cédula colombiana, la tarjeta profesional que exige su actividad y referencias locales; el equipo de ColomBase los revisa manualmente en un plazo de 48 horas. Las reseñas solo se publican tras una reserva completada y puedes filtrar por idioma (inglés, español, hebreo) y barrio.`,
      },
    ];
  }
  if (locale === "he") {
    return [
      {
        q: `כמה עולים שירותי ${name} במדיין?`,
        a: `ב-ColomBase מפורסמים ${count} בעלי מקצוע מאומתים בתחום ${name} במדיין, עם מחיר קבוע בדולר בכל פרופיל. עמלת הפלטפורמה (12%) מוצגת לפני האישור, והתשלום נשמר ב-Escrow עד לאישור סיום העבודה.`,
      },
      {
        q: `איך בעלי המקצוע בתחום ${name} במדיין עוברים אימות?`,
        a: `כל בעל מקצוע מגיש תעודה קולומביאנית, רישיון מקצועי אם התחום מחייב אותו והמלצות מקומיות; הצוות של ColomBase בודק את המסמכים ידנית בתוך 48 שעות. ביקורות מתפרסמות רק לאחר הזמנה שהושלמה, ואפשר לסנן לפי שפה (עברית, אנגלית וספרדית) ולפי שכונה.`,
      },
    ];
  }
  return [
    {
      q: `How much do ${name} services cost in Medellín?`,
      a: `ColomBase lists ${count} verified ${name} providers in Medellín with fixed USD prices on each profile. The 12% platform fee is shown before you confirm, and payment stays in escrow until you confirm the job is complete.`,
    },
    {
      q: `How are ${name} providers in Medellín verified?`,
      a: `Every provider submits a Colombian ID, the professional licence required by the trade and local references; the ColomBase team reviews them manually within 48 hours. Reviews can only be published after a completed booking, and you can filter by language (English, Spanish, Hebrew) and neighborhood.`,
    },
  ];
}

export function categoryFaqs(
  locale: Locale,
  slug: string,
  categoryName: string,
  providerCount: number
): FaqItem[] {
  const curated = CATEGORY_FAQS[slug]?.[locale];
  if (curated && curated.length > 0) return curated;
  return genericCategoryFaqs(locale, categoryName, providerCount);
}

export function bundleFaqs(locale: Locale): FaqItem[] {
  return BUNDLE_FAQS[locale] ?? BUNDLE_FAQS.en;
}

/** Localized H1 for category landing pages, e.g. "Immigration & Visas in Medellín". */
export function categoryHeading(locale: Locale, categoryName: string): string {
  if (locale === "es") return `${categoryName} en Medellín`;
  if (locale === "he") return `${categoryName} במדיין`;
  return `${categoryName} in Medellín`;
}

/** Localized answer-first intro paragraph for category landing pages. */
export function categoryIntro(locale: Locale, categoryName: string, providerCount: number): string {
  if (locale === "es") {
    return `${providerCount} prestadores verificados de ${categoryName.toLowerCase()} trabajan en Medellín en El Poblado, Laureles, Envigado, Belén, Sabaneta y Centro. Los precios se publican en USD, las reservas están protegidas con escrow y cada reseña proviene de una reserva completada.`;
  }
  if (locale === "he") {
    return `${providerCount} בעלי מקצוע מאומתים בתחום ${categoryName} במדיין, בשכונות אל פובלאדו, לאורלס, אנויגאדו, בלן, סבנטה וסנטרו. המחירים מפורסמים בדולר, ההזמנות מוגנות ב-Escrow וכל ביקורת מגיעה מהזמנה שהושלמה.`;
  }
  return `${providerCount} verified ${categoryName.toLowerCase()} providers work in Medellín across El Poblado, Laureles, Envigado, Belén, Sabaneta and Centro. Prices are published in USD, bookings are escrow-protected, and every review comes from a completed booking.`;
}
