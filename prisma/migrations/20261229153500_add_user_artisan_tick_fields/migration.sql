-- AlterTable
ALTER TABLE "users"
ADD COLUMN "is_verified_artisan" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "artisan_tick_status" "VerificationStatus",
ADD COLUMN "artisan_verified_at" TIMESTAMP(3);

-- Backfill existing artisan verification state from artisan_profiles / role
UPDATE "users" u
SET
  "artisan_tick_status" = ap."verification_status",
  "is_verified_artisan" = (ap."verification_status" = 'APPROVED' OR u."role" = 'ARTISAN'),
  "artisan_verified_at" = ap."verified_at"
FROM "artisan_profiles" ap
WHERE ap."user_id" = u."id";

UPDATE "users"
SET
  "is_verified_artisan" = true,
  "artisan_tick_status" = COALESCE("artisan_tick_status", 'APPROVED')
WHERE "role" = 'ARTISAN';

-- CreateIndex
CREATE INDEX "users_is_verified_artisan_idx" ON "users"("is_verified_artisan");

-- CreateIndex
CREATE INDEX "users_artisan_tick_status_idx" ON "users"("artisan_tick_status");
