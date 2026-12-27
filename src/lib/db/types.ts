export type UserRole = "customer" | "provider" | "admin";
export type ProviderStatus = "pending" | "approved" | "suspended";
export type BookingStatus =
  | "requested"
  | "quoted"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "disputed"
  | "cancelled";
export type EscrowStatus = "unpaid" | "held" | "released" | "refunded";

export interface ProfileRow {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  full_name: string;
  preferred_language: "en" | "es" | "he" | "ru";
  phone: string | null;
  email_verified: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CityRow {
  id: string;
  slug: string;
  name: string;
  country: string;
  active: number;
}

export interface NeighborhoodRow {
  id: string;
  city_id: string;
  slug: string;
  name: string;
}

export interface CategoryRow {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  name_he: string;
  name_ru: string;
  description_en: string;
  description_es: string;
  description_he: string;
  description_ru: string;
  icon: string;
  sort_order: number;
  active: number;
}

export interface ProviderRow {
  id: string;
  user_id: string;
  slug: string;
  display_name: string;
  headline: string;
  bio: string;
  city_id: string;
  neighborhood_id: string;
  category_id: string;
  languages_json: string;
  status: ProviderStatus;
  verified_badge: number;
  response_time_hours: number;
  starting_price_cents: number;
  rating_avg: number;
  review_count: number;
  availability_note: string;
  available: number;
  whatsapp_phone: string | null;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderWithJoins extends ProviderRow {
  category_slug: string;
  category_name_en: string;
  category_name_es: string;
  category_name_he: string;
  category_name_ru: string;
  city_name: string;
  city_slug: string;
  neighborhood_name: string;
  neighborhood_slug: string;
  languages: string[];
}

export interface ServiceRow {
  id: string;
  provider_id: string;
  title: string;
  description: string;
  price_cents: number;
  duration_label: string;
  pricing_type: "fixed" | "quote";
  active: number;
  created_at: string;
}

export interface BundleRow {
  id: string;
  slug: string;
  title_en: string;
  title_es: string;
  title_he: string;
  title_ru: string;
  description_en: string;
  description_es: string;
  description_he: string;
  description_ru: string;
  city_id: string;
  price_cents: number;
  active: number;
  featured: number;
  created_at: string;
}

export interface BundleItemRow {
  id: string;
  bundle_id: string;
  label_en: string;
  label_es: string;
  label_he: string;
  label_ru: string;
  sort_order: number;
}

export interface BundleWithItems extends BundleRow {
  items: BundleItemRow[];
}

export interface BookingRow {
  id: string;
  customer_id: string;
  provider_id: string | null;
  service_id: string | null;
  bundle_id: string | null;
  booking_type: "booking" | "quote" | "bundle";
  title: string;
  notes: string;
  preferred_date: string | null;
  amount_cents: number;
  commission_rate_bps: number;
  platform_fee_cents: number;
  provider_payout_cents: number;
  status: BookingStatus;
  escrow_status: EscrowStatus;
  auto_release_at: string | null;
  completed_at: string | null;
  paypal_order_id: string | null;
  paypal_capture_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  booking_id: string;
  sender_id: string;
  sender_name?: string;
  sender_role?: UserRole;
  body: string;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  booking_id: string;
  customer_id: string;
  customer_name?: string;
  provider_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ProviderDocumentRow {
  id: string;
  provider_id: string;
  doc_type: "cedula" | "license" | "reference" | "other";
  file_name: string;
  mime_type: string;
  size_bytes: number;
  data_base64: string;
  status: "pending" | "verified" | "rejected";
  uploaded_at: string;
}

export type NotificationQueueStatus = "dry_run" | "queued" | "sent" | "failed";

export interface NotificationQueueRow {
  id: string;
  booking_id: string;
  channel: "email" | "whatsapp";
  recipient_role: "provider" | "customer" | "admin";
  recipient_email: string | null;
  template_key: string;
  subject: string;
  body: string;
  status: NotificationQueueStatus;
  created_at: string;
  booking_title?: string | null;
  booking_status?: string | null;
  booking_escrow_status?: string | null;
}

export interface LeadInquiryRow {
  id: string;
  full_name: string;
  email: string;
  whatsapp_phone: string | null;
  provider_id: string | null;
  provider_name?: string | null;
  service_id: string | null;
  bundle_id: string | null;
  inquiry_type: "quote" | "booking" | "bundle";
  title: string;
  notes: string;
  preferred_date: string | null;
  locale: string;
  status: "new" | "contacted" | "quoted" | "converted" | "closed";
  created_at: string;
}



// Enqueue-only row shape (migration 0004 on remote D1).
export interface EnqueueQueueRow {
  id: string;
  channel: "email" | "whatsapp";
  recipient: string;
  reply_to: string | null;
  subject: string;
  body_html: string;
  entity_type: string;
  entity_id: string | null;
  status: "queued" | "dry_run" | "sent" | "failed" | "skipped";
  attempts: number;
  last_error: string | null;
  created_at: string;
  processed_at: string | null;
}
