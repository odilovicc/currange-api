/*
  Warnings:

  - You are about to drop the column `commission_from` on the `deals` table. All the data in the column will be lost.
  - You are about to drop the column `commission_id` on the `deals` table. All the data in the column will be lost.
  - You are about to drop the column `commission_to` on the `deals` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "deals" DROP CONSTRAINT "deals_commission_id_fkey";

-- AlterTable
ALTER TABLE "deals" DROP COLUMN "commission_from",
DROP COLUMN "commission_id",
DROP COLUMN "commission_to",
ADD COLUMN     "commission_from_amount" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "commission_from_id" INTEGER,
ADD COLUMN     "commission_to_amount" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "commission_to_id" INTEGER;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_commission_from_id_fkey" FOREIGN KEY ("commission_from_id") REFERENCES "commission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_commission_to_id_fkey" FOREIGN KEY ("commission_to_id") REFERENCES "commission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
