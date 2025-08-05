-- DropForeignKey
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_moderator_id_fkey";

-- AlterTable
ALTER TABLE "reviews" ALTER COLUMN "moderator_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
