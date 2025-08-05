/*
  Warnings:

  - Added the required column `currency_from_currency_id` to the `deals` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currency_to_currency_id` to the `deals` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currency_to_id` to the `deals` table without a default value. This is not possible if the table is not empty.
  - Made the column `currency_from_id` on table `deals` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "currency_from_currency_id" INTEGER NOT NULL,
ADD COLUMN     "currency_to_currency_id" INTEGER NOT NULL,
ADD COLUMN     "currency_to_id" INTEGER NOT NULL,
ALTER COLUMN "currency_from_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_from_id_fkey" FOREIGN KEY ("currency_from_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_to_id_fkey" FOREIGN KEY ("currency_to_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_from_currency_id_fkey" FOREIGN KEY ("currency_from_currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_to_currency_id_fkey" FOREIGN KEY ("currency_to_currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
