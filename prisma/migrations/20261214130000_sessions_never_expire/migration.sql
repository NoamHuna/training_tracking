-- A session now lasts until the coach taps "יציאה" (or is removed), so it has no expiry.
ALTER TABLE "Session" DROP COLUMN "expiresAt";
