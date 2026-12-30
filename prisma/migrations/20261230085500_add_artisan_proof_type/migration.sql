-- CreateEnum
CREATE TYPE "ArtisanProofType" AS ENUM ('WORKSHOP_PHOTO', 'CERTIFICATE', 'BUSINESS_LICENSE');

-- AlterTable
ALTER TABLE "artisan_profiles"
ADD COLUMN "proof_type" "ArtisanProofType" NOT NULL DEFAULT 'WORKSHOP_PHOTO';
