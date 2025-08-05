-- DropForeignKey
ALTER TABLE "deals" DROP CONSTRAINT "deals_currency_from_currency_id_fkey";

-- DropForeignKey
ALTER TABLE "deals" DROP CONSTRAINT "deals_currency_from_id_fkey";

-- DropForeignKey
ALTER TABLE "deals" DROP CONSTRAINT "deals_currency_to_currency_id_fkey";

-- DropForeignKey
ALTER TABLE "deals" DROP CONSTRAINT "deals_currency_to_id_fkey";

-- AlterTable
ALTER TABLE "deals" ALTER COLUMN "currency_from_id" DROP NOT NULL,
ALTER COLUMN "currency_from_currency_id" DROP NOT NULL,
ALTER COLUMN "currency_to_currency_id" DROP NOT NULL,
ALTER COLUMN "currency_to_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_from_id_fkey" FOREIGN KEY ("currency_from_id") REFERENCES "currencies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_to_id_fkey" FOREIGN KEY ("currency_to_id") REFERENCES "currencies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_from_currency_id_fkey" FOREIGN KEY ("currency_from_currency_id") REFERENCES "currencies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_currency_to_currency_id_fkey" FOREIGN KEY ("currency_to_currency_id") REFERENCES "currencies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
