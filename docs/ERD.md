# Entity-Relationship Diagram (Cloudflare D1)

```mermaid
erDiagram
  profiles ||--o{ auth_tokens : "has"
  profiles ||--o| providers : "owns"
  profiles ||--o{ bookings : "books"
  profiles ||--o{ messages : "sends"
  profiles ||--o{ reviews : "writes"

  cities ||--o{ neighborhoods : "contains"
  cities ||--o{ providers : "hosts"
  cities ||--o{ bundles : "offers"

  neighborhoods ||--o{ providers : "located_in"
  categories ||--o{ providers : "classifies"

  providers ||--o{ provider_documents : "submits"
  providers ||--o{ services : "lists"
  providers ||--o{ bookings : "fulfills"
  providers ||--o{ reviews : "receives"
  providers ||--o{ payouts : "paid_via"

  bundles ||--o{ bundle_items : "includes"
  bundles ||--o{ bookings : "booked_as"
  services ||--o{ bookings : "booked_as"

  bookings ||--o{ messages : "thread"
  bookings ||--o| reviews : "reviewed_by"
  bookings ||--o{ payments : "funded_by"
  bookings ||--o{ payouts : "settles_to"
```

All tables live in Cloudflare D1 (`migrations/0001_init.sql`) with foreign keys and query indexes.
