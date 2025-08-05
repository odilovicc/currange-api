/*
  Warnings:

  - You are about to drop the column `is_read` on the `notifications` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "notifications" DROP COLUMN "is_read",
ADD COLUMN     "company_id" INTEGER,
ADD COLUMN     "send_to_mail" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "notifications_read" (
    "notification_id" INTEGER NOT NULL,
    "comapny_id" INTEGER NOT NULL,

    CONSTRAINT "notifications_read_pkey" PRIMARY KEY ("notification_id","comapny_id")
);

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications_read" ADD CONSTRAINT "notifications_read_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
