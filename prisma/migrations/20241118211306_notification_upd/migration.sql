/*
  Warnings:

  - The primary key for the `notifications_read` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `comapny_id` on the `notifications_read` table. All the data in the column will be lost.
  - Added the required column `company_id` to the `notifications_read` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "notifications_read" DROP CONSTRAINT "notifications_read_pkey",
DROP COLUMN "comapny_id",
ADD COLUMN     "company_id" INTEGER NOT NULL,
ADD CONSTRAINT "notifications_read_pkey" PRIMARY KEY ("notification_id", "company_id");
