/*
  Warnings:

  - You are about to drop the column `buyer_private_off` on the `deals` table. All the data in the column will be lost.
  - You are about to drop the column `seller_private_off` on the `deals` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "deals" DROP COLUMN "buyer_private_off",
DROP COLUMN "seller_private_off",
ADD COLUMN     "buyer_private_status" SMALLINT DEFAULT 1,
ADD COLUMN     "seller_private_status" SMALLINT DEFAULT 1;
