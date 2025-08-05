/*
  Warnings:

  - You are about to drop the column `commission_by_buyer` on the `orders` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "orders" DROP COLUMN "commission_by_buyer",
ADD COLUMN     "payed_by" SMALLINT DEFAULT 1;
