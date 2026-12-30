-- Convert all legacy ARTISAN users to MEMBER while preserving verified tick fields
UPDATE "users"
SET
  "role" = 'MEMBER',
  "is_verified_artisan" = true,
  "artisan_tick_status" = COALESCE("artisan_tick_status", 'APPROVED'),
  "artisan_verified_at" = COALESCE("artisan_verified_at", NOW())
WHERE "role"::text = 'ARTISAN';

-- Recreate UserRole enum with only MEMBER and ADMIN
CREATE TYPE "UserRole_new" AS ENUM ('MEMBER', 'ADMIN');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users"
  ALTER COLUMN "role" TYPE "UserRole_new"
  USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "UserRole_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'MEMBER';
