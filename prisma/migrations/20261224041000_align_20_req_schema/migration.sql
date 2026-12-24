-- AlterEnum
ALTER TYPE "PostStatus" ADD VALUE 'PRIVATE';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "phone_number" TEXT;

-- AlterTable
ALTER TABLE "artisan_profiles" ADD COLUMN     "craft_type_id" UUID;

-- AlterTable
ALTER TABLE "craft_villages" ADD COLUMN     "cover_image_url" TEXT,
ADD COLUMN     "history" TEXT,
ADD COLUMN     "is_verified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "comments_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "edited_at" TIMESTAMP(3),
ADD COLUMN     "is_edited" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "likes_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "post_evidences" ADD COLUMN     "artisan_interviewed" TEXT,
ADD COLUMN     "image_url" TEXT;

-- AlterTable
ALTER TABLE "comments" ADD COLUMN     "is_edited" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "chat_sessions" ADD COLUMN     "village_id" UUID;

-- CreateIndex
CREATE INDEX "artisan_profiles_craft_type_id_idx" ON "artisan_profiles"("craft_type_id");

-- CreateIndex
CREATE INDEX "craft_villages_is_verified_idx" ON "craft_villages"("is_verified");

-- CreateIndex
CREATE INDEX "posts_likes_count_idx" ON "posts"("likes_count");

-- CreateIndex
CREATE INDEX "posts_comments_count_idx" ON "posts"("comments_count");

-- CreateIndex
CREATE UNIQUE INDEX "reports_reporter_id_post_id_key" ON "reports"("reporter_id", "post_id");

-- CreateIndex
CREATE UNIQUE INDEX "reports_reporter_id_comment_id_key" ON "reports"("reporter_id", "comment_id");

-- CreateIndex
CREATE INDEX "chat_sessions_village_id_idx" ON "chat_sessions"("village_id");

-- AddForeignKey
ALTER TABLE "artisan_profiles" ADD CONSTRAINT "artisan_profiles_craft_type_id_fkey" FOREIGN KEY ("craft_type_id") REFERENCES "craft_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "craft_villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

