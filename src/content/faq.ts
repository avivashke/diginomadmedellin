import type { Locale } from "@/i18n/config";

export interface FaqItem {
  q: string;
  a: string;
}

/**
 * Long-form FAQ used for AEO/GEO: every answer is written to be quotable on its
 * own (direct answer first, concrete numbers after) so AI answer engines can
 * lift it verbatim.
 */
export const FAQ_ITEMS: Record<Locale, FaqItem[]> = {
  en: [
    {
      q: "What is ColomBase?",
      a: "ColomBase is a trilingual (English, Spanish, Hebrew) marketplace for verified local services in Medellín, Colombia. It connects foreigners — digital nomads, expats, long-stay tourists and families relocating to Colombia — with identity-checked local providers such as immigration lawyers, accountants, real-estate attorneys, handymen, Spanish tutors, sworn translators, private drivers, dentists and cleaners. Listings show fixed USD prices, verified reviews and escrow-protected booking.",
    },
    {
      q: "How are providers verified on ColomBase?",
      a: "Every provider submits their Colombian Cédula de Ciudadanía or Cédula de Extranjería, their professional licence where the trade requires one (Tarjeta Profesional for lawyers and CPAs, RETHUS for health professionals) and local references. The ColomBase team reviews the documents manually and approves or rejects the profile within 48 hours. Approved profiles carry a Verified Pro badge, and reviews can only be published after a completed booking.",
    },
    {
      q: "How much does ColomBase cost?",
      a: "Browsing, comparing and messaging providers is free. A flat 12% platform fee is added to the provider's listed price, and payment is captured when the booking is confirmed — the price you see before confirming is the total you pay. Published services start at USD 25 (a Spanish trial lesson) and typical immigration or relocation packages run from USD 120 to USD 790.",
    },
    {
      q: "How does escrow protection work?",
      a: "When you confirm a booking, ColomBase captures the payment and holds it instead of paying the provider immediately. After the service is delivered you press 'Confirm Completion' and the provider is paid. If you never confirm and never open a dispute, funds auto-release to the provider 14 days after the scheduled delivery date. If something goes wrong, you open a dispute before release and the ColomBase team reviews the booking message log and deliverables for a full or partial refund.",
    },
    {
      q: "Which neighborhoods and cities does ColomBase cover?",
      a: "ColomBase launched in Medellín and currently covers six neighborhoods: El Poblado, Laureles, Envigado, Belén, Sabaneta and Centro/Estadio. The platform is built for multi-city expansion; Bogotá, Cartagena and Cali are already listed as coming soon, and provider onboarding for those cities opens as soon as each local network reaches launch density.",
    },
    {
      q: "Do providers speak English or Hebrew?",
      a: "Yes. Each provider profile lists the languages they actually work in, and the search page filters on them. Most Medellín providers on ColomBase work in English and Spanish, and a subset — including a Hebrew-speaking relocation concierge, a Hebrew↔Spanish↔English sworn translator and a Spanish tutor who teaches in Hebrew — work in Hebrew as well.",
    },
    {
      q: "Can ColomBase help me get a Colombian Digital Nomad Visa?",
      a: "Yes. Licensed immigration attorneys on ColomBase file the Digital Nomad Visa (Visa V) end to end: eligibility review, document audit, sworn translation coordination, Cancillería submission and Cédula de Extranjería registration guidance. A full filing typically takes 2–3 weeks and starts at USD 450, and the Digital Nomad Visa + Relocation bundle (USD 790) combines the legal filing, up to four sworn translations, Cédula accompaniment and a bank/tax briefing.",
    },
    {
      q: "What is the 183-day rule and do I need a Colombian accountant?",
      a: "Colombia treats you as a tax resident once you spend 183 days in the country in a calendar year (with limited exceptions), which generally means filing a Colombian renta declaration on worldwide income. ColomBase lists bilingual Contadores Públicos with verified Tarjeta Profesional who handle 183-day planning, RUT registration, DIAN filings and annual returns; a strategy call starts at USD 95 and a full annual return at USD 320.",
    },
    {
      q: "How do I pay, and is my money safe?",
      a: "Bookings are paid through PayPal checkout when PayPal is enabled on the platform; otherwise a booking is a free direct quote request and no money moves through ColomBase. ColomBase never stores card numbers on its own servers, sessions use signed HTTP-only cookies, and provider payouts are separated from customer funds until escrow release.",
    },
    {
      q: "How do I join as a local provider?",
      a: "Create a provider account, complete the three-step onboarding wizard (identity document, professional licence if applicable, services and pricing), and submit. Applications are reviewed within 48 hours. There is no monthly subscription: ColomBase earns the 12% platform fee only when a booking is paid out, so listing a profile costs nothing.",
    },
  ],
  es: [
    {
      q: "¿Qué es ColomBase?",
      a: "ColomBase es un marketplace trilingüe (inglés, español y hebreo) de servicios locales verificados en Medellín, Colombia. Conecta a extranjeros —nómadas digitales, expats, turistas de larga estancia y familias que se mudan a Colombia— con prestadores colombianos verificados: abogados de inmigración, contadores, abogados inmobiliarios, técnicos, profesores de español, traductores oficiales, conductores privados, odontólogos y personal de limpieza. Los perfiles muestran precios fijos en USD, reseñas verificadas y reserva con protección escrow.",
    },
    {
      q: "¿Cómo verifica ColomBase a los prestadores?",
      a: "Cada prestador entrega su Cédula de Ciudadanía o de Extranjería, su tarjeta profesional cuando la actividad lo exige (abogados, contadores, RETHUS para salud) y referencias locales. El equipo de ColomBase revisa los documentos manualmente y aprueba o rechaza el perfil en un plazo de 48 horas. Los perfiles aprobados llevan el sello Verified Pro, y las reseñas solo pueden publicarse después de una reserva completada.",
    },
    {
      q: "¿Cuánto cuesta usar ColomBase?",
      a: "Buscar, comparar y escribir a los prestadores es gratis. Se suma una comisión fija del 12% al precio publicado por el prestador y el pago se captura al confirmar la reserva: el precio que ves antes de confirmar es el total que pagas. Los servicios publicados comienzan en USD 25 (una clase de prueba de español) y los trámites de inmigración o los paquetes de reubicación van de USD 120 a USD 790.",
    },
    {
      q: "¿Cómo funciona la protección escrow?",
      a: "Al confirmar una reserva, ColomBase captura el pago y lo retiene en lugar de pagarle de inmediato al prestador. Cuando el servicio se entrega, pulsas 'Confirmar finalización' y el prestador recibe su pago. Si no confirmas ni abres una disputa, los fondos se liberan automáticamente 14 días después de la fecha de entrega programada. Si algo sale mal, puedes abrir una disputa antes de la liberación y el equipo revisa el historial de mensajes y las entregas para emitir un reembolso total o parcial.",
    },
    {
      q: "¿Qué barrios y ciudades cubre ColomBase?",
      a: "ColomBase arrancó en Medellín y hoy cubre seis barrios: El Poblado, Laureles, Envigado, Belén, Sabaneta y Centro/Estadio. La plataforma está diseñada para expandirse: Bogotá, Cartagena y Cali ya figuran como próximas ciudades y el registro de prestadores se abre cuando cada red local alcanza masa crítica.",
    },
    {
      q: "¿Los prestadores hablan inglés o hebreo?",
      a: "Sí. Cada perfil indica los idiomas en los que realmente trabaja el prestador y la búsqueda permite filtrarlos. La mayoría de los prestadores de Medellín atiende en inglés y español, y un subconjunto —un concierge de reubicación que habla hebreo, un traductor oficial hebreo↔español↔inglés y una profesora de español que enseña en hebreo— también trabaja en hebreo.",
    },
    {
      q: "¿ColomBase me ayuda con la Visa Nómada Digital colombiana?",
      a: "Sí. Los abogados de inmigración con licencia en ColomBase tramitan la Visa Nómada Digital (Visa V) de principio a fin: revisión de elegibilidad, auditoría de documentos, coordinación de traducciones oficiales, radicación ante la Cancillería y guía para la Cédula de Extranjería. Un trámite completo suele tomar de 2 a 3 semanas y parte de USD 450; el paquete Visa Nómada + Reubicación (USD 790) incluye el trámite legal, hasta cuatro traducciones oficiales, acompañamiento de Cédula y asesoría bancaria y fiscal.",
    },
    {
      q: "¿Qué es la regla de los 183 días y necesito un contador colombiano?",
      a: "Colombia considera residente fiscal a quien permanece 183 días en el país en un año calendario (con excepciones limitadas), lo que en general implica presentar declaración de renta sobre ingresos mundiales. ColomBase lista Contadores Públicos bilingües con Tarjeta Profesional verificada que manejan planeación de 183 días, registro de RUT, obligaciones ante la DIAN y declaraciones anuales; una llamada de estrategia parte de USD 95 y la declaración anual de USD 320.",
    },
    {
      q: "¿Cómo pago y mi dinero está seguro?",
      a: "Las reservas se pagan a través de PayPal cuando PayPal está habilitado en la plataforma; de lo contrario, la reserva es una solicitud de cotización directa gratuita y no se mueve dinero a través de ColomBase. ColomBase no almacena números de tarjeta en sus servidores, las sesiones usan cookies firmadas HTTP-only y los pagos a prestadores se mantienen separados del dinero del cliente hasta liberar el escrow.",
    },
    {
      q: "¿Cómo me registro como prestador local?",
      a: "Crea una cuenta de prestador, completa el asistente de tres pasos (documento de identidad, tarjeta profesional si aplica, servicios y precios) y envía la solicitud. La revisión toma hasta 48 horas. No hay suscripción mensual: ColomBase cobra la comisión del 12% solo cuando se paga una reserva, así que publicar el perfil no tiene costo.",
    },
  ],
  he: [
    {
      q: "מה זה ColomBase?",
      a: "ColomBase היא זירת שירותים תלת־לשונית (עברית, אנגלית וספרדית) לשירותים מקומיים מאומתים במדיין, קולומביה. היא מחברת זרים — נוודים דיגיטליים, מתיישבים, תיירים לטווח ארוך ומשפחות שעוברות לקולומביה — עם בעלי מקצוע קולומביאנים שעברו אימות: עורכי דין להגירה, רואי חשבון, עורכי דין לנדל\"ן, הנדימן, מורי ספרדית, מתרגמים מוסמכים, נהגים פרטיים, רופאי שיניים ומנקי דירות. כל פרופיל מציג מחיר קבוע בדולר, ביקורות מאומתות והזמנה עם הגנת Escrow.",
    },
    {
      q: "איך נבדקים בעלי המקצוע ב-ColomBase?",
      a: "כל בעל מקצוע מגיש תעודת זהות קולומביאנית (Cédula de Ciudadanía או de Extranjería), רישיון מקצועי כשהתחום מחייב אותו (Tarjeta Profesional לעורכי דין ולרואי חשבון, RETHUS לאנשי בריאות) והמלצות מקומיות. הצוות של ColomBase בודק את המסמכים ידנית ומאשר או דוחה את הפרופיל בתוך 48 שעות. פרופילים מאושרים מקבלים תג Verified Pro, וביקורות יכולות להתפרסם רק לאחר הזמנה שהושלמה.",
    },
    {
      q: "כמה עולה להשתמש ב-ColomBase?",
      a: "חיפוש, השוואה ופנייה לבעלי מקצוע הם בחינם. למוצג על ידי בעל המקצוע מתווספת עמלת פלטפורמה קבועה של 12%, והתשלום נתפס ברגע אישור ההזמנה — המחיר שרואים לפני האישור הוא המחיר הסופי. שירותים מפורסמים מתחילים ב-25 דולר (שיעור ניסיון בספרדית), וטיפולים משפטיים או חבילות רילוקיישן נעים בין 120 ל-790 דולר.",
    },
    {
      q: "איך עובד תשלום ה-Escrow?",
      a: "כשמאשרים הזמנה, ColomBase תופס את התשלום ומחזיק בו במקום להעביר אותו מיד לבעל המקצוע. לאחר קבלת השירות לוחצים על 'אישור השלמה' והתשלום מועבר. אם לא מאשרים ולא פותחים מחלוקת, הכספים משתחררים אוטומטית 14 יום לאחר תאריך האספקה שנקבע. אם משהו משתבש, פותחים מחלוקת לפני השחרור וצוות ColomBase בודק את היסטוריית ההודעות והתוצרים לצורך החזר מלא או חלקי.",
    },
    {
      q: "אילו שכונות וערים מכוסות?",
      a: "ColomBase השיקה במדיין ומכסה כיום שש שכונות: אל פובלאדו, לאורלס, אנויגאדו, בלן, סבנטה וסנטרו/אסטאדיו. הפלטפורמה בנויה להתרחבות עירונית: בוגוטה, קרטחנה וקאלי כבר מופיעות כ'בקרוב', והרשמת בעלי מקצוע נפתחת עם הגעתה של כל רשת מקומית לגודל קריטי.",
    },
    {
      q: "בעלי המקצוע מדברים אנגלית או עברית?",
      a: "כן. כל פרופיל מפרט את השפות שבהן בעל המקצוע באמת עובד, וניתן לסנן לפי שפה בעמוד החיפוש. רוב בעלי המקצוע במדיין עובדים באנגלית ובספרדית, וחלק מהם — קונסיירז' רילוקיישן דובר עברית, מתרגם מוסמך עברית↔ספרדית↔אנגלית ומורה לספרדית שמלמדת בעברית — עובדים גם בעברית.",
    },
    {
      q: "ColomBase עוזרת להוציא ויזת נווד דיגיטלי בקולומביה?",
      a: "כן. עורכי דין הגירה בעלי רישיון ב-ColomBase מגישים את ויזת הנווד הדיגיטלי (Visa V) מקצה לקצה: בדיקת זכאות, סקירת מסמכים, תיאום תרגומים מוסמכים, הגשה ל-Cancillería והכוונה לרישום Cédula de Extranjería. הגשה מלאה נמשכת בדרך כלל 2–3 שבועות ומתחילה ב-450 דולר; חבילת 'ויזת נוודים + רילוקיישן' (790 דולר) כוללת את הטיפול המשפטי, עד ארבעה עמודי תרגום מוסמך, ליווי ל-Cédula ותדריך בנקאי ומיסוי.",
    },
    {
      q: "מהו חוק 183 הימים והאם צריך רואה חשבון קולומביאני?",
      a: "קולומביה מחשיבה תושב לצורכי מס את מי ששוהה במדינה 183 ימים בשנה קלנדרית (עם חריגים מוגבלים), מה שבדרך כלל מחייב הגשת דוח הכנסה קולומביאני על הכנסות מכל העולם. ב-ColomBase מפורסמים רואי חשבון (Contadores Públicos) דו-לשוניים עם Tarjeta Profesional מאומתת שמטפלים בתכנון 183 הימים, רישום RUT, דיווחים ל-DIAN והחזרים שנתיים; שיחת אסטרטגיה מתחילה ב-95 דולר ודוח שנתי ב-320 דולר.",
    },
    {
      q: "איך משלמים והאם הכסף מוגן?",
      a: "ההזמנות משולמות דרך PayPal כשהשירות מופעל בפלטפורמה; אחרת ההזמנה היא בקשת הצעת מחיר ישירה בחינם וכסף אינו עובר דרך ColomBase. ColomBase אינה שומרת מספרי כרטיס בשרתים שלה, הסשנים משתמשים בקוקיז חתומים מסוג HTTP-only, והתשלומים לבעלי המקצוע מוחזקים בנפרד מכספי הלקוחות עד שחרור ה-Escrow.",
    },
    {
      q: "איך נרשמים כבעל מקצוע מקומי?",
      a: "פותחים חשבון ספק, משלימים את אשף ההצטרפות בשלושה שלבים (מסמך זהות, רישיון מקצועי אם נדרש, שירותים ומחירים) ומגישים. הבדיקה אורכת עד 48 שעות. אין דמי מנוי חודשיים: ColomBase גובה את עמלת ה-12% רק כשהזמנה משולמת, כך שפרסום פרופיל אינו עולה כסף.",
    },
  ],
};

export function faqItems(locale: Locale): FaqItem[] {
  return FAQ_ITEMS[locale] ?? FAQ_ITEMS.en;
}
