-- 0007: Multilingual completion — ES/HE/RU category descriptions, RU category
-- names, RU bundle titles/descriptions/item labels, and a social-proof honesty
-- fix (a seeded provider headline claimed a 5.0-star rating with zero reviews).

ALTER TABLE categories ADD COLUMN name_ru TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN description_es TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN description_he TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN description_ru TEXT NOT NULL DEFAULT '';
ALTER TABLE bundles ADD COLUMN title_ru TEXT NOT NULL DEFAULT '';
ALTER TABLE bundles ADD COLUMN description_ru TEXT NOT NULL DEFAULT '';
ALTER TABLE bundle_items ADD COLUMN label_ru TEXT NOT NULL DEFAULT '';

UPDATE categories SET name_ru = 'Иммиграция и визы', description_es = 'Visas de Nómada Digital (V), Visas de Migrante (M), Cédula de Extranjería y apostillas.', description_he = 'ויזות נוודים דיגיטליים (V), ויזות מהגר (M), תעודת זר (Cédula de Extranjería) ואפוסטיל.', description_ru = 'Визы цифрового кочевника (V), мигрантские визы (M), Cédula de Extranjería и апостили.' WHERE id = 'cat_visas';
UPDATE categories SET name_ru = 'Право и недвижимость', description_es = 'Revisión de contratos de arrendamiento, debida diligencia de propiedades, constitución de empresas (SAS) y contratos.', description_he = 'בדיקת חוזי שכירות, בדיקת נאותות לנכסים, הקמת חברות (SAS) וחוזים.', description_ru = 'Проверка договоров аренды, юридическая проверка недвижимости, регистрация компаний (SAS) и контракты.' WHERE id = 'cat_legal';
UPDATE categories SET name_ru = 'Бухгалтерия и налоги', description_es = 'Residencia fiscal colombiana (regla de los 183 días), declaraciones ante la DIAN y contadores bilingües.', description_he = 'תושבות מס קולומביאנית (כלל 183 הימים), דיווחים ל-DIAN ורואי חשבון דו־לשוניים.', description_ru = 'Налоговое резидентство Колумбии (правило 183 дней), отчётность в DIAN и двуязычные бухгалтеры.' WHERE id = 'cat_accounting';
UPDATE categories SET name_ru = 'Релокация и жильё', description_es = 'Búsqueda de apartamentos, negociación de contratos, SIM local, cuentas bancarias y afiliación a EPS.', description_he = 'חיפוש דירות, משא ומתן על חוזים, סים מקומי, חשבונות בנק והצטרפות לביטוח בריאות EPS.', description_ru = 'Поиск квартир, переговоры по аренде, местная SIM-карта, банковские счета и оформление медицинской страховки EPS.' WHERE id = 'cat_relocation';
UPDATE categories SET name_ru = 'Мастер на час и ремонт', description_es = 'Plomería, electricidad, instalación de aire acondicionado, montaje de TV y arreglos rápidos en apartamentos.', description_he = 'אינסטלציה, חשמל, התקנת מזגנים, תליית טלוויזיות ותיקונים מהירים בדירות.', description_ru = 'Сантехника, электрика, установка кондиционеров, монтаж телевизоров и быстрый ремонт квартир.' WHERE id = 'cat_handyman';
UPDATE categories SET name_ru = 'Школы и преподаватели испанского', description_es = 'Escuelas de inmersión en español, clases personalizadas de español paisa y programas de visa de estudiante.', description_he = 'בתי ספר לטבילה בספרדית, שיעורים פרטיים בספרדית מקומית ותוכניות לוויזת סטודנט.', description_ru = 'Школы испанского с погружением, индивидуальные занятия по местному испанскому и программы студенческих виз.' WHERE id = 'cat_spanish';
UPDATE categories SET name_ru = 'Официальный (присяжный) перевод', description_es = 'Traducciones oficiales juradas aceptadas por la Cancillería, notarías y bancos colombianos.', description_he = 'תרגומים רשמיים מוסמכים המתקבלים במשרד החוץ, אצל נוטריונים ובבנקים בקולומביה.', description_ru = 'Официальные присяжные переводы, принимаемые МИД Колумбии (Cancillería), нотариусами и колумбийскими банками.' WHERE id = 'cat_translation';
UPDATE categories SET name_ru = 'Трансферы из аэропорта и частные водители', description_es = 'Recogidas seguras en el aeropuerto MDE, excursiones a Guatapé y Jardín y conductores privados bilingües.', description_he = 'איסופים בטוחים משדה התעופה MDE, טיולי יום לגואטפה וחארדין ונהגים פרטיים דו־לשוניים.', description_ru = 'Безопасные трансферы из аэропорта MDE, однодневные поездки в Гуатапе и Хардин, двуязычные частные водители.' WHERE id = 'cat_drivers';
UPDATE categories SET name_ru = 'Медицина и стоматология', description_es = 'Médicos y odontólogos bilingües, ayuda con la afiliación a EPS y acompañamiento en clínicas privadas.', description_he = 'רופאים ורופאי שיניים דו־לשוניים, עזרה בהצטרפות ל-EPS וליווי במרפאות פרטיות.', description_ru = 'Двуязычные врачи и стоматологи, помощь с оформлением EPS и сопровождение в частных клиниках.' WHERE id = 'cat_health';
UPDATE categories SET name_ru = 'Уборка и ведение домашнего хозяйства', description_es = 'Limpieza semanal confiable de apartamentos, limpiezas profundas de ingreso y servicio de lavandería.', description_he = 'ניקיון שבועי אמין לדירות, ניקיון עמוק לפני כניסה ושירותי כביסה.', description_ru = 'Надёжная еженедельная уборка квартир, генеральная уборка при заселении и услуги прачечной.' WHERE id = 'cat_cleaning';

