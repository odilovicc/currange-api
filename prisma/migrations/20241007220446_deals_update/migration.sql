/*
  Warnings:

  - You are about to drop the column `amount` on the `deals` table. All the data in the column will be lost.
  - You are about to drop the column `amount_real` on the `deals` table. All the data in the column will be lost.
  - You are about to drop the column `commission_amount` on the `deals` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "deals" DROP COLUMN "amount",
DROP COLUMN "amount_real",
DROP COLUMN "commission_amount",
ADD COLUMN     "amount_from" DECIMAL(20,6),
ADD COLUMN     "amount_to" DECIMAL(20,6),
ADD COLUMN     "commission_from" DECIMAL(20,6) DEFAULT 1,
ADD COLUMN     "commission_to" DECIMAL(20,6) DEFAULT 1;
