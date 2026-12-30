-- CreateTable village_media for craft village images and YouTube/Cloudinary videos
CREATE TABLE IF NOT EXISTS "village_media" (
    "id" UUID NOT NULL,
    "village_id" UUID NOT NULL,
    "media_type" "MediaType" NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'overview',
    "title" TEXT,
    "caption" TEXT,
    "url" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "platform" TEXT,
    "duration" TEXT,
    "source_name" TEXT,
    "license_credit" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "village_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "village_media_village_id_media_type_url_key"
ON "village_media"("village_id", "media_type", "url");

CREATE INDEX IF NOT EXISTS "village_media_village_id_idx" ON "village_media"("village_id");
CREATE INDEX IF NOT EXISTS "village_media_media_type_idx" ON "village_media"("media_type");
CREATE INDEX IF NOT EXISTS "village_media_category_idx" ON "village_media"("category");
CREATE INDEX IF NOT EXISTS "village_media_is_active_idx" ON "village_media"("is_active");

-- AddForeignKey
ALTER TABLE "village_media"
ADD CONSTRAINT "village_media_village_id_fkey"
FOREIGN KEY ("village_id") REFERENCES "craft_villages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