UPDATE bundles SET title_ru = 'Стартовый пакет «Мягкая посадка в Медельине»', description_ru = 'Всё необходимое в первые 7 дней: трансфер из аэропорта, местная SIM-карта, обзорный тур по районам и проверенный поиск квартиры.' WHERE id = 'bundle_soft_landing';
UPDATE bundles SET title_ru = 'Виза цифрового кочевника + релокация Pro', description_ru = 'Полное юридическое оформление визы цифрового кочевника на 2 года, присяжные переводы, сопровождение при получении Cédula и открытие банковского счёта.' WHERE id = 'bundle_nomad_visa';
UPDATE bundles SET title_ru = 'Подготовка квартиры для удалённой работы', description_ru = 'Превратим любую арендуемую квартиру в Медельине в продуктивный домашний офис за 48 часов: настройка оптоволоконного Wi-Fi, генеральная уборка и мелкий ремонт.' WHERE id = 'bundle_remote_office';

UPDATE bundle_items SET label_ru = 'Частный трансфер из аэропорта MDE на внедорожнике' WHERE id = 'bi_bundle_soft_landing_1';
UPDATE bundle_items SET label_ru = 'Местная SIM-карта Claro/Movistar и настройка интернета' WHERE id = 'bi_bundle_soft_landing_2';
UPDATE bundle_items SET label_ru = 'Подборка из 5 проверенных квартир и проверка договора аренды' WHERE id = 'bi_bundle_soft_landing_3';
UPDATE bundle_items SET label_ru = '2-часовой обзорный тур по районам (Побладо / Лаурелес)' WHERE id = 'bi_bundle_soft_landing_4';
UPDATE bundle_items SET label_ru = 'Полное юридическое сопровождение визы цифрового кочевника (V)' WHERE id = 'bi_bundle_nomad_visa_1';
UPDATE bundle_items SET label_ru = 'До 4 официальных присяжных переводов документов' WHERE id = 'bi_bundle_nomad_visa_2';
UPDATE bundle_items SET label_ru = 'Сопровождение при регистрации Cédula de Extranjería' WHERE id = 'bi_bundle_nomad_visa_3';
UPDATE bundle_items SET label_ru = 'Открытие счёта в колумбийском банке и консультация по налоговому резидентству' WHERE id = 'bi_bundle_nomad_visa_4';
UPDATE bundle_items SET label_ru = 'Диагностика и настройка оптоволоконного Wi-Fi и Mesh-сети' WHERE id = 'bi_bundle_remote_office_1';
UPDATE bundle_items SET label_ru = 'Генеральная уборка и дезинфекция квартиры перед заселением' WHERE id = 'bi_bundle_remote_office_2';
UPDATE bundle_items SET label_ru = '2-часовой визит мастера (мониторы, замки, освещение)' WHERE id = 'bi_bundle_remote_office_3';

UPDATE providers SET headline = REPLACE(headline, '5.0★ ', '') WHERE headline LIKE '5.0★%';
