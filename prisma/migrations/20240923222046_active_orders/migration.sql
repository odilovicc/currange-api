/*
  Warnings:

  - You are about to drop the column `amount` on the `orders` table. All the data in the column will be lost.
  - You are about to drop the column `amount_real` on the `orders` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "company_balance" ADD COLUMN     "order_id" INTEGER;

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "amount",
DROP COLUMN "amount_real",
ADD COLUMN     "amount_from" DECIMAL(20,6),
ADD COLUMN     "amount_to" DECIMAL(20,6);

-- AddForeignKey
ALTER TABLE "company_balance" ADD CONSTRAINT "company_balance_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
