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
        a: "A full Digital Nomad Visa (Visa V) filing starts at USD 450 and typically takes 2 to 3 weeks. The Digital Nomad Visa + Relocation Pro bundle costs USD 790 and includes attorney representation, up to four sworn translations, Cédula de Extranjería accompaniment and a bank/tax briefing. Prices are listed in USD, and payment is protected by escrow.",
      },
      {
        q: "What documents do I need for the Digital Nomad Visa?",
        a: "You need a valid passport, proof of remote income or savings that meets the current Cancillería threshold, a background certificate, passport photos and sworn Spanish translations of foreign documents. A licensed immigration attorney on ColomBase reviews your file before submission and coordinates the translations.",
      },
      {
        q: "Do the immigration lawyers speak English or Hebrew?",
        a: "Immigration attorneys on ColomBase work in English and Spanish. Filter the provider directory by language to see the languages each attorney works in, and compare USD prices and the services each attorney offers on each profile.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta la Visa Nómada Digital colombiana con ColomBase?",
        a: "El trámite completo de la Visa Nómada Digital (Visa V) parte de USD 450 y suele tardar de 2 a 3 semanas. El paquete Visa Nómada Digital + Reubicación Pro cuesta USD 790 e incluye representación legal, hasta cuatro traducciones oficiales, acompañamiento para la Cédula de Extranjería y una asesoría bancaria y fiscal. Los precios se publican en USD y el pago está protegido con escrow.",
      },
      {
        q: "¿Qué documentos necesito para la Visa Nómada Digital?",
        a: "Necesitas pasaporte vigente, prueba de ingresos o ahorros remotos que cumpla el umbral vigente de la Cancillería, certificado de antecedentes, fotos y traducciones oficiales al español de los documentos extranjeros. Un abogado de inmigración con licencia en ColomBase revisa tu expediente antes de la radicación y coordina las traducciones.",
      },
      {
        q: "¿Los abogados de inmigración hablan inglés o hebreo?",
        a: "Los abogados de inmigración en ColomBase atienden en inglés y español. Usa el filtro de idioma en el directorio para ver los idiomas de cada abogado, y compara precios en USD y los servicios de cada abogado en cada perfil.",
      },
    ],
    he: [
      {
        q: "כמה עולה ויזת נווד דיגיטלי בקולומביה דרך ColomBase?",
        a: "הגשה מלאה לויזת נווד דיגיטלי (Visa V) מתחילה ב-450 דולר ונמשכת בדרך כלל 2–3 שבועות. חבילת 'ויזת נוודים + רילוקיישן' עולה 790 דולר וכוללת ייצוג משפטי, עד ארבעה תרגומים מוסמכים, ליווי לרישום Cédula de Extranjería ותדריך בנקאי ומיסוי. המחירים מוצגים בדולר והתשלום מוגן ב-Escrow.",
      },
      {
        q: "אילו מסמכים נדרשים לוויזת נווד דיגיטלי?",
        a: "נדרשים דרכון בתוקף, הוכחת הכנסות או חיסכון מרחוק בהתאם לסף העדכני של Cancillería, אישור משפטי ללא עבר פלילי, תמונות דרכון ותרגומים מוסמכים לספרדית של מסמכים זרים. עורך דין הגירה בעל רישיון ב-ColomBase בודק את התיק לפני ההגשה ומתאם את התרגומים.",
      },
      {
        q: "האם עורכי הדין להגירה מדברים אנגלית או עברית?",
        a: "עורכי הדין להגירה ב-ColomBase עובדים באנגלית ובספרדית. אפשר לסנן את המדריך לפי שפה כדי לראות את השפות של כל עורך דין, ולהשוות מחירים בדולר ואת השירותים של כל עורך דין בכל פרופיל.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит виза цифрового кочевника в Колумбии через ColomBase?",
        a: "Полное оформление визы цифрового кочевника (Visa V) начинается от 450 долларов США и обычно занимает от 2 до 3 недель. Пакет «Виза цифрового кочевника + Relocation Pro» стоит 790 долларов США и включает представительство адвоката, до четырёх присяжных переводов, сопровождение при регистрации Cédula de Extranjería и консультацию по банкам и налогам. Цены указаны в долларах США, а платёж защищён эскроу.",
      },
      {
        q: "Какие документы нужны для визы цифрового кочевника?",
        a: "Нужны действующий паспорт, подтверждение удалённого дохода или сбережений, соответствующее текущему порогу Cancillería, справка об отсутствии судимости, фотографии на паспорт и присяжные переводы иностранных документов на испанский. Лицензированный иммиграционный адвокат на ColomBase проверяет ваше досье перед подачей и координирует переводы.",
      },
      {
        q: "Говорят ли иммиграционные адвокаты по-английски или на иврите?",
        a: "Иммиграционные адвокаты на ColomBase работают на английском и испанском. Отфильтруйте каталог исполнителей по языку, чтобы увидеть языки каждого адвоката, и сравните цены в долларах США и услуги каждого адвоката в его профиле.",
      },
    ],
  },
  "legal-real-estate": {
    en: [
      {
        q: "How much does a lease review cost in Medellín?",
        a: "A bilingual lawyer on ColomBase reviews your lease before you sign, checking clauses on deposits, early exit, subletting, maintenance and renewal. Prices are listed in USD on each provider profile. Send a free request to confirm the quote, and payment stays in escrow until the review is delivered.",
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
        a: "Un abogado bilingüe de ColomBase revisa tu contrato antes de firmar: cláusulas de depósito, salida anticipada, subarriendo, mantenimiento y renovación. Cada perfil muestra precios en USD. Envía una solicitud gratuita para confirmar la cotización, y el pago queda en escrow hasta entregar la revisión.",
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
        a: "עורך דין דו-לשוני ב-ColomBase בודק את החוזה לפני החתימה: סעיפי פיקדון, יציאה מוקדמת, השכרת משנה, תחזוקה וחידוש. כל פרופיל מציג מחיר בדולר. אפשר לשלוח בקשה חינם כדי לאשר הצעת מחיר, והתשלום נשמר ב-Escrow עד למסירת הבדיקה.",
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
    ru: [
      {
        q: "Сколько стоит проверка договора аренды в Медельине?",
        a: "Двуязычный адвокат на ColomBase проверяет ваш договор аренды перед подписанием: пункты о депозите, досрочном расторжении, субаренде, обслуживании и продлении. Цены указаны в долларах США в каждом профиле исполнителя. Отправьте бесплатный запрос, чтобы подтвердить расчёт, а платёж остаётся в эскроу до получения проверки.",
      },
      {
        q: "Может ли адвокат помочь иностранцу купить недвижимость в Медельине?",
        a: "Иностранцы могут покупать недвижимость в Колумбии по паспорту и колумбийскому налоговому номеру (RUT). Юрист по недвижимости проверяет право собственности, долги продавца и разрешения на объект и сопровождает вас к нотариусу. Забронируйте консультацию по фиксированной цене на ColomBase, чтобы подтвердить ваш случай.",
      },
      {
        q: "Можно ли создать колумбийскую компанию (SAS) удалённо?",
        a: "Колумбийскую компанию SAS можно создать онлайн: местный адвокат готовит устав, подаёт документы в Торговую палату и получает RUT. Юридические исполнители на ColomBase указывают объём услуг и сроки в долларах США до бронирования.",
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
        a: "A consultation with a bilingual Contador Público starts at USD 100, and a full annual tax return starts at USD 300. Each provider profile lists prices in USD. Send a free request to confirm the quote, and payment stays in escrow until the work is delivered.",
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
        a: "Una consulta con un Contador Público bilingüe parte de USD 100 y una declaración anual completa parte de USD 300. Cada perfil muestra precios en USD. Envía una solicitud gratuita para confirmar la cotización, y el pago queda en escrow hasta entregar el trabajo.",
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
        a: "פגישת ייעוץ עם רואה חשבון ציבורי (Contador Público) דו-לשוני מתחילה ב-100 דולר, ודוח שנתי מלא מתחיל ב-300 דולר. כל פרופיל מציג מחיר בדולר. אפשר לשלוח בקשה חינם כדי לאשר הצעת מחיר, והתשלום נשמר ב-Escrow עד לסיום העבודה.",
      },
      {
        q: "האם רואה חשבון עוזר ב-RUT ובפתיחת חשבון בנק?",
        a: "רואי חשבון דו-לשוניים ב-ColomBase מטפלים ברישום RUT, בדיווחים ל-DIAN ובתכנון 183 הימים, ומסבירים אילו מסמכים בנקים מקומיים מבקשים מזרים לפתיחת חשבון.",
      },
    ],
    ru: [
      {
        q: "Когда я становлюсь налоговым резидентом Колумбии?",
        a: "Колумбия считает вас налоговым резидентом, как только вы проводите в стране 183 дня в календарном году, с ограниченными исключениями. Налоговые резиденты обычно подают колумбийскую налоговую декларацию с мирового дохода. Двуязычный бухгалтер на ColomBase может проверить ваши дни и доходы перед подачей.",
      },
      {
        q: "Сколько стоит налоговая декларация в Колумбии?",
        a: "Консультация двуязычного бухгалтера (Contador Público) начинается от 100 долларов США, а полная годовая налоговая декларация — от 300 долларов США. В каждом профиле исполнителя цены указаны в долларах США. Отправьте бесплатный запрос, чтобы подтвердить расчёт, а платёж остаётся в эскроу до выполнения работы.",
      },
      {
        q: "Может ли бухгалтер помочь с RUT и открытием банковского счёта?",
        a: "Двуязычные бухгалтеры на ColomBase занимаются регистрацией RUT, отчётностью в DIAN и планированием по правилу 183 дней, а также могут рассказать, какие документы местные банки запрашивают при открытии счёта иностранцем.",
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
    ru: [
      {
        q: "Сколько стоят пакеты релокации в Медельин на ColomBase?",
        a: "Пакеты по фиксированной цене на ColomBase стоят 179 долларов США (обустройство квартиры для удалённой работы), 349 долларов США (стартовый набор мягкой посадки в Медельине) и 790 долларов США (виза цифрового кочевника + Relocation Pro). Каждая цена показана в долларах США до подтверждения и защищена эскроу.",
      },
      {
        q: "В каких районах Медельина можно найти жильё?",
        a: "ColomBase охватывает Эль-Побладо, Лаурелес, Энвигадо, Белен, Сабанету и Сентро/Эстадио. Консьерж по релокации может подобрать квартиры в предпочитаемом вами районе, проверить договор аренды и присутствовать при передаче ключей до внесения депозита.",
      },
      {
        q: "Что входит в стартовый набор мягкой посадки в Медельине?",
        a: "Набор покрывает ваши первые 7 дней: частный трансфер на внедорожнике из аэропорта MDE, местную SIM-карту с настройкой данных, двухчасовую ориентацию по районам и подобранный список из 5 квартир с проверкой договоров аренды. Указанная цена фиксирована в долларах США и защищена эскроу.",
      },
    ],
  },
  "home-handyman": {
    en: [
      {
        q: "How much does a handyman cost in Medellín?",
        a: "Handyman services on ColomBase are listed in USD per job or per visit, with visits from USD 35. Each provider profile shows the starting price before you send a free request. After the provider confirms a quote, payment stays in escrow until you confirm the work is complete.",
      },
      {
        q: "Can I find an English-speaking handyman in Medellín?",
        a: "Filter the provider directory by language to see the languages each handyman works in. Each profile also lists the neighborhoods they serve; reviews are published only after a completed booking.",
      },
      {
        q: "What home repairs can I book in Medellín?",
        a: "Typical jobs include plumbing, electrical repairs, AC installation, TV mounting, furniture assembly and small apartment fixes. Describe the job in your request and the provider confirms timing before any payment is captured.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta un técnico de mantenimiento en Medellín?",
        a: "Los servicios de mantenimiento en ColomBase se publican en USD por trabajo o visita, desde USD 35. Cada perfil muestra el precio inicial antes de enviar una solicitud gratuita. Cuando el prestador confirma una cotización, el pago queda en escrow hasta que confirmes que el trabajo terminó.",
      },
      {
        q: "¿Puedo encontrar un técnico que hable inglés en Medellín?",
        a: "Filtra el directorio por idioma para ver los idiomas de cada técnico. Cada perfil también indica los barrios que atiende; las reseñas se publican solo tras una reserva completada.",
      },
      {
        q: "¿Qué reparaciones puedo reservar en Medellín?",
        a: "Trabajos habituales: plomería, electricidad, instalación de aire acondicionado, montaje de TV, armado de muebles y arreglos menores. Describe el trabajo en tu solicitud y el prestador confirma el horario antes de capturar cualquier pago.",
      },
    ],
    he: [
      {
        q: "כמה עולה הנדימן במדיין?",
        a: "שירותי הנדימן ב-ColomBase מפורסמים בדולר לפי עבודה או ביקור, החל מ-35 דולר. כל פרופיל מציג את מחיר הפתיחה לפני שליחת בקשה חינם. לאחר שבעל המקצוע מאשר הצעת מחיר, התשלום נשמר ב-Escrow עד לאישור סיום העבודה.",
      },
      {
        q: "אפשר למצוא הנדימן דובר אנגלית במדיין?",
        a: "אפשר לסנן את המדריך לפי שפה כדי לראות באילו שפות עובד כל הנדימן. כל פרופיל מציין גם את השכונות שבהן הוא עובד; ביקורות מתפרסמות רק לאחר הזמנה שהושלמה.",
      },
      {
        q: "אילו תיקוני בית אפשר להזמין במדיין?",
        a: "עבודות נפוצות כוללות אינסטלציה, חשמל, התקנת מיזוג, תליית טלוויזיה, הרכבת רהיטים ותיקונים קטנים בדירה. מתארים את העבודה בבקשה ובעל המקצוע מאשר מועד לפני חיוב.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит мастер по ремонту в Медельине?",
        a: "Услуги мастеров на ColomBase указаны в долларах США за работу или за визит, визиты — от 35 долларов США. В каждом профиле исполнителя стартовая цена видна до отправки бесплатного запроса. После подтверждения расчёта исполнителем платёж остаётся в эскроу, пока вы не подтвердите завершение работы.",
      },
      {
        q: "Можно ли найти англоговорящего мастера в Медельине?",
        a: "Отфильтруйте каталог исполнителей по языку, чтобы увидеть языки каждого мастера. В каждом профиле также указаны районы обслуживания; отзывы публикуются только после завершённого бронирования.",
      },
      {
        q: "Какие домашние ремонтные работы можно заказать в Медельине?",
        a: "Типичные работы: сантехника, ремонт электрики, установка кондиционеров, крепление телевизоров, сборка мебели и мелкий ремонт квартир. Опишите задачу в запросе, и исполнитель подтвердит сроки до списания любого платежа.",
      },
    ],
  },
  "spanish-tutors": {
    en: [
      {
        q: "How much do Spanish classes cost in Medellín?",
        a: "Spanish schools and tutors on ColomBase list starting prices in USD on each profile: group immersion weeks start at USD 180 and private coaching packs start at USD 150. Send a free request to confirm the final price, and payment stays in escrow until you confirm the classes are complete.",
      },
      {
        q: "Can I study Spanish on a student visa in Medellín?",
        a: "Yes. Some Spanish schools on ColomBase are licensed ETDH schools and can support a Colombian student visa with enrollment documents. Ask the school in your booking request how long the course must be and which documents they provide.",
      },
      {
        q: "Are Spanish classes taught in English or only in Spanish?",
        a: "Teachers are native Spanish speakers, and many schools work in English to explain grammar and logistics. Each provider profile lists the languages the school works in, the neighborhood and reviews from completed bookings.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuestan las clases de español en Medellín?",
        a: "Las escuelas y profesores de español en ColomBase publican precios iniciales en USD en cada perfil: las semanas de inmersión grupal parten de USD 180 y los paquetes de clase privada parten de USD 150. Envía una solicitud gratuita para confirmar el precio final y el pago queda en escrow hasta que confirmes que las clases terminaron.",
      },
      {
        q: "¿Puedo estudiar español con visa de estudiante en Medellín?",
        a: "Sí. Algunas escuelas de español de ColomBase tienen licencia ETDH y pueden apoyar una visa de estudiante colombiana con la carta de admisión. Pregunta en tu solicitud cuánto dura el curso y qué documentos emite la escuela.",
      },
      {
        q: "¿Las clases son en inglés o solo en español?",
        a: "Los profesores son nativos de español y muchas escuelas atienden en inglés para explicar gramática y logística. Cada perfil indica los idiomas de la escuela, su barrio y reseñas de reservas completadas.",
      },
    ],
    he: [
      {
        q: "כמה עולים שיעורי ספרדית במדיין?",
        a: "בתי ספר ומורים לספרדית ב-ColomBase מפרסמים מחיר פתיחה בדולר בכל פרופיל: שבוע מרוכז בקבוצה מתחיל ב-180 דולר וחבילת שיעורים פרטיים מתחילה ב-150 דולר. אפשר לשלוח בקשה חינם כדי לאשר את המחיר הסופי, והתשלום נשמר ב-Escrow עד לאישור סיום השיעורים.",
      },
      {
        q: "אפשר ללמוד ספרדית עם ויזת סטודנט במדיין?",
        a: "כן. חלק מבתי הספר לספרדית ב-ColomBase הם בתי ספר מוסמכים (ETDH) ותומכים בויזת סטודנט קולומביאנית עם אישור לימודים. כדאי לשאול בבקשה כמה זמן נמשך הקורס ואילו מסמכים בית הספר מספק.",
      },
      {
        q: "האם השיעורים באנגלית או רק בספרדית?",
        a: "המורים דוברי ספרדית כשפת אם, ובתי ספר רבים עובדים באנגלית כדי להסביר דקדוק ולוגיסטיקה. כל פרופיל מציין את שפות בית הספר, את השכונה וביקורות מהזמנות שהושלמו.",
      },
    ],
    ru: [
      {
        q: "Сколько стоят занятия испанским в Медельине?",
        a: "Школы испанского и преподаватели на ColomBase указывают стартовые цены в долларах США в каждом профиле: недели группового погружения начинаются от 180 долларов США, а пакеты частных занятий — от 150 долларов США. Отправьте бесплатный запрос, чтобы подтвердить итоговую цену, а платёж остаётся в эскроу, пока вы не подтвердите завершение занятий.",
      },
      {
        q: "Можно ли учить испанский в Медельине по студенческой визе?",
        a: "Да. Некоторые школы испанского на ColomBase являются лицензированными школами ETDH и могут поддержать колумбийскую студенческую визу документами о зачислении. Спросите школу в запросе на бронирование, какой длительности должен быть курс и какие документы они предоставляют.",
      },
      {
        q: "Занятия испанским ведутся на английском или только на испанском?",
        a: "Преподаватели — носители испанского языка, и многие школы используют английский для объяснения грамматики и организационных вопросов. В каждом профиле исполнителя указаны языки, на которых работает школа, район и отзывы о завершённых бронированиях.",
      },
    ],
  },
  "certified-translation": {
    en: [
      {
        q: "How much does a certified Spanish translation cost in Medellín?",
        a: "Sworn official translations on ColomBase start at USD 35 per page, with typical delivery in 24 to 48 hours. Each provider profile shows the price per page in USD before you book, and payment stays in escrow until the translation is delivered.",
      },
      {
        q: "Which translations are accepted by Colombian Cancillería and notaries?",
        a: "Cancillería, notaries and banks accept sworn translations signed and stamped by an official translator. Providers on ColomBase deliver stamped translations for visas, apostilles, bank letters and legal documents, and you can ask in the booking thread which format you need.",
      },
      {
        q: "Can you translate Hebrew or other languages into Spanish?",
        a: "Some providers on ColomBase cover Hebrew in addition to English and Spanish, and one agency covers 25+ languages. Filter the provider directory by language to see who works with your documents.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta una traducción oficial en Medellín?",
        a: "Las traducciones oficiales en ColomBase parten de USD 35 por página y suelen entregarse en 24 a 48 horas. Cada perfil muestra el precio por página en USD antes de reservar y el pago queda en escrow hasta que se entrega la traducción.",
      },
      {
        q: "¿Qué traducciones aceptan la Cancillería y las notarías colombianas?",
        a: "La Cancillería, las notarías y los bancos aceptan traducciones firmadas y selladas por un traductor oficial. Los prestadores de ColomBase entregan traducciones selladas para visas, apostillas, cartas bancarias y documentos legales; puedes preguntar en el hilo de la reserva qué formato necesitas.",
      },
      {
        q: "¿Traducen hebreo u otros idiomas al español?",
        a: "Algunos prestadores de ColomBase cubren hebreo además de inglés y español, y una agencia cubre más de 25 idiomas. Filtra el directorio por idioma para ver quién trabaja con tus documentos.",
      },
    ],
    he: [
      {
        q: "כמה עולה תרגום מוסמך בספרדית במדיין?",
        a: "תרגומים נוטריוניים מוסמכים ב-ColomBase מתחילים ב-35 דולר לעמוד, עם אספקה אופיינית תוך 24–48 שעות. כל פרופיל מציג את המחיר לעמוד בדולר לפני ההזמנה, והתשלום נשמר ב-Escrow עד למסירת התרגום.",
      },
      {
        q: "אילו תרגומים מתקבלים ב-Cancillería ובנוטריונים בקולומביה?",
        a: "Cancillería, נוטריונים ובנקים מקבלים תרגומים חתומים ומוחתמים על ידי מתרגם רשמי. בעלי המקצוע ב-ColomBase מספקים תרגומים מוחתמים לויזות, אפוסטילות, מכתבי בנק ומסמכים משפטיים, ואפשר לשאול בשיחת ההזמנה איזה פורמט נדרש.",
      },
      {
        q: "מתרגמים מעברית או משפות אחרות לספרדית?",
        a: "חלק מבעלי המקצוע ב-ColomBase מכסים עברית בנוסף לאנגלית וספרדית, וסוכנות אחת מכסה יותר מ-25 שפות. אפשר לסנן את המדריך לפי שפה כדי לראות מי עובד עם המסמכים שלכם.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит заверенный перевод на испанский в Медельине?",
        a: "Присяжные официальные переводы на ColomBase начинаются от 35 долларов США за страницу, типичный срок — от 24 до 48 часов. В каждом профиле исполнителя цена за страницу в долларах США видна до бронирования, а платёж остаётся в эскроу до передачи перевода.",
      },
      {
        q: "Какие переводы принимают Cancillería и нотариусы Колумбии?",
        a: "Cancillería, нотариусы и банки принимают присяжные переводы, подписанные и заверенные печатью официального переводчика. Исполнители на ColomBase доставляют заверенные переводы для виз, апостилей, банковских писем и юридических документов, а в переписке по бронированию можно уточнить нужный формат.",
      },
      {
        q: "Можно ли перевести с иврита или других языков на испанский?",
        a: "Некоторые исполнители на ColomBase работают с ивритом в дополнение к английскому и испанскому, а одно агентство охватывает более 25 языков. Отфильтруйте каталог исполнителей по языку, чтобы увидеть, кто работает с вашими документами.",
      },
    ],
  },
  "airport-drivers": {
    en: [
      {
        q: "How much is a private airport transfer from Medellín (MDE)?",
        a: "Private transfers from José María Córdova (MDE) airport start at USD 38 and take about 45 to 60 minutes to El Poblado, Laureles or Envigado. Each provider lists a starting price in USD before you book. Send your route and pickup time in a free request to confirm the quote, and payment stays in escrow until the ride is complete.",
      },
      {
        q: "Do drivers meet me at arrivals and track my flight?",
        a: "Yes. Providers such as Safe Transfers Colombia offer arrivals-hall meet and greet at MDE, flight tracking and 24/7 service. Confirm your flight number and pickup time in the booking thread before you pay, and the driver adjusts for delays.",
      },
      {
        q: "Can I book a private driver for Guatapé or a full day?",
        a: "Yes. Some providers offer hourly bilingual drivers and private day trips to Guatapé, Jardín and other Antioquia destinations. Send your route and number of passengers in the request to get a fixed USD quote.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta un traslado privado desde el aeropuerto de Medellín (MDE)?",
        a: "Los traslados privados desde el aeropuerto José María Córdova (MDE) parten de USD 38 y tardan entre 45 y 60 minutos hasta El Poblado, Laureles o Envigado. Cada prestador muestra un precio inicial en USD antes de reservar. Envía tu ruta y hora de recogida en una solicitud gratuita para confirmar la cotización, y el pago queda en escrow hasta terminar el viaje.",
      },
      {
        q: "¿El conductor me espera en llegadas y monitorea mi vuelo?",
        a: "Sí. Prestadores como Safe Transfers Colombia ofrecen recibida en la sala de llegadas de MDE, seguimiento del vuelo y servicio 24/7. Confirma tu número de vuelo y la hora de recogida en el hilo de la reserva antes de pagar; el conductor ajusta por retrasos.",
      },
      {
        q: "¿Puedo reservar un conductor privado para Guatapé o un día completo?",
        a: "Sí. Algunos prestadores ofrecen conductor bilingüe por horas y viajes privados de un día a Guatapé, Jardín y otros destinos de Antioquia. Envía tu ruta y número de pasajeros en la solicitud para recibir una cotización fija en USD.",
      },
    ],
    he: [
      {
        q: "כמה עולה הסעה פרטית משדה התעופה של מדיין (MDE)?",
        a: "הסעות פרטיות משדה התעופה חוסה מריה קורדובה (MDE) מתחילות ב-38 דולר ואורכות כ-45 עד 60 דקות לאל פובלאדו, לאורלס או אנויגאדו. כל בעל מקצוע מציג מחיר פתיחה בדולר לפני ההזמנה. אפשר לשלוח מסלול ושעת איסוף בבקשה חינם כדי לאשר הצעת מחיר, והתשלום נשמר ב-Escrow עד לסיום הנסיעה.",
      },
      {
        q: "האם הנהג מחכה באולם ההגעות ועוקב אחר הטיסה?",
        a: "כן. ספקים כמו Safe Transfers Colombia מציעים פגישה באולם ההגעות ב-MDE, מעקב טיסה ושירות 24/7. כדאי לאשר את מספר הטיסה ושעת האיסוף בשיחת ההזמנה לפני התשלום; הנהג מתאים את עצמו לעיכובים.",
      },
      {
        q: "אפשר להזמין נהג פרטי לגואטפה או ליום שלם?",
        a: "כן. חלק מבעלי המקצוע מציעים נהג דו-לשוני לפי שעה וטיולים פרטיים ליום שלם לגואטפה, חרדין ויעדים אחרים באנטיוקיה. שלחו את המסלול ומספר הנוסעים בבקשה כדי לקבל הצעת מחיר קבועה בדולר.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит частный трансфер из аэропорта Медельина (MDE)?",
        a: "Частные трансферы из аэропорта Хосе Мария Кордова (MDE) начинаются от 38 долларов США и занимают около 45–60 минут до Эль-Побладо, Лаурелеса или Энвигадо. Каждый исполнитель указывает стартовую цену в долларах США до бронирования. Отправьте маршрут и время встречи в бесплатном запросе, чтобы подтвердить расчёт, а платёж остаётся в эскроу до завершения поездки.",
      },
      {
        q: "Встречают ли водители в зале прилёта и отслеживают ли рейс?",
        a: "Да. Такие исполнители, как Safe Transfers Colombia, предлагают встречу в зале прилёта в MDE, отслеживание рейса и круглосуточное обслуживание. Подтвердите номер рейса и время встречи в переписке по бронированию до оплаты, и водитель подстроится под задержки.",
      },
      {
        q: "Можно ли заказать частного водителя в Гуатапе или на весь день?",
        a: "Да. Некоторые исполнители предлагают двуязычных водителей по часам и частные однодневные поездки в Гуатапе, Хардин и другие места Антьокии. Отправьте маршрут и число пассажиров в запросе, чтобы получить фиксированный расчёт в долларах США.",
      },
    ],
  },
  "health-dental": {
    en: [
      {
        q: "How much does a dental checkup and cleaning cost in Medellín?",
        a: "An English-speaking dental checkup with X-ray and ultrasonic cleaning starts at USD 65 on ColomBase, and a specialist evaluation with cleaning starts at USD 70. Each clinic lists its price in USD on the profile. Send a free request to confirm the quote, and payment stays in escrow until the appointment is delivered.",
      },
      {
        q: "Do Medellín dentists and doctors speak English?",
        a: "The clinics on ColomBase list the languages they work in, and many dental and medical teams work in English and Spanish. Filter the provider directory by language and check reviews from completed bookings before you book.",
      },
      {
        q: "Can someone help me enroll in EPS health insurance as a foreigner?",
        a: "EPS enrollment help is listed in the Relocation & Apartments category on ColomBase, and health providers can help with private clinic navigation. Send a request with your visa type and needs so the provider can confirm the steps and price.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta un chequeo y limpieza dental en Medellín?",
        a: "Un chequeo dental con rayos X y limpieza ultrasónica en ColomBase parte de USD 65, y una valoración con especialista y limpieza parte de USD 70. Cada clínica publica su precio en USD en el perfil. Envía una solicitud gratuita para confirmar la cotización, y el pago queda en escrow hasta que se entrega la cita.",
      },
      {
        q: "¿Los dentistas y médicos de Medellín hablan inglés?",
        a: "Las clínicas de ColomBase indican los idiomas en que atienden, y muchos equipos dentales y médicos trabajan en inglés y español. Filtra el directorio por idioma y revisa reseñas de reservas completadas antes de reservar.",
      },
      {
        q: "¿Alguien me ayuda a afiliarme a una EPS siendo extranjero?",
        a: "La ayuda para afiliarte a una EPS está en la categoría de Reubicación y Apartamentos de ColomBase, y los prestadores de salud ayudan con la navegación de clínicas privadas. Envía una solicitud con tu tipo de visa y tus necesidades para que el prestador confirme pasos y precio.",
      },
    ],
    he: [
      {
        q: "כמה עולה בדיקת שיניים וניקוי במדיין?",
        a: "בדיקת שיניים עם צילום רנטגן וניקוי אולטרסוני אצל רופא דובר אנגלית ב-ColomBase מתחילה ב-65 דולר, והערכה אצל מומחה עם ניקוי מתחילה ב-70 דולר. כל מרפאה מפרסמת מחיר בדולר בפרופיל. אפשר לשלוח בקשה חינם כדי לאשר הצעת מחיר, והתשלום נשמר ב-Escrow עד למתן הטיפול.",
      },
      {
        q: "האם רופאי שיניים ורופאים במדיין מדברים אנגלית?",
        a: "המרפאות ב-ColomBase מפרטות באילו שפות הן עובדות, וצוותים רבים ברפואת שיניים וברפואה עובדים באנגלית ובספרדית. אפשר לסנן את המדריך לפי שפה ולבדוק ביקורות מהזמנות שהושלמו לפני ההזמנה.",
      },
      {
        q: "יש עזרה בהרשמה ל-EPS כזר?",
        a: "עזרה בהרשמה ל-EPS מופיעה בקטגוריית רילוקיישן ודירות ב-ColomBase, וספקי בריאות עוזרים בהתמצאות במרפאות פרטיות. שלחו בקשה עם סוג הוויזה והצרכים שלכם כדי שבעל המקצוע יאשר את השלבים והמחיר.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит осмотр и чистка зубов в Медельине?",
        a: "Осмотр у англоговорящего стоматолога с рентгеном и ультразвуковой чисткой начинается на ColomBase от 65 долларов США, а оценка специалиста с чисткой — от 70 долларов США. Каждая клиника указывает цену в долларах США в профиле. Отправьте бесплатный запрос, чтобы подтвердить расчёт, а платёж остаётся в эскроу до оказания услуги.",
      },
      {
        q: "Говорят ли стоматологи и врачи в Медельине по-английски?",
        a: "Клиники на ColomBase указывают языки, на которых работают, и многие стоматологические и медицинские команды работают на английском и испанском. Отфильтруйте каталог исполнителей по языку и проверьте отзывы о завершённых бронированиях перед заказом.",
      },
      {
        q: "Может ли кто-то помочь иностранцу оформить медицинскую страховку EPS?",
        a: "Помощь с оформлением EPS представлена в категории «Релокация и жильё» на ColomBase, а медицинские исполнители могут помочь с навигацией по частным клиникам. Отправьте запрос с типом вашей визы и потребностями, чтобы исполнитель подтвердил шаги и цену.",
      },
    ],
  },
  "cleaning-housekeeping": {
    en: [
      {
        q: "How much does apartment cleaning cost in Medellín?",
        a: "A 4-hour standard apartment clean starts at USD 25 on ColomBase, and a move-in or deep clean starts at USD 55. Each provider lists prices in USD on the profile. Send a free request to confirm the quote, and payment stays in escrow until you confirm the cleaning is complete.",
      },
      {
        q: "Can I book a regular weekly cleaner in El Poblado or Laureles?",
        a: "Yes. Cleaning providers on ColomBase cover El Poblado, Laureles, Envigado and Belén, and you can ask for a weekly, biweekly or one-time visit in your booking request. Confirm the hours and supplies in the booking thread before the visit.",
      },
      {
        q: "What is included in a move-in deep clean?",
        a: "A move-in or deep clean covers full sanitization of a furnished rental or new apartment: kitchen, bathrooms, floors, windows and bedrooms, usually over 6 to 8 hours. Describe the apartment size and any special items in your request so the provider confirms the exact price.",
      },
    ],
    es: [
      {
        q: "¿Cuánto cuesta la limpieza de apartamento en Medellín?",
        a: "Una limpieza estándar de 4 horas en ColomBase parte de USD 25 y una limpieza de mudanza o profunda parte de USD 55. Cada prestador publica precios en USD en su perfil. Envía una solicitud gratuita para confirmar la cotización y el pago queda en escrow hasta que confirmes que la limpieza terminó.",
      },
      {
        q: "¿Puedo reservar una limpieza semanal en El Poblado o Laureles?",
        a: "Sí. Los prestadores de limpieza de ColomBase cubren El Poblado, Laureles, Envigado y Belén, y puedes pedir servicio semanal, quincenal o único en tu solicitud de reserva. Confirma las horas y los insumos en el hilo de la reserva antes de la visita.",
      },
      {
        q: "¿Qué incluye una limpieza profunda de mudanza?",
        a: "La limpieza de mudanza o profunda incluye sanitización completa de un apartamento amoblado o nuevo: cocina, baños, pisos, ventanas y habitaciones, normalmente en 6 a 8 horas. Describe el tamaño del apartamento y elementos especiales en la solicitud para que el prestador confirme el precio exacto.",
      },
    ],
    he: [
      {
        q: "כמה עולה ניקיון דירה במדיין?",
        a: "ניקיון דירה סטנדרטי לארבע שעות ב-ColomBase מתחיל ב-25 דולר, וניקיון כניסה או ניקיון עמוק מתחיל ב-55 דולר. כל בעל מקצוע מפרסם מחיר בדולר בפרופיל. אפשר לשלוח בקשה חינם כדי לאשר הצעת מחיר, והתשלום נשמר ב-Escrow עד לאישור סיום הניקיון.",
      },
      {
        q: "אפשר להזמין מנקה קבועה שבועית באל פובלאדו או לאורלס?",
        a: "כן. ספקי הניקיון ב-ColomBase מכסים את אל פובלאדו, לאורלס, אנויגאדו ובלן, ואפשר לבקש ביקור שבועי, דו-שבועי או חד-פעמי בבקשת ההזמנה. כדאי לאשר את מספר השעות וחומרי הניקוי בשיחת ההזמנה לפני הביקור.",
      },
      {
        q: "מה כולל ניקיון עמוק לפני כניסה לדירה?",
        a: "ניקיון כניסה או ניקיון עמוק כולל חיטוי מלא של דירה מרוהטת או דירה חדשה: מטבח, חדרי אמבטיה, רצפות, חלונות וחדרי שינה, בדרך כלל 6 עד 8 שעות. כדאי לתאר את גודל הדירה ופריטים מיוחדים בבקשה כדי שבעל המקצוע יאשר את המחיר המדויק.",
      },
    ],
    ru: [
      {
        q: "Сколько стоит уборка квартиры в Медельине?",
        a: "Стандартная уборка квартиры за 4 часа начинается на ColomBase от 25 долларов США, а уборка при заселении или генеральная уборка — от 55 долларов США. Каждый исполнитель указывает цены в долларах США в профиле. Отправьте бесплатный запрос, чтобы подтвердить расчёт, а платёж остаётся в эскроу, пока вы не подтвердите завершение уборки.",
      },
      {
        q: "Можно ли заказать регулярную еженедельную уборку в Эль-Побладо или Лаурелесе?",
        a: "Да. Исполнители по уборке на ColomBase охватывают Эль-Побладо, Лаурелес, Энвигадо и Белен, и в запросе на бронирование можно попросить еженедельный, двухнедельный или разовый визит. Подтвердите часы и расходные материалы в переписке по бронированию до визита.",
      },
      {
        q: "Что входит в генеральную уборку при заселении?",
        a: "Уборка при заселении или генеральная уборка охватывает полную санитарную обработку меблированной съёмной или новой квартиры: кухню, ванные комнаты, полы, окна и спальни, обычно за 6–8 часов. Опишите размер квартиры и особые предметы в запросе, чтобы исполнитель подтвердил точную цену.",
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
  ru: [
    {
      q: "Что входит в пакеты релокации ColomBase?",
      a: "ColomBase предлагает три пакета по фиксированной цене: обустройство квартиры для удалённой работы (179 долларов США), стартовый набор мягкой посадки в Медельине (349 долларов США) и «Виза цифрового кочевника + Relocation Pro» (790 долларов США). В каждом пакете на этой странице перечислены все включённые позиции, а ведёт их команда ColomBase в Медельине.",
    },
    {
      q: "Как я плачу за пакет и когда освобождаются деньги?",
      a: "Вы подтверждаете запрос на пакет, затем платите в долларах США с защитой эскроу. ColomBase удерживает платёж, пока вы не подтвердите завершение. Если вы не подтвердите и не откроете спор, средства автоматически освобождаются через 14 дней после запланированной даты оказания услуги.",
    },
    {
      q: "Можно ли отменить пакет до его выполнения?",
      a: "Вы можете открыть спор или отменить до освобождения эскроу, и команда ColomBase изучит переписку по бронированию и выполненные позиции для полного или частичного возврата. На израильских потребителей также распространяются установленные законом права на отмену согласно условиям.",
    },
    {
      q: "Что, если я ещё не выбрал дату прибытия?",
      a: "Вы можете забронировать сейчас и оставить предпочитаемую дату пустой или приблизительной; консьерж свяжется с вами в переписке по бронированию, чтобы зафиксировать дату прибытия, встречу в аэропорту и предпочтения по району до начала работы.",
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
        a: `ColomBase lista ${count} prestadores verificados de ${name} en Medellín con precios en USD en cada perfil. La comisión del 12% se muestra antes de confirmar y el pago queda en escrow hasta que confirmes que el trabajo terminó.`,
      },
      {
        q: `¿Cómo se verifican los prestadores de ${name} en Medellín?`,
        a: `Cada prestador entrega su cédula colombiana, la tarjeta profesional que exige su actividad y referencias locales; el equipo de ColomBase los revisa manualmente en un plazo de 48 horas. Las reseñas solo se publican tras una reserva completada y puedes filtrar por idioma (inglés, español, hebreo, ruso) y barrio.`,
      },
    ];
  }
  if (locale === "he") {
    return [
      {
        q: `כמה עולים שירותי ${name} במדיין?`,
        a: `ב-ColomBase מפורסמים ${count} בעלי מקצוע מאומתים בתחום ${name} במדיין, עם מחיר בדולר בכל פרופיל. עמלת הפלטפורמה (12%) מוצגת לפני האישור, והתשלום נשמר ב-Escrow עד לאישור סיום העבודה.`,
      },
      {
        q: `איך בעלי המקצוע בתחום ${name} במדיין עוברים אימות?`,
        a: `כל בעל מקצוע מגיש תעודה קולומביאנית, רישיון מקצועי אם התחום מחייב אותו והמלצות מקומיות; הצוות של ColomBase בודק את המסמכים ידנית בתוך 48 שעות. ביקורות מתפרסמות רק לאחר הזמנה שהושלמה, ואפשר לסנן לפי שפה (עברית, אנגלית, ספרדית ורוסית) ולפי שכונה.`,
      },
    ];
  }
  if (locale === "ru") {
    return [
      {
        q: `Сколько стоят услуги «${name}» в Медельине?`,
        a: `На ColomBase представлены ${count} проверенных исполнителей в категории «${name}» в Медельине, с ценами в долларах США в каждом профиле. Комиссия платформы 12% показывается до подтверждения, а платёж остаётся в эскроу, пока вы не подтвердите завершение работы.`,
      },
      {
        q: `Как проверяются исполнители категории «${name}» в Медельине?`,
        a: `Каждый исполнитель предоставляет колумбийское удостоверение личности, профессиональную лицензию, если она требуется в его сфере, и местные рекомендации; команда ColomBase проверяет их вручную в течение 48 часов. Отзывы публикуются только после завершённого бронирования, а фильтровать можно по языку (английский, испанский, иврит, русский) и району.`,
      },
    ];
  }
  return [
    {
      q: `How much do ${name} services cost in Medellín?`,
      a: `ColomBase lists ${count} verified ${name} providers in Medellín with prices in USD on each profile. The 12% platform fee is shown before you confirm, and payment stays in escrow until you confirm the job is complete.`,
    },
    {
      q: `How are ${name} providers in Medellín verified?`,
      a: `Every provider submits a Colombian ID, the professional licence required by the trade and local references; the ColomBase team reviews them manually within 48 hours. Reviews can only be published after a completed booking, and you can filter by language (English, Spanish, Hebrew, Russian) and neighborhood.`,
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
  if (locale === "ru") return `${categoryName} в Медельине`;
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
  if (locale === "ru") {
    return `${providerCount} проверенных исполнителей в категории «${categoryName}» работают в Медельине — в районах Эль-Побладо, Лаурелес, Энвигадо, Белен, Сабанета и Сентро. Цены публикуются в долларах США, бронирования защищены эскроу, а каждый отзыв появляется только после завершённого бронирования.`;
  }
  return `${providerCount} verified ${categoryName.toLowerCase()} providers work in Medellín across El Poblado, Laureles, Envigado, Belén, Sabaneta and Centro. Prices are published in USD, bookings are escrow-protected, and every review comes from a completed booking.`;
}
