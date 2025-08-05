/*
  Warnings:

  - You are about to drop the column `amountMax` on the `orders` table. All the data in the column will be lost.
  - You are about to drop the column `amountMin` on the `orders` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "orders" DROP COLUMN "amountMax",
DROP COLUMN "amountMin",
ADD COLUMN     "amount_max" DECIMAL(20,6),
ADD COLUMN     "amount_min" DECIMAL(20,6),
ADD COLUMN     "amount_real" DECIMAL(20,6);
