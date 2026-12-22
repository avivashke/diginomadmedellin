-- Migration 0006: save PayPal order and capture ids on bookings.
-- QuietFold pattern: the order id is saved when the order is created, so the
-- return callback can check that the returned order belongs to the booking.
-- The capture id is saved when the capture succeeds.
ALTER TABLE bookings ADD COLUMN paypal_order_id TEXT;
ALTER TABLE bookings ADD COLUMN paypal_capture_id TEXT;
